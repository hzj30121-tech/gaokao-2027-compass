import type {
  CareerGoal,
  CareerPlaybookAssessment,
  GroupEvaluation,
  IndustryChannel,
  MajorGroup,
} from './types';

export interface CareerGoalMeta {
  key: CareerGoal;
  label: string;
  shortLabel: string;
  corePriority: string;
  recommendedPreset: '均衡攻守流' | '985保研名校流' | '核心工科就业流' | '医学体制稳健流';
  goldenRule: string;
}

export const CAREER_GOAL_META: Record<CareerGoal, CareerGoalMeta> = {
  direct_employment: {
    key: 'direct_employment',
    label: '本科直接就业（央国企 / 电网 / 大厂技术岗）',
    shortLabel: '本科直接就业',
    corePriority: '专业技术壁垒 > 行业强校/城市 > 院校虚名',
    recommendedPreset: '核心工科就业流',
    goldenRule:
      '普通家庭优先选电气电网、计算机/芯片、国防军工、铁路轨交等有硬门槛的行业强校，坚决避开高学历壁垒的“生化环材+纯理学”混编组。',
  },
  postgrad_985: {
    key: 'postgrad_985',
    label: '深造保研（冲击顶尖名校硕博 / 科研院所）',
    shortLabel: '985保研深造',
    corePriority: '985高保研率平台（25%~46%）> 学科实力 > 城市',
    recommendedPreset: '985保研名校流',
    goldenRule:
      '保研名额高度向 985 与头部 211 集中（普通双非往往不足 5%）；3,000–10,000 位次善用 985 同源异地校区（哈工大威海/东秦/山大威海）可显著放大保研杠杆。',
  },
  civil_service_xuandiao: {
    key: 'civil_service_xuandiao',
    label: '体制考公与省定向选调（法财计汉 + 985 门槛）',
    shortLabel: '考公与定向选调',
    corePriority: '985 定向选调资质 + 考公大类专业（法/财/计/汉）',
    recommendedPreset: '均衡攻守流',
    goldenRule:
      '各省定向选调生高度锁定 985/C9（含同源毕业证异地校区）；若分数落于 211 段，则以计算机、法学、会计/财管、财税等考公岗位最多的专业为核心。',
  },
  medical_long_cycle: {
    key: 'medical_long_cycle',
    label: '医学长周期路线（三甲临床 / 口腔 / 规培一体）',
    shortLabel: '医学长周期',
    corePriority: '5+3一体化 / 八年制（含规培） > 附属三甲实力 > 城市',
    recommendedPreset: '医学体制稳健流',
    goldenRule:
      '临床医学“5年制”与“5+3一体化/八年制”有本质分水岭：普通 5 年制必须做好考研+3年规培（8年以上周期）与家庭经济托底准备；且严格复核色弱/色盲/800度近视红线。',
  },
};

/**
 * 反共识纠偏清单：剥离面向 500-580 分大众的直播情绪话术，校正 3,000–10,000 位次高分段的真实决策边界
 */
export const HIGH_RANK_COUNTER_CONSENSUS: Array<{
  myth: string;
  correction: string;
  applicableBoundary: string;
}> = [
  {
    myth: '误区 1：把“宁选一线双非、不选偏远 211/985”生搬到 625–655 分段',
    correction:
      '该法则主要适用于 520–585 分无保研希望的中分段。在 3,000–10,000 位次，西工大/哈工大/西交/中南/兰大等拥有 25%–46% 保研率与省级定向选调白名单，放弃 985/强211 去双非会永久失去保研与选调入场券。',
    applicableBoundary: '仅当明确不读研、不考选调且冲一线大厂 IT 时，才用杭电/南邮/深大等强行业双非作为尾部保底。',
  },
  {
    myth: '误区 2：一刀切拉黑“机械 / 自动化 / 通信”，忽视院校分层与产业升级',
    correction:
      '普通双非的机械/通信确实易落入车间运维，但 985/强211（华科/西交/湖大/中南/哈工大/西电/北交）的机械车辆与自动化已深度绑定新能源车企、机器人、半导体装备与国防院所，起薪与职业寿命完全不在同一维度。',
    applicableBoundary: '是否拉黑机械/自动化，必须叠加“院校层次 ≥ 行业211”与“是否计划读研”两个条件联合判断。',
  },
  {
    myth: '误区 3：抱侥幸心理“低分进名校冷门组 / 中外合作，大一再转专业”',
    correction:
      '多数 985 热门专业（计算机/电气/临床）转入名额极少且要求大一绩点前 5%–10%；且所有中外合作办学专业按章程原则上严禁转入普通类。宁可降半档选纯净专业组，也绝不拿四年未来赌转专业。',
    applicableBoundary: '只有章程明确写明“大一转出零门槛”的少数高校（如西工大/中科大等）才可将转专业作为次级备选，仍不可作为主策略。',
  },
];

