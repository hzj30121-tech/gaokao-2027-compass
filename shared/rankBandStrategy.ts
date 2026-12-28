import type {
  CandidateProfile,
  EliteStrategyPreset,
  GroupEvaluation,
  MajorItem,
  PortfolioSlot,
  ProvinceCode,
  RankSubBandProfile,
} from './types';

/**
 * 针对陕西 / 湖南 物化生 3,000 ~ 10,000 位次的精细化子带策略诊断引擎
 * 第一性原理：3000-10000 名不是匀质区间，而是 3 个截然不同的博弈子带
 */
export function analyzeEliteRankStrategy(
  province: ProvinceCode,
  rank: number,
): RankSubBandProfile {
  const isSN = province === 'SN';
  const rushRange: [number, number] = [Math.max(100, Math.round(rank * 0.68)), Math.round(rank * 0.92)];
  const stableRange: [number, number] = [Math.round(rank * 0.92), Math.round(rank * 1.18)];
  const safeRange: [number, number] = [Math.round(rank * 1.18), Math.round(rank * 1.48)];
  const floorRange: [number, number] = [Math.round(rank * 1.48), Math.round(rank * 2.15)];

  // 子带 1：3000 - 4500 名（中上游 985 博弈带）
  if (rank >= 2500 && rank <= 4500) {
    return {
      bandKey: 'top_985',
      label: '3,000 – 4,500 名 · 中上游 985 与顶流王牌博弈带',
      rankRangeText: `当前位次 ${rank.toLocaleString()} 名（全省物化生约前 2%~3%）`,
      coreDilemma: isSN
        ? '核心博弈：【头部/中上游 985 混编组（西交边缘/华科/成电/西工大/川大/重大，靠高保研+转专业）】vs【中坚 985/顶流 211 纯计算机电气组（西工大/中南/西电/北邮/南航核心组，稳拿高薪王牌）】。'
        : '核心博弈：【冲刺外省中上游 985（东南/武大/华科/中山/同济部分组）】vs【稳拿国防科大/中南大学王牌工科与湘雅临床/成电/北邮核心组】。',
      recommendedGradient: {
        rushCount: 10,
        stableCount: 18,
        safeCount: 11,
        floorCount: 6,
        rushRankRange: rushRange,
        stableRankRange: stableRange,
        safeRankRange: safeRange,
        floorRankRange: floorRange,
      },
      pathwayAdvice: [
        {
          track: '强基计划（4月报名）',
          fitLevel: '强推荐',
          summary: isSN
            ? '极具性价比！可瞄准西交/西工大/华科/同济/北航/中南等中上游 985 强基，实现降 10~20 分冲高半档平台；前提是能接受基础学科培养。'
            : '高胜率入围带！可瞄准华五边缘/中坚 985（中南/华科/武大/东南/中山等）强基计划，务必要提前研读转段与专业限制。',
        },
        {
          track: '综合评价 / 港澳高校',
          fitLevel: '强推荐',
          summary: isSN
            ? '建议同步申南科大、上科大、港中深，作为普通批之外的高保研/国际化双保险。'
            : '【湖南核心红利】务必报中南大学综合评价 + 南科大/上科大/港中深，相当于多一次低风险冲刺王牌专业的机会。',
        },
        {
          track: '提前批（军校/公师）',
          fitLevel: '可尝试',
          summary:
            '若体检视力色觉全优且有军旅意愿，国防科技大学指挥/非指挥专业性价比极高；否则不必为公费师范牺牲高分段自由度。',
        },
        {
          track: '中外合作降分套利',
          fitLevel: '谨慎评估',
          summary:
            '该分段裸分已能读优质 985/顶尖 211 正规组，除非家庭预算宽裕且目标明确冲刺华五/北理/成电中外合作，否则优先普通组。',
        },
      ],
      topTraps: [
        '高分误踩“985 大混组调剂毒丸”：为了学校名气冲进含土木/环境/材料的混组，压线被调剂且大一转专业名额受限。',
        '陕西 2025/2026 仅 2 年浅样本下，误把去年带冷门专业的 985 混组低位次，当成 2027 年纯信息拆组后的位次。',
        '强基计划或提前批未想清楚即确认，考超常后被低一档强基锁档截胡。',
      ],
    };
  }

  // 子带 2：4501 - 7500 名（985 守门员 & 顶尖 211 黄金带）
  if (rank > 4500 && rank <= 7500) {
    return {
      bandKey: 'mid_985_top_211',
      label: '4,500 – 7,500 名 · 985 守门员与顶尖 211 黄金交锋带',
      rankRangeText: `当前位次 ${rank.toLocaleString()} 名（985 门槛与两电一邮/强工 211 十字路口）`,
      coreDilemma: isSN
        ? '核心博弈：【末流/中西部 985（兰大/东北大/海大/西农/重大边缘，换 985 牌子与 25%+ 保研率）】vs【顶流行业 211 王牌纯组（西电/南航/南理工/北交/武理/合工大计算机电气通信，换顶级就业与零调剂雷）】。'
        : '核心博弈：【冲稳中南/湖大常规组及外省中下游 985（吉大/山大/大工/兰大/东北大）】vs【锁死西电/北交/南航/南理工/两财一贸顶尖 211 王牌纯净专业组】。',
      recommendedGradient: {
        rushCount: 10,
        stableCount: 18,
        safeCount: 11,
        floorCount: 6,
        rushRankRange: rushRange,
        stableRankRange: stableRange,
        safeRankRange: safeRange,
        floorRankRange: floorRange,
      },
      pathwayAdvice: [
        {
          track: '强基计划（4月报名）',
          fitLevel: '强推荐',
          summary:
            '这是“用强基摸中游 985”的最佳位次区间！重点看兰大、东北大、海大、川大、吉大、山大、中南、湖大、西农等强基，切忌盲目好高骛远报华五浪费唯一名额。',
        },
        {
          track: '综合评价 / 专项计划',
          fitLevel: '强推荐',
          summary: isSN
            ? '南科大/上科大/昆山杜克极具竞争力；若有农村户籍，国家/高校专项可直接把录取上限抬升至中上游 985！'
            : '湖南考生优先冲中南大学综合评价 + 南科大/上科大；若有农村专项资格，本科批内可直接套利中上游 985。',
        },
        {
          track: '提前批（军校/公师）',
          fitLevel: '可尝试',
          summary:
            '体检达标可重点关注军校非指挥技术类与军队医学；若看重体制稳定与免学费，部属公费师范（陕师大/华中师大/东北师大）是极高性价比选项。',
        },
        {
          track: '中外合作降分套利',
          fitLevel: '可尝试',
          summary:
            '若家庭能承受 6~8 万/年学费且英语 ≥ 115，可用此位次降分套利成电/北交/西电/中南/湖大等 985/顶流 211 中外合作计算机通信组（注意不可转出限制）。',
        },
      ],
      topTraps: [
        '典型致命失误：为了“985”三个字盲目冲进大混编毒丸组，结果被调剂到黑名单专业，且既不愿读研又转不了专业。',
        '忽视“不服从调剂”的毁灭性后果：陕/湘一轮投档，只要一个中段志愿不服从调剂被退档，整张 45 志愿表瞬间作废直接掉入征集志愿！',
        '临床医学（5+3/五年制）物化生专属优势被忽略，或色弱考生误报含化学/临床/微电子受限组。',
      ],
    };
  }

  // 子带 3：7501 - 10500 名（优质 211 全覆盖 & 特殊赛道套利带）
  if (rank > 7500 && rank <= 11500) {
    return {
      bandKey: 'strong_211_arbitrage',
      label: '7,500 – 10,000 名 · 优质 211 全覆盖与特殊赛道套利带',
      rankRangeText: `当前位次 ${rank.toLocaleString()} 名（纯 211 主力落点与 985 边缘套利带）`,
      coreDilemma: isSN
        ? '核心博弈：【211 牌子 + 相对纯净工科（西北大学/武理/合工大/西南交大/长安大学/陕师大）】vs【双非/双一流行业顶流纯净高薪组（南邮/杭电/重邮/深大计算机通信电气，就业反杀普通 211 冷门组）】。'
        : '核心博弈：【纯 211 优势专业组（武理/暨大/西南交大/合工大/湖师大/北科大边缘）】vs【南邮/杭电/重邮/湘潭大学双一流纯净王牌组 + 985 中外合作/专项套利】。',
      recommendedGradient: {
        rushCount: 9,
        stableCount: 18,
        safeCount: 12,
        floorCount: 6,
        rushRankRange: rushRange,
        stableRankRange: stableRange,
        safeRankRange: safeRange,
        floorRankRange: floorRange,
      },
      pathwayAdvice: [
        {
          track: '强基计划（4月报名）',
          fitLevel: '可尝试',
          summary:
            '适合瞄准入围位次相对友好的 985（如西农、兰大、海大、东北大、中民大等），当做低成本冲 985 抽奖券，但切勿投入过多复习精力影响高考裸分。',
        },
        {
          track: '综合评价 / 高校专项',
          fitLevel: '强推荐',
          summary:
            '农村户籍考生务必用足国家/地方/高校专项（该位次专项常能稳进 985 或顶流 211！）；普通户籍可评估中外合办/综评院校。',
        },
        {
          track: '提前批（公费师范/军校）',
          fitLevel: '强推荐',
          summary: isSN
            ? '陕西师范大学（211）本研衔接公费师范、优师计划及军校技术类在该分段性价比拉满，兼顾 211 学历、免学费与编制保障。'
            : '部属公费师范、军校技术类与定向培养在该分段属于高质量保底+上跃组合。',
        },
        {
          track: '中外合作降分套利',
          fitLevel: '可尝试',
          summary:
            '家庭经济宽裕且英语单科达标时，可借中外合作办学（如西电/中南/湖大/武理/合工大中外合作组）实现向上跨越 3000~5000 位次！',
        },
      ],
      topTraps: [
        '被“985 尾部高毒丸组”诱惑：宁要 211/行业强校 100% 纯净计算机/电气/通信，也慎选调剂毒丸 >45% 的名校冷门大混组。',
        '陕西拆组踩雷：例如某本地 211（如西北大学/长安大学）若将冷门专业拆出形成纯信息组，2027 位次会大幅前移，绝对不能拿去年混组位次保底！',
        '兜底不够厚：1 万名附近考生密度陡增（每差 5 分就是 2000+ 名次），末尾必须留足到 1.6万~2.2万名的纯净兜底专业组。',
      ],
    };
  }

  // 区间外延伸兜底（比如用户调到 <2500 或 >11500 时仍给出合理专业建议）
  return {
    bandKey: 'outside_band',
    label:
      rank < 2500
        ? '全省前 2,500 名 · 顶尖 C9 / 华五 / 中坚九校核心冲刺带'
        : '11,500 名以后 · 行业特色强校与高纯净专业优选带',
    rankRangeText: `当前位次 ${rank.toLocaleString()} 名（已超出 3,000–10,000 核心聚焦带，系统自动切换自适应梯度）`,
    coreDilemma:
      rank < 2500
        ? '重点围绕 C9/华五/中坚九校核心工科、拔尖实验班与强基计划精细择校，严防高分段盲目冲刺被调剂至不感兴趣的大类。'
        : '重点以“专业就业硬实力 + 行业认可度（电网/通信/软件/医学/机械）+ 100% 零毒丸纯净度”为第一原则，拒绝盲目追高名气而牺牲专业。',
    recommendedGradient: {
      rushCount: 8,
      stableCount: 18,
      safeCount: 12,
      floorCount: 7,
      rushRankRange: rushRange,
      stableRankRange: stableRange,
      safeRankRange: safeRange,
      floorRankRange: floorRange,
    },
    pathwayAdvice: [
      {
        track: '强基 / 综合评价',
        fitLevel: rank < 2500 ? '强推荐' : '谨慎评估',
        summary:
          rank < 2500
            ? '冲刺清北华五强基与综评的黄金位次，务必重视 4 月强基网申与校测准备。'
            : '重点把精力聚焦普通批精准专业组筛选与提前批公费师范/地方专项机会。',
      },
      {
        track: '普通本科批 45 平行志愿',
        fitLevel: '强推荐',
        summary: '坚持“冲稳保兜底”四段严格单调梯度，确保全表滑档率 ≤ 2% 且 Linter 零红灯。',
      },
    ],
    topTraps: [
      '切忌跨年直接比原始分，始终以当年一分一段表等价位次为唯一基准。',
      '确保所有填报专业组均已完成《招生章程》单科与体检排雷。',
    ],
  };
}

