import type {
  BatchType,
  ImportValidationIssue,
  ImportValidationResult,
  MajorGroup,
  ProvinceCode,
  RankBandEntry,
  SubjectRequirement,
} from './types';

const VALID_PROVINCES = new Set<ProvinceCode>(['SN', 'HN']);
const VALID_SUBJECT_REQS = new Set<SubjectRequirement>([
  '物理不限',
  '物理+化学',
  '物理+化学+生物',
  '物理+生物',
]);
const VALID_BATCHES = new Set<BatchType>([
  '本科普通批',
  '本科提前批',
  '国家专项',
  '地方专项',
  '中外合作',
]);

export interface RawMajorGroupRow {
  province: string;
  batchType: string;
  universityCode: string;
  universityName: string;
  universityTiers: string;
  city: string;
  provinceLocation: string;
  cityTier: string;
  postgradRate: string;
  disciplineGrade: string;
  groupCode: string;
  groupName: string;
  subjectReq: string;
  currentYear: string;
  currentPlanCount: string;
  lastYear: string;
  lastMinScore: string;
  lastMinRank: string;
  lastPlanCount: string;
  lastMajors: string;
  currentMajors: string;
  tuition: string;
  oldGaokaoRefRank?: string;
}

/**
 * 原则 10（防脏数据与防返工）：强 Schema 校验一分一段导入数据
 */
export function validateRankBandRows(
  rows: Record<string, string>[],
): ImportValidationResult<RankBandEntry> {
  const issues: ImportValidationIssue[] = [];
  const acceptedRows: RankBandEntry[] = [];

  rows.forEach((row, idx) => {
    const rowNum = idx + 2;
    const province = (row.province || '').trim().toUpperCase() as ProvinceCode;
    const year = Number(row.year);
    const score = Number(row.score);
    const count = Number(row.count);
    const cumulativeRank = Number(row.cumulativeRank);

    let rowOk = true;
    if (!VALID_PROVINCES.has(province)) {
      issues.push({ row: rowNum, field: 'province', message: `仅支持 SN(陕西) 或 HN(湖南)，当前为 "${row.province}"` });
      rowOk = false;
    }
    if (!Number.isInteger(year) || year < 2021 || year > 2027) {
      issues.push({ row: rowNum, field: 'year', message: `年份非法（应为 2021~2027），当前为 "${row.year}"` });
      rowOk = false;
    }
    if (!Number.isFinite(score) || score < 100 || score > 750) {
      issues.push({ row: rowNum, field: 'score', message: `分数必须在 100~750 之间，当前为 "${row.score}"` });
      rowOk = false;
    }
    if (!Number.isFinite(count) || count < 0) {
      issues.push({ row: rowNum, field: 'count', message: `本段人数必须 ≥ 0` });
      rowOk = false;
    }
    if (!Number.isFinite(cumulativeRank) || cumulativeRank <= 0) {
      issues.push({ row: rowNum, field: 'cumulativeRank', message: `累计位次必须 > 0` });
      rowOk = false;
    }

    if (rowOk) {
      acceptedRows.push({
        province,
        year,
        score,
        count: Math.round(count),
        cumulativeRank: Math.round(cumulativeRank),
      });
    }
  });

  // 额外检查单调性：分数下降时累计位次必须单调递增
  const byProv = new Map<string, RankBandEntry[]>();
  for (const r of acceptedRows) {
    const key = `${r.province}-${r.year}`;
    const list = byProv.get(key) ?? [];
    list.push(r);
    byProv.set(key, list);
  }
  byProv.forEach((list, key) => {
    list.sort((a, b) => b.score - a.score);
    for (let i = 1; i < list.length; i++) {
      if (list[i].cumulativeRank < list[i - 1].cumulativeRank) {
        issues.push({
          row: 0,
          field: 'cumulativeRank',
          message: `${key} 一分一段表位次非单调递增：${list[i - 1].score}分(${list[i - 1].cumulativeRank}名) -> ${list[i].score}分(${list[i].cumulativeRank}名)`,
        });
      }
    }
  });

  return {
    valid: issues.length === 0 && acceptedRows.length > 0,
    totalRows: rows.length,
    acceptedRows,
    issues,
  };
}

/**
 * 强 Schema 校验院校专业组 CSV 导入数据（支持窄带采集模板）
 */