const POWER_GRID_UNIVERSITIES = [
  '清华大学',
  '西安交通大学',
  '浙江大学',
  '华中科技大学',
  '武汉大学',
  '重庆大学',
  '华北电力大学',
  '东北电力大学',
  '上海电力大学',
  '长沙理工大学',
  '三峡大学',
  '合肥工业大学',
  '西南交通大学',
  '山东大学',
  '湖南大学',
  '哈尔滨工业大学',
  '东南大学',
  '上海交通大学',
];

const DEFENSE_SEVEN_UNIVERSITIES = [
  '北京航空航天大学',
  '北京理工大学',
  '哈尔滨工业大学',
  '西北工业大学',
  '南京航空航天大学',
  '南京理工大学',
  '哈尔滨工程大学',
  '国防科技大学',
];

const TELECOM_IC_UNIVERSITIES = [
  '电子科技大学',
  '西安电子科技大学',
  '北京邮电大学',
  '南京邮电大学',
  '杭州电子科技大学',
  '重庆邮电大学',
  '西安邮电大学',
];

const RAIL_UNIVERSITIES = [
  '北京交通大学',
  '西南交通大学',
  '中南大学',
  '同济大学',
  '兰州交通大学',
  '大连交通大学',
  '石家庄铁道大学',
];

