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

/**
 * 强 Schema 校验“物理类全专业逐校逐专业 25/26 历史实录明细”CSV，并自动聚合组装为 MajorGroup[]
 * 适用于用户直接导入各省考试院或公开工具导出的完整数千条逐专业明细大表！
 */
export function validateMajorDetailRows(
  rows: Record<string, string>[],
): ImportValidationResult<MajorGroup> {
  const issues: ImportValidationIssue[] = [];
  const grouped = new Map<string, MajorGroup>();

  rows.forEach((row, idx) => {
    const rowNum = idx + 2;
    const province = (row.province || '').trim().toUpperCase() as ProvinceCode;
    const batchType = ((row.batchType || '本科普通批').trim() || '本科普通批') as BatchType;
    const universityName = (row.universityName || '').trim();
    const universityCode = (row.universityCode || universityName).trim();
    const groupCode = (row.groupCode || '').trim();
    const subjectReq = (row.subjectReq || '').trim() as SubjectRequirement;
    const majorName = (row.majorName || '').trim();
    const planCount = Number(row.planCount || 10);
    const tuition = Number(row.tuition || 5500);
    const minRank2026 = Number(row.minRank2026);
    const minScore2026 = Number(row.minScore2026 || 0);
    // 防数据伪造铁律：未提供 2025 列时绝不拿 2026 位次冒充 2025 历史数据
    const has2025Rank = Boolean((row.minRank2025 || '').trim()) && Number.isFinite(Number(row.minRank2025)) && Number(row.minRank2025) > 0;
    const minRank2025 = has2025Rank ? Math.round(Number(row.minRank2025)) : undefined;
    const minScore2025 = has2025Rank && Number(row.minScore2025 || 0) > 0 ? Number(row.minScore2025) : undefined;

    let ok = true;
    if (!VALID_PROVINCES.has(province)) {
      issues.push({ row: rowNum, field: 'province', message: `省份须为 SN 或 HN` });
      ok = false;
    }
    if (!VALID_BATCHES.has(batchType)) {
      issues.push({ row: rowNum, field: 'batchType', message: `批次非法：${batchType}` });
      ok = false;
    }
    if (!universityName || !groupCode || !majorName) {
      issues.push({
        row: rowNum,
        field: 'universityName/groupCode/majorName',
        message: '高校名称、专业组代号、具体专业名称均不能为空',
      });
      ok = false;
    }
    if (!VALID_SUBJECT_REQS.has(subjectReq)) {
      issues.push({
        row: rowNum,
        field: 'subjectReq',
        message: '选科要求须为 物理不限 / 物理+化学 / 物理+化学+生物 / 物理+生物',
      });
      ok = false;
    }
    if (!Number.isFinite(minRank2026) || minRank2026 <= 0) {
      issues.push({ row: rowNum, field: 'minRank2026', message: '2026 专业最低位次必须 > 0' });
      ok = false;
    }
    if (!ok) return;

    const groupId = `${province}-${universityCode}-${groupCode}`;
    const existing = grouped.get(groupId);
    const majorItem = {
      majorCode: (row.majorCode || `${groupCode}-M${(existing?.majors.length ?? 0) + 1}`).trim(),
      name: majorName,
      category: (row.category || '物理类专业').trim(),
      planCount: Number.isFinite(planCount) && planCount > 0 ? Math.round(planCount) : 10,
      tuition: Number.isFinite(tuition) && tuition >= 0 ? Math.round(tuition) : 5500,
      studyYears: /临床|口腔|建筑|城乡规划|动物医学/.test(majorName) ? 5 : 4,
      lastYearMinRank: Math.round(minRank2026),
      lastYearMinScore: minScore2026 > 0 ? minScore2026 : undefined,
      history2026Rank: Math.round(minRank2026),
      history2026Score: minScore2026 > 0 ? minScore2026 : undefined,
      history2025Rank: minRank2025,
      history2025Score: minScore2025,
      employmentScore: 80,
      postgradFriendly: 80,
      tags: ['官方专业明细导入'],
    };

    if (!existing) {
      const cityTierRaw = (row.cityTier || '省会/二线').trim();
      const cityTier: MajorGroup['cityTier'] =
        cityTierRaw === '一线' || cityTierRaw === '新一线' || cityTierRaw === '省会/二线'
          ? cityTierRaw
          : '其他';
      const historyList: MajorGroup['history'] = [
        {
          year: 2026,
          minScore: minScore2026 || 0,
          minRank: majorItem.history2026Rank!,
          planCount: majorItem.planCount,
          majors: [majorName],
          subjectReq,
        },
      ];
      if (minRank2025 !== undefined) {
        historyList.push({
          year: 2025,
          minScore: minScore2025 || 0,
          minRank: minRank2025,
          planCount: majorItem.planCount,
          majors: [majorName],
          subjectReq,
        });
      }
      grouped.set(groupId, {
        id: groupId,
        province,
        batchType,
        universityCode,
        universityName,
        universityTiers: (row.universityTiers || '普通本科')
          .split(/[|;；,]/)
          .map((s) => s.trim())
          .filter(Boolean),
        city: (row.city || '未知').trim(),
        provinceLocation: (row.provinceLocation || '').trim(),
        cityTier,
        postgradRate: Number(row.postgradRate || 12),
        disciplineGrade: (row.disciplineGrade || 'B').trim(),
        groupCode,
        groupName: (row.groupName || `${universityName}${groupCode}`).trim(),
        subjectReq,
        currentYear: 2027,
        currentPlanCount: majorItem.planCount,
        majors: [majorItem],
        history: historyList,
        isDemoData: false,
      });
    } else {
      existing.majors.push(majorItem);
      existing.currentPlanCount += majorItem.planCount;
      const h26 = existing.history.find((h) => h.year === 2026)!;
      h26.planCount += majorItem.planCount;
      if (!h26.majors.includes(majorName)) h26.majors.push(majorName);
      if (majorItem.history2026Rank! > h26.minRank) {
        h26.minRank = majorItem.history2026Rank!;
        if (minScore2026 > 0) h26.minScore = minScore2026;
      }
      if (minRank2025 !== undefined) {
        let h25 = existing.history.find((h) => h.year === 2025);
        if (!h25) {
          h25 = {
            year: 2025,
            minScore: minScore2025 || 0,
            minRank: minRank2025,
            planCount: majorItem.planCount,
            majors: [majorName],
            subjectReq,
          };
          existing.history.push(h25);
        } else {
          h25.planCount += majorItem.planCount;
          if (!h25.majors.includes(majorName)) h25.majors.push(majorName);
          if (minRank2025 > h25.minRank) {
            h25.minRank = minRank2025;
            if (minScore2025) h25.minScore = minScore2025;
          }
        }
      }
    }
  });

  const acceptedRows = Array.from(grouped.values());
  return {
    valid: issues.length === 0 && acceptedRows.length > 0,
    totalRows: rows.length,
    acceptedRows,
    issues,
  };
}
