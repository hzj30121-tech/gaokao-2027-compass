import type {
  BenchmarkYear,
  DualYearScoreMapping,
  ProvinceCode,
  RankBandEntry,
} from './types';

interface IndexedTableBucket {
  /** 按分数降序（即位次升序）排好序的一分一段数组 */
  byScoreDesc: RankBandEntry[];
  /** score -> row 快速查找表 */
  scoreMap: Map<number, RankBandEntry>;
}

/**
 * WeakMap 索引缓存：对同一 rankBands 数组引用自动建立 O(1)/O(log N) 索引，
 * 避免在大规模专业回测（上万次查表）时反复 O(N log N) filter+sort。
 */
const TABLE_CACHE = new WeakMap<
  RankBandEntry[],
  {
    byProvYear: Map<string, IndexedTableBucket>;
    latestYearByProv: Map<ProvinceCode, number>;
  }
>();

function getOrBuildIndex(table: RankBandEntry[]) {
  const cached = TABLE_CACHE.get(table);
  if (cached) return cached;

  const rawGroups = new Map<string, RankBandEntry[]>();
  const latestYearByProv = new Map<ProvinceCode, number>();

  for (const row of table) {
    const key = `${row.province}-${row.year}`;
    let list = rawGroups.get(key);
    if (!list) {
      list = [];
      rawGroups.set(key, list);
    }
    list.push(row);

    const prevMax = latestYearByProv.get(row.province);
    if (prevMax === undefined || row.year > prevMax) {
      latestYearByProv.set(row.province, row.year);
    }
  }

  const byProvYear = new Map<string, IndexedTableBucket>();
  rawGroups.forEach((list, key) => {
    const byScoreDesc = [...list].sort((a, b) => b.score - a.score);
    const scoreMap = new Map<number, RankBandEntry>();
    for (const r of byScoreDesc) {
      scoreMap.set(r.score, r);
    }
    byProvYear.set(key, { byScoreDesc, scoreMap });
  });

  const built = { byProvYear, latestYearByProv };
  TABLE_CACHE.set(table, built);
  return built;
}

function getBucket(
  province: ProvinceCode,
  table: RankBandEntry[],
  year?: number,
): IndexedTableBucket | null {
  if (table.length === 0) return null;
  const idx = getOrBuildIndex(table);
  if (year !== undefined) {
    const exact = idx.byProvYear.get(`${province}-${year}`);
    if (exact) return exact;
  }
  const latest = idx.latestYearByProv.get(province);
  if (latest === undefined) return null;
  return idx.byProvYear.get(`${province}-${latest}`) ?? null;
}

/**
 * 基于指定年份（默认最新 2026）的一分一段表，将分数转换为省内等价位次（O(log N) 二分插值）
 */
export function scoreToRank(
  score: number,
  province: ProvinceCode,
  table: RankBandEntry[],
  year?: number,
): number {
  const bucket = getBucket(province, table, year);
  if (!bucket || bucket.byScoreDesc.length === 0) {
    return Math.max(1, Math.round((750 - score) * 450));
  }

  const exact = bucket.scoreMap.get(score);
  if (exact) return exact.cumulativeRank;

  const rows = bucket.byScoreDesc;
  if (score >= rows[0].score) {
    return Math.max(1, rows[0].cumulativeRank);
  }
  const last = rows[rows.length - 1];
  if (score <= last.score) {
    const diff = last.score - score;
    return Math.round(last.cumulativeRank + diff * Math.max(200, last.count));
  }

  // 二分查找满足 rows[lo].score > score > rows[lo + 1].score 的相邻区间
  let lo = 0;
  let hi = rows.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (rows[mid].score >= score) lo = mid;
    else hi = mid;
  }
  const high = rows[lo];
  const low = rows[hi];
  const ratio = (high.score - score) / Math.max(1e-6, high.score - low.score);
  return Math.max(
    1,
    Math.round(high.cumulativeRank + ratio * (low.cumulativeRank - high.cumulativeRank)),
  );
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
  const bucket = getBucket(province, table, year);
  if (!bucket || bucket.byScoreDesc.length === 0) return 200;
  const rounded = Math.round(score);
  const exact = bucket.scoreMap.get(rounded);
  if (exact) return exact.count;

  const rows = bucket.byScoreDesc;
  if (rounded >= rows[0].score) return rows[0].count;
  if (rounded <= rows[rows.length - 1].score) return rows[rows.length - 1].count;

  let lo = 0;
  let hi = rows.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (rows[mid].score >= rounded) lo = mid;
    else hi = mid;
  }
  return Math.abs(rows[lo].score - rounded) <= Math.abs(rows[hi].score - rounded)
    ? rows[lo].count
    : rows[hi].count;
}

/**
 * 反向查询：根据省内位次在指定年份（2025 或 2026）一分一段表中换算等位分（O(log N) 二分插值）
 */
export function rankToScore(
  rank: number,
  province: ProvinceCode,
  table: RankBandEntry[],
  year?: number,
): number {
  const bucket = getBucket(province, table, year);
  if (!bucket || bucket.byScoreDesc.length === 0) {
    return Math.max(350, Math.min(720, Math.round(750 - rank / 450)));
  }

  // byScoreDesc 同时严格满足 cumulativeRank 升序
  const rows = bucket.byScoreDesc;
  if (rank <= rows[0].cumulativeRank) return rows[0].score;
  const last = rows[rows.length - 1];
  if (rank >= last.cumulativeRank) return last.score;

  let lo = 0;
  let hi = rows.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (rows[mid].cumulativeRank <= rank) lo = mid;
    else hi = mid;
  }
  const better = rows[lo];
  const worse = rows[hi];
  const span = Math.max(1, worse.cumulativeRank - better.cumulativeRank);
  const ratio = (rank - better.cumulativeRank) / span;
  return Math.round((better.score - ratio * (better.score - worse.score)) * 10) / 10;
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
