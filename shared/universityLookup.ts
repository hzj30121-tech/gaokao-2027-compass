import { classifyMajorDiscipline } from './disciplineCatalog';
import { evaluateMajorGroup } from './purityAndFilter';
import { rankToScore, scoreToRank } from './rankConverter';
import type {
  CandidateProfile,
  DisciplineBucket,
  GroupEvaluation,
  MajorGroup,
  ProvinceCode,
  RankBandEntry,
  ScenarioKey,
} from './types';

/** 常见高校简称/别称映射表，方便家长直接搜“华电”“清北”“华五”“西电”“中南”等命中目标校 */
const UNIVERSITY_ALIAS_MAP: Record<string, string[]> = {
  北京大学: ['北大', 'pku', '10001'],
  中国人民大学: ['人大', 'ruc', '10002'],
  清华大学: ['清华', 'thu', '10003'],
  北京航空航天大学: ['北航', 'buaa', '10006'],
  北京理工大学: ['北理', '北理工', 'bit', '10007'],
  南开大学: ['南开', 'nku', '10055'],
  天津大学: ['天大', 'tju', '10056'],
  大连理工大学: ['大工', 'dlut', '10141'],
  东北大学: ['东北大', '东大沈阳', 'neu', '10145'],
  吉林大学: ['吉大', 'jlu', '10183'],
  哈尔滨工业大学: ['哈工大', 'hit', '10213'],
  '哈尔滨工业大学（深圳）': ['哈深', '哈工大深圳', 'hitsz', '18213'],
  '哈尔滨工业大学（威海）': ['哈威', '哈工大威海', 'hitwh', '19213'],
  东北大学秦皇岛分校: ['东秦', '东北大学秦皇岛', 'neuq', '19145'],
  '山东大学（威海）': ['山大威海', 'sduwh', '19422'],
  '大连理工大学（盘锦校区）': ['大工盘锦', 'dlutpj', '19141'],
  '合肥工业大学（宣城校区）': ['合工大宣城', 'hfutxc', '19359'],
  复旦大学: ['复旦', 'fdu', '10246'],
  同济大学: ['同济', 'tongji', '10247'],
  上海交通大学: ['上交', '上交大', 'sjtu', '10248'],
  华东师范大学: ['华师大', '华东师大', 'ecnu', '10269'],
  南京大学: ['南大', 'nju', '10284'],
  东南大学: ['东南', 'seu', '10286'],
  浙江大学: ['浙大', 'zju', '10335'],
  中国科学技术大学: ['中科大', '科大', 'ustc', '10358'],
  厦门大学: ['厦大', 'xmu', '10384'],
  山东大学: ['山大', 'sdu', '10422'],
  中国海洋大学: ['海大', 'ouc', '10423'],
  华南理工大学: ['华工', '华南理工', 'scut', '10561'],
  中山大学: ['中大', 'sysu', '10558'],
  四川大学: ['川大', 'scu', '10610'],
  重庆大学: ['重大', 'cqu', '10611'],
  兰州大学: ['兰大', 'lzu', '10730'],
  上海财经大学: ['上财', 'sufe', '10272'],
  上海外国语大学: ['上外', 'sisu', '10271'],
  上海大学: ['上大', 'shu', '10280'],
  苏州大学: ['苏大', 'suda', '10285'],
  河海大学: ['河海', 'hhu', '10294'],
  中国矿业大学: ['矿大', 'cumt', '10290', '11413'],
  中国石油大学: ['石油', '石大', 'cup', '10425', '11414'],
  北京交通大学: ['北交', '北交大', 'bjtu', '10004'],
  北京科技大学: ['北科', '北科大', 'ustb', '10008'],
  北京化工大学: ['北化', 'buct', '10010'],
  华东理工大学: ['华理', 'ecust', '10251'],
  南京师范大学: ['南师', '南师大', 'njnu', '10319'],
  郑州大学: ['郑大', 'zzu', '10459'],
  暨南大学: ['暨大', 'jnu', '10559'],
  华中农业大学: ['华农', 'hzau', '10504'],
  西南财经大学: ['西财', 'swufe', '10651'],
  北京协和医学院: ['协和', 'pumc', '10023'],
  中国科学院大学: ['国科大', 'ucas', '14430'],
  上海科技大学: ['上科大', 'shanghaitech', '14423'],
  南方科技大学: ['南科大', 'sustech', '14325'],
  空军军医大学: ['空军军医', '四医大', '西京', '91032'],
  海军军医大学: ['海军军医', '二医大', '91030'],
  华北电力大学: ['华电', '华北电力', 'ncepu', '10054', '10079'],
  西安交通大学: ['西交', '西交大', 'xjtu', '10698'],
  西北工业大学: ['西工大', '西工', 'nwpu', '10699'],
  西安电子科技大学: ['西电', 'xidian', '10701'],
  西北大学: ['西大', '西北大', 'nwu', '10697'],
  长安大学: ['长大', '长安大', 'chd', '10710'],
  电子科技大学: ['成电', 'uestc', '10614'],
  北京邮电大学: ['北邮', 'bupt', '10013'],
  中南大学: ['中南', '湘雅', 'csu', '10533'],
  湖南大学: ['湖大', 'hnu', '10532'],
  国防科技大学: ['国防科大', 'nudt', '91002'],
  武汉大学: ['武大', 'whu', '10486'],
  华中科技大学: ['华科', 'hust', '10487'],
  西北农林科技大学: ['西农', 'nwafu', '10712'],
  陕西师范大学: ['陕师大', 'snnu', '10718'],
  华中师范大学: ['华师', 'ccnu', '10511'],
  北京师范大学: ['北师大', 'bnu', '10027'],
  南京航空航天大学: ['南航', 'nuaa', '10287'],
  南京理工大学: ['南理工', 'njust', '10288'],
  哈尔滨工程大学: ['哈工程', 'heu', '10217'],
  中央财经大学: ['央财', 'cufe', '10034'],
  对外经济贸易大学: ['贸大', 'uibe', '10036'],
  中国政法大学: ['法大', 'cupl', '10053'],
  中南财经政法大学: ['中南财大', 'zuel', '10520'],
  中国农业大学: ['中农', 'cau', '10019'],
  中国地质大学: ['地大', 'cug', '10491', '11415'],
  南京信息工程大学: ['南信大', 'nuist', '10300'],
  南京邮电大学: ['南邮', 'njupt', '10293'],
  杭州电子科技大学: ['杭电', 'hdu', '10336'],
  重庆邮电大学: ['重邮', 'cqupt', '10617'],
  合肥工业大学: ['合工大', 'hfut', '10359'],
  武汉理工大学: ['武理', 'whut', '10497'],
  西南交通大学: ['西南交大', 'swjtu', '10613'],
  长沙理工大学: ['长理', 'csust', '10536'],
  西安理工大学: ['西理', 'xaut', '10700'],
  西安邮电大学: ['西邮', 'xupt', '11664'],
  西安建筑科技大学: ['西建大', 'xauat', '10703'],
};

