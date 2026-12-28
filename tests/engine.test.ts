import { describe, expect, it } from 'vitest';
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
import { lintPortfolio } from '../shared/portfolioLinter';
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
import { BATCH_LOCK_CHAIN, filterTimeline } from '../shared/timeline2027';
import {
  listUniversitiesInProvince,
  queryUniversityProfiles,
} from '../shared/universityLookup';
import {
  runDeterministicBrochureAudit,
  verifyQuoteInSource,
} from '../server/brochureDueDiligence';
import { parseDelimitedTable } from '../server/csvImporter';
import { ALL_147_DOUBLE_FIRST_CLASS } from '../server/seedDoubleFirstClassCatalog';
import { createInitialSeedState } from '../server/seedData';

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

  it('2027年1-6月作战时间轴：覆盖全部6个月份与强基/综评/提前批/普通批关键锁档链路', () => {
    const snItems = filterTimeline('SN', '全部');
    const hnItems = filterTimeline('HN', '全部');
    const months = new Set(snItems.map((m) => m.month));
    expect(months.size).toBe(6);
    expect(hnItems.length).toBeGreaterThanOrEqual(12);
    expect(BATCH_LOCK_CHAIN.length).toBe(3);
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
    expect(realHnGroups.length).toBe(20);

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

    // 3. 全库零同省同校重名 groupCode，且四张一分一段表严格逐分单调递增
    const seenUniGroup = new Set<string>();
    for (const g of seed.majorGroups) {
      const key = `${g.province}|${g.universityCode}|${g.groupCode}`;
      expect(seenUniGroup.has(key), `同校重复组号 ${key}`).toBe(false);
      seenUniGroup.add(key);
      for (const h of g.history) {
        const yr = h.year === 2025 || h.year === 2026 ? h.year : 2026;
        const expectedScore = Math.round(rankToScore(h.minRank, g.province, seed.rankBands, yr));
        expect(Math.abs(h.minScore - expectedScore)).toBeLessThanOrEqual(1);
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
});
