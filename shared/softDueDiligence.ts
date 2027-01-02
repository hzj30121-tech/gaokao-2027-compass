import type {
  CandidateProfile,
  MajorGroup,
  SoftCheckKey,
  SoftDueDiligenceRecord,
  SoftDueDiligenceStatus,
} from './types';

export interface SoftCheckDefinition {
  key: SoftCheckKey;
  label: string;
  shortLabel: string;
  question: string;
  redFlagHint: string;
}

/**
 * 终选校 5 项“招生章程之外”软排雷尽调维度（借鉴 ZeoxCode/gaokao-advisor-skill 家长与孩子视角）
 */
export const SOFT_CHECK_ITEMS: SoftCheckDefinition[] = [
  {
    key: 'campusLife',
    label: '校区位置与住宿生活',
    shortLabel: '校区住宿',
    question: '大一至大四实际在哪个校区？离主城/医院多远？宿舍几人间、有无空调独卫与断电限制？',
    redFlagHint: '重点防范“宣传写主城名校，实际四年全在荒郊新校区/异地分校”或硬件落差极大。',
  },
  {
    key: 'transferReality',
    label: '转专业真实落地门槛',
    shortLabel: '转专业实操',
    question: '章程写“可转专业”之外，近两年热门院系（计算机/电气/电子）真实转入名额与绩点/降级要求如何？',
    redFlagHint: '不少高校“转出不限”但热门学院“转入极卷且须降一级重读”，切忌盲赌进校再转。',
  },
  {
    key: 'streamingReality',
    label: '大类分流与保底风险',
    shortLabel: '大类分流',
    question: '若是大类招生，大一下/大二按绩点还是高考分分流？组内最冷门专业占多少比例、真实去向如何？',
    redFlagHint: '若大类里混着 30% 以上不可接受的垫底专业且按大一 GPA 竞争，分流内卷极重。',
  },
  {
    key: 'postgradAndCulture',
    label: '学院保研与校风行政',
    shortLabel: '保研校风',
    question: '目标专业所在学院的真实保研率（非全校均值）、评奖透明度、给分友好度及行政办事效率如何？',
    redFlagHint: '部分高校全校保研率高全靠拔尖班/基础学科拉动，普通工科班保研率可能腰斩。',
  },
  {
    key: 'safetyAndReputation',
    label: '底线安全与危机应对',
    shortLabel: '底线舆情',
    question: '近 5 年有无重大校园安全/管理舆情或异常退学维权？出事时校方是公开担责整改还是压舆情？',
    redFlagHint: '联网核查时务必区分「权威通报/已证实」与「匿名传闻」，只作风险参考不盲信孤证。',
  },
];

export const SOFT_STATUS_META: Record<
  SoftDueDiligenceStatus,
  { label: string; next: SoftDueDiligenceStatus; badgeClass: string }
> = {
  unchecked: {
    label: '待核查',
    next: 'pass',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  pass: {
    label: '✓ 通过',
    next: 'caution',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  caution: {
    label: '⚠ 存疑',
    next: 'blocker',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
  },
  blocker: {
    label: '✕ 一票否决',
    next: 'unchecked',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
  },
};

export function createEmptySoftDiligence(group: MajorGroup): SoftDueDiligenceRecord {
  return {
    groupId: group.id,
    universityName: group.universityName,
    checks: {
      campusLife: 'unchecked',
      transferReality: 'unchecked',
      streamingReality: 'unchecked',
      postgradAndCulture: 'unchecked',
      safetyAndReputation: 'unchecked',
    },
    notes: '',
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function summarizeSoftDiligence(record?: SoftDueDiligenceRecord): {
  total: number;
  checkedCount: number;
  passCount: number;
  cautionCount: number;
  blockerCount: number;
  blockerLabels: string[];
  cautionLabels: string[];
} {
  const total = SOFT_CHECK_ITEMS.length;
  if (!record) {
    return {
      total,
      checkedCount: 0,
      passCount: 0,
      cautionCount: 0,
      blockerCount: 0,
      blockerLabels: [],
      cautionLabels: [],
    };
  }
  let passCount = 0;
  let cautionCount = 0;
  let blockerCount = 0;
  const blockerLabels: string[] = [];
  const cautionLabels: string[] = [];

  for (const item of SOFT_CHECK_ITEMS) {
    const st = record.checks[item.key] ?? 'unchecked';
    if (st === 'pass') passCount++;
    else if (st === 'caution') {
      cautionCount++;
      cautionLabels.push(item.shortLabel);
    } else if (st === 'blocker') {
      blockerCount++;
      blockerLabels.push(item.shortLabel);
    }
  }

  return {
    total,
    checkedCount: passCount + cautionCount + blockerCount,
    passCount,
    cautionCount,
    blockerCount,
    blockerLabels,
    cautionLabels,
  };
}

/**
 * 一键生成“反滤镜 AI 深度尽调提示词”，供复制到 Gemini / DeepSeek / WorkBuddy 联网深扒终选校
 */
export function buildAiDueDiligencePrompt(
  group: MajorGroup,
  candidate: CandidateProfile,
): string {
  const provName = candidate.province === 'SN' ? '陕西省' : '湖南省';
  const activePt = candidate.scenarios[candidate.activeScenario];
  const majorNames = group.majors.map((m) => m.name).join('、');

  return [
    `请作为站在「考生与家长」立场的反滤镜高考尽调顾问，对我正在考虑的 2027 终选院校专业组做一次深度排雷尽调。`,
    `严禁复述招生简章宣传套话；每条结论必须标注【已证实 / 待核实 / 仅网络传闻】并说明依据，没有公开证据直接说“无公开数据”。`,
    '',
    `【考生与目标组信息】`,
    `- 考生省份与位次：${provName}（${candidate.subjects.join('+')}），参考位次约 ${activePt.rank} 名`,
    `- 目标院校与专业组：${group.universityName} ${group.groupCode}（${group.groupName}，位于${group.city}）`,
    `- 组内专业：${majorNames}`,
    candidate.blacklistMajors.length > 0
      ? `- 考生绝对排斥专业：${candidate.blacklistMajors.join('、')}`
      : '',
    '',
    `【请逐项给出硬核核查结果（表格 + 要点）】`,
    `1. 校区位置与住宿生活：该专业组大一至大四实际在哪个校区？离主城/医院交通如何？宿舍几人间、独卫空调及晚间断电/食堂真实口碑？`,
    `2. 转专业真实落地门槛：近 2 年从本组转入该校计算机/电子/电气等王牌学院的真实成功率、绩点要求、是否需要降级？`,
    `3. 大类分流与调剂风险：若组内含大类或混装专业，分流规则（按大一 GPA 还是高考分）与垫底专业的真实去向如何？`,
    `4. 对应学院真实保研率与校风：不要给全校均值，请核查上述专业所在学院近 2 年真实保研比例、给分与评奖生态、行政是否官僚？`,
    `5. 底线安全与舆情核查：近 5 年有无公开的校园安全/管理争议/异常退学维权事件？校方应对方式是否公开透明？`,
    '',
    `最后请直接给出结论：【建议保留 / 谨慎降序 / 建议一票否决】及 3 条最关键的实地或电话招办核实问题。`,
  ]
    .filter((line) => line !== undefined)
    .join('\n');
}