export interface UniversityDirectoryItem {
  universityName: string;
  universityCode: string;
  universityTiers: string[];
  city: string;
  provinceLocation: string;
  postgradRate: number;
  groupCount: number;
  realCalibratedCount: number;
  totalPlanCount: number;
  minScore2026: number | null;
  maxScore2026: number | null;
  minRank2026: number | null;
  maxRank2026: number | null;
  subjectReqs: string[];
}

export interface GroupScenarioFit {
  scenario: ScenarioKey;
  label: string;
  candidateScore: number;
  candidateRank: number;
  margin2026Rank: number | null;
  status: '稳录' | '可冲/压线' | '偏高' | '无26数据';
}

export interface UniversityGroupDetail {
  group: MajorGroup;
  evaluation: GroupEvaluation;
  minScore2026: number | null;
  minRank2026: number | null;
  plan2026: number | null;
  minScore2025: number | null;
  minRank2025: number | null;
  plan2025: number | null;
  scenarioFits: GroupScenarioFit[];
  majorsWithDiscipline: Array<{
    majorCode: string;
    name: string;
    discipline: DisciplineBucket;
    planCount: number;
    tuition: number;
    studyYears: number;
    score2026: number | null;
    rank2026: number | null;
    score2025: number | null;
    rank2025: number | null;
    medicalRestrictions?: string[];
    singleSubjectMinText?: string;
    isBlacklisted: boolean;
    isPreferred: boolean;
  }>;
}

