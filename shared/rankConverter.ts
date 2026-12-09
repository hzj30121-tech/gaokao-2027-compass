import type { ProvinceCode, RankBandEntry } from './types';

/**
 * 基于一分一段表，将高考/模考分数转换为省内等价位次（支持线性插值，永不返回 0 或负数）
 */
export function scoreToRank(
  score: number,
  province: ProvinceCode,
  table: RankBandEntry[],
): number {
  const rows = table
    .filter((r) => r.province === province)
    .sort((a, b) => b.score - a.score);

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
 * 反向查询：根据省内位次估算等价分数
 */
export function rankToScore(
  rank: number,
  province: ProvinceCode,
  table: RankBandEntry[],
): number {
  const rows = table
    .filter((r) => r.province === province)
    .sort((a, b) => a.cumulativeRank - b.cumulativeRank);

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
