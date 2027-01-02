import { assessGroupCareerPlaybook, CAREER_GOAL_META } from './careerPlaybook';
import { auditPlanProvenance } from './dataProvenance';
import { PROVINCE_RULES, type ProvinceRuleConfig } from './provinceRules';
import { summarizeSoftDiligence } from './softDueDiligence';
import type {
  BrochureAuditReport,
  CandidateProfile,
  GroupEvaluation,
  LintIssue,
  MonteCarloResult,
  PortfolioSlot,
  SoftDueDiligenceRecord,
} from './types';

/**
 * 志愿表 Linter 静态排雷审计器（航空/医疗 Checklist 思维）
 * 强制拦截：选科不符、梯度倒挂、保底断层、不服从调剂高危退档、毒丸专业组调剂风险、体检/单科受限、高学费预警、陕西拆组失真警告、
 * 方案 C 章程尽调暗坑、数据血缘终版门禁，以及终选校软排雷尽调一票否决项！
 */
export function lintPortfolio(
  slots: PortfolioSlot[],
  evaluationMap: Map<string, GroupEvaluation>,
  candidate: CandidateProfile,
  simResult: MonteCarloResult,
  brochureReports?: Record<string, BrochureAuditReport>,
  provinceRuleOverride?: ProvinceRuleConfig,
  softDiligence?: Record<string, SoftDueDiligenceRecord>,
): LintIssue[] {
  const issues: LintIssue[] = [];
  const rule = provinceRuleOverride ?? PROVINCE_RULES[candidate.province];
  const ordered = [...slots].sort((a, b) => a.order - b.order);

  if (ordered.length === 0) {
    issues.push({
      id: 'empty-portfolio',
      code: 'PORTFOLIO_EMPTY',
      severity: 'warning',
      title: '志愿表为空',
      detail: '尚未加入任何院校专业组，无法进行梯度与滑档风险审计。',
      suggestion: '前往“筛选与排雷池”挑选候选专业组，或一键生成“均衡/名校/专业优先”三套初始组合。',
    });
    return issues;
  }

  if (ordered.length > rule.maxParallelGroups) {
    issues.push({
      id: 'exceed-max-groups',
      code: 'EXCEED_PROVINCE_LIMIT',
      severity: 'error',
      title: `志愿数量超出${rule.name}上限（${ordered.length}/${rule.maxParallelGroups}）`,
      detail: `${rule.name}本科普通批平行志愿最多填报 ${rule.maxParallelGroups} 个院校专业组。`,
      suggestion: `请删减至 ${rule.maxParallelGroups} 个以内。`,
    });
  }

  // 1. 整体滑档与退档风险红线
  if (simResult.slipOutProb > 0.05) {
    issues.push({
      id: 'high-slip-risk',
      code: 'HIGH_SLIP_OUT_RISK',
      severity: 'error',
      title: `全表滑档风险过高（${(simResult.slipOutProb * 100).toFixed(1)}%）`,
      detail: `在 ${simResult.iterations} 次模拟中，未能被任何志愿安全录取的概率达到 ${(simResult.slipOutProb * 100).toFixed(1)}%（安全红线 ≤ 3%）。`,
      suggestion: '在志愿表末尾追加 2~4 个录中概率 > 95% 的“保底/兜底”院校专业组，并确保其服从调剂且无体检/单科冲突。',
    });
  } else if (simResult.slipOutProb > 0.02) {
    issues.push({
      id: 'medium-slip-risk',
      code: 'MEDIUM_SLIP_OUT_RISK',
      severity: 'warning',
      title: `存在一定滑档风险（${(simResult.slipOutProb * 100).toFixed(1)}%）`,
      detail: '保底梯度偏薄，若当年出现理工科位次整体收紧可能触及滑档边界。',
      suggestion: '建议尾部再补充 1~2 个位次冗余 ≥ 30% 的兜底志愿。',
    });
  }

  if (simResult.rejectSlipProb > 0.03) {
    issues.push({
      id: 'high-reject-slip',
      code: 'HIGH_REJECTION_SLIP',
      severity: 'error',
      title: `存在退档滑档高危隐患（${(simResult.rejectSlipProb * 100).toFixed(1)}%）`,
      detail: `${rule.name}平行志愿实行一轮投档（投档比例 ${rule.filingRatioPct}%），一旦因不服从调剂或体检/单科不符被退档，后续所有平行志愿全部作废！`,
      suggestion: '检查下方标红的“不服从调剂”或体检受限专业组：要么勾选服从调剂，要么直接把含不可接受毒丸专业的组从志愿表中剔除。',
    });
  }

  // 2. 重复志愿检测 + 逐槽位静态检查
  const seenIds = new Set<string>();
  let prevRank: number | null = null;
  let prevName = '';
  let hasFloorGroup = false;

  for (const slot of ordered) {
    const ev = evaluationMap.get(slot.groupId);
    if (!ev) continue;

    if (seenIds.has(slot.groupId)) {
      issues.push({
        id: `dup-${slot.order}`,
        code: 'DUPLICATE_GROUP',
        severity: 'error',
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿重复填报：${ev.group.universityName} ${ev.group.groupCode}`,
        detail: '同一院校专业组在志愿表中出现多次，属于无效占位。',
        suggestion: '移除重复项，释放平行志愿名额。',
      });
    }
    seenIds.add(slot.groupId);

    if (slot.majorOrder.length > rule.maxMajorsPerGroup) {
      issues.push({
        id: `major-limit-${slot.order}`,
        code: 'EXCEED_MAJOR_LIMIT',
        severity: 'error',
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿组内专业数超限（${slot.majorOrder.length}/${rule.maxMajorsPerGroup}）`,
        detail: `${rule.name}规定每个院校专业组最多填报 ${rule.maxMajorsPerGroup} 个专业志愿。`,
        suggestion: `请精简组内专业志愿至 ${rule.maxMajorsPerGroup} 个以内。`,
      });
    }

    if (!ev.eligibleBySubjects) {
      issues.push({
        id: `subj-${slot.order}`,
        code: 'SUBJECT_INELIGIBLE',
        severity: 'error',
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿选科不符：${ev.group.universityName}`,
        detail: `该专业组要求【${ev.group.subjectReq}】，与考生选科【${candidate.subjects.join('+')}】不匹配，无法投档。`,
        suggestion: '立即删除该志愿。',
      });
    }

    if (ev.standaloneAdmitProb >= 0.94 && slot.obeyAdjustment) {
      hasFloorGroup = true;
    }

    // 梯度倒挂检测：后面的志愿比前面的预测位次高出 12% 以上（数值更小）
    if (prevRank !== null && ev.projectedMinRank < prevRank * 0.88) {
      issues.push({
        id: `inv-${slot.order}`,
        code: 'GRADIENT_INVERSION',
        severity: 'warning',
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿发生梯度倒挂（${ev.group.universityName}）`,
        detail: `第 ${slot.order} 志愿预测位次（${ev.projectedMinRank}名）显著高于前一志愿 ${prevName}（${prevRank}名）。平行志愿按顺序检索，可能先被前面更低的学校录走导致本志愿沦为“无效志愿”。`,
        suggestion: '若更喜欢该校，请上移其志愿顺序；否则确认是否为有意安排（例如宁可先去前面某王牌专业）。',
      });
    }
    prevRank = ev.projectedMinRank;
    prevName = `${ev.group.universityName}${ev.group.groupCode}`;

    // 调剂毒丸检测
    if (slot.obeyAdjustment && ev.poisonPillPct >= 25) {
      issues.push({
        id: `poison-${slot.order}`,
        code: 'POISON_PILL_ADJUSTMENT',
        severity: ev.poisonPillPct >= 45 ? 'error' : 'warning',
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿存在“调剂毒丸”（黑名单占比 ${ev.poisonPillPct}%）`,
        detail: `${ev.group.universityName} ${ev.group.groupCode} 包含黑名单专业：${ev.blacklistedMajorsInGroup.join('、')}，且当前勾选了“服从调剂”。踩线进组后有较高概率被调剂至黑名单专业。`,
        suggestion: '权衡：如果绝不能接受这些专业，不要用“不服从调剂”去赌，而应直接换一个纯净度更高的专业组！',
      });
    }

    // 不服从调剂退档高危检测
    if (!slot.obeyAdjustment && ev.group.majors.length > 1) {
      const severity = ev.standaloneAdmitProb < 0.85 ? 'error' : 'warning';
      issues.push({
        id: `no-obey-${slot.order}`,
        code: 'DISOBEY_REJECTION_RISK',
        severity,
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿未勾选“服从调剂”：退档高危`,
        detail: `${ev.group.universityName} ${ev.group.groupCode} 组内共有 ${ev.group.majors.length} 个专业，当前单志愿过线率 ${(ev.standaloneAdmitProb * 100).toFixed(0)}%。一旦压线进组且所填专业满额，将直接退档滑入征集志愿。`,
        suggestion: '院校专业组模式下强烈建议：要么勾选服从调剂，要么直接放弃含雷专业组。',
      });
    }

    // 体检与单科冲突
    if (ev.medicalConflicts.length > 0) {
      issues.push({
        id: `med-${slot.order}`,
        code: 'MEDICAL_CONFLICT',
        severity: 'error',
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿触发体检受限：${ev.group.universityName}`,
        detail: `冲突明细：${ev.medicalConflicts.join('；')}。若被调剂到受限专业同样会被高校退档！`,
        suggestion: '务必核对高校《招生章程》体检条款，或剔除含受限专业的院校专业组。',
      });
    }

    if (ev.singleSubjectConflicts.length > 0) {
      issues.push({
        id: `single-${slot.order}`,
        code: 'SINGLE_SUBJECT_CONFLICT',
        severity: 'error',
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿触发单科成绩限制：${ev.group.universityName}`,
        detail: `冲突明细：${ev.singleSubjectConflicts.join('；')}。`,
        suggestion: '请核实模考/高考单科成绩，不达标请勿填报该专业组或对应专业。',
      });
    }

    // 学费预警
    const maxMajorTuition = Math.max(...ev.group.majors.map((m) => m.tuition));
    if (candidate.maxTuition > 0 && maxMajorTuition > candidate.maxTuition) {
      issues.push({
        id: `tuition-${slot.order}`,
        code: 'HIGH_TUITION_ALERT',
        severity: 'warning',
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿含超预算高学费专业（最高 ¥${maxMajorTuition.toLocaleString()}/年）`,
        detail: `${ev.group.universityName} ${ev.group.groupCode} 存在学费高于预算上限（¥${candidate.maxTuition.toLocaleString()}/年）的专业（常见于中外合作办学/软件工程高收费方向）。`,
        suggestion: '请确认家庭可承受该学费，防止误报中外合作组。',
      });
    }

    // 陕西/湖南拆组低置信度提醒
    if (ev.diffReport.confidence === '低') {
      issues.push({
        id: `diff-${slot.order}`,
        code: 'LOW_CONFIDENCE_DIFF',
        severity: 'warning',
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿历史位次置信度偏低（专业组变动/浅样本）`,
        detail: ev.diffReport.warnings.join(' '),
        suggestion: '该组不宜作为核心“保底”志愿，建议放在“冲/稳”区间，并前往“专业组 Diff 审计台”核查具体专业变化。',
      });
    }

    // 方案 C 闭环联动：读取 AI 章程尽调室已核验的高风险条款，自动反哺 Linter 红黄灯！
    if (brochureReports) {
      const report =
        brochureReports[slot.groupId] ??
        brochureReports[`custom-${ev.group.universityName}`];
      if (report) {
        const verifiedHigh = report.findings.filter(
          (f) => f.quoteVerified && f.severity === 'high',
        );
        if (verifiedHigh.length > 0) {
          const cats = Array.from(new Set(verifiedHigh.map((f) => f.category))).join('、');
          const hasHardRisk = verifiedHigh.some(
            (f) =>
              (f.category === '体检与身体条件' && candidate.medicalFlags.length > 0) ||
              f.category === '单科成绩限制' ||
              (f.category === '学费与合作办学' && ev.blockedByTuition),
          );
          issues.push({
            id: `brochure-${slot.order}`,
            code: 'BROCHURE_HIGH_RISK_CLAUSE',
            severity: hasHardRisk ? 'error' : 'warning',
            slotOrder: slot.order,
            groupId: slot.groupId,
            title: `第 ${slot.order} 志愿章程尽调检出 ${verifiedHigh.length} 项高风险条款（${cats}）`,
            detail: verifiedHigh
              .slice(0, 2)
              .map((f) => `【${f.category}】${f.quote}`)
              .join(' ｜ '),
            suggestion:
              '已通过原文逐字验真！请逐条核对考生体检/单科/学费条件是否满足，前往「方案C章程尽调室」查看高亮原文。',
          });
        }
      }
    }

    // 峰学实战排雷联动：大类分流内卷 / 5年制临床考研提醒 / 中外合作不可转专业 / 毕业路径错配
    const playbook = assessGroupCareerPlaybook(ev.group, ev, candidate.careerGoal);
    if (playbook.broadStreamingRisk && playbook.broadStreamingDetail) {
      issues.push({
        id: `broad-stream-${slot.order}`,
        code: 'BROAD_CATEGORY_STREAMING_TRAP',
        severity: 'warning',
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿存在“大类分流二次内卷”隐患（${ev.group.universityName}）`,
        detail: playbook.broadStreamingDetail,
        suggestion:
          '核查该校近两年大类分流细则（按大一绩点还是高考成绩），若无法接受组内垫底专业，建议换纯专业直招组。',
      });
    }

    if (playbook.med5yrPostgradNote) {
      issues.push({
        id: `med-5yr-${slot.order}`,
        code: 'MED_5YR_POSTGRAD_REQUIRED',
        severity: 'info',
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿为普通 5 年制医学，须做好考研+规培长周期准备`,
        detail: `${ev.group.universityName} ${ev.group.groupCode} 不含 5+3 一体化规培，本科毕业难直接进地市级以上三甲医院，需额外 3 年专硕规培。`,
        suggestion:
          '优先对照同分段 5+3 一体化/口腔医学组，并核实色觉/矫正视力体检标准及家庭供读周期。',
      });
    }

    if (playbook.noTransferCoopTrap) {
      issues.push({
        id: `coop-transfer-${slot.order}`,
        code: 'NO_TRANSFER_COOP_TRAP',
        severity: 'info',
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿属中外合作办学，原则上不可转入普通本科专业`,
        detail: `${ev.group.universityName} ${ev.group.groupCode} 为中外合作办学通道，入学后通常锁定在合作学院内培养，且学费较高、英语教学要求高。`,
        suggestion:
          '确认是看中该合作项目本身及家庭预算充足，切忌抱“先低分进 985/211 再大一转专业”的侥幸心理。',
      });
    }

    if (candidate.careerGoal && playbook.careerFitVerdict === '路径错配预警') {
      issues.push({
        id: `career-mismatch-${slot.order}`,
        code: 'CAREER_PATH_MISMATCH',
        severity: 'warning',
        slotOrder: slot.order,
        groupId: slot.groupId,
        title: `第 ${slot.order} 志愿与毕业出口「${CAREER_GOAL_META[candidate.careerGoal].shortLabel}」存在错配`,
        detail: `${ev.group.universityName} ${ev.group.groupCode}：${playbook.careerFitReason}`,
        suggestion: '可前往「3000–10000 优选策略」核对毕业出口画像，或更换更契合目标行业直通车的专业组。',
      });
    }

    // 终选校软排雷尽调联动：命中家长标记的“一票否决”直接亮红灯拦截，“存疑”亮黄灯提示
    if (softDiligence) {
      const sd = softDiligence[slot.groupId];
      if (sd) {
        const summary = summarizeSoftDiligence(sd);
        if (summary.blockerCount > 0) {
          issues.push({
            id: `soft-blocker-${slot.order}`,
            code: 'SOFT_DILIGENCE_BLOCKER',
            severity: 'error',
            slotOrder: slot.order,
            groupId: slot.groupId,
            title: `第 ${slot.order} 志愿软排雷触发「一票否决」：${ev.group.universityName}（${summary.blockerLabels.join('、')}）`,
            detail: sd.notes
              ? `家长核验备忘：${sd.notes}`
              : `${ev.group.universityName} ${ev.group.groupCode} 在终选校软排雷中被标记了 ${summary.blockerCount} 项一票否决风险。`,
            suggestion: '建议将该专业组从志愿表中移除，或复核后确认风险已解除再解除否决标记。',
          });
        } else if (summary.cautionCount > 0) {
          issues.push({
            id: `soft-caution-${slot.order}`,
            code: 'SOFT_DILIGENCE_CAUTION',
            severity: 'warning',
            slotOrder: slot.order,
            groupId: slot.groupId,
            title: `第 ${slot.order} 志愿软排雷存在待核实存疑项：${ev.group.universityName}（${summary.cautionLabels.join('、')}）`,
            detail: sd.notes
              ? `家长核验备忘：${sd.notes}`
              : `该组在校区住宿/转专业/分流/校风/舆情维度有 ${summary.cautionCount} 项标为「存疑」。`,
            suggestion: '点击该槽位「软排雷尽调」一键复制 AI 尽调提示词联网核实，或致电招办确认后再定序。',
          });
        }
      }
    }
  }

  if (!hasFloorGroup && ordered.length >= 3) {
    issues.push({
      id: 'no-floor-anchor',
      code: 'MISSING_FLOOR_ANCHOR',
      severity: 'error',
      title: '缺少绝对兜底锚点志愿',
      detail: '志愿表中没有任何一个“录中概率 ≥ 94% 且服从调剂”的兜底专业组。',
      suggestion: '请在最后 2~3 个槽位放入位次明显低于考生预估位次的稳妥兜底专业组。',
    });
  }

  // 数据血缘终版红黄灯审计：严防把“预演参考/等位估算”直接当成官方实录提交终稿
  const provenanceAudit = auditPlanProvenance(ordered, evaluationMap);
  if (provenanceAudit.demoSeedCount > 0) {
    const demoSlots = provenanceAudit.unverifiedSlots.filter((s) => s.level === 'demo_seed');
    const previewList = demoSlots
      .slice(0, 4)
      .map((s) => `#${s.order} ${s.universityName}${s.groupCode}`)
      .join('、');
    issues.push({
      id: 'unverified-demo-data',
      code: 'UNVERIFIED_DEMO_DATA_IN_PLAN',
      severity: 'error',
      title: `终版拦截：方案含 ${provenanceAudit.demoSeedCount} 个内置预演参考组（非官方实录）`,
      detail: `涉及槽位：${previewList}${demoSlots.length > 4 ? ` 等共 ${demoSlots.length} 组` : ''}。内置双一流预演参考线仅用于 2027 高考前策略演练，绝不可直接作为正式填报依据。`,
      suggestion:
        '请前往「方案对比与数据中心」导入省教育考试院 2026/2027 官方 Excel/CSV 实录表替换，使终版志愿表达到 100% 官方实录。',
    });
  }
  if (provenanceAudit.proxyEquatedCount > 0) {
    const proxySlots = provenanceAudit.unverifiedSlots.filter((s) => s.level === 'proxy_equated');
    const previewList = proxySlots
      .slice(0, 4)
      .map((s) => `#${s.order} ${s.universityName}${s.groupCode}`)
      .join('、');
    issues.push({
      id: 'proxy-equated-data',
      code: 'PROXY_EQUATED_DATA_IN_PLAN',
      severity: 'warning',
      title: `数据血缘提醒：方案含 ${provenanceAudit.proxyEquatedCount} 个等位校准/代理估算组（待核对原表）`,
      detail: `涉及槽位：${previewList}${proxySlots.length > 4 ? ` 等共 ${proxySlots.length} 组` : ''}。这些专业组含单年实录 + 一分一段等位推算值，可能与当年真实投档存在偏差。`,
      suggestion:
        '2027 正式填报前请核对省教育考试院 2026 官方投档原表，并通过 Excel/CSV 导入升级为「官方实录」。',
    });
  }

  // 严重度排序：error -> warning -> info
  const orderMap = { error: 0, warning: 1, info: 2 };
  issues.sort((a, b) => orderMap[a.severity] - orderMap[b.severity]);
  return issues;
}