export interface UniversityAdmissionProfile {
  universityName: string;
  universityCode: string;
  universityTiers: string[];
  city: string;
  provinceLocation: string;
  postgradRate: number;
  disciplineGrade: string;
  province: ProvinceCode;
  groupCount: number;
  totalPlan2027: number;
  totalPlan2026: number;
  scoreSpan2026: [number, number] | null;
  rankSpan2026: [number, number] | null;
  subjectReqs: string[];
  batches: string[];
  groups: UniversityGroupDetail[];
}

function matchesUniversityQuery(group: MajorGroup, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  if (
    group.universityName.toLowerCase().includes(q) ||
    group.universityCode.toLowerCase().includes(q) ||
    group.groupName.toLowerCase().includes(q)
  ) {
    return true;
  }
  for (const [baseName, aliases] of Object.entries(UNIVERSITY_ALIAS_MAP)) {
    if (group.universityName.includes(baseName)) {
      if (aliases.some((a) => a.toLowerCase().includes(q) || q.includes(a.toLowerCase()))) {
        return true;
      }
    }
  }
  return false;
}

/**
 * 列出某省全部可查高校清单（按校区独立归组，便于一目了然浏览与点击切换）
 */
export function listUniversitiesInProvince(
  province: ProvinceCode,
  groups: MajorGroup[],
  rankBands: RankBandEntry[],
): UniversityDirectoryItem[] {
  const provGroups = groups.filter((g) => g.province === province);
  const byUni = new Map<string, MajorGroup[]>();

  for (const g of provGroups) {
    const key = g.universityName;
    const list = byUni.get(key) ?? [];
    list.push(g);
    byUni.set(key, list);
  }

  return Array.from(byUni.entries())
    .map(([universityName, list]) => {
      const first = list[0];
      const scores26: number[] = [];
      const ranks26: number[] = [];
      const reqs = new Set<string>();
      let totalPlan = 0;

      for (const g of list) {
        totalPlan += g.currentPlanCount;
        reqs.add(g.subjectReq);
        const h26 = g.history.find((h) => h.year === 2026);
        if (h26) {
          ranks26.push(h26.minRank);
          scores26.push(
            h26.minScore || Math.round(rankToScore(h26.minRank, province, rankBands, 2026)),
          );
        }
      }

      return {
        universityName,
        universityCode: first.universityCode,
        universityTiers: first.universityTiers,
        city: first.city,
        provinceLocation: first.provinceLocation,
        postgradRate: first.postgradRate,
        groupCount: list.length,
        realCalibratedCount: list.filter((g) => !g.isDemoData).length,
        totalPlanCount: totalPlan,
        minScore2026: scores26.length > 0 ? Math.min(...scores26) : null,
        maxScore2026: scores26.length > 0 ? Math.max(...scores26) : null,
        minRank2026: ranks26.length > 0 ? Math.min(...ranks26) : null,
        maxRank2026: ranks26.length > 0 ? Math.max(...ranks26) : null,
        subjectReqs: Array.from(reqs),
      };
    })
    .sort((a, b) => (a.minRank2026 ?? 999999) - (b.minRank2026 ?? 999999));
}

/**
 * 按目标高校查询其在指定省份（陕西 / 湖南）的 2025/2026 全景招生档案（支持简称与多校区同步返回）
 */
