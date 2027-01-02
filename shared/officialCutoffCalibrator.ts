import { scoreToRank } from './rankConverter';
import type {
  DataProvenance,
  MajorGroup,
  ProvinceCode,
  RankBandEntry,
} from './types';

/**
 * 院校名称归一化与常见分校/异地校区官方名称别名映射
 * 用于把省考试院官方投档表（如“山东大学威海分校”“东北大学秦皇岛分校”）精准对齐到工作站标准校名
 */
const UNIVERSITY_NAME_CANONICAL_ALIASES: Record<string, string> = {
  '山东大学威海分校': '山东大学(威海)',
  '东北大学秦皇岛分校': '东北大学(秦皇岛分校)',
  '东北大学秦皇岛': '东北大学(秦皇岛分校)',
  '华北电力大学': '华北电力大学(北京)',
  '中国石油大学(北京)克拉玛依校区': '中国石油大学(北京)克拉玛依校区',
  '大连理工大学盘锦校区': '大连理工大学(盘锦校区)',
  '电子科技大学(沙河校区)': '电子科技大学(沙河校区)',
};

export function normalizeUniversityName(raw: string): string {
  const clean = (raw || '')
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/\s+/g, '')
    .trim();
  return UNIVERSITY_NAME_CANONICAL_ALIASES[clean] ?? clean;
}

export function isOrdinaryPhysicsGroupName(groupName: string): boolean {
  return !/(国家专项|地方专项|高校专项|中外合作|国际项目|民族班|预科|定向|医护|楚怡|南疆|西藏|新疆|联合培养|高收费|艺术|体育|职高)/.test(
    groupName,
  );
}

export interface ProvincialOfficialGroupEntry {
  groupCode: string;
  groupName: string;
  score: number;
  rank?: number;
  tieBreaker?: string;
  remark?: string;
}

export interface ProvincialCutoffCalibrationReport {
  province: ProvinceCode;
  year: number;
  physicsRowsParsed: number;
  matchedGroupsCount: number;
  upgradedToOfficialCount: number;
  updatedGroupIds: string[];
  unmatchedSample: string[];
}

function pickField(row: Record<string, string>, candidates: string[]): string {
  for (const key of candidates) {
    if (row[key] !== undefined && row[key].trim() !== '') {
      return row[key].trim();
    }
  }
  // 容错：忽略空格和括号再匹配
  const entries = Object.entries(row);
  for (const cand of candidates) {
    const hit = entries.find(([k]) => k.replace(/[\s()（）]/g, '') === cand.replace(/[\s()（）]/g, ''));
    if (hit && hit[1].trim() !== '') return hit[1].trim();
  }
  return '';
}

