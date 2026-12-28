import { analyzeGroupDiff } from './groupDiff';
import { checkSubjectEligibility, PROVINCE_RULES } from './provinceRules';
import type {
  CandidateProfile,
  GroupEvaluation,
  MajorGroup,
  MajorItem,
  StrategyTag,
} from './types';

function normalCdf(z: number): number {
  // Abramowitz & Stegun approximation (error < 7.5e-8)
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf =
    1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-x * x);
  return 0.5 * (1 + sign * erf);
}

function matchesKeywordList(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase();
  return keywords.some((kw) => {
    const clean = kw.trim().toLowerCase();
    return clean.length > 0 && lower.includes(clean);
  });
}

function computePrestigeScore(tiers: string[], disciplineGrade: string): number {
  let score = 50;
  if (tiers.includes('C9') || tiers.includes('985')) score = 95;
  else if (tiers.includes('985异地校区')) score = 92;
  else if (tiers.includes('211')) score = 82;
  else if (tiers.includes('211异地校区')) score = 80;
  else if (tiers.includes('双一流')) score = 74;
  else if (tiers.includes('行业特色') || tiers.includes('省属重点')) score = 64;

  if (disciplineGrade.startsWith('A+')) score = Math.min(100, score + 5);
  else if (disciplineGrade.startsWith('A')) score = Math.min(100, score + 3);
  else if (disciplineGrade.startsWith('B+')) score = Math.min(100, score + 1);
  return score;
}

function computeCityScore(
  city: string,
  cityTier: MajorGroup['cityTier'],
  preferredCities: string[],
): number {
  let base = 60;
  if (cityTier === '一线') base = 95;
  else if (cityTier === '新一线') base = 84;
  else if (cityTier === '省会/二线') base = 74;

  if (preferredCities.some((c) => c.trim() && city.includes(c.trim()))) {
    base = Math.min(100, base + 12);
  }
  return base;
}

function computeProjectedRankAndStd(
  group: MajorGroup,
  confidence: '高' | '中' | '低',
  planChangePct: number,
): { projectedMinRank: number; rankStdDev: number } {
  const rule = PROVINCE_RULES[group.province];
  const comparable = [...group.history]
    .filter((h) => h.year >= rule.comparableStartYear)
    .sort((a, b) => b.year - a.year);

  let baseRank: number;
  if (comparable.length >= 2) {
    // 最近年份权重 0.65，前年权重 0.35
    baseRank = comparable[0].minRank * 0.65 + comparable[1].minRank * 0.35;
    if (comparable.length >= 3) {
      baseRank =
        comparable[0].minRank * 0.55 +
        comparable[1].minRank * 0.3 +
        comparable[2].minRank * 0.15;
    }
  } else if (comparable.length === 1) {
    baseRank = group.oldGaokaoRefRank
      ? comparable[0].minRank * 0.75 + group.oldGaokaoRefRank * 0.25
      : comparable[0].minRank;
  } else {
    baseRank = group.oldGaokaoRefRank ?? 30000;
  }

  // 招生计划扩招 -> 最低位次数值略微下移（更容易进）；缩招 -> 位次收紧（数值变小）
  const planEffect = Math.max(-0.12, Math.min(0.12, (planChangePct / 100) * 0.22));
  const projectedMinRank = Math.max(10, Math.round(baseRank * (1 + planEffect)));

  // 样本波动标准差：结合历史振幅、省份浅样本系数与置信度自动放宽，杜绝伪精确
  let empiricalPct = 0.07;
  if (comparable.length >= 2) {
    const diffs = comparable.map((h) => Math.abs(h.minRank - baseRank) / Math.max(1, baseRank));
    empiricalPct = Math.max(0.06, Math.min(0.22, Math.max(...diffs) * 0.85));
  } else {
    empiricalPct = 0.14;
  }

  const confidenceMultiplier = confidence === '高' ? 1.0 : confidence === '中' ? 1.25 : 1.65;
  const rankStdDev = Math.max(
    180,
    Math.round(projectedMinRank * empiricalPct * rule.baseUncertaintyFactor * confidenceMultiplier),
  );

  return { projectedMinRank, rankStdDev };
}

export function classifyStrategyTag(prob: number): StrategyTag {
  if (prob < 0.42) return '冲';
  if (prob < 0.78) return '稳';
  if (prob < 0.94) return '保';
  return '兜底';
}

