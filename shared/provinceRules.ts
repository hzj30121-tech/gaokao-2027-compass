import type {
  ProvinceCode,
  ProvinceRuleOverride,
  SubjectCode,
  SubjectRequirement,
} from './types';

export interface ProvinceRuleConfig {
  code: ProvinceCode;
  name: string;
  modeName: string;
  newGaokaoStartYear: number;
  comparableStartYear: number;
  maxParallelGroups: number;
  maxMajorsPerGroup: number;
  filingRatioPct: number;
  tieBreakerOrder: string[];
  specialNotes: string[];
  /** 历史样本浅时自动放大的位次不确定性系数 */
  baseUncertaintyFactor: number;
  /** 若由方案 B 政策审批台热覆盖生效，记录来源与生效年份 */
  activeOverrideMeta?: {
    effectiveYear: number;
    updatedAt: string;
    sourceNote: string;
  };
}

export const PROVINCE_RULES: Record<ProvinceCode, ProvinceRuleConfig> = {
  SN: {
    code: 'SN',
    name: '陕西省',
    modeName: '3+1+2 · 院校专业组平行志愿',
    newGaokaoStartYear: 2025,
    comparableStartYear: 2025,
    maxParallelGroups: 45,
    maxMajorsPerGroup: 6,
    filingRatioPct: 100,
    tieBreakerOrder: [
      '文化课总成绩',
      '语文+数学两科之和',
      '语文或数学单科最高分',
      '外语单科成绩',
      '首选科目（物理）成绩',
      '再选科目单科最高分',
      '再选科目单科次高分',
    ],
    specialNotes: [
      '2025年为陕西新高考元年，截至2027年仅积累 2025、2026 两年专业组历史样本，需高度警惕次年拆组/并组与大小年波动。',
      '本科普通批设 45 个院校专业组平行志愿，每组 6 个专业 + 1 个组内服从调剂栏；严格按 100% 投档，退档即滑入征集志愿。',
      '系统自动对陕西样本启用“专业组 Diff 审计 + 置信度分级 + 老高考等效位次交叉锚定”。',
    ],
    baseUncertaintyFactor: 1.25,
  },
  HN: {
    code: 'HN',
    name: '湖南省',
    modeName: '3+1+2 · 院校专业组平行志愿',
    newGaokaoStartYear: 2021,
    comparableStartYear: 2024,
    maxParallelGroups: 45,
    maxMajorsPerGroup: 6,
    filingRatioPct: 105,
    tieBreakerOrder: [
      '总分（含政策加分）',
      '语文+数学两科之和',
      '语文或数学单科最高分',
      '外语单科成绩',
      '首选科目（物理）成绩',
      '再选科目单科最高分',
      '再选科目单科次高分',
    ],
    specialNotes: [
      '湖南虽自 2021 年实施新高考，但 2024 年起执行教育部新版选科要求（理工农医普遍锁定“物理+化学”），2024~2026 年为强可比窗口。',
      '本科普通批设 45 个院校专业组平行志愿，每组 6 个专业 + 组内服从调剂；调档比例上限 105%，2026 起高校专项已并入本科批平行志愿。',
      '高分段考生可同步关注本科批特殊类型志愿栏（如中南大学综合评价）与本科提前批机会。',
    ],
    baseUncertaintyFactor: 1.0,
  },
};

export function checkSubjectEligibility(
  candidateSubjects: SubjectCode[],
  requirement: SubjectRequirement,
): boolean {
  const has = (s: SubjectCode) => candidateSubjects.includes(s);
  switch (requirement) {
    case '物理不限':
      return has('物理');
    case '物理+化学':
      return has('物理') && has('化学');
    case '物理+生物':
      return has('物理') && has('生物');
    case '物理+化学+生物':
      return has('物理') && has('化学') && has('生物');
    default:
      return false;
  }
}

/**
 * 校验并合并 2027 省规则热覆盖（确保非法数值绝不能污染核心引擎）
 */
export function validateProvinceRuleOverride(
  patch: Partial<ProvinceRuleOverride>,
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (patch.maxParallelGroups !== undefined) {
    if (
      !Number.isInteger(patch.maxParallelGroups) ||
      patch.maxParallelGroups < 5 ||
      patch.maxParallelGroups > 120
    ) {
      errors.push('平行志愿数量必须为 5–120 之间的整数');
    }
  }
  if (patch.maxMajorsPerGroup !== undefined) {
    if (
      !Number.isInteger(patch.maxMajorsPerGroup) ||
      patch.maxMajorsPerGroup < 1 ||
      patch.maxMajorsPerGroup > 12
    ) {
      errors.push('组内专业志愿上限必须为 1–12 之间的整数');
    }
  }
  if (patch.filingRatioPct !== undefined) {
    if (
      !Number.isFinite(patch.filingRatioPct) ||
      patch.filingRatioPct < 100 ||
      patch.filingRatioPct > 120
    ) {
      errors.push('投档比例上限必须为 100–120 之间的合法百分比');
    }
  }
  return { valid: errors.length === 0, errors };
}

export function resolveProvinceRules(
  overrides?: Partial<Record<ProvinceCode, ProvinceRuleOverride>>,
): Record<ProvinceCode, ProvinceRuleConfig> {
  const mergeOne = (code: ProvinceCode): ProvinceRuleConfig => {
    const base = PROVINCE_RULES[code];
    const ov = overrides?.[code];
    if (!ov) return base;
    const check = validateProvinceRuleOverride(ov);
    if (!check.valid) return base;
    return {
      ...base,
      maxParallelGroups: ov.maxParallelGroups ?? base.maxParallelGroups,
      maxMajorsPerGroup: ov.maxMajorsPerGroup ?? base.maxMajorsPerGroup,
      filingRatioPct: ov.filingRatioPct ?? base.filingRatioPct,
      specialNotes:
        ov.specialNotes && ov.specialNotes.length > 0 ? ov.specialNotes : base.specialNotes,
      activeOverrideMeta: {
        effectiveYear: ov.effectiveYear,
        updatedAt: ov.updatedAt,
        sourceNote: ov.sourceNote,
      },
    };
  };
  return {
    SN: mergeOne('SN'),
    HN: mergeOne('HN'),
  };
}
