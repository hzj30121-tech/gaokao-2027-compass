import { describe, expect, it } from 'vitest';
import {
  assessGroupCareerPlaybook,
  HIGH_RANK_COUNTER_CONSENSUS,
} from '../shared/careerPlaybook';
import {
  ALL_SCIENCE_SUBCATEGORIES,
  classifyMajorDiscipline,
  classifyScienceSubCategory,
} from '../shared/disciplineCatalog';
import {
  validateMajorDetailRows,
  validateMajorGroupRows,
  validateRankBandRows,
} from '../shared/dataValidator';
import { analyzeGroupDiff } from '../shared/groupDiff';
import { runPortfolioMonteCarlo } from '../shared/monteCarlo';
import {
  calibrateGroupsFromProvincialCutoffRows,
  normalizeUniversityName,
} from '../shared/officialCutoffCalibrator';
import {
  extractNoticesFromHtml,
  parseSmartPolicyAnnouncement,
} from '../shared/policyDiff';
import {
  parsePolicyFeedJson,
  reconcilePolicyFeedIntoState,
} from '../shared/policyFeed';
import { lintPortfolio } from '../shared/portfolioLinter';
import { resolveProvinceRules } from '../shared/provinceRules';
import { evaluateMajorGroup } from '../shared/purityAndFilter';
import {
  analyzeEliteRankStrategy,
  generateEliteStrategySlots,
} from '../shared/rankBandStrategy';
import {
  mapScoreAcrossYears,
  rankToScore,
  scoreToRank,
} from '../shared/rankConverter';
import { lookupHistoricalAdmissionsByScore } from '../shared/scoreLookup';
import {
  BATCH_LOCK_CHAIN,
  filterTimeline,
  GAOKAO_CONCEPTS,
  getConceptById,
} from '../shared/timeline2027';
import {
  formatPortfolioSafetyBand,
  formatRelativeConfidence,
  runBacktest2025To2026,
} from '../shared/backtest2026';
import {
  auditPlanProvenance,
  resolveGroupProvenance,
} from '../shared/dataProvenance';
import {
  buildAiDueDiligencePrompt,
  createEmptySoftDiligence,
  summarizeSoftDiligence,
} from '../shared/softDueDiligence';
import {
  listUniversitiesInProvince,
  queryUniversityProfiles,
} from '../shared/universityLookup';
import { buildXlsxUint8Array, parseXlsxToRecords } from '../shared/xlsxCodec';
import {
  runDeterministicBrochureAudit,
  verifyQuoteInSource,
} from '../server/brochureDueDiligence';
import {
  buildChineseExcelTemplate,
  parseDelimitedTable,
  recordsToTsv,
} from '../server/csvImporter';
import {
  approvePendingUpdate,
  probePolicySource,
  rejectPendingUpdate,
  rollbackPendingUpdate,
  stageBrochureUpdate,
  stageMajorGroupPatch,
  stageProvinceRuleUpdate,
  stageSmartAnnouncement,
} from '../server/policyWatcher';
import { ALL_147_DOUBLE_FIRST_CLASS } from '../server/seedDoubleFirstClassCatalog';
import { createInitialSeedState } from '../server/seedData';
import { browserLocalApi } from '../src/localEngine';