export function evaluateMajorGroup(
  group: MajorGroup,
  candidate: CandidateProfile,
): GroupEvaluation {
  const activeRank = candidate.scenarios[candidate.activeScenario].rank;
  const diffReport = analyzeGroupDiff(group);

  const eligibleBySubjects = checkSubjectEligibility(candidate.subjects, group.subjectReq);
  const blockedByCity = candidate.blacklistCities.some(
    (c) => c.trim() && (group.city.includes(c.trim()) || group.provinceLocation.includes(c.trim())),
  );
  const blockedByBatch =
    candidate.batchFilter.length > 0 && !candidate.batchFilter.includes(group.batchType);

  const minTuition = Math.min(...group.majors.map((m) => m.tuition));
  const blockedByTuition = candidate.maxTuition > 0 && minTuition > candidate.maxTuition;

  const totalPlan = Math.max(
    1,
    group.majors.reduce((sum, m) => sum + Math.max(1, m.planCount), 0),
  );

  let blacklistPlan = 0;
  let preferredPlan = 0;
  let weightedEmployment = 0;
  let weightedPostgradFriendly = 0;

  const blacklistedMajorsInGroup: string[] = [];
  const preferredMajorsInGroup: string[] = [];
  const medicalConflicts: string[] = [];
  const singleSubjectConflicts: string[] = [];

  for (const major of group.majors) {
    const plan = Math.max(1, major.planCount);
    const searchable = `${major.name} ${major.category} ${major.tags.join(' ')}`;

    const isBlack = matchesKeywordList(searchable, candidate.blacklistMajors);
    const isPref = matchesKeywordList(searchable, candidate.preferredMajors);

    if (isBlack) {
      blacklistPlan += plan;
      blacklistedMajorsInGroup.push(major.name);
    }
    if (isPref) {
      preferredPlan += plan;
      preferredMajorsInGroup.push(major.name);
    }

    weightedEmployment += major.employmentScore * plan;
    weightedPostgradFriendly += major.postgradFriendly * plan;

    if (major.medicalRestrictions && candidate.medicalFlags.length > 0) {
      for (const restriction of major.medicalRestrictions) {
        if (
          candidate.medicalFlags.some(
            (flag) => flag.trim() && restriction.includes(flag.trim()),
          )
        ) {
          medicalConflicts.push(`${major.name}（限：${restriction}）`);
        }
      }
    }

    if (major.singleSubjectMin) {
      const { subject, minScore } = major.singleSubjectMin;
      const userScore = candidate.singleSubjectScores[subject];
      if (typeof userScore === 'number' && userScore < minScore) {
        singleSubjectConflicts.push(
          `${major.name}（要求${subject}≥${minScore}，当前${userScore}）`,
        );
      }
    }
  }

  const poisonPillPct = Math.round((blacklistPlan / totalPlan) * 100);
  const purityPct = Math.max(0, 100 - poisonPillPct);
  const preferredMajorRatioPct = Math.round((preferredPlan / totalPlan) * 100);

  const { projectedMinRank, rankStdDev } = computeProjectedRankAndStd(
    group,
    diffReport.confidence,
    diffReport.planChangePct,
  );

  // 考生位次数值越小越强：录取条件为 candidateRank <= realizedCutoffRank
  // z = (projectedMinRank - candidateRank) / rankStdDev
  const z = (projectedMinRank - activeRank) / Math.max(1, rankStdDev);
  const standaloneAdmitProb = Math.max(0.01, Math.min(0.995, normalCdf(z)));
  const strategyTag = classifyStrategyTag(standaloneAdmitProb);

  const prestigeScore = computePrestigeScore(group.universityTiers, group.disciplineGrade);
  const majorEmploymentScore = Math.min(
    100,
    Math.round(weightedEmployment / totalPlan + (preferredMajorRatioPct > 0 ? 8 : 0)),
  );
  const postgradScore = Math.min(
    100,
    Math.round(Math.min(100, group.postgradRate * 2.2) * 0.65 + (weightedPostgradFriendly / totalPlan) * 0.35),
  );
  const cityScore = computeCityScore(group.city, group.cityTier, candidate.preferredCities);
  const purityScore = purityPct;

  const w = candidate.weights;
  const totalWeight = Math.max(
    1,
    w.prestige + w.majorEmployment + w.postgrad + w.city + w.purity,
  );
  let compositeScore =
    (prestigeScore * w.prestige +
      majorEmploymentScore * w.majorEmployment +
      postgradScore * w.postgrad +
      cityScore * w.city +
      purityScore * w.purity) /
    totalWeight;

  // 存在体检或单科硬冲突时降权警示
  if (medicalConflicts.length > 0) compositeScore -= 12;
  if (singleSubjectConflicts.length > 0) compositeScore -= 10;

  return {
    group,
    eligibleBySubjects,
    blockedByCity,
    blockedByTuition,
    blockedByBatch,
    purityPct,
    poisonPillPct,
    preferredMajorRatioPct,
    blacklistedMajorsInGroup,
    preferredMajorsInGroup,
    medicalConflicts,
    singleSubjectConflicts,
    projectedMinRank,
    rankStdDev,
    standaloneAdmitProb,
    strategyTag,
    compositeScore: Math.max(0, Math.round(compositeScore * 10) / 10),
    scoreBreakdown: {
      prestige: prestigeScore,
      majorEmployment: majorEmploymentScore,
      postgrad: postgradScore,
      city: cityScore,
      purity: purityScore,
    },
    diffReport,
  };
}

