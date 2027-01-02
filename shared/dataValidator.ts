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

// ==================== 中文表头别名映射与脏格式自愈（降摩擦但不降风控） ====================

type ImportSchemaKind = 'rank-bands' | 'major-groups' | 'major-details';

const HEADER_ALIASES: Record<ImportSchemaKind, Record<string, string[]>> = {
  'rank-bands': {
    province: ['province', '省份', '省', '报考省份', '生源地', '省市', '考区'],
    year: ['year', '年份', '年度', '高考年份', '统计年份'],
    score: ['score', '分数', '总分', '高考分数', '分段', '成绩', '分值'],
    count: ['count', '本段人数', '同分人数', '人数', '该分人数', '分段人数'],
    cumulativeRank: ['cumulativerank', '累计位次', '累计人数', '位次', '省位次', '省排名', '排名', '累计排名'],
  },
  'major-groups': {
    province: ['province', '省份', '省', '报考省份', '生源地'],
    batchType: ['batchtype', '批次', '录取批次', '招生批次'],
    universityCode: ['universitycode', '院校代码', '高校代码', '学校代码', '院校代号', '招生代码', '国标码'],
    universityName: ['universityname', '院校名称', '高校名称', '学校名称', '学校', '高校', '院校'],
    universityTiers: ['universitytiers', '院校层次', '高校层次', '学校层次', '院校标签', '层次', '标签'],
    city: ['city', '城市', '所在城市', '办学城市'],
    provinceLocation: ['provincelocation', '高校所在省', '院校所在省', '学校所在省', '所在省'],
    cityTier: ['citytier', '城市层级', '城市级别', '城市等级'],
    postgradRate: ['postgradrate', '保研率', '推免率', '保研比例'],
    disciplineGrade: ['disciplinegrade', '学科评估', '学科等级', '评估等级'],
    groupCode: ['groupcode', '专业组', '专业组代号', '专业组代码', '组号', '院校专业组代码', '院校专业组'],
    groupName: ['groupname', '专业组名称', '组名', '专业组简称'],
    subjectReq: ['subjectreq', '选科要求', '选科', '选考科目', '科目要求', '再选科目要求'],
    currentYear: ['currentyear', '当年年份', '报考年份', '招生年份', '年份'],
    currentPlanCount: ['currentplancount', '当年计划数', '2027计划数', '计划数', '招生计划', '计划人数', '招生人数'],
    lastYear: ['lastyear', '去年年份', '参考年份', '历史年份'],
    lastMinScore: ['lastminscore', '去年最低分', '2026最低分', '2026投档分', '最低分', '投档分', '分数线'],
    lastMinRank: ['lastminrank', '去年最低位次', '2026最低位次', '2026位次', '最低位次', '投档位次', '位次', '最低排名'],
    lastPlanCount: ['lastplancount', '去年计划数', '2026计划数', '上年计划数'],
    lastMajors: ['lastmajors', '去年专业列表', '2026专业列表', '上年专业列表'],
    currentMajors: ['currentmajors', '当年专业列表', '2027专业列表', '专业列表', '包含专业', '组内专业', '招生专业'],
    tuition: ['tuition', '学费', '年学费', '收费标准'],
    oldGaokaoRefRank: ['oldgaokaorefrank', '老高考参考位次', '老高考等效位次', '2024参考位次'],
  },
  'major-details': {
    province: ['province', '省份', '省', '报考省份', '生源地'],
    batchType: ['batchtype', '批次', '录取批次', '招生批次'],
    universityCode: ['universitycode', '院校代码', '高校代码', '学校代码', '院校代号', '招生代码'],
    universityName: ['universityname', '院校名称', '高校名称', '学校名称', '学校', '高校', '院校'],
    universityTiers: ['universitytiers', '院校层次', '高校层次', '学校层次', '院校标签', '层次'],
    city: ['city', '城市', '所在城市', '办学城市'],
    provinceLocation: ['provincelocation', '高校所在省', '院校所在省', '学校所在省', '所在省'],
    cityTier: ['citytier', '城市层级', '城市级别', '城市等级'],
    postgradRate: ['postgradrate', '保研率', '推免率', '保研比例'],
    disciplineGrade: ['disciplinegrade', '学科评估', '学科等级'],
    groupCode: ['groupcode', '专业组', '专业组代号', '专业组代码', '组号', '院校专业组代码', '院校专业组'],
    groupName: ['groupname', '专业组名称', '组名'],
    subjectReq: ['subjectreq', '选科要求', '选科', '选考科目', '科目要求', '再选科目要求'],
    majorCode: ['majorcode', '专业代码', '专业代号'],
    majorName: ['majorname', '专业名称', '具体专业', '招生专业', '专业'],
    category: ['category', '专业类', '专业大类', '学科门类', '类别'],
    planCount: ['plancount', '计划数', '招生计划', '计划人数', '招生人数', '2027计划数'],
    tuition: ['tuition', '学费', '年学费', '收费标准'],
    minScore2026: ['minscore2026', '2026最低分', '2026分', '2026投档分', '2026录取最低分', '26最低分', '最低分'],
    minRank2026: ['minrank2026', '2026最低位次', '2026位次', '2026排名', '2026最低排名', '26最低位次', '26位次', '最低位次', '位次'],
    minScore2025: ['minscore2025', '2025最低分', '2025分', '2025投档分', '2025录取最低分', '25最低分'],
    minRank2025: ['minrank2025', '2025最低位次', '2025位次', '2025排名', '2025最低排名', '25最低位次', '25位次'],
  },
};