function parseScoreNum(raw: string): number {
  const cleaned = raw.replace(/[,，\s分]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 100 && n <= 750 ? Math.round(n) : 0;
}

function parseRankNum(raw: string): number | undefined {
  const cleaned = raw.replace(/[,，\s名位第]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 && n < 1000000 ? Math.round(n) : undefined;
}

/**
 * 解析省教育考试院官方投档线原表（如湖南 2025/2026 本科批第一次投档表，或陕西同口径投档表），
 * 提取物理类各高校专业组投档记录。
 */
export function extractPhysicsEntriesFromOfficialRows(
  rows: Record<string, string>[],
): Map<string, ProvincialOfficialGroupEntry[]> {
  const byUni = new Map<string, ProvincialOfficialGroupEntry[]>();

  for (const row of rows) {
    const track = pickField(row, ['科类', '科类名称', '首选科目', '类别', '物理/历史']);
    // 如果表内包含科类列，仅保留物理类/理工类；若表已预先只含物理类则放行
    if (track && !/(物理|理工|理科)/.test(track)) {
      continue;
    }

    const rawUni = pickField(row, ['院校名称', '高校名称', '学校名称', '院校', '学校']);
    const scoreRaw = pickField(row, [
      '投档线',
      '投档最低分',
      '最低投档分',
      '最低分',
      '投档分',
      '2026投档线',
      '2025投档线',
    ]);
    const score = parseScoreNum(scoreRaw);
    if (!rawUni || score <= 0) continue;

    const rawGroupNum = pickField(row, ['专业组编号', '专业组代码', '专业组代号', '组号']);
    const rawGroupName = pickField(row, ['专业组名称', '院校专业组', '专业组']) || (rawGroupNum ? `第${rawGroupNum}组` : '');
    const groupCode = rawGroupNum
      ? rawGroupNum.endsWith('组')
        ? rawGroupNum
        : `${rawGroupNum}组`
      : rawGroupName.replace(/^第/, '');

    const rankRaw = pickField(row, ['最低位次', '投档位次', '投档最低位次', '位次', '省位次', '排名']);
    const rank = parseRankNum(rankRaw);
    const yuShu = pickField(row, ['语数之和']);
    const foreign = pickField(row, ['外语']);
    const remark = pickField(row, ['备注', '说明', '投档要求']);
    const tieBreaker =
      yuShu || foreign
        ? `语数${yuShu || '-'}/外语${foreign || '-'}`
        : undefined;

    const normKey = normalizeUniversityName(rawUni);
    const list = byUni.get(normKey) ?? [];
    list.push({
      groupCode,
      groupName: rawGroupName || groupCode,
      score,
      rank,
      tieBreaker,
      remark: remark || undefined,
    });
    byUni.set(normKey, list);
  }

  return byUni;
}

/**
 * 为目标专业组在某校官方投档组列表中挑选口径最匹配的一条记录：
 * 1. 先按组号精确匹配（如 106组 == 106组）
 * 2. 若无精确组号匹配，按批次筛选（中外合作/国家专项/普通批），在普通批中选取中位主力物理组（避免被极高实验班或极冷门组带偏）
 */
export function selectBestOfficialEntryForGroup(
  group: MajorGroup,
  entries: ProvincialOfficialGroupEntry[],
): {
  primary: ProvincialOfficialGroupEntry;
  sameBatchEntries: ProvincialOfficialGroupEntry[];
} | null {
  if (entries.length === 0) return null;

  // 1. 尝试按专业组数字编号精确匹配
  const targetDigits = group.groupCode.replace(/[^\d]/g, '');
  if (targetDigits) {
    const exactByCode = entries.find(
      (e) => e.groupCode.replace(/[^\d]/g, '') === targetDigits,
    );
    if (exactByCode) {
      return { primary: exactByCode, sameBatchEntries: entries };
    }
  }

  // 2. 按批次过滤
  let filtered: ProvincialOfficialGroupEntry[];
  if (group.batchType === '中外合作') {
    filtered = entries.filter((e) => /(中外合作|国际项目)/.test(e.groupName));
  } else if (group.batchType === '国家专项') {
    filtered = entries.filter((e) => e.groupName.includes('国家专项'));
  } else if (group.batchType === '地方专项') {
    filtered = entries.filter((e) => e.groupName.includes('地方专项'));
  } else if (group.batchType === '本科普通批') {
    filtered = entries.filter((e) => isOrdinaryPhysicsGroupName(e.groupName));
  } else {
    return null;
  }

  if (filtered.length === 0) return null;

  // 按分数降序排序，取中位主力普通组（若只有 2 组取偏核心高分那组，3+ 组取中位组，代表该校在省内核心物理门槛）
  const sorted = [...filtered].sort((a, b) => b.score - a.score);
  const pickIdx = sorted.length <= 2 ? 0 : Math.floor((sorted.length - 1) / 2);
  return { primary: sorted[pickIdx], sameBatchEntries: sorted };
}

/**
 * 确定性批量校准引擎：用省考试院官方投档线原表（Excel/CSV）直接把工作站同省院校校准升级为 official_exact
 */
export function calibrateGroupsFromProvincialCutoffRows(
  existingGroups: MajorGroup[],
  rows: Record<string, string>[],
  rankBands: RankBandEntry[],
  options: {
    province: ProvinceCode;
    year: 2025 | 2026 | 2027;
    sourceLabel?: string;
  },
): {
  updatedGroups: MajorGroup[];
  report: ProvincialCutoffCalibrationReport;
} {
  const { province, year } = options;
  const byUni = extractPhysicsEntriesFromOfficialRows(rows);
  const physicsRowsParsed = Array.from(byUni.values()).reduce((s, a) => s + a.length, 0);
  const verifiedDate = new Date().toISOString().slice(0, 10);
  const sourceLabel =
    options.sourceLabel ||
    `${province === 'HN' ? '湖南省' : '陕西省'}教育考试院 ${year} 本科批(普通类)官方投档表`;

  const updatedGroupIds: string[] = [];
  const unmatchedSample: string[] = [];
  let upgradedToOfficialCount = 0;

  const updatedGroups = existingGroups.map((group) => {
    if (group.province !== province) return group;

    const normName = normalizeUniversityName(group.universityName);
    const entries =
      byUni.get(normName) ??
      byUni.get(normName.replace(/\(北京\)$/, '')) ??
      [];
    const picked = selectBestOfficialEntryForGroup(group, entries);
    if (!picked) {
      if (group.batchType === '本科普通批' && unmatchedSample.length < 15) {
        unmatchedSample.push(`${group.universityName} ${group.groupCode}`);
      }
      return group;
    }

    const { primary, sameBatchEntries } = picked;
    const rankTableYear = year === 2025 || year === 2026 ? year : 2026;
    const exactRank =
      primary.rank ?? scoreToRank(primary.score, province, rankBands, rankTableYear);

    const existingSnapIdx = group.history.findIndex((h) => h.year === year);
    const nextHistory = [...group.history];
    const newSnap = {
      year,
      minScore: primary.score,
      minRank: exactRank,
      planCount:
        existingSnapIdx >= 0 ? nextHistory[existingSnapIdx].planCount : group.currentPlanCount,
      majors:
        existingSnapIdx >= 0
          ? nextHistory[existingSnapIdx].majors
          : group.majors.map((m) => m.name),
      subjectReq: group.subjectReq,
      provenance: 'official_exact' as DataProvenance,
      sourceNote: `${sourceLabel} · ${primary.groupName} 投档线 ${primary.score}分${primary.tieBreaker ? `(${primary.tieBreaker})` : ''}`,
    };

    if (existingSnapIdx >= 0) {
      nextHistory[existingSnapIdx] = newSnap;
    } else {
      nextHistory.push(newSnap);
      nextHistory.sort((a, b) => b.year - a.year);
    }

    // 同步重新按真实投档位次锚定组内各专业历史参考位次
    const h26 = nextHistory.find((h) => h.year === 2026);
    const h25 = nextHistory.find((h) => h.year === 2025);
    const base26 = h26?.minRank ?? exactRank;
    const base25 = h25?.minRank ?? base26;
    const pops = group.majors.map((m) => m.employmentScore * 0.7 + m.postgradFriendly * 0.3);
    const maxPop = Math.max(...pops);
    const minPop = Math.min(...pops);
    const updatedMajors = group.majors.map((m, idx) => {
      const rel = maxPop > minPop ? (pops[idx] - minPop) / (maxPop - minPop) : 0;
      const tighten = 1 - rel * (group.majors.length > 1 ? 0.2 : 0);
      const r26 = Math.max(20, Math.round(base26 * tighten));
      const r25 = Math.max(20, Math.round(base25 * tighten));
      return {
        ...m,
        lastYearMinRank: year === 2026 ? r26 : (m.lastYearMinRank ?? r26),
        lastYearMinScore: year === 2026 ? primary.score : m.lastYearMinScore,
        history2026Rank: year === 2026 ? r26 : (m.history2026Rank ?? r26),
        history2026Score: year === 2026 ? primary.score : m.history2026Score,
        history2025Rank: year === 2025 ? r25 : m.history2025Rank,
        history2025Score: year === 2025 ? primary.score : m.history2025Score,
      };
    });

    // 只要历史记录中 2025/2026 均为 official_exact，整体升级为 official_exact；若仅 1 年已导入官方表，标 proxy_equated
    const recentSnaps = nextHistory.filter((h) => h.year >= 2025);
    const allOfficial =
      recentSnaps.length > 0 && recentSnaps.every((h) => h.provenance === 'official_exact');
    const nextProvenance: DataProvenance = allOfficial ? 'official_exact' : 'proxy_equated';
    if (nextProvenance === 'official_exact' && group.dataProvenance !== 'official_exact') {
      upgradedToOfficialCount++;
    }
    updatedGroupIds.push(group.id);

    const spectrumText = sameBatchEntries
      .slice(0, 6)
      .map((e) => `${e.groupCode}:${e.score}分`)
      .join(' / ');
    const officialNote = `${sourceLabel}（${year}物理普通组：${spectrumText}${primary.remark ? `；官方备注：${primary.remark}` : ''}）`;

    return {
      ...group,
      history: nextHistory,
      majors: updatedMajors,
      isDemoData: false,
      dataProvenance: nextProvenance,
      dataSourceNote: officialNote,
      dataVerifiedAt: verifiedDate,
      brochureText:
        group.brochureText ||
        `${group.universityName} ${year}年${province === 'HN' ? '湖南' : '陕西'}官方投档备注：${primary.groupName} 投档线 ${primary.score} 分（约 ${exactRank} 名）。同校物理普通组全谱：${spectrumText}。${primary.remark ? `考试院官方备注：${primary.remark}。` : ''}`,
    };
  });

  return {
    updatedGroups,
    report: {
      province,
      year,
      physicsRowsParsed,
      matchedGroupsCount: updatedGroupIds.length,
      upgradedToOfficialCount,
      updatedGroupIds,
      unmatchedSample,
    },
  };
}