/**
 * 自动生成 3 套差异化推荐志愿组合（名校优先 / 专业优先 / 均衡策略），严格按冲-稳-保-兜底梯度编排
 */
export function generateRecommendedSlots(
  evaluations: GroupEvaluation[],
  preset: '名校优先' | '专业优先' | '均衡策略',
  maxSlots = 18,
): { groupId: string; majorOrder: string[]; obeyAdjustment: boolean }[] {
  const usable = evaluations.filter(
    (e) =>
      e.eligibleBySubjects &&
      !e.blockedByCity &&
      !e.blockedByTuition &&
      !e.blockedByBatch &&
      e.standaloneAdmitProb >= 0.08,
  );

  const scoreForPreset = (e: GroupEvaluation): number => {
    if (preset === '名校优先') {
      return e.scoreBreakdown.prestige * 0.55 + e.scoreBreakdown.postgrad * 0.25 + e.purityPct * 0.2;
    }
    if (preset === '专业优先') {
      return (
        e.scoreBreakdown.majorEmployment * 0.45 +
        e.purityPct * 0.35 +
        e.preferredMajorRatioPct * 0.2 -
        e.poisonPillPct * 0.4
      );
    }
    return e.compositeScore;
  };

  const buckets: Record<StrategyTag, GroupEvaluation[]> = {
    冲: [],
    稳: [],
    保: [],
    兜底: [],
  };

  for (const ev of usable) {
    if (preset === '专业优先' && ev.poisonPillPct >= 45) continue;
    buckets[ev.strategyTag].push(ev);
  }

  (Object.keys(buckets) as StrategyTag[]).forEach((tag) => {
    buckets[tag].sort((a, b) => scoreForPreset(b) - scoreForPreset(a));
  });

  const targetCounts: Record<StrategyTag, number> = {
    冲: Math.max(2, Math.round(maxSlots * 0.25)),
    稳: Math.max(3, Math.round(maxSlots * 0.38)),
    保: Math.max(2, Math.round(maxSlots * 0.22)),
    兜底: Math.max(2, Math.round(maxSlots * 0.15)),
  };

  const picked: GroupEvaluation[] = [
    ...buckets['冲'].slice(0, targetCounts['冲']),
    ...buckets['稳'].slice(0, targetCounts['稳']),
    ...buckets['保'].slice(0, targetCounts['保']),
    ...buckets['兜底'].slice(0, targetCounts['兜底']),
  ];

  // 按预测位次从高（数值小）到低（数值大）严格排序，避免平行志愿倒挂
  picked.sort((a, b) => a.projectedMinRank - b.projectedMinRank);

  return picked.slice(0, maxSlots).map((ev) => {
    const sortedMajors: MajorItem[] = [...ev.group.majors].sort((a, b) => {
      const aBlack = ev.blacklistedMajorsInGroup.includes(a.name) ? 1 : 0;
      const bBlack = ev.blacklistedMajorsInGroup.includes(b.name) ? 1 : 0;
      if (aBlack !== bBlack) return aBlack - bBlack;
      const aPref = ev.preferredMajorsInGroup.includes(a.name) ? 1 : 0;
      const bPref = ev.preferredMajorsInGroup.includes(b.name) ? 1 : 0;
      if (aPref !== bPref) return bPref - aPref;
      return b.employmentScore - a.employmentScore;
    });

    return {
      groupId: ev.group.id,
      majorOrder: sortedMajors.slice(0, 6).map((m) => m.majorCode),
      // 只有 100% 纯净或非纯高危毒丸时默认勾选服从调剂；若毒丸极高但处于冲刺档，保留提示由人工决策
      obeyAdjustment: ev.poisonPillPct < 60,
    };
  });
}