export function validateMajorGroupRows(
  rows: Record<string, string>[],
): ImportValidationResult<MajorGroup> {
  const issues: ImportValidationIssue[] = [];
  const acceptedRows: MajorGroup[] = [];

  rows.forEach((row, idx) => {
    const rowNum = idx + 2;
    const province = (row.province || '').trim().toUpperCase() as ProvinceCode;
    const batchType = ((row.batchType || '本科普通批').trim() || '本科普通批') as BatchType;
    const universityName = (row.universityName || '').trim();
    const groupCode = (row.groupCode || '').trim();
    const subjectReq = (row.subjectReq || '').trim() as SubjectRequirement;
    const currentYear = Number(row.currentYear || 2027);
    const currentPlanCount = Number(row.currentPlanCount);
    const lastYear = Number(row.lastYear || 2026);
    const lastMinScore = Number(row.lastMinScore);
    const lastMinRank = Number(row.lastMinRank);
    const lastPlanCount = Number(row.lastPlanCount || currentPlanCount);
    const tuition = Number(row.tuition || 5500);
    const postgradRate = Number(row.postgradRate || 10);
    const currentMajorsRaw = (row.currentMajors || '')
      .split(/[|;；、]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const lastMajorsRaw = (row.lastMajors || row.currentMajors || '')
      .split(/[|;；、]/)
      .map((s) => s.trim())
      .filter(Boolean);

    let rowOk = true;
    if (!VALID_PROVINCES.has(province)) {
      issues.push({ row: rowNum, field: 'province', message: `省份须为 SN 或 HN` });
      rowOk = false;
    }
    if (!VALID_BATCHES.has(batchType)) {
      issues.push({ row: rowNum, field: 'batchType', message: `批次非法：${batchType}` });
      rowOk = false;
    }
    if (!universityName || !groupCode) {
      issues.push({ row: rowNum, field: 'universityName/groupCode', message: `高校名称与专业组代号不能为空` });
      rowOk = false;
    }
    if (!VALID_SUBJECT_REQS.has(subjectReq)) {
      issues.push({
        row: rowNum,
        field: 'subjectReq',
        message: `选科要求须为 物理不限 / 物理+化学 / 物理+化学+生物 / 物理+生物`,
      });
      rowOk = false;
    }
    if (!Number.isFinite(currentPlanCount) || currentPlanCount <= 0) {
      issues.push({ row: rowNum, field: 'currentPlanCount', message: `当年招生计划必须 > 0` });
      rowOk = false;
    }
    if (!Number.isFinite(lastMinRank) || lastMinRank <= 0) {
      issues.push({ row: rowNum, field: 'lastMinRank', message: `去年最低位次必须 > 0` });
      rowOk = false;
    }
    if (currentMajorsRaw.length === 0) {
      issues.push({ row: rowNum, field: 'currentMajors', message: `专业列表不能为空（用 | 或 ; 分隔）` });
      rowOk = false;
    }

    if (rowOk) {
      const perMajorPlan = Math.max(1, Math.round(currentPlanCount / currentMajorsRaw.length));
      const cityTierRaw = (row.cityTier || '省会/二线').trim();
      const cityTier: MajorGroup['cityTier'] =
        cityTierRaw === '一线' || cityTierRaw === '新一线' || cityTierRaw === '省会/二线'
          ? cityTierRaw
          : '其他';

      acceptedRows.push({
        id: `${province}-${(row.universityCode || universityName).trim()}-${groupCode}`,
        province,
        batchType,
        universityCode: (row.universityCode || '99999').trim(),
        universityName,
        universityTiers: (row.universityTiers || '普通本科')
          .split(/[|;；,]/)
          .map((s) => s.trim())
          .filter(Boolean),
        city: (row.city || '未知').trim(),
        provinceLocation: (row.provinceLocation || '').trim(),
        cityTier,
        postgradRate: Number.isFinite(postgradRate) ? postgradRate : 10,
        disciplineGrade: (row.disciplineGrade || 'B').trim(),
        groupCode,
        groupName: (row.groupName || `${universityName}${groupCode}组`).trim(),
        subjectReq,
        currentYear,
        currentPlanCount,
        majors: currentMajorsRaw.map((name, mIdx) => ({
          majorCode: `${groupCode}-M${mIdx + 1}`,
          name,
          category: '导入专业',
          planCount: perMajorPlan,
          tuition: Number.isFinite(tuition) ? tuition : 5500,
          studyYears: name.includes('临床') || name.includes('口腔') || name.includes('建筑') ? 5 : 4,
          employmentScore: 76,
          postgradFriendly: 75,
          tags: ['用户导入'],
        })),
        history: [
          {
            year: lastYear,
            minScore: Number.isFinite(lastMinScore) ? lastMinScore : 550,
            minRank: Math.round(lastMinRank),
            planCount: Number.isFinite(lastPlanCount) && lastPlanCount > 0 ? Math.round(lastPlanCount) : currentPlanCount,
            majors: lastMajorsRaw,
            subjectReq,
          },
        ],
        oldGaokaoRefRank: row.oldGaokaoRefRank ? Number(row.oldGaokaoRefRank) : undefined,
        isDemoData: false,
      });
    }
  });

  return {
    valid: issues.length === 0 && acceptedRows.length > 0,
    totalRows: rows.length,
    acceptedRows,
    issues,
  };
}
