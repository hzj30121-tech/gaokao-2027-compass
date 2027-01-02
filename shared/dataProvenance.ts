import type {
  DataProvenance,
  GroupEvaluation,
  MajorGroup,
  PortfolioSlot,
} from './types';

export interface ProvenanceDisplayMeta {
  level: DataProvenance;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
}

export const PROVENANCE_META: Record<DataProvenance, ProvenanceDisplayMeta> = {
  official_exact: {
    level: 'official_exact',
    label: '官方实录',
    shortLabel: '官方实录',
    description: '来源为省考试院/高校官方公布投档线或用户正式导入原表，可直接用于终版填报核对。',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  proxy_equated: {
    level: 'proxy_equated',
    label: '等位校准/估算',
    shortLabel: '等位估算',
    description: '含单年官方实录 + 一分一段表等位推算，2027 正式填报前请核对省考试院原表。',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
  },
  demo_seed: {
    level: 'demo_seed',
    label: '内置预演参考',
    shortLabel: '预演参考',
    description: '系统内置双一流全名录预演参考线，严禁直接用于正式填报，需导入官方数据替换。',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export interface ResolvedGroupProvenance {
  level: DataProvenance;
  label: string;
  shortLabel: string;
  note: string;
  isOfficialExact: boolean;
  officialYears: number[];
  proxyYears: number[];
  demoYears: number[];
  verifiedAt?: string;
}

/**
 * 确定性解析专业组的数据血缘级别（向后兼容旧版仅含 isDemoData 的本地备份数据）
 */
export function resolveGroupProvenance(group: MajorGroup): ResolvedGroupProvenance {
  const officialYears: number[] = [];
  const proxyYears: number[] = [];
  const demoYears: number[] = [];

  for (const h of group.history) {
    const hp: DataProvenance =
      h.provenance ??
      group.dataProvenance ??
      (group.isDemoData === false ? 'official_exact' : 'demo_seed');
    if (hp === 'official_exact') officialYears.push(h.year);
    else if (hp === 'proxy_equated') proxyYears.push(h.year);
    else demoYears.push(h.year);
  }

  let level: DataProvenance;
  if (group.dataProvenance) {
    level = group.dataProvenance;
  } else if (group.isDemoData !== false) {
    level = 'demo_seed';
  } else if (demoYears.length > 0) {
    level = 'demo_seed';
  } else if (proxyYears.length > 0) {
    level = 'proxy_equated';
  } else {
    level = 'official_exact';
  }

  // 防御降级：如果历史年份快照里混入预演或代理估算，整体级别绝不可虚报为 official_exact
  if (level === 'official_exact') {
    if (demoYears.length > 0) level = 'demo_seed';
    else if (proxyYears.length > 0) level = 'proxy_equated';
  }

  const meta = PROVENANCE_META[level];
  const defaultNote =
    level === 'official_exact'
      ? officialYears.length > 0
        ? `${officialYears.sort((a, b) => b - a).join('/')} 官方实录投档数据`
        : '用户导入官方数据'
      : level === 'proxy_equated'
        ? `${officialYears.length > 0 ? `${officialYears.join('/')}实录 + ` : ''}${proxyYears.length > 0 ? `${proxyYears.join('/')}等位校准` : '代理估算'}（待核对官方原表）`
        : '内置预演参考数据（正式填报前务必替换）';

  return {
    level,
    label: meta.label,
    shortLabel: meta.shortLabel,
    note: group.dataSourceNote || defaultNote,
    isOfficialExact: level === 'official_exact',
    officialYears: officialYears.sort((a, b) => b - a),
    proxyYears: proxyYears.sort((a, b) => b - a),
    demoYears: demoYears.sort((a, b) => b - a),
    verifiedAt: group.dataVerifiedAt,
  };
}

export interface UnverifiedSlotRecord {
  order: number;
  groupId: string;
  universityName: string;
  groupCode: string;
  level: Exclude<DataProvenance, 'official_exact'>;
  shortLabel: string;
  note: string;
}

export interface PlanProvenanceAudit {
  totalSlots: number;
  officialExactCount: number;
  proxyEquatedCount: number;
  demoSeedCount: number;
  unverifiedSlots: UnverifiedSlotRecord[];
  /** 是否全部槽位均为官方实录，可直接导出为终版正式填报核对单 */
  readyForFinalSubmit: boolean;
}

/**
 * 审计整张志愿表的数据血缘覆盖度，供 Linter 红黄灯与终版导出核对单强制校验
 */
export function auditPlanProvenance(
  slots: PortfolioSlot[],
  evaluationMap: Map<string, GroupEvaluation>,
): PlanProvenanceAudit {
  const ordered = [...slots].sort((a, b) => a.order - b.order);
  let officialExactCount = 0;
  let proxyEquatedCount = 0;
  let demoSeedCount = 0;
  const unverifiedSlots: UnverifiedSlotRecord[] = [];

  for (const slot of ordered) {
    const ev = evaluationMap.get(slot.groupId);
    if (!ev) continue;
    const resolved = resolveGroupProvenance(ev.group);
    if (resolved.level === 'official_exact') {
      officialExactCount++;
    } else if (resolved.level === 'proxy_equated') {
      proxyEquatedCount++;
      unverifiedSlots.push({
        order: slot.order,
        groupId: slot.groupId,
        universityName: ev.group.universityName,
        groupCode: ev.group.groupCode,
        level: 'proxy_equated',
        shortLabel: resolved.shortLabel,
        note: resolved.note,
      });
    } else {
      demoSeedCount++;
      unverifiedSlots.push({
        order: slot.order,
        groupId: slot.groupId,
        universityName: ev.group.universityName,
        groupCode: ev.group.groupCode,
        level: 'demo_seed',
        shortLabel: resolved.shortLabel,
        note: resolved.note,
      });
    }
  }

  const totalSlots = officialExactCount + proxyEquatedCount + demoSeedCount;
  return {
    totalSlots,
    officialExactCount,
    proxyEquatedCount,
    demoSeedCount,
    unverifiedSlots,
    readyForFinalSubmit: totalSlots > 0 && proxyEquatedCount === 0 && demoSeedCount === 0,
  };
}