export function queryUniversityProfiles(params: {
  query: string;
  province: ProvinceCode;
  groups: MajorGroup[];
  rankBands: RankBandEntry[];
  candidate: CandidateProfile;
}): UniversityAdmissionProfile[] {
  const { query, province, groups, rankBands, candidate } = params;
  const matched = groups.filter(
    (g) => g.province === province && matchesUniversityQuery(g, query),
  );

  const byUni = new Map<string, MajorGroup[]>();
  for (const g of matched) {
    const list = byUni.get(g.universityName) ?? [];
    list.push(g);
    byUni.set(g.universityName, list);
  }

  const scenarioKeys: ScenarioKey[] = ['optimistic', 'normal', 'conservative'];

  const profiles: UniversityAdmissionProfile[] = [];
  byUni.forEach((uniGroups, universityName) => {
    const first = uniGroups[0];
    const details: UniversityGroupDetail[] = uniGroups
      .map((group) => {
        const evaluation = evaluateMajorGroup(group, candidate);
        const h26 = group.history.find((h) => h.year === 2026) ?? null;
        const h25 = group.history.find((h) => h.year === 2025) ?? null;

        const minRank2026 = h26 ? h26.minRank : null;
        const minScore2026 = h26
          ? h26.minScore || Math.round(rankToScore(h26.minRank, province, rankBands, 2026))
          : null;
        const minRank2025 = h25 ? h25.minRank : null;
        const minScore2025 = h25
          ? h25.minScore || Math.round(rankToScore(h25.minRank, province, rankBands, 2025))
          : null;

        const scenarioFits: GroupScenarioFit[] = scenarioKeys.map((sk) => {
          const pt = candidate.scenarios[sk];
          const candRank = pt.rank || scoreToRank(pt.score, province, rankBands, 2026);
          if (minRank2026 === null) {
            return {
              scenario: sk,
              label: pt.label,
              candidateScore: pt.score,
              candidateRank: candRank,
              margin2026Rank: null,
              status: '无26数据',
            };
          }
          const margin = minRank2026 - candRank;
          const status: GroupScenarioFit['status'] =
            margin >= Math.max(200, Math.round(candRank * 0.05))
              ? '稳录'
              : margin >= -Math.max(400, Math.round(candRank * 0.14))
                ? '可冲/压线'
                : '偏高';
          return {
            scenario: sk,
            label: pt.label,
            candidateScore: pt.score,
            candidateRank: candRank,
            margin2026Rank: margin,
            status,
          };
        });

        const majorsWithDiscipline = group.majors.map((m) => ({
          majorCode: m.majorCode,
          name: m.name,
          discipline: classifyMajorDiscipline(m.name, m.category),
          planCount: m.planCount,
          tuition: m.tuition,
          studyYears: m.studyYears,
          score2026:
            m.history2026Score ??
            (m.history2026Rank
              ? Math.round(rankToScore(m.history2026Rank, province, rankBands, 2026))
              : minScore2026),
          rank2026: m.history2026Rank ?? minRank2026,
          score2025:
            m.history2025Score ??
            (m.history2025Rank
              ? Math.round(rankToScore(m.history2025Rank, province, rankBands, 2025))
              : minScore2025),
          rank2025: m.history2025Rank ?? minRank2025,
          medicalRestrictions: m.medicalRestrictions,
          singleSubjectMinText: m.singleSubjectMin
            ? `${m.singleSubjectMin.subject}≥${m.singleSubjectMin.minScore}`
            : undefined,
          isBlacklisted: evaluation.blacklistedMajorsInGroup.includes(m.name),
          isPreferred: evaluation.preferredMajorsInGroup.includes(m.name),
        }));

        return {
          group,
          evaluation,
          minScore2026,
          minRank2026,
          plan2026: h26 ? h26.planCount : null,
          minScore2025,
          minRank2025,
          plan2025: h25 ? h25.planCount : null,
          scenarioFits,
          majorsWithDiscipline,
        };
      })
      .sort((a, b) => (a.minRank2026 ?? 999999) - (b.minRank2026 ?? 999999));

    const scores26 = details
      .map((d) => d.minScore2026)
      .filter((x): x is number => x !== null);
    const ranks26 = details
      .map((d) => d.minRank2026)
      .filter((x): x is number => x !== null);

    profiles.push({
      universityName,
      universityCode: first.universityCode,
      universityTiers: first.universityTiers,
      city: first.city,
      provinceLocation: first.provinceLocation,
      postgradRate: first.postgradRate,
      disciplineGrade: first.disciplineGrade,
      province,
      groupCount: details.length,
      totalPlan2027: details.reduce((s, d) => s + d.group.currentPlanCount, 0),
      totalPlan2026: details.reduce((s, d) => s + (d.plan2026 ?? 0), 0),
      scoreSpan2026:
        scores26.length > 0 ? [Math.min(...scores26), Math.max(...scores26)] : null,
      rankSpan2026:
        ranks26.length > 0 ? [Math.min(...ranks26), Math.max(...ranks26)] : null,
      subjectReqs: Array.from(new Set(details.map((d) => d.group.subjectReq))),
      batches: Array.from(new Set(details.map((d) => d.group.batchType))),
      groups: details,
    });
  });

  profiles.sort(
    (a, b) =>
      (a.rankSpan2026 ? a.rankSpan2026[0] : 999999) -
      (b.rankSpan2026 ? b.rankSpan2026[0] : 999999),
  );

  return profiles;
}
