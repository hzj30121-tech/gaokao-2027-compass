import { describe, expect, it } from 'vitest';
import { validateMajorGroupRows, validateRankBandRows } from '../shared/dataValidator';
import { analyzeGroupDiff } from '../shared/groupDiff';
import { runPortfolioMonteCarlo } from '../shared/monteCarlo';
import { lintPortfolio } from '../shared/portfolioLinter';
import { evaluateMajorGroup } from '../shared/purityAndFilter';
import { rankToScore, scoreToRank } from '../shared/rankConverter';
import {
  runDeterministicBrochureAudit,
  verifyQuoteInSource,
} from '../server/brochureDueDiligence';
import { parseDelimitedTable } from '../server/csvImporter';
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

  it('陕/湘双省全量演示数据端到端一致性：所有预置专业组、考生与 3 套初始方案均无异常', () => {
    expect(seed.candidates.length).toBe(2);
    expect(seed.majorGroups.filter((g) => g.province === 'SN').length).toBeGreaterThanOrEqual(14);
    expect(seed.majorGroups.filter((g) => g.province === 'HN').length).toBeGreaterThanOrEqual(8);
    expect(seed.plans.length).toBe(6);

    for (const cand of seed.candidates) {
      const groups = seed.majorGroups.filter((g) => g.province === cand.province);
      const evalMap = new Map(groups.map((g) => [g.id, evaluateMajorGroup(g, cand)]));
      const candPlans = seed.plans.filter((p) => p.candidateId === cand.id);
      expect(candPlans.length).toBe(3);
      for (const plan of candPlans) {
        const sim = runPortfolioMonteCarlo(plan.slots, evalMap, cand, 1000);
        const issues = lintPortfolio(plan.slots, evalMap, cand, sim);
        expect(sim.overallAdmitProb).toBeGreaterThan(0);
        expect(Array.isArray(issues)).toBe(true);
      }
    }
  });
});