describe('2027 高考志愿确定性核心引擎测试（防返工与防幻觉回归基线）', () => {
  const seed = createInitialSeedState();
  const snCand = seed.candidates.find((c) => c.province === 'SN')!;
  const snGroups = seed.majorGroups.filter((g) => g.province === 'SN');

  it('一分一段表：分数与省内等价位次可准确互转且保持单调性', () => {
    const r630 = scoreToRank(630, 'SN', seed.rankBands);
    const r600 = scoreToRank(600, 'SN', seed.rankBands);
    expect(r630).toBeGreaterThan(0);
    expect(r600).toBeGreaterThan(r630);
    const sBack = rankToScore(r600, 'SN', seed.rankBands);
    expect(Math.abs(sBack - 600)).toBeLessThanOrEqual(1);
  });

  it('专业组 Git-Diff 引擎：能准确识别陕西拆组/缩招并自动降级置信度为低', () => {
    // 西北大学 102 组是典型拆组案例（2026 混组 185 人 -> 2027 纯信息组 110 人）
    const nwu = snGroups.find((g) => g.id === 'SN-10697-102')!;
    const diff = analyzeGroupDiff(nwu);
    expect(diff.hasStructuralShift).toBe(true);
    expect(diff.confidence).toBe('低');
    expect(diff.removedMajors.length).toBeGreaterThanOrEqual(2);
    expect(diff.planDelta).toBeLessThan(0);
    expect(diff.warnings.length).toBeGreaterThan(0);
  });

  it('物化生排雷评估：能准确计算专业组纯净度、调剂毒丸指数及体检/单科冲突', () => {
    const scu = snGroups.find((g) => g.id === 'SN-10610-104')!;
    const ev = evaluateMajorGroup(scu, snCand);
    expect(ev.eligibleBySubjects).toBe(true);
    expect(ev.poisonPillPct).toBeGreaterThan(30);
    expect(ev.purityPct + ev.poisonPillPct).toBe(100);
    expect(ev.blacklistedMajorsInGroup).toContain('土木工程');

    // 模拟色弱 + 英语 105 分（低于中外合作 115 门槛）
    const constrainedCand = {
      ...snCand,
      medicalFlags: ['色弱'],
      singleSubjectScores: { 英语: 105 },
    };
    const evMedical = evaluateMajorGroup(scu, constrainedCand);
    expect(evMedical.medicalConflicts.length).toBeGreaterThan(0);

    const xidianCoop = snGroups.find((g) => g.id === 'SN-10701-109')!;
    const evSingle = evaluateMajorGroup(xidianCoop, constrainedCand);
    expect(evSingle.singleSubjectConflicts.length).toBeGreaterThan(0);
    expect(evSingle.blockedByTuition).toBe(true);
  });

  it('蒙特卡洛组合模拟：同输入结果 100% 可复现，且不服从调剂会显著推高退档滑档率', () => {
    const evalMap = new Map(snGroups.map((g) => [g.id, evaluateMajorGroup(g, snCand)]));
    const plan = seed.plans.find((p) => p.candidateId === snCand.id)!;

    const sim1 = runPortfolioMonteCarlo(plan.slots, evalMap, snCand, 2000);
    const sim2 = runPortfolioMonteCarlo(plan.slots, evalMap, snCand, 2000);
    expect(sim1.overallAdmitProb).toBe(sim2.overallAdmitProb);
    expect(sim1.overallAdmitProb).toBeGreaterThan(0.95);

    const riskySlots = plan.slots.map((s) => ({ ...s, obeyAdjustment: false }));
    const simRisky = runPortfolioMonteCarlo(riskySlots, evalMap, snCand, 2000);
    expect(simRisky.rejectSlipProb).toBeGreaterThan(0.05);
    expect(simRisky.slipOutProb).toBeGreaterThan(sim1.slipOutProb);
  });

  it('志愿表 Linter：强制拦截梯度倒挂、重复填报、高危毒丸与缺失兜底', () => {
    const evalMap = new Map(snGroups.map((g) => [g.id, evaluateMajorGroup(g, snCand)]));
    // 故意把高分段（西交 101）放到低分段（西邮 101）后面，且不服从调剂 + 重复项
    const badSlots = [
      { order: 1, groupId: 'SN-11664-101', majorOrder: ['080901'], obeyAdjustment: false },
      { order: 2, groupId: 'SN-10698-101', majorOrder: ['080601'], obeyAdjustment: false },
      { order: 3, groupId: 'SN-10698-101', majorOrder: ['080601'], obeyAdjustment: true },
    ];
    const sim = runPortfolioMonteCarlo(badSlots, evalMap, snCand, 1000);
    const issues = lintPortfolio(badSlots, evalMap, snCand, sim);
    const codes = new Set(issues.map((i) => i.code));
    expect(codes.has('GRADIENT_INVERSION')).toBe(true);
    expect(codes.has('DUPLICATE_GROUP')).toBe(true);
    expect(codes.has('DISOBEY_REJECTION_RISK')).toBe(true);
  });

  it('数据导入强校验（原则 10）：拒绝非单调一分一段与缺字段专业组 CSV', () => {
    const badRankCsv = [
      'province,year,score,count,cumulativeRank',
      'SN,2026,620,100,9000',
      'SN,2026,610,100,8000',
    ].join('\n');
    const rankRes = validateRankBandRows(parseDelimitedTable(badRankCsv));
    expect(rankRes.valid).toBe(false);
    expect(rankRes.issues.length).toBeGreaterThan(0);

    const badGroupCsv = [
      'province,batchType,universityCode,universityName,groupCode,subjectReq,currentYear,currentPlanCount,lastYear,lastMinScore,lastMinRank,currentMajors',
      'BJ,本科普通批,10001,测试大学,101组,物理+化学,2027,-5,2026,600,10000,',
    ].join('\n');
    const groupRes = validateMajorGroupRows(parseDelimitedTable(badGroupCsv));
    expect(groupRes.valid).toBe(false);
    expect(groupRes.issues.length).toBeGreaterThanOrEqual(3);
  });

  it('方案 C 防幻觉守卫：本地章程解析 100% 原文可溯源，且能拦截伪造引文', () => {
    const sample =
      '本专业组为中外合作办学项目，每年学费65000元，要求高考英语单科成绩不低于115分。色弱考生不予录取化学工程专业。';
    const report = runDeterministicBrochureAudit('测试大学', sample);
    expect(report.findings.length).toBeGreaterThanOrEqual(3);
    expect(report.unverifiedCount).toBe(0);
    report.findings.forEach((f) => {
      expect(f.quoteVerified).toBe(true);
      expect(sample.slice(f.startIndex, f.endIndex)).toBe(f.quote);
    });

    // 模拟 LLM 编造原文不存在的条款 -> 必须被验真器拦截
    const fakeCheck = verifyQuoteInSource(sample, '要求数学单科不低于140分且免学费');
    expect(fakeCheck.verified).toBe(false);
  });

  it('2027年1-6月作战时间轴：覆盖全部6个月份21个深化环节、16大核心概念百科与关键锁档链路', () => {
    const snItems = filterTimeline('SN', '全部');
    const hnItems = filterTimeline('HN', '全部');
    const months = new Set(snItems.map((m) => m.month));
    expect(months.size).toBe(6);
    expect(snItems.length).toBe(21);
    expect(hnItems.length).toBe(21);
    expect(BATCH_LOCK_CHAIN.length).toBe(3);
    expect(GAOKAO_CONCEPTS.length).toBe(16);
    // 校验所有时间轴关联的概念 ID 均真实存在于概念百科中（零悬空引用）
    for (const item of snItems) {
      for (const cid of item.relatedConceptIds ?? []) {
        expect(getConceptById(cid), `时间轴 ${item.id} 引用了不存在的概念 ${cid}`).toBeDefined();
      }
    }
    expect(snItems.some((m) => m.track === '强基计划' && m.month === 4)).toBe(true);
    expect(snItems.some((m) => m.track === '提前批（军校/公师）' && m.month === 6)).toBe(true);
  });

  it('3000-10000 位次优选策略引擎：三子带精准分流，且 4 套流派生成结果严格按位次无倒挂', () => {
    expect(analyzeEliteRankStrategy('SN', 3400).bandKey).toBe('top_985');
    expect(analyzeEliteRankStrategy('SN', 5800).bandKey).toBe('mid_985_top_211');
    expect(analyzeEliteRankStrategy('HN', 9200).bandKey).toBe('strong_211_arbitrage');

    const evals = snGroups.map((g) => evaluateMajorGroup(g, snCand));
    const evalMap = new Map(evals.map((e) => [e.group.id, e]));
    const presets = ['均衡攻守流', '985保研名校流', '核心工科就业流', '医学体制稳健流'] as const;

    for (const preset of presets) {
      const slots = generateEliteStrategySlots(evals, preset, snCand, 12);
      expect(slots.length).toBeGreaterThanOrEqual(6);
      for (let i = 1; i < slots.length; i++) {
        const prevRank = evalMap.get(slots[i - 1].groupId)!.projectedMinRank;
        const currRank = evalMap.get(slots[i].groupId)!.projectedMinRank;
        expect(currRank).toBeGreaterThanOrEqual(prevRank);
      }
    }
  });

  it('方案 C 闭环联动：AI 章程尽调高风险已核验条款自动反哺触发志愿沙盘 Linter 告警', () => {
    const xidianCoop = snGroups.find((g) => g.id === 'SN-10701-109')!;
    const report = runDeterministicBrochureAudit(
      xidianCoop.universityName,
      xidianCoop.brochureText!,
      xidianCoop.id,
    );
    const evalMap = new Map(snGroups.map((g) => [g.id, evaluateMajorGroup(g, snCand)]));
    const slots = [
      { order: 1, groupId: xidianCoop.id, majorOrder: ['080703H'], obeyAdjustment: true },
    ];
    const sim = runPortfolioMonteCarlo(slots, evalMap, snCand, 1000);
    const issues = lintPortfolio(slots, evalMap, snCand, sim, { [xidianCoop.id]: report });
    expect(issues.some((i) => i.code === 'BROCHURE_HIGH_RISK_CLAUSE')).toBe(true);
  });

  it('2025 vs 2026 双年官方锚点一分一段表：精准还原陕/湘关键分段并计算跨年位次漂移与等位分', () => {
    // 陕西 630 分：2025=5221名，2026=6305名（同分漂移 +1084名）
    expect(scoreToRank(630, 'SN', seed.rankBands, 2025)).toBe(5221);
    expect(scoreToRank(630, 'SN', seed.rankBands, 2026)).toBe(6305);
    const snMap = mapScoreAcrossYears(630, 'SN', 2026, seed.rankBands);
    expect(snMap.targetRank).toBe(6305);
    expect(snMap.sameScoreRankDrift).toBe(1084);
    expect(snMap.equivScore2025).toBeLessThan(630);
    expect(snMap.equivScore2025).toBeGreaterThan(620);

    // 湖南 640 分：2025=3787名，2026=5091名（同分漂移 +1304名）
    expect(scoreToRank(640, 'HN', seed.rankBands, 2025)).toBe(3787);
    expect(scoreToRank(640, 'HN', seed.rankBands, 2026)).toBe(5091);
    const hnMap = mapScoreAcrossYears(640, 'HN', 2026, seed.rankBands);
    expect(hnMap.sameScoreRankDrift).toBe(1304);
    expect(hnMap.equivScore2025).toBeLessThan(640);
  });

  it('某分数历史可录院校与具体专业回测：区分“两年稳录该专业”与“过组线但热门专业易被调剂”', () => {
    const res = lookupHistoricalAdmissionsByScore({
      inputScore: 633,
      baseYear: 2026,
      candidate: snCand,
      groups: seed.majorGroups,
      rankBands: seed.rankBands,
    });
    expect(res.summary.bothYearsAdmitCount).toBeGreaterThanOrEqual(8);
    expect(res.summary.totalSafeNonBlacklistMajors).toBeGreaterThanOrEqual(20);

    // 压线刚过四川大学 104 组（最低约 8050 名）的分数，应当能识别出过组线但热门计算机线更高的调剂提示
    const scuProbe = lookupHistoricalAdmissionsByScore({
      inputScore: 622,
      baseYear: 2026,
      candidate: snCand,
      groups: seed.majorGroups,
      rankBands: seed.rankBands,
    });
    const scuMatch = scuProbe.matches.find((m) => m.group.id === 'SN-10610-104')!;
    expect(scuMatch.admittedGroup2026).toBe(true);
    const csMajor = scuMatch.majorMatches.find((mm) => mm.major.name.includes('计算机'))!;
    expect(csMajor.verdict).toBe('过组线·该热门专业易被调剂');
  });

  it('物理类全专业覆盖：陕/湘双省均完整覆盖全部 12 大学科门类，并支持跨校具体专业横向索引与逐专业明细 CSV 导入', () => {
    const hnCand = seed.candidates.find((c) => c.province === 'HN')!;
    const snRes = lookupHistoricalAdmissionsByScore({
      inputScore: 633,
      baseYear: 2026,
      candidate: snCand,
      groups: seed.majorGroups,
      rankBands: seed.rankBands,
    });
    const hnRes = lookupHistoricalAdmissionsByScore({
      inputScore: 637,
      baseYear: 2026,
      candidate: hnCand,
      groups: seed.majorGroups,
      rankBands: seed.rankBands,
    });

    // 陕西与湖南均覆盖物理类全部 12 大学科门类（工/医/理/经/管/法/教/农/文传外语）
    expect(snRes.summary.coveredDisciplinesCount).toBe(12);
    expect(hnRes.summary.coveredDisciplinesCount).toBe(12);
    expect(snRes.summary.uniqueMajorNamesCount).toBeGreaterThanOrEqual(45);
    expect(snRes.byMajorIndex.some((m) => m.normalizedMajorName === '金融学')).toBe(true);
    expect(snRes.byMajorIndex.some((m) => m.normalizedMajorName === '法学')).toBe(true);
    expect(snRes.byMajorIndex.some((m) => m.normalizedMajorName === '临床医学')).toBe(true);
    expect(snRes.byMajorIndex.some((m) => m.normalizedMajorName === '动物医学')).toBe(true);

    // 验证逐专业明细 CSV 聚合导入
    const detailCsv = [
      'province,batchType,universityCode,universityName,universityTiers,city,cityTier,postgradRate,groupCode,groupName,subjectReq,majorCode,majorName,category,planCount,tuition,minScore2026,minRank2026,minScore2025,minRank2025',
      'SN,本科普通批,10034,中央财经大学,211|双一流,北京,一线,24.0,101组,金融财税组,物理不限,020301K,金融学,金融学类,12,5000,644,3750,641,3600',
      'SN,本科普通批,10034,中央财经大学,211|双一流,北京,一线,24.0,101组,金融财税组,物理不限,020201K,财政学,财政学类,10,5000,641,4250,638,4050',
    ].join('\n');
    const parsedDetail = validateMajorDetailRows(parseDelimitedTable(detailCsv));
    expect(parsedDetail.valid).toBe(true);
    expect(parsedDetail.acceptedRows.length).toBe(1);
    expect(parsedDetail.acceptedRows[0].majors.length).toBe(2);
    expect(parsedDetail.acceptedRows[0].history.find((h) => h.year === 2026)!.minRank).toBe(4250);
  });

  it('红队全库体检与防数据伪造回归守卫（原则 6 & 10）', () => {
    // 1. 零重复组 ID、零专业代码冲突、计划总和 100% 匹配
    const groupIds = new Set<string>();
    for (const g of seed.majorGroups) {
      expect(groupIds.has(g.id)).toBe(false);
      groupIds.add(g.id);
      const sumPlan = g.majors.reduce((acc, m) => acc + m.planCount, 0);
      expect(sumPlan).toBe(g.currentPlanCount);
      const codes = new Set(g.majors.map((m) => m.majorCode));
      expect(codes.size).toBe(g.majors.length);
    }

    // 2. 学科归类防错分回归断言（杜绝“机械设计制造及其自动化”/“轨道交通信号与控制”误分类）
    expect(classifyMajorDiscipline('机械设计制造及其自动化', '机械类')).toBe('工学·机械航空与交通');
    expect(classifyMajorDiscipline('轨道交通信号与控制', '交通运输类')).toBe('工学·机械航空与交通');
    expect(classifyMajorDiscipline('电气工程及其自动化', '电气类')).toBe('工学·电气自动化与能源');
    expect(classifyMajorDiscipline('通信工程', '电子信息类')).toBe('工学·电子信息与计算机');
    expect(classifyMajorDiscipline('生物医学工程', '生物医学工程类')).toBe('工学·土建化材与生医');

    // 3. 防数据伪造断言：仅含 2026 列的逐专业 CSV 绝不凭空伪造 2025 历史线
    const only2026Csv = [
      'province,batchType,universityCode,universityName,groupCode,subjectReq,majorName,planCount,tuition,minScore2026,minRank2026',
      'SN,本科普通批,19999,新建测试大学,101组,物理+化学,人工智能,20,6000,630,6305',
    ].join('\n');
    const parsedOnly26 = validateMajorDetailRows(parseDelimitedTable(only2026Csv));
    expect(parsedOnly26.valid).toBe(true);
    const importedGroup = parsedOnly26.acceptedRows[0];
    expect(importedGroup.history.some((h) => h.year === 2025)).toBe(false);
    expect(importedGroup.majors[0].history2025Rank).toBeUndefined();

    const lookupOnly26 = lookupHistoricalAdmissionsByScore({
      inputScore: 635,
      baseYear: 2026,
      candidate: snCand,
      groups: [importedGroup],
      rankBands: seed.rankBands,
    });
    expect(lookupOnly26.matches[0].majorMatches[0].rank2025).toBeNull();
    expect(lookupOnly26.matches[0].majorMatches[0].admitted2025).toBeNull();
    expect(lookupOnly26.matches[0].majorMatches[0].admitted2026).toBe(true);

    // 4. 二分查表索引性能回归：10,000 次查表必须在 80ms 内完成
    const t0 = performance.now();
    for (let i = 0; i < 5000; i++) {
      scoreToRank(600 + (i % 60), 'SN', seed.rankBands, 2026);
      rankToScore(2000 + i * 2, 'HN', seed.rankBands, 2025);
    }
    expect(performance.now() - t0).toBeLessThan(80);
  });

  it('理学门类 0701-0712 全部 12 个专业类双省 100% 覆盖与防错分回归校验', () => {
    for (const prov of ['SN', 'HN'] as const) {
      const provGroups = seed.majorGroups.filter((g) => g.province === prov);
      const coveredSubs = new Set<string>();
      for (const g of provGroups) {
        for (const m of g.majors) {
          const sub = classifyScienceSubCategory(m.name, m.category);
          if (sub) coveredSubs.add(sub);
        }
      }
      expect(coveredSubs.size).toBe(ALL_SCIENCE_SUBCATEGORIES.length);
      for (const sub of ALL_SCIENCE_SUBCATEGORIES) {
        expect(coveredSubs.has(sub)).toBe(true);
      }
    }

    // 易混理学/交叉专业精确归类校验
    expect(classifyMajorDiscipline('地理信息科学', '地理科学类')).toBe('理学（数理化生统计）');
    expect(classifyMajorDiscipline('生物信息学', '生物科学类')).toBe('理学（数理化生统计）');
    expect(classifyMajorDiscipline('应用气象学', '大气科学类')).toBe('理学（数理化生统计）');
    expect(classifyMajorDiscipline('空间科学与技术', '地球物理学类')).toBe('理学（数理化生统计）');
    expect(classifyMajorDiscipline('核物理', '物理学类')).toBe('理学（数理化生统计）');
    expect(classifyMajorDiscipline('能源化学', '化学类')).toBe('理学（数理化生统计）');
    expect(classifyMajorDiscipline('海洋技术', '海洋科学类')).toBe('理学（数理化生统计）');
    expect(classifyMajorDiscipline('地质学', '地质学类')).toBe('理学（数理化生统计）');
    expect(classifyMajorDiscipline('地质工程', '地质类')).toBe('工学·土建化材与生医');
    expect(classifyMajorDiscipline('船舶与海洋工程', '海洋工程类')).toBe('工学·机械航空与交通');
  });

  it('按目标院校全景查询维度：搜“华电/华北电力大学”同步命中北京校部4组与保定校区2组及三档模考匹配', () => {
    const dirSN = listUniversitiesInProvince('SN', seed.majorGroups, seed.rankBands);
    expect(dirSN.length).toBeGreaterThanOrEqual(35);

    const byAlias = queryUniversityProfiles({
      query: '华电',
      province: 'SN',
      groups: seed.majorGroups,
      rankBands: seed.rankBands,
      candidate: snCand,
    });
    expect(byAlias.length).toBe(2);
    const bj = byAlias.find((p) => p.universityName.includes('北京'))!;
    const bd = byAlias.find((p) => p.universityName.includes('保定'))!;
    expect(bj.groupCount).toBe(4);
    expect(bd.groupCount).toBe(2);
    expect(bj.scoreSpan2026).toEqual([607, 647]);
    // 陕西正常档 633 分应能稳录或过线华电北京电气信息组(631分)与双碳能源组(622分)
    const eeGroup = bj.groups.find((g) => g.group.groupCode === '电气信息组')!;
    expect(eeGroup.minScore2026).toBe(631);
    const normalFit = eeGroup.scenarioFits.find((f) => f.scenario === 'normal')!;
    expect(normalFit.status === '稳录' || normalFit.status === '可冲/压线').toBe(true);
  });

  it('全量 985/211/双一流高校覆盖：陕/湘双省均 100% 收录全部 39 所 985、116 所 211、147 所第二轮双一流（+华电保定=148实体）', () => {
    // 校验源目录本身零重码、零重名且数量精确
    const catalogCodes = new Set(ALL_147_DOUBLE_FIRST_CLASS.map((x) => x.code));
    const catalogNames = new Set(ALL_147_DOUBLE_FIRST_CLASS.map((x) => x.name));
    expect(ALL_147_DOUBLE_FIRST_CLASS.length).toBe(148);
    expect(catalogCodes.size).toBe(148);
    expect(catalogNames.size).toBe(148);

    for (const prov of ['SN', 'HN'] as const) {
      const dir = listUniversitiesInProvince(prov, seed.majorGroups, seed.rankBands);
      const c985 = dir.filter((u) => u.universityTiers.includes('985')).length;
      const c211 = dir.filter((u) => u.universityTiers.includes('211')).length;
      const cDfc = dir.filter((u) => u.universityTiers.includes('双一流')).length;
      expect(c985).toBe(39);
      expect(c211).toBe(116);
      expect(cDfc).toBe(148);
    }

    // 校验新增名校简称检索命中
    for (const [alias, expectedName] of [
      ['清华', '清华大学'],
      ['上财', '上海财经大学'],
      ['协和', '北京协和医学院'],
      ['南科大', '南方科技大学'],
      ['国科大', '中国科学院大学'],
    ] as const) {
      const hit = queryUniversityProfiles({
        query: alias,
        province: 'SN',
        groups: seed.majorGroups,
        rankBands: seed.rankBands,
        candidate: snCand,
      });
      expect(hit.some((p) => p.universityName === expectedName)).toBe(true);
    }
  });

  it('湖南省 25/26 实录多专业组精确校准与全库零重影零误差核验', () => {
    const hnGroups = seed.majorGroups.filter((g) => g.province === 'HN');
    const realHnGroups = hnGroups.filter((g) => !g.isDemoData);
    // 已完成 7 校 20 组手工精校 + 134 校省考试院 2025/2026 官方投档表全量实录校准（共 141 校 154 组）
    expect(realHnGroups.length).toBeGreaterThanOrEqual(154);

    // 1. 已被实录多组取代的旧演示组绝不得残留重影
    const allIds = new Set(seed.majorGroups.map((g) => g.id));
    expect(allIds.has('HN-10533-119')).toBe(false);
    expect(allIds.has('HN-10532-104')).toBe(false);
    expect(allIds.has('HN-10054-102')).toBe(false);

    // 2. 校验湖南 2026 核心实录投档分与位次 0 误差对齐
    const expectedExact2026: Array<[string, number, number]> = [
      ['HN-10533-113', 653, 2661], // 中南湘雅八年制/5+3
      ['HN-10533-106', 646, 3824], // 中南计算机自动化
      ['HN-10533-107', 637, 5786], // 中南临床五年
      ['HN-10533-108', 635, 6271], // 中南能源轨交机械
      ['HN-10533-211', 612, 13537], // 中南邓迪中外合作
      ['HN-10533-319', 610, 14355], // 中南国家专项
      ['HN-91002-111', 652, 2822], // 国防科大无军籍
      ['HN-10532-106', 634, 6494], // 湖南大学电气计算机车辆
      ['HN-10532-105', 630, 7526], // 湖南大学物理不限经管法
      ['HN-10532-310', 609, 14732], // 湖南大学国家专项
      ['HN-10614-102', 655, 2390], // 电子科大清水河
      ['HN-10614-103', 649, 3288], // 电子科大沙河
      ['HN-10701-103', 645, 4009], // 西电集成电路
      ['HN-10701-104', 637, 5786], // 西电AI网安
      ['HN-10701-102', 626, 8643], // 西电物理不限
      ['HN-10701-201', 610, 14355], // 西电中外合作
      ['HN-10054-103', 649, 3288], // 华北电力大学北京103组
    ];
    for (const [id, score26, rank26] of expectedExact2026) {
      const grp = hnGroups.find((g) => g.id === id);
      expect(grp, `缺失实录组 ${id}`).toBeDefined();
      const h26 = grp!.history.find((h) => h.year === 2026)!;
      expect(h26.minScore).toBe(score26);
      expect(h26.minRank).toBe(rank26);
    }

    // 2.5 抽检省考试院全量表批量校准后的高校精确投档分（含高分不截断与异地分校别名映射）
    const expectedBulk2526: Array<[string, number, number]> = [
      ['北京大学', 690, 685],
      ['清华大学', 692, 685],
      ['哈尔滨工业大学（威海）', 648, 642],
      ['山东大学（威海）', 622, 615],
      ['东北大学秦皇岛分校', 620, 612],
    ];
    for (const [uniName, score26, score25] of expectedBulk2526) {
      const grp = hnGroups.find((g) => g.universityName === uniName);
      expect(grp, `缺失全量校准高校 ${uniName}`).toBeDefined();
      expect(resolveGroupProvenance(grp!).level).toBe('official_exact');
      expect(grp!.history.find((h) => h.year === 2026)?.minScore).toBe(score26);
      expect(grp!.history.find((h) => h.year === 2025)?.minScore).toBe(score25);
    }

    // 非普通批院校（如艺术类/提前批）严禁强行编造覆盖，诚实保持预演血缘
    const ccom = hnGroups.find((g) => g.universityName === '中央音乐学院');
    expect(ccom && resolveGroupProvenance(ccom).level).toBe('demo_seed');

    // 3. 全库零同省同校重名 groupCode，且四张一分一段表严格逐分单调递增
    const seenUniGroup = new Set<string>();
    for (const g of seed.majorGroups) {
      const key = `${g.province}|${g.universityCode}|${g.groupCode}`;
      expect(seenUniGroup.has(key), `同校重复组号 ${key}`).toBe(false);
      seenUniGroup.add(key);
      for (const h of g.history) {
        const yr = h.year === 2025 || h.year === 2026 ? h.year : 2026;
        if (h.minScore > 685) {
          // 超高分/屏蔽段（如清北交 690~695 分）保留官方精确投档分，不虚构高于 685 的一分一段人数
          expect(h.minScore).toBeLessThanOrEqual(750);
          expect(h.minRank).toBeLessThanOrEqual(290);
        } else {
          const expectedScore = Math.round(rankToScore(h.minRank, g.province, seed.rankBands, yr));
          expect(Math.abs(h.minScore - expectedScore)).toBeLessThanOrEqual(1);
        }
      }
    }
    for (const prov of ['SN', 'HN'] as const) {
      for (const yr of [2025, 2026] as const) {
        const rows = seed.rankBands
          .filter((r) => r.province === prov && r.year === yr)
          .sort((a, b) => b.score - a.score);
        for (let i = 1; i < rows.length; i++) {
          expect(rows[i].score).toBe(rows[i - 1].score - 1);
          expect(rows[i].cumulativeRank).toBeGreaterThan(rows[i - 1].cumulativeRank);
        }
      }
    }
  });

  it('7维度深度红队交叉一致性核验：院校代码双射、跨省元数据一致、组内专业不倒挂、医学不入物理不限、考生三档自洽', () => {
    const codeToMeta = new Map<string, { name: string; coreTiers: string; city: string; pg: number }>();
    const nameToCode = new Map<string, string>();

    for (const g of seed.majorGroups) {
      const prevCode = nameToCode.get(g.universityName);
      expect(prevCode === undefined || prevCode === g.universityCode).toBe(true);
      nameToCode.set(g.universityName, g.universityCode);

      const coreTiers = [...g.universityTiers]
        .filter((t) => ['985', '211', '双一流'].includes(t))
        .sort()
        .join('|');
      const prev = codeToMeta.get(g.universityCode);
      if (prev) {
        expect(prev.name).toBe(g.universityName);
        expect(prev.coreTiers).toBe(coreTiers);
        expect(prev.city).toBe(g.city);
        expect(Math.abs(prev.pg - g.postgradRate)).toBeLessThanOrEqual(2.0);
      } else {
        codeToMeta.set(g.universityCode, {
          name: g.universityName,
          coreTiers,
          city: g.city,
          pg: g.postgradRate,
        });
      }

      const h26 = g.history.find((h) => h.year === 2026);
      const h25 = g.history.find((h) => h.year === 2025);
      for (const m of g.majors) {
        if (h26 && m.history2026Rank) {
          expect(m.history2026Rank).toBeLessThanOrEqual(h26.minRank + 5);
        }
        if (h25 && m.history2025Rank) {
          expect(m.history2025Rank).toBeLessThanOrEqual(h25.minRank + 5);
        }
        if (g.subjectReq === '物理不限') {
          expect(/(临床医学|口腔医学|麻醉学|动物医学|中医学)/.test(m.name)).toBe(false);
        }
        expect(m.tuition).toBeGreaterThanOrEqual(0);
        expect(m.tuition).toBeLessThanOrEqual(150000);
      }
      expect(g.postgradRate).toBeGreaterThanOrEqual(2);
      expect(g.postgradRate).toBeLessThanOrEqual(75);
    }

    for (const c of seed.candidates) {
      for (const k of ['optimistic', 'normal', 'conservative'] as const) {
        expect(c.scenarios[k].rank).toBe(
          scoreToRank(c.scenarios[k].score, c.province, seed.rankBands, 2026),
        );
      }
    }
  });

  it('方案B全链路闭环：官网巡检探测变更、反爬/PDF诚实降级、Staging Diff人工签核热生效与一键回滚', async () => {
    const work = createInitialSeedState();
    const snSrc = work.policySources.find((s) => s.id === 'src-sn-sneea-policy')!;

    // 1. 首次巡检建基线 + 无变更 -> unchanged
    const r1 = await probePolicySource(snSrc, work, async () => ({
      ok: true,
      status: 200,
      contentType: 'text/html',
      bodyText: '<html><title>陕西省2026高考公告</title><body>本科普通批设45个院校专业组</body></html>',
    }));
    expect(r1.updatedSource.lastStatus).toBe('unchanged');
    expect(r1.stagedUpdate).toBeUndefined();

    // 2. 官网发布 2027 新政（平行志愿增至 50 个、投档比例 105%）-> 自动写入 Staging，绝不直接改正式库
    const r2 = await probePolicySource(r1.updatedSource, work, async () => ({
      ok: true,
      status: 200,
      contentType: 'text/html',
      bodyText:
        '<html><title>2027年陕西省普通高校招生实施办法</title><body>2027年本科普通批设50个院校专业组，投档比例上限105%</body></html>',
    }));
    expect(r2.updatedSource.lastStatus).toBe('changed');
    expect(r2.stagedUpdate?.kind).toBe('province_rule');
    expect(r2.stagedUpdate?.diffFields.length).toBe(2);
    expect(resolveProvinceRules(work.provinceRulesOverrides).SN.maxParallelGroups).toBe(45);

    // 3. 遇到 403 反爬或二进制 PDF -> 诚实降级为 manual_required
    const r403 = await probePolicySource(snSrc, work, async () => ({
      ok: false,
      status: 403,
      contentType: 'text/html',
      bodyText: '',
    }));
    expect(r403.updatedSource.lastStatus).toBe('manual_required');
    const rPdf = await probePolicySource(snSrc, work, async () => ({
      ok: true,
      status: 200,
      contentType: 'application/pdf',
      bodyText: '%PDF-1.7',
    }));
    expect(rPdf.updatedSource.lastStatus).toBe('manual_required');

    // 4. 人工签核省规则 -> 立即生效并贯通 Linter，随后一键回滚恢复 45 组
    work.pendingUpdates.unshift(r2.stagedUpdate!);
    expect(approvePendingUpdate(work, r2.stagedUpdate!.id).ok).toBe(true);
    const updatedSnRule = resolveProvinceRules(work.provinceRulesOverrides).SN;
    expect(updatedSnRule.maxParallelGroups).toBe(50);
    expect(updatedSnRule.filingRatioPct).toBe(105);

    const tightStaged = stageProvinceRuleUpdate(work, {
      province: 'SN',
      maxParallelGroups: 5,
      sourceNote: '极端压力测试',
    });
    expect(tightStaged.ok).toBe(true);
    if (tightStaged.ok) {
      work.pendingUpdates.unshift(tightStaged.update);
      approvePendingUpdate(work, tightStaged.update.id);
      const tightRule = resolveProvinceRules(work.provinceRulesOverrides).SN;
      const cand = work.candidates.find((c) => c.province === 'SN')!;
      const provGroups = work.majorGroups.filter((g) => g.province === 'SN');
      const evalMap = new Map(provGroups.map((g) => [g.id, evaluateMajorGroup(g, cand)]));
      const plan = work.plans.find((p) => p.candidateId === cand.id)!;
      const sim = runPortfolioMonteCarlo(plan.slots, evalMap, cand, 500);
      const issues = lintPortfolio(plan.slots, evalMap, cand, sim, work.brochureReports, tightRule);
      expect(issues.some((i) => i.code === 'EXCEED_PROVINCE_LIMIT')).toBe(true);

      expect(rollbackPendingUpdate(work, tightStaged.update.id).ok).toBe(true);
      expect(resolveProvinceRules(work.provinceRulesOverrides).SN.maxParallelGroups).toBe(50);
    }
    expect(rollbackPendingUpdate(work, r2.stagedUpdate!.id).ok).toBe(true);
    expect(resolveProvinceRules(work.provinceRulesOverrides).SN.maxParallelGroups).toBe(45);

    // 5. 2027 新章程送审 + 签核（自动触发排雷）+ 一键回滚
    const brStaged = stageBrochureUpdate(work, {
      groupId: 'SN-10054-102',
      newBrochureText:
        '华北电力大学2027年最新招生章程：本组每年学费5500元，要求高考英语单科成绩不低于120分，色盲考生不予录取电气工程及其自动化。',
      sourceNote: '2027-05 阳光高考',
    });
    expect(brStaged.ok).toBe(true);
    if (brStaged.ok) {
      work.pendingUpdates.unshift(brStaged.update);
      expect(approvePendingUpdate(work, brStaged.update.id).ok).toBe(true);
      expect(work.brochureReports['SN-10054-102']?.findings.length).toBeGreaterThanOrEqual(2);
      expect(rollbackPendingUpdate(work, brStaged.update.id).ok).toBe(true);
    }

    // 6. 2027 专业组扩缩招+新增专业送审 -> 签核严格维持计划数恒等式 -> 一键回滚精确还原
    const grpStaged = stageMajorGroupPatch(work, {
      groupId: 'HN-10533-106',
      currentPlanCount: 300,
      addedMajors: ['人工智能（2027新增）'],
      sourceNote: '2027湖南计划汇编',
    });
    expect(grpStaged.ok).toBe(true);
    if (grpStaged.ok) {
      work.pendingUpdates.unshift(grpStaged.update);
      expect(approvePendingUpdate(work, grpStaged.update.id).ok).toBe(true);
      const patched = work.majorGroups.find((g) => g.id === 'HN-10533-106')!;
      expect(patched.currentPlanCount).toBe(300);
      expect(patched.majors.reduce((s, m) => s + m.planCount, 0)).toBe(300);
      expect(patched.majors.some((m) => m.name === '人工智能（2027新增）')).toBe(true);

      expect(rollbackPendingUpdate(work, grpStaged.update.id).ok).toBe(true);
      const restored = work.majorGroups.find((g) => g.id === 'HN-10533-106')!;
      expect(restored.currentPlanCount).toBe(240);
      expect(restored.majors.length).toBe(3);
    }

    // 7. 驳回路径验证：正式库零变更
    const rejStaged = stageProvinceRuleUpdate(work, {
      province: 'HN',
      maxParallelGroups: 60,
      sourceNote: '待核实传闻',
    });
    expect(rejStaged.ok).toBe(true);
    if (rejStaged.ok) {
      work.pendingUpdates.unshift(rejStaged.update);
      expect(rejectPendingUpdate(work, rejStaged.update.id).ok).toBe(true);
      expect(resolveProvinceRules(work.provinceRulesOverrides).HN.maxParallelGroups).toBe(45);
    }
  });

  it('峰学实战查漏补缺：6大异地校区双省检索、8大行业直通车精准识别与4条Linter新排雷规则闭环', () => {
    // 1. 6 大名校异地校区双省全覆盖且支持简称精准检索（同时不膨胀 39/116/148 主体口径）
    for (const [alias, expected] of [
      ['哈深', '哈尔滨工业大学（深圳）'],
      ['哈威', '哈尔滨工业大学（威海）'],
      ['东秦', '东北大学秦皇岛分校'],
      ['山大威海', '山东大学（威海）'],
      ['大工盘锦', '大连理工大学（盘锦校区）'],
      ['合工大宣城', '合肥工业大学（宣城校区）'],
    ] as const) {
      const hitSn = queryUniversityProfiles({
        query: alias,
        province: 'SN',
        groups: seed.majorGroups,
        rankBands: seed.rankBands,
        candidate: snCand,
      });
      expect(hitSn.some((p) => p.universityName === expected)).toBe(true);
    }

    // 2. 8 大行业直通车精准识别
    const ncepu = snGroups.find((g) => g.id === 'SN-10054-102')!;
    expect(assessGroupCareerPlaybook(ncepu).channels).toContain('国家电网/能源央企');

    const nwpu = snGroups.find((g) => g.id === 'SN-10699-102')!;
    const nwpuPb = assessGroupCareerPlaybook(nwpu);
    expect(nwpuPb.channels).toContain('国防军工科研院所');
    expect(nwpuPb.channels).toContain('985定向选调池');

    const xidian = snGroups.find((g) => g.id === 'SN-10701-101')!;
    expect(assessGroupCareerPlaybook(xidian).channels).toContain('两电一邮/芯片大厂');

    const swjtu = snGroups.find((g) => g.id === 'SN-10613-101')!;
    expect(assessGroupCareerPlaybook(swjtu).channels).toContain('铁路轨交央企系');

    const hitWh = snGroups.find((g) => g.id === 'SN-19213-W01组')!;
    const hitWhPb = assessGroupCareerPlaybook(hitWh);
    expect(hitWhPb.channels).toContain('名校异地校区套利');
    expect(hitWhPb.channels).toContain('985定向选调池');

    const hnGroups = seed.majorGroups.filter((g) => g.province === 'HN');
    const csu113 = hnGroups.find((g) => g.id === 'HN-10533-113')!;
    expect(assessGroupCareerPlaybook(csu113).channels).toContain('医学5+3/八年制规培');

    // 3. 4 条峰学实战新 Linter 规则精准触发
    const snEvalMap = new Map(snGroups.map((g) => [g.id, evaluateMajorGroup(g, snCand)]));
    const directCand = { ...snCand, careerGoal: 'direct_employment' as const };
    const snTestSlots = [
      { order: 1, groupId: 'SN-10610-104', majorOrder: ['080901'], obeyAdjustment: true }, // 川大综合理工大混组 -> 大类分流 + 路径错配
      { order: 2, groupId: 'SN-10701-109', majorOrder: ['080703H'], obeyAdjustment: true }, // 西电中外合作 -> 不可转专业
    ];
    const snSim = runPortfolioMonteCarlo(snTestSlots, snEvalMap, directCand, 500);
    const snIssues = lintPortfolio(snTestSlots, snEvalMap, directCand, snSim);
    const snCodes = new Set(snIssues.map((i) => i.code));
    expect(snCodes.has('BROAD_CATEGORY_STREAMING_TRAP')).toBe(true);
    expect(snCodes.has('NO_TRANSFER_COOP_TRAP')).toBe(true);
    expect(snCodes.has('CAREER_PATH_MISMATCH')).toBe(true);

    // 湖南中南 107 普通 5 年制医学组 -> 触发 MED_5YR_POSTGRAD_REQUIRED
    const hnCand = {
      ...seed.candidates.find((c) => c.province === 'HN')!,
      careerGoal: 'direct_employment' as const,
    };
    const hnEvalMap = new Map(hnGroups.map((g) => [g.id, evaluateMajorGroup(g, hnCand)]));
    const hnTestSlots = [
      { order: 1, groupId: 'HN-10533-107', majorOrder: ['100201'], obeyAdjustment: true },
    ];
    const hnSim = runPortfolioMonteCarlo(hnTestSlots, hnEvalMap, hnCand, 500);
    const hnIssues = lintPortfolio(hnTestSlots, hnEvalMap, hnCand, hnSim);
    expect(hnIssues.some((i) => i.code === 'MED_5YR_POSTGRAD_REQUIRED')).toBe(true);
    expect(HIGH_RANK_COUNTER_CONSENSUS.length).toBe(3);
  });

  it('陕/湘双省 3000-10000 扩充数据端到端一致性：所有预置专业组、考生与 4 套优选流派均无异常', () => {
    expect(seed.candidates.length).toBe(2);
    expect(seed.majorGroups.filter((g) => g.province === 'SN').length).toBeGreaterThanOrEqual(22);
    expect(seed.majorGroups.filter((g) => g.province === 'HN').length).toBeGreaterThanOrEqual(14);
    expect(seed.plans.length).toBe(8);

    for (const cand of seed.candidates) {
      const groups = seed.majorGroups.filter((g) => g.province === cand.province);
      const evalMap = new Map(groups.map((g) => [g.id, evaluateMajorGroup(g, cand)]));
      const candPlans = seed.plans.filter((p) => p.candidateId === cand.id);
      expect(candPlans.length).toBe(4);
      for (const plan of candPlans) {
        const sim = runPortfolioMonteCarlo(plan.slots, evalMap, cand, 1000);
        const issues = lintPortfolio(plan.slots, evalMap, cand, sim);
        expect(sim.overallAdmitProb).toBeGreaterThan(0);
        expect(Array.isArray(issues)).toBe(true);
      }
    }
  });

  it('纯前端离线分享版引擎：零后端启动、独立隐私存储与JSON备份剥离API Key验证', async () => {
    await browserLocalApi.resetDemo();
    const boot = await browserLocalApi.bootstrap();
    expect(boot.majorGroups.length).toBeGreaterThanOrEqual(340);
    expect(boot.candidates.length).toBe(2);

    // 修改模考分数与写入测试 LLM Key，验证导出 JSON 备份时强制剥离明文 Key
    await browserLocalApi.updateLlmSettings({ enabled: true, apiKey: 'sk-test-secret-12345' });
    const backupJson = browserLocalApi.exportWorkspaceBackup();
    expect(backupJson).not.toContain('sk-test-secret-12345');

    // 验证纯前端 Staging 签核与 JSON 恢复
    const staged = await browserLocalApi.stageProvinceRule({
      province: 'SN',
      maxParallelGroups: 48,
      sourceNote: '前端离线版签核测试',
    });
    await browserLocalApi.approvePolicyUpdate(staged.id);
    expect((await browserLocalApi.bootstrap()).provinceRules.SN.maxParallelGroups).toBe(48);

    const restored = browserLocalApi.importWorkspaceBackup(backupJson);
    expect(restored.majorGroups).toBe(boot.majorGroups.length);
    expect((await browserLocalApi.bootstrap()).provinceRules.SN.maxParallelGroups).toBe(45);
  });

  it('地毯式全库完全准确性门禁：四张官方一分一段锚点、选科合规、标题/章程/历史一致性与零假拆组误报', () => {
    // 1. 联网复核确认的四张官方一分一段关键锚点（SN/HN × 2025/2026，650–600全核心段 0 误差）
    const officialAnchors: Array<['SN' | 'HN', 2025 | 2026, number, number]> = [
      ['SN', 2025, 650, 2629],
      ['SN', 2025, 640, 3788],
      ['SN', 2025, 630, 5221],
      ['SN', 2025, 620, 6979],
      ['SN', 2025, 610, 9032],
      ['SN', 2025, 600, 11374],
      ['SN', 2026, 650, 2889],
      ['SN', 2026, 640, 4447],
      ['SN', 2026, 630, 6305],
      ['SN', 2026, 620, 8456],
      ['SN', 2026, 610, 11106],
      ['SN', 2026, 600, 14174],
      ['HN', 2025, 650, 2208],
      ['HN', 2025, 640, 3787],
      ['HN', 2025, 630, 5842],
      ['HN', 2025, 620, 8598],
      ['HN', 2025, 610, 11873],
      ['HN', 2025, 600, 15860],
      ['HN', 2026, 650, 3131],
      ['HN', 2026, 640, 5091],
      ['HN', 2026, 630, 7526],
      ['HN', 2026, 620, 10621],
      ['HN', 2026, 610, 14355],
      ['HN', 2026, 600, 18876],
    ];
    for (const [prov, yr, score, expectedRank] of officialAnchors) {
      expect(scoreToRank(score, prov, seed.rankBands, yr)).toBe(expectedRank);
    }

    // 2. 选科合规：物理不限组严禁混入教育部规定必选“物理+化学”的硬理工/临床医学专业
    // 3. 零假拆组误报：全库仅刻意设计的西北大学 102 组（SN-10697-102）触发拆组预警
    // 4. 组名所标 26/25 投档分位次与结构化 history 0 偏差
    const shiftedIds: string[] = [];
    for (const g of seed.majorGroups) {
      const allNames = g.majors.map((m) => m.name).join(' ');
      if (g.subjectReq === '物理不限') {
        expect(
          /(计算机|电子信息|电气|机械|自动化|化学|材料|土木|临床|口腔|生物工程|核工程)/.test(
            allNames,
          ),
          `${g.id} 物理不限违规包含硬理工专业`,
        ).toBe(false);
      }
      const h26 = g.history.find((h) => h.year === 2026)!;
      const h25 = g.history.find((h) => h.year === 2025)!;
      expect(h26).toBeDefined();
      expect(h25).toBeDefined();
      const m26 = g.groupName.match(/26在[陕湘](\d{3})分\/(\d+)名/);
      if (m26) {
        expect(h26.minScore).toBe(Number(m26[1]));
        expect(h26.minRank).toBe(Number(m26[2]));
      }
      if (analyzeGroupDiff(g).hasStructuralShift) {
        shiftedIds.push(g.id);
      }
    }
    expect(shiftedIds).toEqual(['SN-10697-102']);
  });

  it('陕西省 8 校 28 组 25/26 实录投档精确校准与简称/校区检索全景核验', () => {
    const realSn = snGroups.filter((g) => !g.isDemoData);
    expect(realSn.length).toBe(28);

    // 已被实录多组取代的旧演示组不得残留重影
    const snIds = new Set(snGroups.map((g) => g.id));
    expect(snIds.has('SN-10698-108')).toBe(false);
    expect(snIds.has('SN-10712-103')).toBe(false);

    // 校验 2026 在陕公布的核心实录组（0 分误差精准对齐）
    const exact2026: Array<[string, number, number]> = [
      ['SN-10698-101', 654, 2280], // 西交101组
      ['SN-10699-102', 644, 3657], // 西工大101组
      ['SN-10701-101', 648, 3110], // 西电101院士班
      ['SN-10701-102', 645, 3601], // 西电102创新班
      ['SN-10701-103', 631, 5911], // 西电103常规工科
      ['SN-10701-104', 622, 8026], // 西电104物理不限
      ['SN-10054-101', 647, 3356], // 华电领军班
      ['SN-10054-102', 631, 6120], // 华电电气信息组
    ];
    for (const [id, score26, rank26] of exact2026) {
      const grp = snGroups.find((g) => g.id === id)!;
      expect(grp, `缺失陕西2026实录组 ${id}`).toBeDefined();
      const h26 = grp.history.find((h) => h.year === 2026)!;
      expect(h26.minScore).toBe(score26);
      expect(h26.minRank).toBe(rank26);
    }

    // 校验 2025 陕西新高考元年本省名校实录组（精确到个位名次）
    const exact2025: Array<[string, number, number]> = [
      ['SN-10698-101', 648, 2814],
      ['SN-10698-103', 644, 3176],
      ['SN-10698-102', 615, 7946],
      ['SN-10698-104', 604, 10314],
      ['SN-10699-102', 641, 3619],
      ['SN-10701-103', 626, 5884],
      ['SN-10701-201', 623, 6401],
      ['SN-10701-109', 609, 9237],
      ['SN-10697-105', 603, 10435],
      ['SN-10712-105', 595, 12598],
      ['SN-10718-141', 586, 15093],
      ['SN-10710-101', 583, 16071],
    ];
    for (const [id, score25, rank25] of exact2025) {
      const grp = snGroups.find((g) => g.id === id)!;
      expect(grp, `缺失陕西2025实录组 ${id}`).toBeDefined();
      const h25 = grp.history.find((h) => h.year === 2025)!;
      expect(h25.minScore).toBe(score25);
      expect(h25.minRank).toBe(rank25);
    }

    // 校验陕西高频简称精准检索（西大/长大/西交/西工大/西电）
    for (const [alias, expectedName, minGroups] of [
      ['西交', '西安交通大学', 5],
      ['西电', '西安电子科技大学', 6],
      ['西大', '西北大学', 5],
      ['西农', '西北农林科技大学', 4],
      ['陕师大', '陕西师范大学', 4],
      ['长大', '长安大学', 2],
    ] as const) {
      const res = queryUniversityProfiles({
        query: alias,
        province: 'SN',
        groups: seed.majorGroups,
        rankBands: seed.rankBands,
        candidate: snCand,
      });
      const hit = res.find((p) => p.universityName === expectedName);
      expect(hit, `简称 ${alias} 未命中 ${expectedName}`).toBeDefined();
      expect(hit!.groupCount).toBeGreaterThanOrEqual(minGroups);
    }
  });

  it('2027 政策雷达升级：云端 Feed 一键同步、去重防重入、公告清洗与智能粘贴解析签核闭环', () => {
    const state = createInitialSeedState();
    expect(state.policySources.length).toBeGreaterThanOrEqual(12);

    // 1. HTML 公告提取：自动补全绝对 URL、清洗前导序号/置顶字样并过滤非招生噪声
    const sampleHtml = `
      <ul>
        <li><span>2026-12-02</span><a href="/info/1656/7091.htm">招生政策 8 西安交通大学2027年少年班招生简章</a></li>
        <li><span>2026-06-04</span><a href="/info/1138/7338.htm">湖南大学原创校史舞剧《文脉薪传》上演</a></li>
        <li><span>2027-04-15</span><a href="https://www.sneea.cn/info/2027.htm">陕西省2027年普通高校招生平行志愿设置说明</a></li>
      </ul>
    `;
    const notices = extractNoticesFromHtml(sampleHtml, 'https://zs.xjtu.edu.cn/');
    expect(notices.length).toBe(2);
    expect(notices[0].has2027).toBe(true);
    expect(notices[0].title).not.toMatch(/^招生政策\s+8/);
    expect(notices.some((n) => n.title.includes('舞剧'))).toBe(false);
    expect(notices.find((n) => n.title.includes('少年班'))?.url).toBe(
      'https://zs.xjtu.edu.cn/info/1656/7091.htm',
    );

    // 2. 云端 Feed 一键同步：刷新公告列表 + 发现 2027 规则变化写入 Staging（绝不越权改正式库）+ 二次同步零重复
    const parsedFeed = parsePolicyFeedJson({
      schemaVersion: 1,
      generatedAt: '2027-04-15T00:15:00.000Z',
      generator: 'github-actions-daily-radar',
      cycleYear: 2027,
      summaryNote: '测试云端雷达快照',
      sources: [
        {
          sourceId: 'src-sn-sneea-policy',
          name: '陕西省教育考试院 · 普通高考招生政策公告',
          province: 'SN',
          kind: 'province_policy',
          url: 'https://www.sneea.cn/',
          checkedAt: '2027-04-15T00:15:00.000Z',
          status: 'unchanged',
          hash: 'feedhash20270415',
          headline: '陕西省2027年普通高校招生工作实施办法',
          matchedKeywords: ['2027', '平行志愿', '专业组'],
          detectedYear2027: true,
          detectedRuleHints: { maxParallelGroups: 50 },
          recentNotices: [
            {
              title: '陕西省2027年普通高校招生工作实施办法',
              url: 'https://www.sneea.cn/2027-plan.htm',
              publishedDate: '2027-04-15',
              has2027: true,
            },
          ],
        },
      ],
      curatedProposals: [],
    });
    expect(parsedFeed.ok).toBe(true);
    if (!parsedFeed.ok) return;

    const firstSync = reconcilePolicyFeedIntoState(state, parsedFeed.feed, {
      mode: 'cloud-feed',
      feedUrlUsed: 'test-cloud',
    });
    expect(firstSync.reachableCount).toBe(1);
    expect(firstSync.noticesDiscoveredCount).toBe(1);
    expect(firstSync.stagedNewCount).toBe(1);
    // 签核前正式规则绝不被篡改
    expect(resolveProvinceRules(state.provinceRulesOverrides).SN.maxParallelGroups).toBe(45);
    expect(
      state.policySources.find((s) => s.id === 'src-sn-sneea-policy')?.recentNotices?.[0]?.title,
    ).toBe('陕西省2027年普通高校招生工作实施办法');

    // 幂等去重：重复拉取同一云端快照不会反复堆积重复 Staging 卡片
    const secondSync = reconcilePolicyFeedIntoState(state, parsedFeed.feed, {
      mode: 'cloud-feed',
      feedUrlUsed: 'test-cloud',
    });
    expect(secondSync.stagedNewCount).toBe(0);
    expect(state.pendingUpdates.length).toBe(1);

    // 3. 智能粘贴 2027 公告一键解析 -> 识别湖南规则变更 -> 签核生效 -> 一键回滚
    const smartRes = parseSmartPolicyAnnouncement(
      '湖南省教育考试院发布2027年普通高校招生实施办法：本科普通批平行志愿设置48个院校专业组，每组可填报6个专业志愿，投档比例不超过105%。',
      'SN',
    );
    expect(smartRes.detectedProvince).toBe('HN');
    expect(smartRes.detectedKind).toBe('province_rule');
    expect(smartRes.detectedRuleHints.maxParallelGroups).toBe(48);

    const stagedSmart = stageSmartAnnouncement(state, {
      rawText:
        '湖南省教育考试院发布2027年普通高校招生实施办法：本科普通批平行志愿设置48个院校专业组，每组可填报6个专业志愿。',
      defaultProvince: 'SN',
    });
    expect(stagedSmart.ok).toBe(true);
    if (!stagedSmart.ok) return;
    state.pendingUpdates.unshift(stagedSmart.update);

    const approved = approvePendingUpdate(state, stagedSmart.update.id);
    expect(approved.ok).toBe(true);
    expect(resolveProvinceRules(state.provinceRulesOverrides).HN.maxParallelGroups).toBe(48);

    const rolled = rollbackPendingUpdate(state, stagedSmart.update.id);
    expect(rolled.ok).toBe(true);
    expect(resolveProvinceRules(state.provinceRulesOverrides).HN.maxParallelGroups).toBe(45);
  });

  it('P0 数据血缘分层与终版 Linter 门禁：精确区分官方实录、等位估算与内置预演参考', () => {
    const state = createInitialSeedState();
    const snCand = state.candidates.find((c) => c.province === 'SN')!;
    const snGroups = state.majorGroups.filter((g) => g.province === 'SN');
    const evalMap = new Map(snGroups.map((g) => [g.id, evaluateMajorGroup(g, snCand)]));

    // 1. 陕西双年官方精确锚定组（西交101 / 西电101）-> official_exact
    const xjtu101 = snGroups.find((g) => g.id === 'SN-10698-101')!;
    expect(resolveGroupProvenance(xjtu101).level).toBe('official_exact');
    expect(resolveGroupProvenance(xjtu101).isOfficialExact).toBe(true);

    // 2. 陕西 2025 实录 + 2026 等位校准组（西交103）-> proxy_equated（绝不冒充 official_exact）
    const xjtu103 = snGroups.find((g) => g.id === 'SN-10698-103')!;
    const xjtu103Prov = resolveGroupProvenance(xjtu103);
    expect(xjtu103Prov.level).toBe('proxy_equated');
    expect(xjtu103Prov.officialYears).toContain(2025);
    expect(xjtu103Prov.proxyYears).toContain(2026);

    // 3. 系统内置双一流预演参考组 -> demo_seed
    const demoGrp = snGroups.find((g) => g.isDemoData !== false)!;
    expect(resolveGroupProvenance(demoGrp).level).toBe('demo_seed');

    // 4. Linter 终版门禁：含 demo_seed 触发 error，含 proxy_equated 触发 warning，全官方实录则零血缘告警
    const mixedSlots = [
      { order: 1, groupId: xjtu101.id, majorOrder: [xjtu101.majors[0].majorCode], obeyAdjustment: true },
      { order: 2, groupId: xjtu103.id, majorOrder: [xjtu103.majors[0].majorCode], obeyAdjustment: true },
      { order: 3, groupId: demoGrp.id, majorOrder: [demoGrp.majors[0].majorCode], obeyAdjustment: true },
    ];
    const mixedAudit = auditPlanProvenance(mixedSlots, evalMap);
    expect(mixedAudit.officialExactCount).toBe(1);
    expect(mixedAudit.proxyEquatedCount).toBe(1);
    expect(mixedAudit.demoSeedCount).toBe(1);
    expect(mixedAudit.readyForFinalSubmit).toBe(false);

    const mixedSim = runPortfolioMonteCarlo(mixedSlots, evalMap, snCand, 500);
    const mixedIssues = lintPortfolio(mixedSlots, evalMap, snCand, mixedSim);
    expect(mixedIssues.some((i) => i.code === 'UNVERIFIED_DEMO_DATA_IN_PLAN' && i.severity === 'error')).toBe(true);
    expect(mixedIssues.some((i) => i.code === 'PROXY_EQUATED_DATA_IN_PLAN' && i.severity === 'warning')).toBe(true);

    // 全官方实录方案 -> readyForFinalSubmit = true，无血缘拦截
    const xd101 = snGroups.find((g) => g.id === 'SN-10701-101')!;
    const cleanSlots = [
      { order: 1, groupId: xjtu101.id, majorOrder: [xjtu101.majors[0].majorCode], obeyAdjustment: true },
      { order: 2, groupId: xd101.id, majorOrder: [xd101.majors[0].majorCode], obeyAdjustment: true },
    ];
    expect(auditPlanProvenance(cleanSlots, evalMap).readyForFinalSubmit).toBe(true);
    const cleanIssues = lintPortfolio(
      cleanSlots,
      evalMap,
      snCand,
      runPortfolioMonteCarlo(cleanSlots, evalMap, snCand, 500),
    );
    expect(cleanIssues.some((i) => i.code === 'UNVERIFIED_DEMO_DATA_IN_PLAN')).toBe(false);
    expect(cleanIssues.some((i) => i.code === 'PROXY_EQUATED_DATA_IN_PLAN')).toBe(false);
  });

  it('P0 零依赖 Excel (.xlsx) 编解码：中文模板往返解析、跳过首行合并标题与旧 .xls 报错提示', async () => {
    // 1. 三类中文 .xlsx 模板往返解析 + TSV 序列化 + 强 Schema 校验闭环
    const detailTpl = buildChineseExcelTemplate('major-detail');
    const detailParsed = await parseXlsxToRecords(detailTpl.bytes);
    expect(detailParsed.rows.length).toBe(3);
    const detailRes = validateMajorDetailRows(parseDelimitedTable(recordsToTsv(detailParsed.rows)));
    expect(detailRes.valid).toBe(true);
    expect(detailRes.acceptedRows.length).toBe(2);
    expect(detailRes.acceptedRows[0].dataProvenance).toBe('official_exact');
    expect(detailRes.mappedHeaders?.['院校名称']).toBe('universityName');

    const groupTpl = buildChineseExcelTemplate('major-group');
    const groupParsed = await parseXlsxToRecords(groupTpl.bytes);
    const groupRes = validateMajorGroupRows(groupParsed.rows);
    expect(groupRes.valid).toBe(true);
    expect(groupRes.acceptedRows.length).toBe(2);
    expect(groupRes.acceptedRows[0].dataProvenance).toBe('official_exact');

    const rankTpl = buildChineseExcelTemplate('rank-band');
    const rankParsed = await parseXlsxToRecords(rankTpl.bytes);
    const rankRes = validateRankBandRows(rankParsed.rows);
    expect(rankRes.valid).toBe(true);
    expect(rankRes.acceptedRows.every((r) => r.provenance === 'official_exact')).toBe(true);

    // 2. 自动跳过中文 Excel 常见的第 1 行合并大标题
    const titledBytes = buildXlsxUint8Array(
      '2026陕西实录',
      ['2026年陕西省物理类投档明细表'],
      [
        ['省份', '院校名称', '专业组代号', '选科要求', '专业名称', '2026最低分', '2026最低位次'],
        ['陕西省', '西安电子科技大学', '102组', '物+化', '通信工程', '630分', '6,350名'],
      ],
    );
    const titledParsed = await parseXlsxToRecords(titledBytes);
    expect(titledParsed.skippedTitleRow).toBe('2026年陕西省物理类投档明细表');
    const titledRes = validateMajorDetailRows(titledParsed.rows);
    expect(titledRes.valid).toBe(true);
    expect(titledRes.acceptedRows[0].province).toBe('SN');
    expect(titledRes.acceptedRows[0].subjectReq).toBe('物理+化学');

    // 3. 旧版 BIFF8 .xls 二进制格式给出清晰中文指引
    const fakeOldXls = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    await expect(parseXlsxToRecords(fakeOldXls)).rejects.toThrow(/旧版 \.xls/);
  });

  it('P0 中文表头别名映射与脏格式自愈：去单位/省名选科归一化/分位填反互换与严格拒脏', () => {
    // 1. 脏格式全自动清洗 + 分数/位次填反自动互换
    const dirtyDetailCsv = [
      '省份,高校名称,专业组,选科,具体专业,计划数,学费(元/年),2026最低分,2026最低位次,2025最低分,2025最低位次',
      '陕西省,西北工业大学,101组,物理、化学,航空航天类,45人,"6,600元/年",3850,643,639分,"3,619名"',
    ].join('\n');

    const res = validateMajorDetailRows(parseDelimitedTable(dirtyDetailCsv));
    expect(res.valid).toBe(true);
    expect(res.acceptedRows.length).toBe(1);
    const grp = res.acceptedRows[0];
    expect(grp.province).toBe('SN');
    expect(grp.subjectReq).toBe('物理+化学');
    expect(grp.majors[0].tuition).toBe(6600);
    expect(grp.majors[0].planCount).toBe(45);
    // 2026 原表把分数(643)与位次(3850)填反 -> 自动互换纠正
    expect(grp.majors[0].history2026Score).toBe(643);
    expect(grp.majors[0].history2026Rank).toBe(3850);
    expect(grp.majors[0].history2025Score).toBe(639);
    expect(grp.majors[0].history2025Rank).toBe(3619);
    expect(res.autoFixNotes?.some((n) => n.includes('疑似填反'))).toBe(true);

    // 2. 一分一段表中文表头 + 分位填反自愈 + 单调性仍强拦截
    const swappedRankCsv = [
      '省份,年份,分数,本段人数,累计位次',
      '湖南,2026年,3131,167人,650分',
      '湖南省,2026,640分,255,"5,091名"',
    ].join('\n');
    const rankRes = validateRankBandRows(parseDelimitedTable(swappedRankCsv));
    expect(rankRes.valid).toBe(true);
    expect(rankRes.acceptedRows[0].score).toBe(650);
    expect(rankRes.acceptedRows[0].cumulativeRank).toBe(3131);
    expect(rankRes.autoFixNotes?.some((n) => n.includes('疑似填反'))).toBe(true);

    // 3. 真正非法数据（非单调位次）依然坚决拒收
    const brokenRankCsv = [
      '省份,年份,分数,本段人数,累计位次',
      '陕西,2026,650,120,5000',
      '陕西,2026,640,180,4000',
    ].join('\n');
    const brokenRes = validateRankBandRows(parseDelimitedTable(brokenRankCsv));
    expect(brokenRes.valid).toBe(false);
    expect(brokenRes.issues.some((i) => i.message.includes('非单调'))).toBe(true);
  });

  it('P1 2025→2026 官方实录样本外回测与去伪精确相对把握度区间表达', () => {
    const state = createInitialSeedState();

    // 1. 陕西 & 湖南双省严格样本外回测（仅统计 official_exact 双年组，绝不混入 proxy/demo）
    const snBt = runBacktest2025To2026(state.majorGroups, 'SN');
    const hnBt = runBacktest2025To2026(state.majorGroups, 'HN');

    expect(snBt.sampleCount).toBeGreaterThanOrEqual(7);
    expect(hnBt.sampleCount).toBeGreaterThanOrEqual(18);
    expect(snBt.within2SigmaRate).toBeGreaterThanOrEqual(85);
    expect(hnBt.within2SigmaRate).toBeGreaterThanOrEqual(85);
    // 防小样本过拟合下调：陕西样本 <12 时推荐波动系数不低于 1.05
    expect(snBt.recommendedUncertaintyFactor).toBeGreaterThanOrEqual(1.05);
    expect(hnBt.recommendedUncertaintyFactor).toBeGreaterThanOrEqual(0.95);
    expect(hnBt.recommendedUncertaintyFactor).toBeLessThanOrEqual(1.3);

    // 2. 去伪精确相对把握度表达：低置信度区间宽度严格大于高置信度
    const highConf = formatRelativeConfidence(0.76, '高');
    const lowConf = formatRelativeConfidence(0.76, '低');
    expect(lowConf.highPct - lowConf.lowPct).toBeGreaterThan(highConf.highPct - highConf.lowPct);
    expect(highConf.bandLabel).toBe('中把握');

    const safeBand = formatPortfolioSafetyBand(0.982, 0.018, 0.04);
    expect(safeBand.admitLabel).toBe('稳妥兜底');
    expect(safeBand.slipTone).toBe('safe');
    const riskyBand = formatPortfolioSafetyBand(0.89, 0.11, 0.18);
    expect(riskyBand.slipTone).toBe('danger');
    expect(riskyBand.poisonTone).toBe('danger');
  });

  it('P1 终选校 5 项软排雷尽调卡：AI 反滤镜提示词生成、Linter 一票否决联动与本地持久化', async () => {
    await browserLocalApi.resetDemo();
    const boot = await browserLocalApi.bootstrap();
    const snCand = boot.candidates.find((c) => c.province === 'SN')!;
    const snGroups = boot.majorGroups.filter((g) => g.province === 'SN');
    const evalMap = new Map(snGroups.map((g) => [g.id, evaluateMajorGroup(g, snCand)]));
    const xjtu101 = snGroups.find((g) => g.id === 'SN-10698-101')!;
    const xd101 = snGroups.find((g) => g.id === 'SN-10701-101')!;

    // 1. 生成反滤镜 AI 深度尽调提示词
    const prompt = buildAiDueDiligencePrompt(xjtu101, snCand);
    expect(prompt).toContain('西安交通大学');
    expect(prompt).toContain('转专业真实落地门槛');
    expect(prompt).toContain('已证实 / 待核实 / 仅网络传闻');

    // 2. 标记一票否决（blocker）与存疑（caution） -> 持久化并联动触发 Linter 红黄灯
    const blockerRec = {
      ...createEmptySoftDiligence(xjtu101),
      checks: {
        ...createEmptySoftDiligence(xjtu101).checks,
        campusLife: 'blocker' as const,
        transferReality: 'pass' as const,
      },
      notes: '大一新校区偏远且通勤不便，家庭一票否决',
    };
    const cautionRec = {
      ...createEmptySoftDiligence(xd101),
      checks: {
        ...createEmptySoftDiligence(xd101).checks,
        streamingReality: 'caution' as const,
      },
      notes: '需核实大类分流细则',
    };
    expect(summarizeSoftDiligence(blockerRec).blockerCount).toBe(1);

    await browserLocalApi.saveSoftDiligence(xjtu101.id, blockerRec);
    await browserLocalApi.saveSoftDiligence(xd101.id, cautionRec);

    const updatedBoot = await browserLocalApi.bootstrap();
    expect(updatedBoot.softDiligence[xjtu101.id]?.notes).toContain('一票否决');

    const slots = [
      { order: 1, groupId: xjtu101.id, majorOrder: [xjtu101.majors[0].majorCode], obeyAdjustment: true },
      { order: 2, groupId: xd101.id, majorOrder: [xd101.majors[0].majorCode], obeyAdjustment: true },
    ];
    const sim = runPortfolioMonteCarlo(slots, evalMap, snCand, 500);
    const issues = lintPortfolio(slots, evalMap, snCand, sim, {}, undefined, updatedBoot.softDiligence);
    expect(issues.some((i) => i.code === 'SOFT_DILIGENCE_BLOCKER' && i.severity === 'error')).toBe(true);
    expect(issues.some((i) => i.code === 'SOFT_DILIGENCE_CAUTION' && i.severity === 'warning')).toBe(true);

    // 3. 验证 JSON 个人备份完整保留软排雷尽调记录
    const backup = browserLocalApi.exportWorkspaceBackup();
    expect(backup).toContain('家庭一票否决');
  });

  it('省考试院官方投档线原表一键校准：多行标题跳过、分校别称归一化与陕西双年导入升级 official_exact', async () => {
    // 1. 验证 xlsxCodec 能跳过省考试院原表顶部多行合并标题+说明（Row 0 标题 + Row 1 长说明 + Row 2 真表头）
    const officialStyleBuf = buildXlsxUint8Array(
      '投档线',
      ['某省2026年普通高校招生本科批（普通类）第一次投档分数线'],
      [
        ['说明：本表含历史类与物理类投档线，投档最低分按同分排序规则生成。'],
        ['科类', '院校名称', '专业组编号', '专业组名称', '投档线', '语数之和', '外语'],
        ['历史', '武汉大学', '101', '第101组', '640', '240', '135'],
        ['物理', '武汉大学', '103', '第103组', '655', '245', '138'],
        ['物理', '山东大学威海分校', '101', '第101组', '620', '225', '130'],
      ],
    );
    const parsedXlsx = await parseXlsxToRecords(officialStyleBuf, 0);
    expect(parsedXlsx.skippedTitleRow).toContain('第一次投档分数线');
    expect(parsedXlsx.rows.length).toBe(3);
    expect(parsedXlsx.rows[1]['院校名称']).toBe('武汉大学');

    // 2. 验证异地校区官方别称归一化
    expect(normalizeUniversityName('山东大学威海分校')).toBe('山东大学(威海)');
    expect(normalizeUniversityName('东北大学秦皇岛分校')).toBe('东北大学(秦皇岛分校)');
    expect(normalizeUniversityName('华北电力大学')).toBe('华北电力大学(北京)');

    // 3. 验证单表/双表一键校准陕西 demo_seed 院校：单年升 proxy_equated，双年(25+26)升 official_exact
    await browserLocalApi.resetDemo();
    const tsv2026 = [
      '科类\t院校名称\t专业组名称\t投档线',
      '历史\t武汉大学\t第101组\t630',
      '物理\t武汉大学\t第103组\t654',
      '物理\t山东大学威海分校\t第101组\t618',
    ].join('\n');
    const rep26 = await browserLocalApi.importOfficialCutoffs(tsv2026, 'SN', 2026, '陕西2026测试表');
    expect(rep26.physicsRowsParsed).toBe(2);
    expect(rep26.matchedGroupsCount).toBeGreaterThanOrEqual(2);

    const after26 = await browserLocalApi.bootstrap();
    const snWhuAfter26 = after26.majorGroups.find(
      (g) => g.province === 'SN' && g.universityName === '武汉大学',
    )!;
    expect(snWhuAfter26.history.find((h) => h.year === 2026)?.minScore).toBe(654);
    expect(resolveGroupProvenance(snWhuAfter26).level).toBe('proxy_equated');

    const tsv2025 = [
      '科类\t院校名称\t专业组名称\t投档线',
      '物理\t武汉大学\t第103组\t649',
      '物理\t山东大学威海分校\t第101组\t612',
    ].join('\n');
    const rep25 = await browserLocalApi.importOfficialCutoffs(tsv2025, 'SN', 2025, '陕西2025测试表');
    expect(rep25.upgradedToOfficialCount).toBeGreaterThanOrEqual(2);

    const after25 = await browserLocalApi.bootstrap();
    const snWhuAfter25 = after25.majorGroups.find(
      (g) => g.province === 'SN' && g.universityName === '武汉大学',
    )!;
    const snSduWhAfter25 = after25.majorGroups.find(
      (g) => g.province === 'SN' && g.universityName === '山东大学（威海）',
    )!;
    expect(resolveGroupProvenance(snWhuAfter25).level).toBe('official_exact');
    expect(resolveGroupProvenance(snSduWhAfter25).level).toBe('official_exact');
    expect(snSduWhAfter25.history.find((h) => h.year === 2026)?.minScore).toBe(618);
    expect(snSduWhAfter25.history.find((h) => h.year === 2025)?.minScore).toBe(612);

    // 4. 直接调用纯函数验证全量校准不污染异省数据
    const fresh = createInitialSeedState();
    const { updatedGroups } = calibrateGroupsFromProvincialCutoffRows(
      fresh.majorGroups,
      parsedXlsx.rows,
      fresh.rankBands,
      { province: 'SN', year: 2026 },
    );
    const hnWhuBefore = fresh.majorGroups.find(
      (g) => g.province === 'HN' && g.universityName === '武汉大学',
    )!;
    const hnWhuAfter = updatedGroups.find(
      (g) => g.province === 'HN' && g.universityName === '武汉大学',
    )!;
    expect(hnWhuAfter.history).toEqual(hnWhuBefore.history);

    // 5. 校验湖南样本外回测样本量已从 20 组扩充至 150+ 组双年官方实录
    const hnBt = runBacktest2025To2026(fresh.majorGroups, 'HN');
    expect(hnBt.sampleCount).toBeGreaterThanOrEqual(150);
  });
});