function normalizeHeaderToken(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .replace(/[（(][^）)]*[）)]/g, '') // 去除单位括号如 (元/年) （分）
    .replace(/[\s_\-·:：/]+/g, '')
    .trim()
    .toLowerCase();
}

function mapRowsBySchema(
  rows: Record<string, string>[],
  kind: ImportSchemaKind,
): {
  normalizedRows: Record<string, string>[];
  mappedHeaders: Record<string, string>;
} {
  const aliases = HEADER_ALIASES[kind];
  const lookup = new Map<string, string>();
  Object.entries(aliases).forEach(([canonical, list]) => {
    lookup.set(normalizeHeaderToken(canonical), canonical);
    for (const a of list) {
      lookup.set(normalizeHeaderToken(a), canonical);
    }
  });

  const mappedHeaders: Record<string, string> = {};
  const normalizedRows = rows.map((rawRow) => {
    const out: Record<string, string> = {};
    for (const [rawKey, rawVal] of Object.entries(rawRow)) {
      const token = normalizeHeaderToken(rawKey);
      const canonical = lookup.get(token);
      if (canonical) {
        if (rawKey.trim() !== canonical) {
          mappedHeaders[rawKey.trim()] = canonical;
        }
        // 若已有标准英文字段则不覆盖，否则写入
        if (out[canonical] === undefined || out[canonical] === '') {
          out[canonical] = (rawVal ?? '').trim();
        }
      } else {
        out[rawKey] = (rawVal ?? '').trim();
      }
    }
    return out;
  });

  return { normalizedRows, mappedHeaders };
}

function cleanProvinceValue(raw: string | undefined, autoFixSet: Set<string>): ProvinceCode | '' {
  const t = (raw || '').trim();
  if (!t) return '';
  const upper = t.toUpperCase();
  if (upper === 'SN' || upper === 'HN') return upper;
  if (/^(陕西省?|陕|SHAANXI)$/i.test(t)) {
    autoFixSet.add(`省份“${t}”已自动归一化为 SN（陕西）`);
    return 'SN';
  }
  if (/^(湖南省?|湘|HUNAN)$/i.test(t)) {
    autoFixSet.add(`省份“${t}”已自动归一化为 HN（湖南）`);
    return 'HN';
  }
  return upper as ProvinceCode;
}

function cleanBatchValue(raw: string | undefined, autoFixSet: Set<string>): BatchType {
  const t = (raw || '').trim();
  if (!t) return '本科普通批';
  if (VALID_BATCHES.has(t as BatchType)) return t as BatchType;
  if (/普通批|本科批|普通本科/.test(t)) {
    autoFixSet.add(`批次“${t}”已自动归一化为 本科普通批`);
    return '本科普通批';
  }
  if (/提前批/.test(t)) {
    autoFixSet.add(`批次“${t}”已自动归一化为 本科提前批`);
    return '本科提前批';
  }
  if (/中外合/.test(t)) {
    autoFixSet.add(`批次“${t}”已自动归一化为 中外合作`);
    return '中外合作';
  }
  return t as BatchType;
}

