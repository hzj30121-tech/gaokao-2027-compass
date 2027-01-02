import { resolveGroupProvenance } from './dataProvenance';
import { PROVINCE_RULES } from './provinceRules';
import { evaluateMajorGroup } from './purityAndFilter';
import type {
  CandidateProfile,
  ConfidenceLevel,
  MajorGroup,
  ProvinceCode,
} from './types';

export interface RelativeConfidenceDisplay {
  bandLabel: '极高把握' | '高把握' | '中把握' | '搏冲区间' | '低把握(极冲)';
  rangeText: string;
  lowPct: number;
  highPct: number;
  rawPctText: string;
  badgeClass: string;
}

/**
 * 概率去“伪精确”表达器（借鉴 zhejiangzhiyuan D3 原则）：
 * 对外优先呈现「相对把握度档位 + 风险区间」，避免精确小数点制造虚假确定性。
 */
export function formatRelativeConfidence(
  prob: number,
  confidence: ConfidenceLevel = '中',
): RelativeConfidenceDisplay {
  const clamped = Math.max(0.01, Math.min(0.995, prob));
  const pct = clamped * 100;
  const halfWidth = confidence === '高' ? 5 : confidence === '中' ? 8 : 13;

  const round5 = (n: number) => Math.max(1, Math.min(99, Math.round(n / 5) * 5));
  let lowPct = round5(pct - halfWidth);
  let highPct = round5(pct + halfWidth);
  if (lowPct >= highPct) {
    lowPct = Math.max(1, Math.floor(pct - 3));
    highPct = Math.min(99, Math.ceil(pct + 3));
  }

  let rangeText = `${lowPct}%–${highPct}%`;
  if (pct >= 95 && confidence !== '低') {
    rangeText = '≥95%';
  } else if (pct <= 5) {
    rangeText = '≤10%';
  }

  let bandLabel: RelativeConfidenceDisplay['bandLabel'];
  let badgeClass: string;
  if (pct >= 92) {
    bandLabel = '极高把握';
    badgeClass = 'bg-emerald-50 text-emerald-800 border-emerald-200';
  } else if (pct >= 78) {
    bandLabel = '高把握';
    badgeClass = 'bg-teal-50 text-teal-800 border-teal-200';
  } else if (pct >= 55) {
    bandLabel = '中把握';
    badgeClass = 'bg-indigo-50 text-indigo-800 border-indigo-200';
  } else if (pct >= 30) {
    bandLabel = '搏冲区间';
    badgeClass = 'bg-amber-50 text-amber-800 border-amber-200';
  } else {
    bandLabel = '低把握(极冲)';
    badgeClass = 'bg-rose-50 text-rose-800 border-rose-200';
  }

  return {
    bandLabel,
    rangeText,
    lowPct,
    highPct,
    rawPctText: `${pct.toFixed(1)}%`,
    badgeClass,
  };
}

export interface PortfolioSafetyBand {
  admitLabel: string;
  admitRangeText: string;
  slipLabel: string;
  slipRangeText: string;
  slipTone: 'safe' | 'warn' | 'danger';
  poisonLabel: string;
  poisonTone: 'safe' | 'warn' | 'danger';
}

export function formatPortfolioSafetyBand(
  overallAdmitProb: number,
  slipOutProb: number,
  overallPoisonRisk: number,
): PortfolioSafetyBand {
  const admitPct = overallAdmitProb * 100;
  const slipPct = slipOutProb * 100;
  const poisonPct = overallPoisonRisk * 100;

  let admitLabel = '高把握录取';
  let admitRangeText = '90%–96%';
  if (admitPct >= 97) {
    admitLabel = '稳妥兜底';
    admitRangeText = '≥97%';
  } else if (admitPct >= 94) {
    admitLabel = '较高把握';
    admitRangeText = '93%–97%';
  } else if (admitPct >= 85) {
    admitLabel = '中等把握';
    admitRangeText = '85%–94%';
  } else {
    admitLabel = '偏冒进';
    admitRangeText = `<85%`;
  }

  let slipLabel = '极低风险';
  let slipRangeText = '<2%';
  let slipTone: PortfolioSafetyBand['slipTone'] = 'safe';
  if (slipPct > 5) {
    slipLabel = '高危滑档';
    slipRangeText = '>5%';
    slipTone = 'danger';
  } else if (slipPct > 2) {
    slipLabel = '需加厚保底';
    slipRangeText = '2%–5%';
    slipTone = 'warn';
  }

  let poisonLabel = '低进坑险';
  let poisonTone: PortfolioSafetyBand['poisonTone'] = 'safe';
  if (poisonPct > 15) {
    poisonLabel = '高调剂进坑';
    poisonTone = 'danger';
  } else if (poisonPct > 8) {
    poisonLabel = '中等进坑险';
    poisonTone = 'warn';
  }

  return {
    admitLabel,
    admitRangeText,
    slipLabel,
    slipRangeText,
    slipTone,
    poisonLabel,
    poisonTone,
  };
}

