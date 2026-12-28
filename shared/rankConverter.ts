import type {
  BenchmarkYear,
  DualYearScoreMapping,
  ProvinceCode,
  RankBandEntry,
} from './types';

function pickRowsForYear(
  province: ProvinceCode,
  table: RankBandEntry[],
  year?: number,
): { yearUsed: number | null; rows: RankBandEntry[] } {
  const provRows = table.filter((r) => r.province === province);
  if (provRows.length === 0) return { yearUsed: null, rows: [] };

  let targetYear = year;
  if (targetYear !== undefined) {
    const exact = provRows.filter((r) => r.year === targetYear);
    if (exact.length > 0) return { yearUsed: targetYear, rows: exact };
  }

  // 默认使用该省最新年份的一分一段表（2026 优先）
  const latestYear = Math.max(...provRows.map((r) => r.year));
  return {
    yearUsed: latestYear,
    rows: provRows.filter((r) => r.year === latestYear),
  };
}

/**
 * 基于指定年份（默认最新 2026）的一分一段表，将分数转换为省内等价位次（支持线性插值）
 */
export function scoreToRank(
  score: number,
  province: ProvinceCode,
  table: RankBandEntry[],
  year?: number,
): number {
  const { rows: rawRows } = pickRowsForYear(province, table, year);
  const rows = [...rawRows].sort((a, b) => b.score - a.score);

  if (rows.length === 0) {
    return Math.max(1, Math.round((750 - score) * 450));
  }

  if (score >= rows[0].score) {
    return Math.max(1, rows[0].cumulativeRank);
  }
  const last = rows[rows.length - 1];
  if (score <= last.score) {
    const diff = last.score - score;
    return Math.round(last.cumulativeRank + diff * Math.max(200, last.count));
  }

  for (let i = 0; i < rows.length - 1; i++) {
    const high = rows[i];
    const low = rows[i + 1];
    if (score === high.score) return high.cumulativeRank;
    if (score === low.score) return low.cumulativeRank;
    if (score < high.score && score > low.score) {
      const ratio = (high.score - score) / (high.score - low.score);
      return Math.max(
        1,
        Math.round(high.cumulativeRank + ratio * (low.cumulativeRank - high.cumulativeRank)),
      );
    }
  }
  return last.cumulativeRank;
}

/**
 * 查询某分数在指定年份一分一段表中的同分人数（用于评估位次密集度）
 */
export function getSameScoreCount(
  score: number,
  province: ProvinceCode,
  table: RankBandEntry[],
  year?: number,
): number {
  const { rows: rawRows } = pickRowsForYear(province, table, year);
  if (rawRows.length === 0) return 200;
  const rounded = Math.round(score);
  const exact = rawRows.find((r) => r.score === rounded);
  if (exact) return exact.count;
  const sorted = [...rawRows].sort((a, b) => Math.abs(a.score - rounded) - Math.abs(b.score - rounded));
  return sorted[0].count;
}

/**
 * 反向查询：根据省内位次在指定年份（2025 或 2026）一分一段表中换算等位分
 */
export function rankToScore(
  rank: number,
  province: ProvinceCode,
  table: RankBandEntry[],
  year?: number,
): number {
  const { rows: rawRows } = pickRowsForYear(province, table, year);
  const rows = [...rawRows].sort((a, b) => a.cumulativeRank - b.cumulativeRank);

  if (rows.length === 0) {
    return Math.max(350, Math.min(720, Math.round(750 - rank / 450)));
  }

  if (rank <= rows[0].cumulativeRank) return rows[0].score;
  const last = rows[rows.length - 1];
  if (rank >= last.cumulativeRank) return last.score;

  for (let i = 0; i < rows.length - 1; i++) {
    const better = rows[i];
    const worse = rows[i + 1];
    if (rank >= better.cumulativeRank && rank <= worse.cumulativeRank) {
      const span = Math.max(1, worse.cumulativeRank - better.cumulativeRank);
      const ratio = (rank - better.cumulativeRank) / span;
      return Math.round((better.score - ratio * (better.score - worse.score)) * 10) / 10;
    }
  }
  return last.score;
}

/**
 * 2025 vs 2026 双年一分一段精确等位分互转器
 * 解决最大痛点：同一分数在不同年份位次可能漂移 1000~3000 名！
 */
export function mapScoreAcrossYears(
  inputScore: number,
  province: ProvinceCode,
  baseYear: BenchmarkYear,
  table: RankBandEntry[],
): DualYearScoreMapping {
  const targetRank = scoreToRank(inputScore, province, table, baseYear);
  const sameScoreCount = getSameScoreCount(inputScore, province, table, baseYear);

  const sameScoreRank2026 = scoreToRank(inputScore, province, table, 2026);
  const sameScoreRank2025 = scoreToRank(inputScore, province, table, 2025);

  const equivScore2026 =
    baseYear === 2026 ? inputScore : rankToScore(targetRank, province, table, 2026);
  const equivScore2025 =
    baseYear === 2025 ? inputScore : rankToScore(targetRank, province, table, 2025);

  return {
    province,
    baseYear,
    inputScore,
    targetRank,
    sameScoreCount,
    equivScore2026,
    sameScoreRank2026,
    equivScore2025,
    sameScoreRank2025,
    sameScoreRankDrift: sameScoreRank2026 - sameScoreRank2025,
    equivScoreDelta: Math.round((equivScore2026 - equivScore2025) * 10) / 10,
  };
}

/**
 * 获取某省 2025 与 2026 双年一分一段对比关键采样行（用于前端可视化对照表）
 */
export function getDualYearComparisonTable(
  province: ProvinceCode,
  table: RankBandEntry[],
  scores: number[] = [670, 660, 650, 640, 635, 630, 625, 620, 615, 610, 600, 590, 580, 560],
): Array<{
  score: number;
  rank2025: number;
  count2025: number;
  rank2026: number;
  count2026: number;
  rankDrift: number;
}> {
  return scores.map((score) => {
    const rank2025 = scoreToRank(score, province, table, 2025);
    const rank2026 = scoreToRank(score, province, table, 2026);
    return {
      score,
      rank2025,
      count2025: getSameScoreCount(score, province, table, 2025),
      rank2026,
      count2026: getSameScoreCount(score, province, table, 2026),
      rankDrift: rank2026 - rank2025,
    };
  });
}