/**
 * 面向 3,000–10,000 位次物化生考生的 4 套优选志愿组合生成器
 */
export function generateEliteStrategySlots(
  evaluations: GroupEvaluation[],
  preset: EliteStrategyPreset,
  candidate: CandidateProfile,
  maxSlots = 15,
): PortfolioSlot[] {
  const activeRank = candidate.scenarios[candidate.activeScenario].rank;
  const usable = evaluations.filter(
    (e) =>
      e.eligibleBySubjects &&
      !e.blockedByCity &&
      !e.blockedByBatch &&
      // 非“985保研名校流”严守学费上限，允许明确预算内的中外合作
      (!e.blockedByTuition || preset === '985保研名校流') &&
      e.medicalConflicts.length === 0 &&
      e.singleSubjectConflicts.length === 0 &&
      // 位次射程过滤：避免塞入完全不可能（prob < 0.06）的无效志愿
      e.standaloneAdmitProb >= 0.06,
  );

  const scoreItem = (e: GroupEvaluation): number => {
    const is985 = e.group.universityTiers.includes('985') || e.group.universityTiers.includes('C9');
    const is211 = e.group.universityTiers.includes('211');
    const hasMedicineOrGov = e.group.majors.some((m) =>
      /临床|口腔|电气|公费师范|核工程|交通运输/.test(m.name),
    );
    const hasCoreTech = e.group.majors.some((m) =>
      /计算机|软件|电子|通信|微电子|集成电路|人工智能|电气|自动化/.test(m.name),
    );

    switch (preset) {
      case '985保研名校流':
        return (
          e.scoreBreakdown.prestige * 0.48 +
          e.scoreBreakdown.postgrad * 0.32 +
          e.purityPct * 0.2 +
          (is985 ? 12 : is211 ? 4 : 0)
        );
      case '核心工科就业流':
        return (
          e.scoreBreakdown.majorEmployment * 0.42 +
          e.purityPct * 0.38 +
          e.scoreBreakdown.city * 0.1 +
          e.scoreBreakdown.prestige * 0.1 +
          (hasCoreTech ? 10 : -15) -
          e.poisonPillPct * 0.55
        );
      case '医学体制稳健流':
        return (
          e.purityPct * 0.35 +
          e.scoreBreakdown.majorEmployment * 0.3 +
          e.scoreBreakdown.postgrad * 0.2 +
          e.scoreBreakdown.prestige * 0.15 +
          (hasMedicineOrGov ? 18 : -6) +
          (e.group.batchType === '本科提前批' ? 8 : 0)
        );
      case '均衡攻守流':
      default:
        return (
          e.compositeScore +
          (e.purityPct >= 85 ? 6 : 0) -
          (e.diffReport.confidence === '低' && e.strategyTag === '保' ? 10 : 0)
        );
    }
  };

  const filteredByPreset = usable.filter((e) => {
    if (preset === '核心工科就业流' && e.poisonPillPct >= 35) return false;
    if (preset === '均衡攻守流' && e.poisonPillPct >= 55) return false;
    return true;
  });

  const pool = filteredByPreset.length >= 6 ? filteredByPreset : usable;

  const rush = pool
    .filter((e) => e.strategyTag === '冲')
    .sort((a, b) => scoreItem(b) - scoreItem(a));
  const stable = pool
    .filter((e) => e.strategyTag === '稳')
    .sort((a, b) => scoreItem(b) - scoreItem(a));
  const safe = pool
    .filter((e) => e.strategyTag === '保')
    .sort((a, b) => scoreItem(b) - scoreItem(a));
  const floor = pool
    .filter((e) => e.strategyTag === '兜底')
    .sort((a, b) => b.purityPct - a.purityPct || scoreItem(b) - scoreItem(a));

  const picked = [
    ...rush.slice(0, Math.max(2, Math.round(maxSlots * 0.25))),
    ...stable.slice(0, Math.max(4, Math.round(maxSlots * 0.38))),
    ...safe.slice(0, Math.max(3, Math.round(maxSlots * 0.22))),
    ...floor.slice(0, Math.max(2, Math.round(maxSlots * 0.15))),
  ];

  // 如果某档样本少导致总数不足，从剩余池补齐并保持位次合理
  const pickedIds = new Set(picked.map((p) => p.group.id));
  if (picked.length < maxSlots) {
    const rest = pool
      .filter((e) => !pickedIds.has(e.group.id))
      .sort(
        (a, b) =>
          Math.abs(a.projectedMinRank - activeRank) - Math.abs(b.projectedMinRank - activeRank),
      );
    picked.push(...rest.slice(0, maxSlots - picked.length));
  }

  // 严格按预测位次升序排列（杜绝平行志愿倒挂）
  picked.sort((a, b) => a.projectedMinRank - b.projectedMinRank);

  return picked.slice(0, maxSlots).map((ev, idx) => {
    const sortedMajors: MajorItem[] = [...ev.group.majors].sort((a, b) => {
      const aBlack = ev.blacklistedMajorsInGroup.includes(a.name) ? 1 : 0;
      const bBlack = ev.blacklistedMajorsInGroup.includes(b.name) ? 1 : 0;
      if (aBlack !== bBlack) return aBlack - bBlack;
      const aPref = ev.preferredMajorsInGroup.includes(a.name) ? 1 : 0;
      const bPref = ev.preferredMajorsInGroup.includes(b.name) ? 1 : 0;
      if (aPref !== bPref) return bPref - aPref;
      return b.employmentScore - a.employmentScore;
    });

    return {
      order: idx + 1,
      groupId: ev.group.id,
      majorOrder: sortedMajors.slice(0, 6).map((m) => m.majorCode),
      obeyAdjustment: true,
    };
  });
}
