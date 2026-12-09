import type {
  CandidateProfile,
  GroupEvaluation,
  MonteCarloResult,
  PortfolioSlot,
  SlotSimulationOutcome,
} from './types';

/** 确定性伪随机数生成器（Mulberry32），保证同样输入产生完全可复现的模拟结果 */
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleStandardNormal(rng: () => number): number {
  const u1 = Math.max(1e-9, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * 量化组合模拟器：模拟平行志愿“分数优先、遵循志愿、一轮投档”的序贯执行过程。
 * - 显式建模：各专业组位次扰动包含共同宏观市场因子（rho=0.35，如某年整体理工科走热）+ 个别专业组独立扰动
 * - 输出：每志愿有效录中率、全表滑档率、因不服从调剂/体检冲突退档滑档率、被调剂到黑名单专业的条件风险（CVaR近似）
 */
export function runPortfolioMonteCarlo(
  slots: PortfolioSlot[],
  evaluationMap: Map<string, GroupEvaluation>,
  candidate: CandidateProfile,
  iterations = 4000,
): MonteCarloResult {
  const candidateRank = candidate.scenarios[candidate.activeScenario].rank;
  const orderedSlots = [...slots].sort((a, b) => a.order - b.order);

  const validSlots = orderedSlots
    .map((slot) => ({ slot, ev: evaluationMap.get(slot.groupId) }))
    .filter((item): item is { slot: PortfolioSlot; ev: GroupEvaluation } => Boolean(item.ev));

  if (validSlots.length === 0) {
    return {
      iterations,
      candidateRank,
      overallAdmitProb: 0,
      slipOutProb: 1,
      rejectSlipProb: 0,
      overallPoisonRisk: 0,
      expectedTierSummary: { rushProb: 0, stableProb: 0, safeProb: 0, floorProb: 0 },
      slotOutcomes: [],
    };
  }

  const rng = createSeededRng(20270607 + candidateRank * 31 + validSlots.length * 17);
  const macroWeight = 0.35;
  const idioWeight = Math.sqrt(1 - macroWeight * macroWeight);

  const admitHits = new Array<number>(validSlots.length).fill(0);
  const standaloneHits = new Array<number>(validSlots.length).fill(0);
  const poisonHits = new Array<number>(validSlots.length).fill(0);
  const rejectHits = new Array<number>(validSlots.length).fill(0);

  let totalAdmitted = 0;
  let totalRejectSlip = 0;
  let totalPoison = 0;

  let rushHits = 0;
  let stableHits = 0;
  let safeHits = 0;
  let floorHits = 0;

  for (let iter = 0; iter < iterations; iter++) {
    const macroShock = sampleStandardNormal(rng);
    let dispatched = false;

    for (let i = 0; i < validSlots.length; i++) {
      const { slot, ev } = validSlots[i];
      const shock = macroWeight * macroShock + idioWeight * sampleStandardNormal(rng);
      const realizedCutoff = Math.max(1, ev.projectedMinRank + shock * ev.rankStdDev);

      const meetsLine = ev.eligibleBySubjects && candidateRank <= realizedCutoff;
      if (meetsLine) {
        standaloneHits[i]++;
      }

      if (!dispatched && meetsLine) {
        dispatched = true;

        // 评估投档进组后的“组内竞争位置”：越靠近压线（margin 越小），越容易落入专业调剂区
        const marginRatio = Math.max(
          0,
          (realizedCutoff - candidateRank) / Math.max(1, ev.rankStdDev),
        );
        const totalMajorsInGroup = ev.group.majors.length;
        const filledMajors = Math.min(6, slot.majorOrder.length);
        const uncoveredGroupRatio =
          totalMajorsInGroup > 0
            ? Math.max(0, (totalMajorsInGroup - filledMajors) / totalMajorsInGroup)
            : 0;

        // 踩线进组时被挤出前志愿进入调剂的概率估算
        const needsAdjustmentProb = Math.min(
          0.85,
          Math.max(0.03, Math.exp(-marginRatio * 1.35) * (0.45 + uncoveredGroupRatio * 0.55)),
        );

        const hasHardMedicalOrSingleIssue =
          ev.medicalConflicts.length >= ev.group.majors.length ||
          ev.singleSubjectConflicts.length >= ev.group.majors.length;

        const uAdj = rng();
        const triggersAdjustment = uAdj < needsAdjustmentProb;

        if (hasHardMedicalOrSingleIssue || (triggersAdjustment && !slot.obeyAdjustment)) {
          // 平行志愿一轮投档：退档即本轮直接滑档！
          rejectHits[i]++;
          totalRejectSlip++;
          break;
        }

        // 成功录取
        admitHits[i]++;
        totalAdmitted++;

        if (ev.strategyTag === '冲') rushHits++;
        else if (ev.strategyTag === '稳') stableHits++;
        else if (ev.strategyTag === '保') safeHits++;
        else floorHits++;

        // 如果触发调剂或专业组本身黑名单占比高，检查是否落入黑名单专业
        if (ev.poisonPillPct > 0) {
          const poisonTriggerProb = triggersAdjustment
            ? Math.min(0.95, (ev.poisonPillPct / 100) * 1.45)
            : Math.max(0, (ev.poisonPillPct / 100) * Math.exp(-marginRatio * 1.8) * 0.6);
          if (rng() < poisonTriggerProb) {
            poisonHits[i]++;
            totalPoison++;
          }
        }
        break;
      }
    }
  }

  const slotOutcomes: SlotSimulationOutcome[] = validSlots.map(({ slot, ev }, i) => {
    const dispatchedCount = admitHits[i] + rejectHits[i];
    return {
      order: slot.order,
      groupId: ev.group.id,
      universityName: ev.group.universityName,
      groupCode: ev.group.groupCode,
      strategyTag: ev.strategyTag,
      effectiveAdmitProb: admitHits[i] / iterations,
      standaloneProb: standaloneHits[i] / iterations,
      poisonAdjustmentRisk: dispatchedCount > 0 ? poisonHits[i] / dispatchedCount : 0,
      rejectionRisk: dispatchedCount > 0 ? rejectHits[i] / dispatchedCount : 0,
      confidence: ev.diffReport.confidence,
    };
  });

  return {
    iterations,
    candidateRank,
    overallAdmitProb: totalAdmitted / iterations,
    slipOutProb: 1 - totalAdmitted / iterations,
    rejectSlipProb: totalRejectSlip / iterations,
    overallPoisonRisk: totalPoison / iterations,
    expectedTierSummary: {
      rushProb: rushHits / iterations,
      stableProb: stableHits / iterations,
      safeProb: safeHits / iterations,
      floorProb: floorHits / iterations,
    },
    slotOutcomes,
  };
}