function cleanSubjectReqValue(
  raw: string | undefined,
  autoFixSet: Set<string>,
): SubjectRequirement | '' {
  const t = (raw || '').trim();
  if (!t) return '';
  if (VALID_SUBJECT_REQS.has(t as SubjectRequirement)) return t as SubjectRequirement;
  const compact = t.replace(/[\s+＋、,，/和与及再选首选科目要求()（）\[\]【】]+/g, '');
  if (/物.*化.*生|物化生/.test(compact)) {
    autoFixSet.add(`选科“${t}”已自动归一化为 物理+化学+生物`);
    return '物理+化学+生物';
  }
  if (/物.*化|物化/.test(compact)) {
    autoFixSet.add(`选科“${t}”已自动归一化为 物理+化学`);
    return '物理+化学';
  }
  if (/物.*生|物生/.test(compact)) {
    autoFixSet.add(`选科“${t}”已自动归一化为 物理+生物`);
    return '物理+生物';
  }
  if (/物|不限/.test(compact) && !/历史/.test(compact)) {
    autoFixSet.add(`选科“${t}”已自动归一化为 物理不限`);
    return '物理不限';
  }
  return t as SubjectRequirement;
}

function parseCleanNumber(
  raw: string | undefined,
  autoFixSet: Set<string>,
  fieldLabel: string,
): number {
  const t = (raw || '').trim();
  if (!t) return Number.NaN;
  const direct = Number(t);
  if (Number.isFinite(direct)) return direct;
  const cleaned = t
    .replace(/[,，\s]/g, '')
    .replace(/^[第约~≈¥￥]+/, '')
    .replace(/(分|名|位|人|元\/年|元|\/年|年|%)$/, '');
  const parsed = Number(cleaned);
  if (Number.isFinite(parsed) && cleaned !== '') {
    autoFixSet.add(`${fieldLabel}列已自动清洗单位/千分位（如“${t}”→ ${parsed}）`);
    return parsed;
  }
  return Number.NaN;
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * 原则 10（防脏数据与防返工）：强 Schema 校验一分一段导入数据（支持中文表头、脏格式清洗与分/位填反自愈）
 */
export function validateRankBandRows(
  rows: Record<string, string>[],
): ImportValidationResult<RankBandEntry> {
  const { normalizedRows, mappedHeaders } = mapRowsBySchema(rows, 'rank-bands');
  const autoFixSet = new Set<string>();
  const issues: ImportValidationIssue[] = [];
  const acceptedRows: RankBandEntry[] = [];

  normalizedRows.forEach((row, idx) => {
    const rowNum = idx + 2;
    const province = cleanProvinceValue(row.province, autoFixSet) as ProvinceCode;
    const year = parseCleanNumber(row.year, autoFixSet, '年份');
    let score = parseCleanNumber(row.score, autoFixSet, '分数');
    const count = parseCleanNumber(row.count || '0', autoFixSet, '本段人数');
    let cumulativeRank = parseCleanNumber(row.cumulativeRank, autoFixSet, '累计位次');

    // 常见家长填表失误自愈：分数和累计位次两列填反（如分数填 5850、位次填 627）
    if (
      Number.isFinite(score) &&
      Number.isFinite(cumulativeRank) &&
      score > 750 &&
      cumulativeRank >= 100 &&
      cumulativeRank <= 750
    ) {
      autoFixSet.add(
        `第 ${rowNum} 行检测到分数(${score})与位次(${cumulativeRank})疑似填反，已自动互换，请导入后复核`,
      );
      [score, cumulativeRank] = [cumulativeRank, score];
    }

    let rowOk = true;
    if (!VALID_PROVINCES.has(province)) {
      issues.push({
        row: rowNum,
        field: 'province',
        message: `仅支持 SN(陕西) 或 HN(湖南)，当前为 "${row.province ?? ''}"`,
      });
      rowOk = false;
    }
    if (!Number.isInteger(year) || year < 2021 || year > 2027) {
      issues.push({
        row: rowNum,
        field: 'year',
        message: `年份非法（应为 2021~2027），当前为 "${row.year ?? ''}"`,
      });
      rowOk = false;
    }
    if (!Number.isFinite(score) || score < 100 || score > 750) {
      issues.push({
        row: rowNum,
        field: 'score',
        message: `分数必须在 100~750 之间，当前为 "${row.score ?? ''}"`,
      });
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
        provenance: 'official_exact',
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
    mappedHeaders,
    autoFixNotes: Array.from(autoFixSet),
  };
}

/**
 * 强 Schema 校验院校专业组 CSV / Excel 导入数据（支持窄带中文模板与自动清洗）
 */
export function validateMajorGroupRows(
  rows: Record<string, string>[],
): ImportValidationResult<MajorGroup> {
  const { normalizedRows, mappedHeaders } = mapRowsBySchema(rows, 'major-groups');
  const autoFixSet = new Set<string>();
  const issues: ImportValidationIssue[] = [];
  const acceptedRows: MajorGroup[] = [];
  const verifiedDate = todayIsoDate();

  normalizedRows.forEach((row, idx) => {
    const rowNum = idx + 2;
    const province = cleanProvinceValue(row.province, autoFixSet) as ProvinceCode;
    const batchType = cleanBatchValue(row.batchType, autoFixSet);
    const universityName = (row.universityName || '').trim();
    const groupCode = (row.groupCode || '').trim();
    const subjectReq = cleanSubjectReqValue(row.subjectReq, autoFixSet) as SubjectRequirement;
    const currentYear = parseCleanNumber(row.currentYear || '2027', autoFixSet, '当年年份');
    const currentPlanCount = parseCleanNumber(row.currentPlanCount, autoFixSet, '计划数');
    const lastYear = parseCleanNumber(row.lastYear || '2026', autoFixSet, '去年年份');
    let lastMinScore = parseCleanNumber(row.lastMinScore, autoFixSet, '去年最低分');
    let lastMinRank = parseCleanNumber(row.lastMinRank, autoFixSet, '去年最低位次');
    const lastPlanCount = parseCleanNumber(
      row.lastPlanCount || String(currentPlanCount || ''),
      autoFixSet,
      '去年计划数',
    );
    const tuition = parseCleanNumber(row.tuition || '5500', autoFixSet, '学费');
    const postgradRate = parseCleanNumber(row.postgradRate || '10', autoFixSet, '保研率');

    if (
      Number.isFinite(lastMinScore) &&
      Number.isFinite(lastMinRank) &&
      lastMinScore > 750 &&
      lastMinRank >= 100 &&
      lastMinRank <= 750
    ) {
      autoFixSet.add(
        `第 ${rowNum} 行（${universityName || '未命名'}）检测到分数(${lastMinScore})与位次(${lastMinRank})疑似填反，已自动互换`,
      );
      [lastMinScore, lastMinRank] = [lastMinRank, lastMinScore];
    }

    const currentMajorsRaw = (row.currentMajors || '')
      .split(/[|;；、,，]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const lastMajorsRaw = (row.lastMajors || row.currentMajors || '')
      .split(/[|;；、,，]/)
      .map((s) => s.trim())
      .filter(Boolean);

    let rowOk = true;
    if (!VALID_PROVINCES.has(province)) {
      issues.push({ row: rowNum, field: 'province', message: `省份须为 SN(陕西) 或 HN(湖南)` });
      rowOk = false;
    }
    if (!VALID_BATCHES.has(batchType)) {
      issues.push({ row: rowNum, field: 'batchType', message: `批次非法：${batchType}` });
      rowOk = false;
    }
    if (!universityName || !groupCode) {
      issues.push({
        row: rowNum,
        field: 'universityName/groupCode',
        message: `高校名称与专业组代号不能为空`,
      });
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
      issues.push({
        row: rowNum,
        field: 'currentMajors',
        message: `专业列表不能为空（用 |、; 或顿号分隔）`,
      });
      rowOk = false;
    }

    if (rowOk) {
      const perMajorPlan = Math.max(1, Math.round(currentPlanCount / currentMajorsRaw.length));
      const cityTierRaw = (row.cityTier || '省会/二线').trim();
      const cityTier: MajorGroup['cityTier'] =
        cityTierRaw === '一线' || cityTierRaw === '新一线' || cityTierRaw === '省会/二线'
          ? cityTierRaw
          : '其他';
      const oldRefRank = row.oldGaokaoRefRank
        ? parseCleanNumber(row.oldGaokaoRefRank, autoFixSet, '老高考参考位次')
        : Number.NaN;

      acceptedRows.push({
        id: `${province}-${(row.universityCode || universityName).trim()}-${groupCode}`,
        province,
        batchType,
        universityCode: (row.universityCode || '99999').trim(),
        universityName,
        universityTiers: (row.universityTiers || '普通本科')
          .split(/[|;；,、]/)
          .map((s) => s.trim())
          .filter(Boolean),
        city: (row.city || '未知').trim(),
        provinceLocation: (row.provinceLocation || '').trim(),
        cityTier,
        postgradRate: Number.isFinite(postgradRate) ? postgradRate : 10,
        disciplineGrade: (row.disciplineGrade || 'B').trim(),
        groupCode,
        groupName: (row.groupName || `${universityName}${groupCode}`).trim(),
        subjectReq,
        currentYear: Number.isFinite(currentYear) ? Math.round(currentYear) : 2027,
        currentPlanCount: Math.round(currentPlanCount),
        majors: currentMajorsRaw.map((name, mIdx) => ({
          majorCode: `${groupCode}-M${mIdx + 1}`,
          name,
          category: '导入专业',
          planCount: perMajorPlan,
          tuition: Number.isFinite(tuition) ? Math.round(tuition) : 5500,
          studyYears: name.includes('临床') || name.includes('口腔') || name.includes('建筑') ? 5 : 4,
          employmentScore: 76,
          postgradFriendly: 75,
          tags: ['用户导入'],
        })),
        history: [
          {
            year: Number.isFinite(lastYear) ? Math.round(lastYear) : 2026,
            minScore: Number.isFinite(lastMinScore) ? lastMinScore : 550,
            minRank: Math.round(lastMinRank),
            planCount:
              Number.isFinite(lastPlanCount) && lastPlanCount > 0
                ? Math.round(lastPlanCount)
                : Math.round(currentPlanCount),
            majors: lastMajorsRaw,
            subjectReq,
            provenance: 'official_exact',
            sourceNote: `用户官方表导入（${verifiedDate}）`,
          },
        ],
        oldGaokaoRefRank: Number.isFinite(oldRefRank) && oldRefRank > 0 ? Math.round(oldRefRank) : undefined,
        isDemoData: false,
        dataProvenance: 'official_exact',
        dataSourceNote: `用户官方专业组表导入（${verifiedDate}）`,
        dataVerifiedAt: verifiedDate,
      });
    }
  });

  return {
    valid: issues.length === 0 && acceptedRows.length > 0,
    totalRows: rows.length,
    acceptedRows,
    issues,
    mappedHeaders,
    autoFixNotes: Array.from(autoFixSet),
  };
}

/**
 * 强 Schema 校验“物理类全专业逐校逐专业 25/26 历史实录明细”CSV / Excel，并自动聚合组装为 MajorGroup[]
 * 支持中文表头、脏格式清洗与分/位填反自愈，绝不拿 2026 位次冒充 2025 历史数据！
 */
export function validateMajorDetailRows(
  rows: Record<string, string>[],
): ImportValidationResult<MajorGroup> {
  const { normalizedRows, mappedHeaders } = mapRowsBySchema(rows, 'major-details');
  const autoFixSet = new Set<string>();
  const issues: ImportValidationIssue[] = [];
  const grouped = new Map<string, MajorGroup>();
  const verifiedDate = todayIsoDate();

  normalizedRows.forEach((row, idx) => {
    const rowNum = idx + 2;
    const province = cleanProvinceValue(row.province, autoFixSet) as ProvinceCode;
    const batchType = cleanBatchValue(row.batchType, autoFixSet);
    const universityName = (row.universityName || '').trim();
    const universityCode = (row.universityCode || universityName).trim();
    const groupCode = (row.groupCode || '').trim();
    const subjectReq = cleanSubjectReqValue(row.subjectReq, autoFixSet) as SubjectRequirement;
    const majorName = (row.majorName || '').trim();
    const planCount = parseCleanNumber(row.planCount || '10', autoFixSet, '计划数');
    const tuition = parseCleanNumber(row.tuition || '5500', autoFixSet, '学费');
    let minRank2026 = parseCleanNumber(row.minRank2026, autoFixSet, '2026最低位次');
    let minScore2026 = row.minScore2026
      ? parseCleanNumber(row.minScore2026, autoFixSet, '2026最低分')
      : 0;

    if (
      Number.isFinite(minScore2026) &&
      Number.isFinite(minRank2026) &&
      minScore2026 > 750 &&
      minRank2026 >= 100 &&
      minRank2026 <= 750
    ) {
      autoFixSet.add(
        `第 ${rowNum} 行（${universityName}·${majorName}）2026分数(${minScore2026})与位次(${minRank2026})疑似填反，已自动互换`,
      );
      [minScore2026, minRank2026] = [minRank2026, minScore2026];
    }

    // 防数据伪造铁律：未提供 2025 列时绝不拿 2026 位次冒充 2025 历史数据
    let rawRank2025 = row.minRank2025
      ? parseCleanNumber(row.minRank2025, autoFixSet, '2025最低位次')
      : Number.NaN;
    let rawScore2025 = row.minScore2025
      ? parseCleanNumber(row.minScore2025, autoFixSet, '2025最低分')
      : Number.NaN;

    if (
      Number.isFinite(rawScore2025) &&
      Number.isFinite(rawRank2025) &&
      rawScore2025 > 750 &&
      rawRank2025 >= 100 &&
      rawRank2025 <= 750
    ) {
      autoFixSet.add(
        `第 ${rowNum} 行（${universityName}·${majorName}）2025分数(${rawScore2025})与位次(${rawRank2025})疑似填反，已自动互换`,
      );
      [rawScore2025, rawRank2025] = [rawRank2025, rawScore2025];
    }

    const has2025Rank = Number.isFinite(rawRank2025) && rawRank2025 > 0;
    const minRank2025 = has2025Rank ? Math.round(rawRank2025) : undefined;
    const minScore2025 =
      has2025Rank && Number.isFinite(rawScore2025) && rawScore2025 > 0 ? rawScore2025 : undefined;

    let ok = true;
    if (!VALID_PROVINCES.has(province)) {
      issues.push({ row: rowNum, field: 'province', message: `省份须为 SN(陕西) 或 HN(湖南)` });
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
    const cleanScore26 = Number.isFinite(minScore2026) && minScore2026 > 0 ? minScore2026 : 0;
    const majorItem = {
      majorCode: (row.majorCode || `${groupCode}-M${(existing?.majors.length ?? 0) + 1}`).trim(),
      name: majorName,
      category: (row.category || '物理类专业').trim(),
      planCount: Number.isFinite(planCount) && planCount > 0 ? Math.round(planCount) : 10,
      tuition: Number.isFinite(tuition) && tuition >= 0 ? Math.round(tuition) : 5500,
      studyYears: /临床|口腔|建筑|城乡规划|动物医学/.test(majorName) ? 5 : 4,
      lastYearMinRank: Math.round(minRank2026),
      lastYearMinScore: cleanScore26 > 0 ? cleanScore26 : undefined,
      history2026Rank: Math.round(minRank2026),
      history2026Score: cleanScore26 > 0 ? cleanScore26 : undefined,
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
      const postgradRate = parseCleanNumber(row.postgradRate || '12', autoFixSet, '保研率');
      const historyList: MajorGroup['history'] = [
        {
          year: 2026,
          minScore: cleanScore26,
          minRank: majorItem.history2026Rank!,
          planCount: majorItem.planCount,
          majors: [majorName],
          subjectReq,
          provenance: 'official_exact',
          sourceNote: `用户官方逐专业明细导入（${verifiedDate}）`,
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
          provenance: 'official_exact',
          sourceNote: `用户官方逐专业明细导入（${verifiedDate}）`,
        });
      }
      grouped.set(groupId, {
        id: groupId,
        province,
        batchType,
        universityCode,
        universityName,
        universityTiers: (row.universityTiers || '普通本科')
          .split(/[|;；,、]/)
          .map((s) => s.trim())
          .filter(Boolean),
        city: (row.city || '未知').trim(),
        provinceLocation: (row.provinceLocation || '').trim(),
        cityTier,
        postgradRate: Number.isFinite(postgradRate) ? postgradRate : 12,
        disciplineGrade: (row.disciplineGrade || 'B').trim(),
        groupCode,
        groupName: (row.groupName || `${universityName}${groupCode}`).trim(),
        subjectReq,
        currentYear: 2027,
        currentPlanCount: majorItem.planCount,
        majors: [majorItem],
        history: historyList,
        isDemoData: false,
        dataProvenance: 'official_exact',
        dataSourceNote: `用户官方逐专业明细导入（${verifiedDate}）`,
        dataVerifiedAt: verifiedDate,
      });
    } else {
      existing.majors.push(majorItem);
      existing.currentPlanCount += majorItem.planCount;
      const h26 = existing.history.find((h) => h.year === 2026)!;
      h26.planCount += majorItem.planCount;
      if (!h26.majors.includes(majorName)) h26.majors.push(majorName);
      if (majorItem.history2026Rank! > h26.minRank) {
        h26.minRank = majorItem.history2026Rank!;
        if (cleanScore26 > 0) h26.minScore = cleanScore26;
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
            provenance: 'official_exact',
            sourceNote: `用户官方逐专业明细导入（${verifiedDate}）`,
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
    mappedHeaders,
    autoFixNotes: Array.from(autoFixSet),
  };
}