export function assessGroupCareerPlaybook(
  group: MajorGroup,
  ev?: GroupEvaluation,
  careerGoal: CareerGoal = 'direct_employment',
): CareerPlaybookAssessment {
  const channels: IndustryChannel[] = [];
  const majorNames = group.majors.map((m) => m.name);
  const allMajorText = majorNames.join(' ');
  const uniName = group.universityName;

  // 1. 国家电网 / 能源央企
  const hasPowerMajor = /(电气|智能电网|储能|能源与动力|核工程|新能源)/.test(allMajorText);
  if (hasPowerMajor && POWER_GRID_UNIVERSITIES.some((u) => uniName.includes(u))) {
    channels.push('国家电网/能源央企');
  }

  // 2. 国防军工科研院所
  if (DEFENSE_SEVEN_UNIVERSITIES.some((u) => uniName.includes(u))) {
    channels.push('国防军工科研院所');
  }

  // 3. 两电一邮 / 芯片大厂
  const hasItIcMajor = /(计算机|软件|人工智能|微电子|集成电路|电子信息|通信|网络空间安全)/.test(
    allMajorText,
  );
  if (
    hasItIcMajor &&
    (TELECOM_IC_UNIVERSITIES.some((u) => uniName.includes(u)) ||
      group.universityTiers.includes('985') ||
      group.universityTiers.includes('985异地校区'))
  ) {
    channels.push('两电一邮/芯片大厂');
  }

  // 4. 铁路轨交央企系
  const hasRailMajor = /(交通运输|轨道交通|车辆工程|电气|自动化|通信)/.test(allMajorText);
  if (hasRailMajor && RAIL_UNIVERSITIES.some((u) => uniName.includes(u))) {
    channels.push('铁路轨交央企系');
  }

  // 5. 985 定向选调池（含同源毕业证 985 异地校区）
  if (
    group.universityTiers.includes('985') ||
    group.universityTiers.includes('C9') ||
    group.universityTiers.includes('985异地校区')
  ) {
    channels.push('985定向选调池');
  }

  // 6. 考公核心专业（法学/财会财税/计算机网安/汉语言）
  if (/(法学|会计|财务管理|审计|财政|税收|汉语言|计算机|网络空间安全|行政管理)/.test(allMajorText)) {
    channels.push('考公核心专业');
  }

  // 7. 医学 5+3 / 八年制规培一体
  const hasMedIntegrated = /(5\+3|八年制|本博贯通)/.test(allMajorText) && /(临床|口腔)/.test(allMajorText);
  if (hasMedIntegrated) {
    channels.push('医学5+3/八年制规培');
  }

  // 8. 名校异地校区套利
  if (
    group.universityTiers.includes('985异地校区') ||
    group.universityTiers.includes('211异地校区') ||
    uniName.includes('保定')
  ) {
    channels.push('名校异地校区套利');
  }

  // ===== 4 类峰学高频爆雷点检测 =====
  // A. 大类分流二次内卷陷阱
  const hasBroadLabel =
    /(试验班|实验班|大类|综合理工|大混组)/.test(group.groupName) ||
    majorNames.some((n) => /类$/.test(n));
  const empScores = group.majors.map((m) => m.employmentScore);
  const empSpread =
    empScores.length > 1 ? Math.max(...empScores) - Math.min(...empScores) : 0;
  const hasPitMajor = /(土木|环境|化工|材料|农学|林学|地质|矿业|生物科学|生物技术)/.test(
    allMajorText,
  );
  const poisonPct = ev?.poisonPillPct ?? 0;
  const broadStreamingRisk =
    hasBroadLabel && group.majors.length >= 2 && (poisonPct >= 20 || (empSpread >= 15 && hasPitMajor));
  const broadStreamingDetail = broadStreamingRisk
    ? `该组含大类/试验班培养且内部冷热跨度大（就业景气差 ${empSpread} 分，含传统/冷门专业），进校后大一绩点分流存在被挤出热门方向的风险。`
    : undefined;

  // B. 普通 5 年制临床/口腔医学未含 5+3 规培提醒
  const hasMed5YrOnly =
    /(临床医学|口腔医学|麻醉学|医学影像学)/.test(allMajorText) && !hasMedIntegrated;

  // C. 中外合作不可转专业提醒
  const noTransferCoopTrap =
    group.batchType === '中外合作' ||
    /中外合作|国际学院/.test(group.groupName + allMajorText);

  // D. 毕业出口路径适配度评估
  let careerFitVerdict: CareerPlaybookAssessment['careerFitVerdict'] = '中性可选';
  let careerFitReason = '与当前毕业路径无明显冲突，可按常规位次与纯净度综合比较。';

  if (careerGoal === 'direct_employment') {
    const avgEmp =
      empScores.reduce((s, x) => s + x, 0) / Math.max(1, empScores.length);
    const strongIndustry =
      channels.includes('国家电网/能源央企') ||
      channels.includes('两电一邮/芯片大厂') ||
      channels.includes('国防军工科研院所') ||
      channels.includes('铁路轨交央企系');
    if (strongIndustry && poisonPct < 25 && avgEmp >= 87) {
      careerFitVerdict = '高度契合';
      careerFitReason = `命中硬核就业直通车（${channels.filter((c) => c !== '985定向选调池').slice(0, 2).join(' + ')}），本科毕业即可对接央国企/大厂技术岗。`;
    } else if (hasMed5YrOnly || (hasPitMajor && avgEmp < 82) || poisonPct >= 40) {
      careerFitVerdict = '路径错配预警';
      careerFitReason = hasMed5YrOnly
        ? '您当前设为“本科直接就业”，但 5 年制临床/口腔本科难进三甲，通常必须读研+规培。'
        : '组内偏重高学历壁垒/传统冷门专业，与“本科直接高薪就业”目标存在错配。';
    }
  } else if (careerGoal === 'postgrad_985') {
    if (
      (channels.includes('985定向选调池') || group.postgradRate >= 24) &&
      group.postgradRate >= 20
    ) {
      careerFitVerdict = '高度契合';
      careerFitReason = `保研率约 ${group.postgradRate}%，具备强平台深造与推免跳板优势。`;
    } else if (group.postgradRate < 14 && !group.universityTiers.includes('211')) {
      careerFitVerdict = '路径错配预警';
      careerFitReason = `该校保研率偏低（约 ${group.postgradRate}%），若以保研深造为核心目标，建议优先换 985（含异地校区）或强 211。`;
    }
  } else if (careerGoal === 'civil_service_xuandiao') {
    if (channels.includes('985定向选调池') && channels.includes('考公核心专业')) {
      careerFitVerdict = '高度契合';
      careerFitReason = '兼具 985 定向选调入场券与考公岗位大户专业，体制路线双保险。';
    } else if (channels.includes('985定向选调池') || channels.includes('考公核心专业')) {
      careerFitVerdict = '高度契合';
      careerFitReason = channels.includes('985定向选调池')
        ? '具备 985 定向选调资格，可直接走省直/市直选调生通道。'
        : '命中法学/财会/计算机/汉语言等考公高频岗位专业。';
    } else {
      careerFitVerdict = '路径错配预警';
      careerFitReason = '既不在 985 定向选调核心池、组内也缺少考公大户专业，考编仅能报“三不限”高竞争岗。';
    }
  } else if (careerGoal === 'medical_long_cycle') {
    if (hasMedIntegrated) {
      careerFitVerdict = '高度契合';
      careerFitReason = '5+3 一体化/八年制直通规培与硕士/博士学位，规避普通 5 年制考研断层。';
    } else if (hasMed5YrOnly) {
      careerFitVerdict = '中性可选';
      careerFitReason = '属 5 年制临床/口腔，需在本科期间冲击考研与三甲规培。';
    } else if (/(药学|生物医学工程|动物医学)/.test(allMajorText)) {
      careerFitVerdict = '中性可选';
      careerFitReason = '属于大健康/医药交叉方向，可作为医学志愿的备选梯度。';
    }
  }

  return {
    channels,
    broadStreamingRisk,
    broadStreamingDetail,
    med5yrPostgradNote: hasMed5YrOnly,
    noTransferCoopTrap,
    careerFitVerdict,
    careerFitReason,
  };
}