export interface BacktestGroupRecord {
  groupId: string;
  province: ProvinceCode;
  universityName: string;
  groupCode: string;
  rank2025: number;
  predictedRank2026: number;
  rankStdDev: number;
  actualRank2026: number;
  /** actualRank2026 - predictedRank2026（正数表示实际比预测宽松，负数表示实际收紧更难进） */
  errorRank: number;
  /** 绝对百分比误差 |actual - predicted| / actual * 100 */
  absPctError: number;
  /** 符号百分比偏差 (actual - predicted) / actual * 100 */
  signedBiasPct: number;
  /** 标准化残差 (actual - predicted) / rankStdDev */
  zScore: number;
  hit1Sigma: boolean;
  hit15Sigma: boolean;
  hit2Sigma: boolean;
}

export interface ProvinceBacktestSummary {
  province: ProvinceCode;
  provinceName: string;
  sampleCount: number;
  currentUncertaintyFactor: number;
  /** 样本外 2025->2026 中位绝对百分比误差（%） */
  medianAbsPctError: number;
  /** 平均符号偏差（%）：负数说明 2026 整体比 2025 收紧 */
  meanSignedBiasPct: number;
  /** 实际 2026 位次落入预测 ±1σ 区间比例（理论参考 ~68.3%） */
  within1SigmaRate: number;
  /** 实际 2026 位次落入预测 ±1.5σ 区间比例（理论参考 ~86.6%） */
  within15SigmaRate: number;
  /** 实际 2026 位次落入预测 ±2σ 区间比例（理论参考 ~95.4%） */
  within2SigmaRate: number;
  /** 标准化残差均方根（>1.0 表示当前不确定度偏乐观，<1.0 表示偏保守） */
  empiricalZScale: number;
  /** 基于实录回测反推的建议 baseUncertaintyFactor */
  recommendedUncertaintyFactor: number;
  calibrationVerdict: '校准良好' | '波动偏紧(建议放宽)' | '波动偏宽(偏保守)' | '样本不足';
  records: BacktestGroupRecord[];
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function buildDummyCandidate(province: ProvinceCode): CandidateProfile {
  return {
    id: `backtest-cand-${province}`,
    name: `回测基准考生(${province})`,
    province,
    subjects: ['物理', '化学', '生物'],
    scenarios: {
      optimistic: { label: '超常', score: 650, rank: 3500 },
      normal: { label: '正常', score: 635, rank: 6000 },
      conservative: { label: '保守', score: 620, rank: 9500 },
    },
    activeScenario: 'normal',
    medicalFlags: [],
    singleSubjectScores: {},
    maxTuition: 20000,
    weights: { prestige: 25, majorEmployment: 30, postgrad: 15, city: 10, purity: 20 },
    blacklistMajors: [],
    preferredMajors: [],
    blacklistCities: [],
    preferredCities: [],
    batchFilter: [],
  };
}

/**
 * 严格样本外历史回测引擎（Walk-Forward Backtest: 仅喂入 2025 实录预测 2026 真实投档位次）
 * 仅采用 dataProvenance === 'official_exact' 且同时具备 2025 & 2026 实录线的专业组，杜绝数据泄漏与代理循环论证！
 */
export function runBacktest2025To2026(
  groups: MajorGroup[],
  province: ProvinceCode,
): ProvinceBacktestSummary {
  const rule = PROVINCE_RULES[province];
  const cand = buildDummyCandidate(province);
  const records: BacktestGroupRecord[] = [];

  for (const g of groups) {
    if (g.province !== province) continue;
    const prov = resolveGroupProvenance(g);
    if (!prov.isOfficialExact) continue;

    const h25 = g.history.find((h) => h.year === 2025);
    const h26 = g.history.find((h) => h.year === 2026);
    if (!h25 || !h26 || h25.minRank <= 0 || h26.minRank <= 0) continue;

    // 严格剥离 2026 历史线，构造站在 2026 年 6 月填报前夕的无泄漏输入
    const masked2025Only: MajorGroup = {
      ...g,
      currentYear: 2026,
      currentPlanCount: h26.planCount > 0 ? h26.planCount : g.currentPlanCount,
      history: g.history.filter((h) => h.year <= 2025),
    };

    const ev = evaluateMajorGroup(masked2025Only, cand);
    const predicted = ev.projectedMinRank;
    const std = Math.max(1, ev.rankStdDev);
    const actual = h26.minRank;
    const errorRank = actual - predicted;
    const absPctError = (Math.abs(errorRank) / actual) * 100;
    const signedBiasPct = (errorRank / actual) * 100;
    const zScore = errorRank / std;

    records.push({
      groupId: g.id,
      province,
      universityName: g.universityName,
      groupCode: g.groupCode,
      rank2025: h25.minRank,
      predictedRank2026: predicted,
      rankStdDev: std,
      actualRank2026: actual,
      errorRank,
      absPctError: Math.round(absPctError * 10) / 10,
      signedBiasPct: Math.round(signedBiasPct * 10) / 10,
      zScore: Math.round(zScore * 100) / 100,
      hit1Sigma: Math.abs(zScore) <= 1.0,
      hit15Sigma: Math.abs(zScore) <= 1.5,
      hit2Sigma: Math.abs(zScore) <= 2.0,
    });
  }

  records.sort((a, b) => a.actualRank2026 - b.actualRank2026);

  const n = records.length;
  if (n === 0) {
    return {
      province,
      provinceName: rule.name,
      sampleCount: 0,
      currentUncertaintyFactor: rule.baseUncertaintyFactor,
      medianAbsPctError: 0,
      meanSignedBiasPct: 0,
      within1SigmaRate: 0,
      within15SigmaRate: 0,
      within2SigmaRate: 0,
      empiricalZScale: 1,
      recommendedUncertaintyFactor: rule.baseUncertaintyFactor,
      calibrationVerdict: '样本不足',
      records,
    };
  }

  const medApe = Math.round(median(records.map((r) => r.absPctError)) * 10) / 10;
  const meanBias =
    Math.round((records.reduce((s, r) => s + r.signedBiasPct, 0) / n) * 10) / 10;
  const hit1 = records.filter((r) => r.hit1Sigma).length / n;
  const hit15 = records.filter((r) => r.hit15Sigma).length / n;
  const hit2 = records.filter((r) => r.hit2Sigma).length / n;

  // 标准化残差均方根 RMS(z)：理想值为 ~1.0
  const rmsZ = Math.sqrt(records.reduce((s, r) => s + r.zScore * r.zScore, 0) / n);
  const empiricalZScale = Math.round(rmsZ * 100) / 100;
  const rawRec = rule.baseUncertaintyFactor * empiricalZScale;
  // 防小样本过拟合下调：实录双年样本 < 12 组时保留最低安全冗余下限 1.05
  const safeMinFactor = n < 12 ? 1.05 : 0.85;
  const recommendedUncertaintyFactor = Math.max(
    safeMinFactor,
    Math.min(1.8, Math.round(rawRec * 20) / 20), // 按 0.05 步长取整
  );

  let calibrationVerdict: ProvinceBacktestSummary['calibrationVerdict'] = '校准良好';
  if (n < 5) {
    calibrationVerdict = '样本不足';
  } else if (empiricalZScale > 1.18 || hit2 < 0.85) {
    calibrationVerdict = '波动偏紧(建议放宽)';
  } else if (empiricalZScale < 0.72) {
    calibrationVerdict = '波动偏宽(偏保守)';
  }

  return {
    province,
    provinceName: rule.name,
    sampleCount: n,
    currentUncertaintyFactor: rule.baseUncertaintyFactor,
    medianAbsPctError: medApe,
    meanSignedBiasPct: meanBias,
    within1SigmaRate: Math.round(hit1 * 1000) / 10,
    within15SigmaRate: Math.round(hit15 * 1000) / 10,
    within2SigmaRate: Math.round(hit2 * 1000) / 10,
    empiricalZScale,
    recommendedUncertaintyFactor,
    calibrationVerdict,
    records,
  };
}
