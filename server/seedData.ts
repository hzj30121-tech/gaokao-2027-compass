import { normalizeUniversityName } from '../shared/officialCutoffCalibrator';
import { evaluateMajorGroup } from '../shared/purityAndFilter';
import { generateEliteStrategySlots } from '../shared/rankBandStrategy';
import { rankToScore, scoreToRank } from '../shared/rankConverter';
import type {
  CandidateProfile,
  DataProvenance,
  EliteStrategyPreset,
  MajorGroup,
  PortfolioPlan,
  ProvinceCode,
  RankBandEntry,
  WorkspaceState,
} from '../shared/types';
import { HUNAN_OFFICIAL_25_26 } from './hunanOfficial2526';
import { buildDefaultPolicySources } from './policyWatcher';
import { buildBranchCampusMajorGroups } from './seedBranchCampuses';
import { buildMissingDoubleFirstClassGroups } from './seedDoubleFirstClassCatalog';
import { buildFullDisciplineMajorGroups } from './seedFullDisciplineGroups';
import { buildHunanRealCalibratedGroups } from './seedHunanGroups';
import { buildFullScienceMajorGroups } from './seedScienceGroups';
import { buildShaanxiRealCalibratedGroups } from './seedShaanxiGroups';

/**
 * 基于 2025 / 2026 陕西省、湖南省公开一分一段表官方关键分段锚点构建逐分位次表
 * - 陕西 2025 锚点来源：陕西省教育考试院一分段统计表（物理类）
 * - 陕西 2026 锚点来源：陕西省2026普通物理类一分段统计表
 * - 湖南 2025/2026 锚点来源：湖南省教育考试院档分1分段统计表（物理科目组合）
 * 支持在「方案对比与数据中心」随时导入当年完整逐分官方 CSV 精准替换
 */
function buildOfficialAnchoredRankTable(
  province: ProvinceCode,
  year: 2025 | 2026,
): RankBandEntry[] {
  const anchorMap: Record<string, Array<[number, number]>> = {
    'SN-2025': [
      [685, 320],
      [670, 992],
      [660, 1704],
      [650, 2629],
      [648, 2814],
      [644, 3176],
      [641, 3619],
      [640, 3788],
      [630, 5221],
      [626, 5884],
      [623, 6401],
      [620, 6979],
      [615, 7946],
      [610, 9032],
      [609, 9237],
      [604, 10314],
      [603, 10435],
      [600, 11374],
      [595, 12598],
      [590, 14019],
      [588, 14419],
      [586, 15093],
      [583, 16071],
      [582, 16453],
      [580, 17129],
      [578, 17566],
      [577, 17923],
      [573, 19253],
      [566, 21618],
      [563, 22799],
      [561, 23483],
      [560, 24000],
      [540, 33800],
      [520, 46500],
      [500, 62000],
      [480, 81000],
    ],
    'SN-2026': [
      [685, 290],
      [670, 904],
      [660, 1739],
      [654, 2280],
      [650, 2889],
      [648, 3150],
      [647, 3330],
      [645, 3590],
      [644, 3690],
      [640, 4447],
      [631, 5980],
      [630, 6305],
      [620, 8456],
      [610, 11106],
      [600, 14174],
      [590, 17374],
      [580, 21010],
      [560, 29485],
      [540, 40500],
      [520, 54000],
      [500, 70500],
      [480, 90000],
    ],
    'HN-2025': [
      [685, 160],
      [670, 546],
      [660, 1175],
      [650, 2208],
      [640, 3787],
      [630, 5842],
      [620, 8598],
      [610, 11873],
      [600, 15860],
      [590, 20503],
      [580, 25720],
      [560, 37841],
      [540, 52800],
      [520, 71000],
      [500, 92000],
      [480, 116000],
    ],
    'HN-2026': [
      [685, 260],
      [670, 902],
      [660, 1817],
      [655, 2390],
      [653, 2661],
      [652, 2822],
      [650, 3131],
      [649, 3288],
      [646, 3824],
      [645, 4009],
      [640, 5091],
      [637, 5786],
      [635, 6271],
      [634, 6494],
      [630, 7526],
      [626, 8643],
      [620, 10621],
      [612, 13537],
      [610, 14355],
      [609, 14732],
      [600, 18876],
      [590, 24150],
      [580, 30013],
      [560, 43928],
      [540, 60800],
      [520, 80500],
      [500, 103000],
      [480, 128000],
    ],
  };

  const anchors = anchorMap[`${province}-${year}`];
  const rows: RankBandEntry[] = [];
  for (let i = 0; i < anchors.length - 1; i++) {
    const [sHigh, rHigh] = anchors[i];
    const [sLow, rLow] = anchors[i + 1];
    const step = sHigh - sLow;
    for (let s = sHigh; s > sLow; s--) {
      const ratio = (sHigh - s) / step;
      const curRank = Math.round(rHigh + ratio * (rLow - rHigh));
      const nextRank = Math.round(rHigh + ((sHigh - (s - 1)) / step) * (rLow - rHigh));
      rows.push({
        province,
        year,
        score: s,
        count: Math.max(10, nextRank - curRank),
        cumulativeRank: curRank,
        provenance: s === sHigh ? 'official_exact' : 'proxy_equated',
      });
    }
  }
  const [lastS, lastR] = anchors[anchors.length - 1];
  rows.push({
    province,
    year,
    score: lastS,
    count: 1600,
    cumulativeRank: lastR,
    provenance: 'official_exact',
  });
  return rows;
}

/** 陕西 2026+2025 双年官方公布实录锚定组 ID（其余陕西实录组为 2025 实录 + 2026 等位校准） */
const SHAANXI_DUAL_YEAR_OFFICIAL_EXACT_IDS = new Set([
  'SN-10698-101', // 西交 101
  'SN-10699-101', // 西工大 101
  'SN-10701-101', // 西电 101
  'SN-10701-102', // 西电 102
  'SN-10701-103', // 西电 103
  'SN-10701-104', // 西电 104
  'SN-10054-101', // 华电北京 101
  'SN-10054-102', // 华电北京 102
]);

/**
 * 将每一所高校专业组的 2025/2026 历史分数线与组内每一个具体专业的 2025/2026 历史录取分/位次，
 * 严格对齐到 2025 & 2026 双年官方锚点一分一段表，并精确标注每条记录的数据血缘（official_exact / proxy_equated / demo_seed）。
 */
function calibrateGroupsWithDualYearTables(
  groups: MajorGroup[],
  rankBands: RankBandEntry[],
): MajorGroup[] {
  return groups.map((group) => {
    const isDemo = group.isDemoData !== false;
    const isSnPartialProxy =
      !isDemo &&
      group.province === 'SN' &&
      !SHAANXI_DUAL_YEAR_OFFICIAL_EXACT_IDS.has(group.id);

    const calibratedHistory = group.history.map((h) => {
      const tableYear = h.year === 2025 || h.year === 2026 ? h.year : 2026;
      const snapshotProvenance =
        h.provenance ??
        (isDemo
          ? 'demo_seed'
          : isSnPartialProxy && h.year === 2026
            ? 'proxy_equated'
            : 'official_exact');
      // 若该年份已由考试院官方投档原表写入精确分数，则保留原表精确分数（避免 >685 分被一分一段顶锚截断）
      const syncedScore =
        h.provenance === 'official_exact' && h.minScore > 0
          ? h.minScore
          : Math.round(rankToScore(h.minRank, group.province, rankBands, tableYear));
      const snapshotNote =
        h.sourceNote ??
        (snapshotProvenance === 'demo_seed'
          ? '内置双一流预演参考线'
          : snapshotProvenance === 'proxy_equated'
            ? '2026 经一分一段表等位校准（正式填报前请核对官方原表）'
            : `${h.year} 省教育考试院/高校官方公布投档线`);
      return {
        ...h,
        minScore: syncedScore,
        provenance: snapshotProvenance,
        sourceNote: snapshotNote,
      };
    });

    const h26 = calibratedHistory.find((h) => h.year === 2026);
    const h25 = calibratedHistory.find((h) => h.year === 2025);
    const base26 = h26?.minRank ?? h25?.minRank ?? 10000;
    const base25 = h25?.minRank ?? h26?.minRank ?? 10000;

    // 组内各专业按热门程度（就业分×0.7 + 升学友好度×0.3）梯度分布：
    // 组内最冷门专业贴合专业组最低投档位次，最热门专业比最低位次高 12%~22%
    const pops = group.majors.map((m) => m.employmentScore * 0.7 + m.postgradFriendly * 0.3);
    const maxPop = Math.max(...pops);
    const minPop = Math.min(...pops);

    const calibratedMajors = group.majors.map((m, idx) => {
      const pop = pops[idx];
      const rel = maxPop > minPop ? (pop - minPop) / (maxPop - minPop) : 0;
      const tighten = 1 - rel * (group.majors.length > 1 ? 0.2 : 0);
      const r26 = m.history2026Rank ?? Math.max(50, Math.round(base26 * tighten));
      const r25 = m.history2025Rank ?? Math.max(50, Math.round(base25 * tighten));
      const s26 = Math.round(rankToScore(r26, group.province, rankBands, 2026));
      const s25 = Math.round(rankToScore(r25, group.province, rankBands, 2025));

      return {
        ...m,
        lastYearMinRank: r26,
        lastYearMinScore: s26,
        history2026Rank: r26,
        history2026Score: s26,
        history2025Rank: r25,
        history2025Score: s25,
      };
    });

    const groupProvenance =
      group.dataProvenance ??
      (isDemo ? 'demo_seed' : isSnPartialProxy ? 'proxy_equated' : 'official_exact');
    const groupSourceNote =
      group.dataSourceNote ??
      (groupProvenance === 'demo_seed'
        ? '系统内置双一流预演参考数据（正式填报前务必导入官方实录替换）'
        : groupProvenance === 'proxy_equated'
          ? '2025 陕西官方实录 + 2026 一分一段等位校准（终版前请核对 2026 原表）'
          : '2025/2026 省教育考试院及高校官方投档双年实录锚定');

    return {
      ...group,
      history: calibratedHistory,
      majors: calibratedMajors,
      dataProvenance: groupProvenance,
      dataSourceNote: groupSourceNote,
    };
  });
}

function buildSeedMajorGroups(): MajorGroup[] {
  const snGroups: MajorGroup[] = [
    {
      id: 'SN-10698-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10698',
      universityName: '西安交通大学',
      universityTiers: ['C9', '985', '211', '双一流'],
      city: '西安',
      provinceLocation: '陕西',
      cityTier: '新一线',
      postgradRate: 46.5,
      disciplineGrade: 'A+',
      groupCode: '101组',
      groupName: '工科试验班（电气信息与机电类）',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 310,
      oldGaokaoRefRank: 3400,
      isDemoData: true,
      brochureText:
        '西安交通大学2027年招生章程摘录（预演示例）：一、本科普通批工科试验班大一在兴庆校区及创新港联合培养，大一下学期按学业绩点进行大类分流，电气工程、计算机科学与技术等热门方向竞争较激烈。二、学校实行较为宽松的转专业政策，大一学年末学业排名前30%的学生可申请跨学院转专业，但中外合作办学专业不得转入普通本科专业。三、体检执行《普通高等学校招生体检工作指导意见》，色盲、色弱考生不宜就读应用化学、生物医学工程及部分微电子材料方向。四、本研贯通拔尖班及钱学森实验班保研率超过80%。',
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 95, tuition: 6600, studyYears: 4, employmentScore: 95, postgradFriendly: 94, tags: ['王牌学科', '电网强校'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 85, tuition: 6600, studyYears: 4, employmentScore: 94, postgradFriendly: 92, tags: ['热门高薪'] },
        { majorCode: '080701', name: '电子信息类', category: '电子信息类', planCount: 80, tuition: 6600, studyYears: 4, employmentScore: 92, postgradFriendly: 91, tags: ['芯片通信'] },
        { majorCode: '080501', name: '能源与动力工程', category: '能源动力类', planCount: 50, tuition: 6600, studyYears: 4, employmentScore: 86, postgradFriendly: 90, tags: ['A+学科'] },
      ],
      history: [
        { year: 2026, minScore: 639, minRank: 3350, planCount: 300, majors: ['电气工程及其自动化', '计算机科学与技术', '电子信息类', '能源与动力工程'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 641, minRank: 3180, planCount: 295, majors: ['电气工程及其自动化', '计算机科学与技术', '电子信息类', '能源与动力工程'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10699-102',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10699',
      universityName: '西北工业大学',
      universityTiers: ['985', '211', '双一流'],
      city: '西安',
      provinceLocation: '陕西',
      cityTier: '新一线',
      postgradRate: 38.2,
      disciplineGrade: 'A+',
      groupCode: '102组',
      groupName: '航空航天与信息核心工科组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 260,
      oldGaokaoRefRank: 5100,
      isDemoData: true,
      brochureText:
        '西北工业大学2027年招生章程摘录（预演示例）：一、本科新生大一大二主要在长安校区就读，部分高年级实验及科研依托友谊校区。二、材料类、化学类专业不予录取色盲、色弱考生；飞行器设计与工程专业对色觉有明确要求。三、学校对普通类工科实行大一末零门槛申请转专业（转出不设比例限制，转入按学院考核）。四、军工国防科研院所就业率及保研率长期位居全国前列。',
      majors: [
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 75, tuition: 6600, studyYears: 4, employmentScore: 93, postgradFriendly: 92, tags: ['国防七子'] },
        { majorCode: '080801', name: '自动化', category: '自动化类', planCount: 70, tuition: 6600, studyYears: 4, employmentScore: 90, postgradFriendly: 91, tags: ['控制强校'] },
        { majorCode: '082002', name: '飞行器设计与工程', category: '航空航天类', planCount: 65, tuition: 6600, studyYears: 4, employmentScore: 88, postgradFriendly: 93, tags: ['王牌三航'], medicalRestrictions: ['色盲'] },
        { majorCode: '080401', name: '材料科学与工程', category: '材料类', planCount: 50, tuition: 6600, studyYears: 4, employmentScore: 76, postgradFriendly: 88, tags: ['A+材料'], medicalRestrictions: ['色盲', '色弱'] },
      ],
      history: [
        { year: 2026, minScore: 630, minRank: 5250, planCount: 255, majors: ['计算机科学与技术', '自动化', '飞行器设计与工程', '材料科学与工程'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 632, minRank: 4920, planCount: 250, majors: ['计算机科学与技术', '自动化', '飞行器设计与工程', '材料科学与工程'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10610-104',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10610',
      universityName: '四川大学',
      universityTiers: ['985', '211', '双一流'],
      city: '成都',
      provinceLocation: '四川',
      cityTier: '新一线',
      postgradRate: 28.5,
      disciplineGrade: 'A',
      groupCode: '104组',
      groupName: '综合理工大混组（含调剂毒丸示例）',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 95,
      oldGaokaoRefRank: 8400,
      isDemoData: true,
      brochureText:
        '四川大学2027年招生章程摘录（预演示例）：一、本科一二年级主要在江安校区学习，高年级按学院安排。二、临床医学、口腔医学、化学工程与工艺、环境工程等专业不予录取色盲、色弱及单色识别不全考生。三、各专业实行大类培养，分流依据大一综合绩点排名。四、普通类学生转专业转出比例一般控制在专业人数的20%以内。',
      majors: [
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 20, tuition: 5800, studyYears: 4, employmentScore: 91, postgradFriendly: 89, tags: ['热门'] },
        { majorCode: '080701', name: '电子信息工程', category: '电子信息类', planCount: 20, tuition: 5800, studyYears: 4, employmentScore: 89, postgradFriendly: 88, tags: ['热门'] },
        { majorCode: '081001', name: '土木工程', category: '土木类', planCount: 25, tuition: 5800, studyYears: 4, employmentScore: 62, postgradFriendly: 76, tags: ['传统基建'] },
        { majorCode: '082502', name: '环境工程', category: '环境科学与工程类', planCount: 15, tuition: 5800, studyYears: 4, employmentScore: 60, postgradFriendly: 78, tags: ['生化环材'], medicalRestrictions: ['色盲', '色弱'] },
        { majorCode: '081301', name: '化学工程与工艺', category: '化工与制药类', planCount: 15, tuition: 5800, studyYears: 4, employmentScore: 69, postgradFriendly: 80, tags: ['化工'], medicalRestrictions: ['色盲', '色弱'] },
      ],
      history: [
        { year: 2026, minScore: 620, minRank: 8050, planCount: 92, majors: ['计算机科学与技术', '电子信息工程', '土木工程', '环境工程', '化学工程与工艺'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 618, minRank: 8650, planCount: 90, majors: ['计算机科学与技术', '电子信息工程', '土木工程', '环境工程', '化学工程与工艺'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10701-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10701',
      universityName: '西安电子科技大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '西安',
      provinceLocation: '陕西',
      cityTier: '新一线',
      postgradRate: 24.8,
      disciplineGrade: 'A+',
      groupCode: '101组',
      groupName: '电子信息与人工智能纯净组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 420,
      oldGaokaoRefRank: 8900,
      isDemoData: true,
      brochureText:
        '西安电子科技大学2027年招生章程摘录（预演示例）：一、本科普通批南校区（长安区）培养为主，电子信息类、计算机类、微电子科学与工程均为国家级一流专业。二、所有普通工科专业公共外语只开设英语，非英语语种考生请慎重报考。三、微电子科学与工程、通信工程等专业对单色识别不全考生受限，请体检异常考生仔细核对。四、大一末符合条件的学生可申请转专业，本硕博贯通实验班保研率突出。',
      majors: [
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 110, tuition: 6600, studyYears: 4, employmentScore: 95, postgradFriendly: 90, tags: ['两电一邮', '纯净热门'] },
        { majorCode: '080703', name: '通信工程', category: '电子信息类', planCount: 110, tuition: 6600, studyYears: 4, employmentScore: 93, postgradFriendly: 91, tags: ['A+王牌'] },
        { majorCode: '080704', name: '微电子科学与工程', category: '电子信息类', planCount: 100, tuition: 6600, studyYears: 4, employmentScore: 94, postgradFriendly: 92, tags: ['芯片IC'], medicalRestrictions: ['单色识别不全'] },
        { majorCode: '080717T', name: '人工智能', category: '电子信息类', planCount: 100, tuition: 6600, studyYears: 4, employmentScore: 93, postgradFriendly: 91, tags: ['前沿热门'] },
      ],
      history: [
        { year: 2026, minScore: 618, minRank: 8650, planCount: 410, majors: ['计算机科学与技术', '通信工程', '微电子科学与工程', '人工智能'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 617, minRank: 8950, planCount: 400, majors: ['计算机科学与技术', '通信工程', '微电子科学与工程', '人工智能'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10533-102',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10533',
      universityName: '中南大学',
      universityTiers: ['985', '211', '双一流'],
      city: '长沙',
      provinceLocation: '湖南',
      cityTier: '新一线',
      postgradRate: 27.4,
      disciplineGrade: 'A',
      groupCode: '102组',
      groupName: '信息自动化与轨交强工组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 72,
      oldGaokaoRefRank: 9600,
      isDemoData: true,
      brochureText:
        '中南大学2027年招生章程摘录（预演示例）：一、自动化、计算机类、交通运输等在南校区及铁道校区培养。二、交通运输、轨道交通信号与控制专业不予录取色盲、色弱考生。三、大一结束实行专业分流，部分大类前25%可优先选择计算机与自动化方向。',
      majors: [
        { majorCode: '080801', name: '自动化', category: '自动化类', planCount: 24, tuition: 6500, studyYears: 4, employmentScore: 90, postgradFriendly: 89, tags: ['控制强校'] },
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 24, tuition: 6500, studyYears: 4, employmentScore: 92, postgradFriendly: 89, tags: ['高薪'] },
        { majorCode: '081801', name: '交通运输', category: '交通运输类', planCount: 24, tuition: 6500, studyYears: 4, employmentScore: 84, postgradFriendly: 86, tags: ['铁路系统'], medicalRestrictions: ['色盲', '色弱'] },
      ],
      history: [
        { year: 2026, minScore: 615, minRank: 9650, planCount: 70, majors: ['自动化', '计算机类', '交通运输'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 614, minRank: 10100, planCount: 68, majors: ['自动化', '计算机类', '交通运输'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10287-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10287',
      universityName: '南京航空航天大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '南京',
      provinceLocation: '江苏',
      cityTier: '新一线',
      postgradRate: 23.5,
      disciplineGrade: 'A-',
      groupCode: '101组',
      groupName: '电子电气与计算机核心组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 68,
      oldGaokaoRefRank: 10500,
      isDemoData: true,
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 22, tuition: 6380, studyYears: 4, employmentScore: 92, postgradFriendly: 88, tags: ['强工科'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 24, tuition: 6380, studyYears: 4, employmentScore: 93, postgradFriendly: 88, tags: ['长三角就业'] },
        { majorCode: '080701', name: '电子信息科学与技术', category: '电子信息类', planCount: 22, tuition: 6380, studyYears: 4, employmentScore: 91, postgradFriendly: 87, tags: ['热门'] },
      ],
      history: [
        { year: 2026, minScore: 612, minRank: 10650, planCount: 65, majors: ['电气工程及其自动化', '计算机科学与技术', '电子信息科学与技术'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 611, minRank: 11100, planCount: 64, majors: ['电气工程及其自动化', '计算机科学与技术', '电子信息科学与技术'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10712-103',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10712',
      universityName: '西北农林科技大学',
      universityTiers: ['985', '211', '双一流'],
      city: '咸阳杨凌',
      provinceLocation: '陕西',
      cityTier: '其他',
      postgradRate: 25.0,
      disciplineGrade: 'A-',
      groupCode: '103组',
      groupName: '985 保研综合组（农林+信息混编）',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 160,
      oldGaokaoRefRank: 16500,
      isDemoData: true,
      brochureText:
        '西北农林科技大学2027年招生章程摘录（预演示例）：一、学校位于陕西杨凌农业高新技术产业示范区（距西安约80公里）。二、作为985高校，保研率超过25%，农林水类专业免收或减免部分学费。三、农学、林学、动物医学、环境科学等专业对色盲、色弱考生受限。四、大一末符合条件可申请转专业，但热门信息类专业转入名额有限。',
      majors: [
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 35, tuition: 5500, studyYears: 4, employmentScore: 86, postgradFriendly: 89, tags: ['985保研'] },
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 35, tuition: 5500, studyYears: 4, employmentScore: 87, postgradFriendly: 88, tags: ['性价比'] },
        { majorCode: '090101', name: '农学', category: '植物生产类', planCount: 45, tuition: 4500, studyYears: 4, employmentScore: 64, postgradFriendly: 86, tags: ['传统农林'], medicalRestrictions: ['色盲', '色弱'] },
        { majorCode: '082503', name: '环境科学', category: '环境类', planCount: 45, tuition: 5500, studyYears: 4, employmentScore: 62, postgradFriendly: 84, tags: ['生化环材'], medicalRestrictions: ['色盲', '色弱'] },
      ],
      history: [
        { year: 2026, minScore: 599, minRank: 16300, planCount: 155, majors: ['计算机科学与技术', '电气工程及其自动化', '农学', '环境科学'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 596, minRank: 17900, planCount: 150, majors: ['计算机科学与技术', '电气工程及其自动化', '农学', '环境科学'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10697-102',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10697',
      universityName: '西北大学',
      universityTiers: ['211', '双一流'],
      city: '西安',
      provinceLocation: '陕西',
      cityTier: '新一线',
      postgradRate: 19.5,
      disciplineGrade: 'A-',
      groupCode: '102组',
      groupName: '信息科学与软件重构组（陕西拆组Diff案例）',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 110,
      oldGaokaoRefRank: 14800,
      isDemoData: true,
      brochureText:
        '西北大学2027年招生章程摘录（预演示例）：一、信息科学与技术学院主要在长安校区培养。二、2027年学校优化专业组设置，将地质学、生态学等传统理科单独拆组，本组保留纯信息与软件方向，请考生勿盲目沿用往年混组最低投档位次。三、软件工程专业大三大四按国家示范性软件学院标准收取较高学费（12000元/年）。',
      majors: [
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 40, tuition: 6600, studyYears: 4, employmentScore: 89, postgradFriendly: 86, tags: ['西安本土211'] },
        { majorCode: '080902', name: '软件工程', category: '计算机类', planCount: 35, tuition: 12000, studyYears: 4, employmentScore: 90, postgradFriendly: 84, tags: ['后两年高学费'] },
        { majorCode: '080702', name: '电子科学与技术', category: '电子信息类', planCount: 35, tuition: 6600, studyYears: 4, employmentScore: 88, postgradFriendly: 85, tags: ['光电芯片'] },
      ],
      history: [
        { year: 2026, minScore: 604, minRank: 14100, planCount: 185, majors: ['计算机科学与技术', '电子科学与技术', '地质学', '环境工程', '化学'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 601, minRank: 15500, planCount: 180, majors: ['计算机科学与技术', '电子科学与技术', '地质学', '环境工程', '化学'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10359-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10359',
      universityName: '合肥工业大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '合肥',
      provinceLocation: '安徽',
      cityTier: '新一线',
      postgradRate: 18.2,
      disciplineGrade: 'B+',
      groupCode: '101组',
      groupName: '电气车辆与智能制造核心组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 88,
      oldGaokaoRefRank: 13200,
      isDemoData: true,
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 30, tuition: 5500, studyYears: 4, employmentScore: 92, postgradFriendly: 84, tags: ['新能源强校'] },
        { majorCode: '080207', name: '车辆工程', category: '机械类', planCount: 30, tuition: 5500, studyYears: 4, employmentScore: 90, postgradFriendly: 83, tags: ['汽车黄埔'] },
        { majorCode: '080801', name: '自动化', category: '自动化类', planCount: 28, tuition: 5500, studyYears: 4, employmentScore: 89, postgradFriendly: 84, tags: ['工科扎实'] },
      ],
      history: [
        { year: 2026, minScore: 606, minRank: 13100, planCount: 85, majors: ['电气工程及其自动化', '车辆工程', '自动化'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 605, minRank: 13600, planCount: 84, majors: ['电气工程及其自动化', '车辆工程', '自动化'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10497-102',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10497',
      universityName: '武汉理工大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '武汉',
      provinceLocation: '湖北',
      cityTier: '新一线',
      postgradRate: 21.0,
      disciplineGrade: 'A+',
      groupCode: '102组',
      groupName: '计算机通信与自动化组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 92,
      oldGaokaoRefRank: 12400,
      isDemoData: true,
      majors: [
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 32, tuition: 5850, studyYears: 4, employmentScore: 91, postgradFriendly: 86, tags: ['就业强'] },
        { majorCode: '080703', name: '通信工程', category: '电子信息类', planCount: 30, tuition: 5850, studyYears: 4, employmentScore: 89, postgradFriendly: 85, tags: ['热门'] },
        { majorCode: '080801', name: '自动化类', category: '自动化类', planCount: 30, tuition: 5850, studyYears: 4, employmentScore: 89, postgradFriendly: 85, tags: ['新能源/智驾'] },
      ],
      history: [
        { year: 2026, minScore: 608, minRank: 12250, planCount: 90, majors: ['计算机类', '通信工程', '自动化类'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 607, minRank: 12800, planCount: 88, majors: ['计算机类', '通信工程', '自动化类'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10293-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10293',
      universityName: '南京邮电大学',
      universityTiers: ['双一流', '行业特色'],
      city: '南京',
      provinceLocation: '江苏',
      cityTier: '新一线',
      postgradRate: 13.5,
      disciplineGrade: 'B+',
      groupCode: '101组',
      groupName: '通信与集成电路纯净高薪组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 74,
      oldGaokaoRefRank: 15200,
      isDemoData: true,
      majors: [
        { majorCode: '080703', name: '通信工程', category: '电子信息类', planCount: 26, tuition: 6380, studyYears: 4, employmentScore: 93, postgradFriendly: 83, tags: ['IT名企大户'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 26, tuition: 6380, studyYears: 4, employmentScore: 93, postgradFriendly: 82, tags: ['长三角强就业'] },
        { majorCode: '080710T', name: '集成电路设计与集成系统', category: '电子信息类', planCount: 22, tuition: 6380, studyYears: 4, employmentScore: 92, postgradFriendly: 84, tags: ['芯片'] },
      ],
      history: [
        { year: 2026, minScore: 602, minRank: 14900, planCount: 72, majors: ['通信工程', '计算机科学与技术', '集成电路设计与集成系统'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 600, minRank: 15800, planCount: 70, majors: ['通信工程', '计算机科学与技术', '集成电路设计与集成系统'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10710-102',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10710',
      universityName: '长安大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '西安',
      provinceLocation: '陕西',
      cityTier: '新一线',
      postgradRate: 17.8,
      disciplineGrade: 'B+',
      groupCode: '102组',
      groupName: '电控智能与土木交通混编组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 240,
      oldGaokaoRefRank: 19500,
      isDemoData: true,
      brochureText:
        '长安大学2027年招生章程摘录（预演示例）：一、本科生前三年在渭水校区就读。二、地质工程、道路桥梁与渡河工程、土木工程等专业录取计划占比较大，部分涉地矿类专业不予录取色盲、色弱考生。三、大一末允许成绩排名前15%的学生申请转专业。',
      majors: [
        { majorCode: '080801', name: '自动化', category: '自动化类', planCount: 55, tuition: 6600, studyYears: 4, employmentScore: 86, postgradFriendly: 82, tags: ['211工科'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 55, tuition: 6600, studyYears: 4, employmentScore: 87, postgradFriendly: 82, tags: ['热门'] },
        { majorCode: '081001', name: '土木工程', category: '土木类', planCount: 70, tuition: 6600, studyYears: 4, employmentScore: 63, postgradFriendly: 76, tags: ['传统基建'] },
        { majorCode: '081401', name: '地质工程', category: '地质类', planCount: 60, tuition: 6600, studyYears: 4, employmentScore: 62, postgradFriendly: 77, tags: ['地矿'], medicalRestrictions: ['色盲', '色弱'] },
      ],
      history: [
        { year: 2026, minScore: 594, minRank: 19050, planCount: 235, majors: ['自动化', '计算机科学与技术', '土木工程', '地质工程'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 591, minRank: 20600, planCount: 230, majors: ['自动化', '计算机科学与技术', '土木工程', '地质工程'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10336-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10336',
      universityName: '杭州电子科技大学',
      universityTiers: ['省属重点', '行业特色'],
      city: '杭州',
      provinceLocation: '浙江',
      cityTier: '新一线',
      postgradRate: 11.2,
      disciplineGrade: 'B+',
      groupCode: '101组',
      groupName: '计算机与电子信息双高就业组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 62,
      oldGaokaoRefRank: 16200,
      isDemoData: true,
      majors: [
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 22, tuition: 6325, studyYears: 4, employmentScore: 93, postgradFriendly: 81, tags: ['互联网大厂直通'] },
        { majorCode: '080701', name: '电子信息工程', category: '电子信息类', planCount: 22, tuition: 6325, studyYears: 4, employmentScore: 91, postgradFriendly: 81, tags: ['强就业'] },
        { majorCode: '080801', name: '自动化', category: '自动化类', planCount: 18, tuition: 6325, studyYears: 4, employmentScore: 88, postgradFriendly: 80, tags: ['杭电王牌'] },
      ],
      history: [
        { year: 2026, minScore: 599, minRank: 16250, planCount: 60, majors: ['计算机科学与技术', '电子信息工程', '自动化'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 598, minRank: 16800, planCount: 58, majors: ['计算机科学与技术', '电子信息工程', '自动化'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10701-109',
      province: 'SN',
      batchType: '中外合作',
      universityCode: '10701',
      universityName: '西安电子科技大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '西安',
      provinceLocation: '陕西',
      cityTier: '新一线',
      postgradRate: 24.8,
      disciplineGrade: 'A+',
      groupCode: '109组',
      groupName: '中外合作办学（高学费+英语单科门槛示例）',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 65,
      oldGaokaoRefRank: 21500,
      isDemoData: true,
      brochureText:
        '西安电子科技大学中外合作办学2027年招生章程摘录（预演示例）：一、本专业组为中法/中英合作办学项目，每年学费65000元人民币，仅限有志愿考生录取。二、实行全英文及双语教学，要求考生高考英语单科成绩不低于115分（150分制），非英语语种考生请勿报考。三、中外合作办学专业学生入学后不得转入非中外合作办学专业。',
      majors: [
        { majorCode: '080703H', name: '通信工程（中外合作办学）', category: '电子信息类', planCount: 35, tuition: 65000, studyYears: 4, employmentScore: 91, postgradFriendly: 90, tags: ['中外合作', '高学费'], singleSubjectMin: { subject: '英语', minScore: 115 } },
        { majorCode: '080901H', name: '电子信息工程（中外合作办学）', category: '电子信息类', planCount: 30, tuition: 65000, studyYears: 4, employmentScore: 90, postgradFriendly: 89, tags: ['中外合作', '高学费'], singleSubjectMin: { subject: '英语', minScore: 115 } },
      ],
      history: [
        { year: 2026, minScore: 591, minRank: 20650, planCount: 65, majors: ['通信工程（中外合作办学）', '电子信息工程（中外合作办学）'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 589, minRank: 21900, planCount: 60, majors: ['通信工程（中外合作办学）', '电子信息工程（中外合作办学）'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10617-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10617',
      universityName: '重庆邮电大学',
      universityTiers: ['省属重点', '行业特色'],
      city: '重庆',
      provinceLocation: '重庆',
      cityTier: '新一线',
      postgradRate: 10.5,
      disciplineGrade: 'B+',
      groupCode: '101组',
      groupName: 'ICT 信息通信纯净稳妥组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 82,
      oldGaokaoRefRank: 22800,
      isDemoData: true,
      majors: [
        { majorCode: '080703', name: '通信工程', category: '电子信息类', planCount: 28, tuition: 6250, studyYears: 4, employmentScore: 90, postgradFriendly: 79, tags: ['华为大户'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 28, tuition: 6250, studyYears: 4, employmentScore: 90, postgradFriendly: 79, tags: ['强就业'] },
        { majorCode: '080902', name: '软件工程', category: '计算机类', planCount: 26, tuition: 8500, studyYears: 4, employmentScore: 89, postgradFriendly: 78, tags: ['IT高薪'] },
      ],
      history: [
        { year: 2026, minScore: 588, minRank: 22400, planCount: 80, majors: ['通信工程', '计算机科学与技术', '软件工程'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 586, minRank: 23600, planCount: 78, majors: ['通信工程', '计算机科学与技术', '软件工程'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10700-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10700',
      universityName: '西安理工大学',
      universityTiers: ['省属重点', '行业特色'],
      city: '西安',
      provinceLocation: '陕西',
      cityTier: '新一线',
      postgradRate: 9.8,
      disciplineGrade: 'B+',
      groupCode: '101组',
      groupName: '电气自动化与机械保底强组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 380,
      oldGaokaoRefRank: 29500,
      isDemoData: true,
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 110, tuition: 6600, studyYears: 4, employmentScore: 89, postgradFriendly: 80, tags: ['陕西电网认可'] },
        { majorCode: '080801', name: '自动化', category: '自动化类', planCount: 100, tuition: 6600, studyYears: 4, employmentScore: 86, postgradFriendly: 79, tags: ['稳健保底'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 90, tuition: 6600, studyYears: 4, employmentScore: 85, postgradFriendly: 78, tags: ['省属强校'] },
        { majorCode: '080202', name: '机械设计制造及其自动化', category: '机械类', planCount: 80, tuition: 6600, studyYears: 4, employmentScore: 83, postgradFriendly: 78, tags: ['硬核制造'] },
      ],
      history: [
        { year: 2026, minScore: 577, minRank: 29700, planCount: 375, majors: ['电气工程及其自动化', '自动化', '计算机科学与技术', '机械设计制造及其自动化'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 575, minRank: 31200, planCount: 370, majors: ['电气工程及其自动化', '自动化', '计算机科学与技术', '机械设计制造及其自动化'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10536-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10536',
      universityName: '长沙理工大学',
      universityTiers: ['省属重点', '行业特色'],
      city: '长沙',
      provinceLocation: '湖南',
      cityTier: '新一线',
      postgradRate: 8.6,
      disciplineGrade: 'B+',
      groupCode: '101组',
      groupName: '电力电气特色保底组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 64,
      oldGaokaoRefRank: 33500,
      isDemoData: true,
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 26, tuition: 5900, studyYears: 4, employmentScore: 91, postgradFriendly: 78, tags: ['原电力部直属', '电网强校'] },
        { majorCode: '080801', name: '自动化', category: '自动化类', planCount: 20, tuition: 5900, studyYears: 4, employmentScore: 85, postgradFriendly: 76, tags: ['强就业'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 18, tuition: 5900, studyYears: 4, employmentScore: 84, postgradFriendly: 75, tags: ['稳妥'] },
      ],
      history: [
        { year: 2026, minScore: 572, minRank: 33600, planCount: 62, majors: ['电气工程及其自动化', '自动化', '计算机科学与技术'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 570, minRank: 35200, planCount: 60, majors: ['电气工程及其自动化', '自动化', '计算机科学与技术'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-11664-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '11664',
      universityName: '西安邮电大学',
      universityTiers: ['省属重点', '行业特色'],
      city: '西安',
      provinceLocation: '陕西',
      cityTier: '新一线',
      postgradRate: 7.4,
      disciplineGrade: 'B',
      groupCode: '101组',
      groupName: '计算机通信绝对兜底纯净组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 410,
      oldGaokaoRefRank: 40500,
      isDemoData: true,
      majors: [
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 120, tuition: 6600, studyYears: 4, employmentScore: 87, postgradFriendly: 76, tags: ['西北IT性价比'] },
        { majorCode: '080703', name: '通信工程', category: '电子信息类', planCount: 110, tuition: 6600, studyYears: 4, employmentScore: 86, postgradFriendly: 76, tags: ['运营商/通信'] },
        { majorCode: '080902', name: '软件工程', category: '计算机类', planCount: 100, tuition: 6600, studyYears: 4, employmentScore: 86, postgradFriendly: 75, tags: ['纯净无坑'] },
        { majorCode: '080704', name: '微电子科学与工程', category: '电子信息类', planCount: 80, tuition: 6600, studyYears: 4, employmentScore: 85, postgradFriendly: 76, tags: ['芯片'] },
      ],
      history: [
        { year: 2026, minScore: 564, minRank: 40400, planCount: 400, majors: ['计算机科学与技术', '通信工程', '软件工程', '微电子科学与工程'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 562, minRank: 42200, planCount: 395, majors: ['计算机科学与技术', '通信工程', '软件工程', '微电子科学与工程'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10718-001',
      province: 'SN',
      batchType: '本科提前批',
      universityCode: '10718',
      universityName: '陕西师范大学',
      universityTiers: ['211', '双一流'],
      city: '西安',
      provinceLocation: '陕西',
      cityTier: '新一线',
      postgradRate: 21.5,
      disciplineGrade: 'A-',
      groupCode: 'T01组',
      groupName: '本研衔接公费师范生（提前批机会）',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 120,
      oldGaokaoRefRank: 17500,
      isDemoData: true,
      brochureText:
        '陕西师范大学公费师范生2027年招生章程摘录（预演示例）：一、本研衔接公费师范生在校期间免缴学费、住宿费并补助生活费，毕业后须按协议在生源地省份中小学任教满6年并有编有岗。二、数学与应用数学、物理学、化学（公费师范）主要在长安校区培养；化学专业不予录取色盲、色弱考生。三、本研衔接公费师范生符合条件可直接攻读教育硕士。',
      majors: [
        { majorCode: '070101', name: '数学与应用数学（公费师范）', category: '数学类', planCount: 45, tuition: 0, studyYears: 4, employmentScore: 88, postgradFriendly: 92, tags: ['提前批', '免学费有编'] },
        { majorCode: '070201', name: '物理学（公费师范）', category: '物理学类', planCount: 45, tuition: 0, studyYears: 4, employmentScore: 86, postgradFriendly: 92, tags: ['提前批', '免学费有编'] },
        { majorCode: '070301', name: '化学（公费师范）', category: '化学类', planCount: 30, tuition: 0, studyYears: 4, employmentScore: 82, postgradFriendly: 90, tags: ['提前批'], medicalRestrictions: ['色盲', '色弱'] },
      ],
      history: [
        { year: 2026, minScore: 597, minRank: 17300, planCount: 118, majors: ['数学与应用数学（公费师范）', '物理学（公费师范）', '化学（公费师范）'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 595, minRank: 18400, planCount: 115, majors: ['数学与应用数学（公费师范）', '物理学（公费师范）', '化学（公费师范）'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10708-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10708',
      universityName: '陕西科技大学',
      universityTiers: ['省属重点'],
      city: '西安',
      provinceLocation: '陕西',
      cityTier: '新一线',
      postgradRate: 7.2,
      disciplineGrade: 'B',
      groupCode: '101组',
      groupName: '电气机电稳妥兜底组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 320,
      oldGaokaoRefRank: 47500,
      isDemoData: true,
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 90, tuition: 6600, studyYears: 4, employmentScore: 83, postgradFriendly: 75, tags: ['兜底'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 85, tuition: 6600, studyYears: 4, employmentScore: 82, postgradFriendly: 74, tags: ['兜底'] },
        { majorCode: '080801', name: '自动化', category: '自动化类', planCount: 75, tuition: 6600, studyYears: 4, employmentScore: 81, postgradFriendly: 74, tags: ['兜底'] },
        { majorCode: '080202', name: '机械设计制造及其自动化', category: '机械类', planCount: 70, tuition: 6600, studyYears: 4, employmentScore: 80, postgradFriendly: 74, tags: ['兜底'] },
      ],
      history: [
        { year: 2026, minScore: 557, minRank: 47000, planCount: 310, majors: ['电气工程及其自动化', '计算机科学与技术', '自动化', '机械设计制造及其自动化'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 555, minRank: 49200, planCount: 305, majors: ['电气工程及其自动化', '计算机科学与技术', '自动化', '机械设计制造及其自动化'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10618-102',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10618',
      universityName: '重庆医科大学',
      universityTiers: ['省属重点', '行业特色'],
      city: '重庆',
      provinceLocation: '重庆',
      cityTier: '新一线',
      postgradRate: 13.8,
      disciplineGrade: 'B+',
      groupCode: '102组',
      groupName: '临床口腔医学（物化生专属优势组）',
      subjectReq: '物理+化学+生物',
      currentYear: 2027,
      currentPlanCount: 48,
      oldGaokaoRefRank: 18200,
      isDemoData: true,
      brochureText:
        '重庆医科大学2027年招生章程摘录（预演示例）：一、临床医学（5+3一体化）及口腔医学要求选考物理+化学+生物。二、体检严格执行医学类标准：色盲、色弱、任何一眼矫正到4.8镜片度数大于800度者不予录取；乙肝表面抗原携带者慎报。三、本科前两年在缙云校区培养，后三年进入附属医院临床见习实习。',
      majors: [
        { majorCode: '100201K', name: '临床医学（5+3一体化）', category: '临床医学类', planCount: 16, tuition: 7000, studyYears: 8, employmentScore: 90, postgradFriendly: 95, tags: ['物化生专属', '本硕规培一体'], medicalRestrictions: ['色盲', '色弱'] },
        { majorCode: '100301K', name: '口腔医学', category: '口腔医学类', planCount: 14, tuition: 7000, studyYears: 5, employmentScore: 91, postgradFriendly: 88, tags: ['医学高薪'], medicalRestrictions: ['色盲', '色弱'] },
        { majorCode: '100201', name: '临床医学（五年制）', category: '临床医学类', planCount: 18, tuition: 6800, studyYears: 5, employmentScore: 86, postgradFriendly: 86, tags: ['医学核心'], medicalRestrictions: ['色盲', '色弱'] },
      ],
      history: [
        { year: 2026, minScore: 595, minRank: 18500, planCount: 46, majors: ['临床医学（5+3一体化）', '口腔医学', '临床医学（五年制）'], subjectReq: '物理+化学+生物' },
        { year: 2025, minScore: 594, minRank: 19000, planCount: 45, majors: ['临床医学（5+3一体化）', '口腔医学', '临床医学（五年制）'], subjectReq: '物理+化学+生物' },
      ],
    },
    // ===== 针对陕西物化生 3,000 ~ 10,000 位次高密度扩充院校专业组 =====
    {
      id: 'SN-10614-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10614',
      universityName: '电子科技大学',
      universityTiers: ['985', '211', '双一流'],
      city: '成都',
      provinceLocation: '四川',
      cityTier: '新一线',
      postgradRate: 31.5,
      disciplineGrade: 'A+',
      groupCode: '101组',
      groupName: '电子信息与计算机顶流冲刺组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 82,
      oldGaokaoRefRank: 2800,
      isDemoData: true,
      brochureText:
        '电子科技大学2027年招生章程摘录（预演示例）：一、清水河校区培养为主，电子科学与技术、信息与通信工程为A+王牌学科。二、电子信息类、微电子等对单色识别不全考生有体检提示；非英语语种考生慎报。三、本科保研率超过30%，大一末符合条件可申请跨学院转专业。',
      majors: [
        { majorCode: '080701', name: '电子信息类', category: '电子信息类', planCount: 30, tuition: 6600, studyYears: 4, employmentScore: 96, postgradFriendly: 93, tags: ['A+顶流', '两电一邮龙头'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 28, tuition: 6600, studyYears: 4, employmentScore: 96, postgradFriendly: 92, tags: ['高薪大厂'] },
        { majorCode: '080710T', name: '集成电路设计与集成系统', category: '电子信息类', planCount: 24, tuition: 6600, studyYears: 4, employmentScore: 95, postgradFriendly: 93, tags: ['芯片核心'] },
      ],
      history: [
        { year: 2026, minScore: 643, minRank: 2780, planCount: 80, majors: ['电子信息类', '计算机科学与技术', '集成电路设计与集成系统'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 644, minRank: 2650, planCount: 78, majors: ['电子信息类', '计算机科学与技术', '集成电路设计与集成系统'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10013-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10013',
      universityName: '北京邮电大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '北京',
      provinceLocation: '北京',
      cityTier: '一线',
      postgradRate: 26.8,
      disciplineGrade: 'A+',
      groupCode: '101组',
      groupName: '信息通信与人工智能一线纯净组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 78,
      oldGaokaoRefRank: 3850,
      isDemoData: true,
      brochureText:
        '北京邮电大学2027年招生章程摘录（预演示例）：一、本科一二年级在沙河校区，高年级回西土城路校区。二、通信工程、计算机科学与技术、人工智能为行业顶级就业专业，公共外语只开设英语。三、学校实行相对开放的转专业政策，转出基本零门槛。',
      majors: [
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 28, tuition: 5500, studyYears: 4, employmentScore: 96, postgradFriendly: 91, tags: ['两电一邮', '北京高薪'] },
        { majorCode: '080703', name: '通信工程', category: '电子信息类', planCount: 26, tuition: 5500, studyYears: 4, employmentScore: 95, postgradFriendly: 91, tags: ['A+王牌'] },
        { majorCode: '080717T', name: '人工智能', category: '电子信息类', planCount: 24, tuition: 5500, studyYears: 4, employmentScore: 95, postgradFriendly: 90, tags: ['前沿热门'] },
      ],
      history: [
        { year: 2026, minScore: 636, minRank: 3820, planCount: 76, majors: ['计算机类', '通信工程', '人工智能'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 637, minRank: 3680, planCount: 74, majors: ['计算机类', '通信工程', '人工智能'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10611-102',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10611',
      universityName: '重庆大学',
      universityTiers: ['985', '211', '双一流'],
      city: '重庆',
      provinceLocation: '重庆',
      cityTier: '新一线',
      postgradRate: 26.2,
      disciplineGrade: 'A-',
      groupCode: '102组',
      groupName: '电气信息与机械核心985组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 86,
      oldGaokaoRefRank: 4650,
      isDemoData: true,
      brochureText:
        '重庆大学2027年招生章程摘录（预演示例）：一、本科一二年级在虎溪校区就读，高年级迁往沙坪坝A/B校区。二、电气工程及其自动化为老牌强项，大类分流依据大一学业绩点。三、建筑类、化学化工相关方向对色盲、色弱受限。',
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 30, tuition: 6250, studyYears: 4, employmentScore: 93, postgradFriendly: 90, tags: ['电气四虎二龙外强校', '985'] },
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 28, tuition: 6250, studyYears: 4, employmentScore: 91, postgradFriendly: 89, tags: ['热门'] },
        { majorCode: '080801', name: '自动化类', category: '自动化类', planCount: 28, tuition: 6250, studyYears: 4, employmentScore: 89, postgradFriendly: 88, tags: ['稳健工科'] },
      ],
      history: [
        { year: 2026, minScore: 632, minRank: 4680, planCount: 84, majors: ['电气工程及其自动化', '计算机类', '自动化类'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 633, minRank: 4520, planCount: 82, majors: ['电气工程及其自动化', '计算机类', '自动化类'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10532-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10532',
      universityName: '湖南大学',
      universityTiers: ['985', '211', '双一流'],
      city: '长沙',
      provinceLocation: '湖南',
      cityTier: '新一线',
      postgradRate: 24.5,
      disciplineGrade: 'A-',
      groupCode: '101组',
      groupName: '电气车辆计算机纯净985组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 74,
      oldGaokaoRefRank: 5350,
      isDemoData: true,
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 26, tuition: 5900, studyYears: 4, employmentScore: 92, postgradFriendly: 88, tags: ['985强电气'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 26, tuition: 5900, studyYears: 4, employmentScore: 91, postgradFriendly: 88, tags: ['超算中心'] },
        { majorCode: '080207', name: '车辆工程', category: '机械类', planCount: 22, tuition: 5900, studyYears: 4, employmentScore: 89, postgradFriendly: 86, tags: ['A-机械'] },
      ],
      history: [
        { year: 2026, minScore: 629, minRank: 5420, planCount: 72, majors: ['电气工程及其自动化', '计算机科学与技术', '车辆工程'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 630, minRank: 5210, planCount: 70, majors: ['电气工程及其自动化', '计算机科学与技术', '车辆工程'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10701-102',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10701',
      universityName: '西安电子科技大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '西安',
      provinceLocation: '陕西',
      cityTier: '新一线',
      postgradRate: 24.8,
      disciplineGrade: 'A+',
      groupCode: '102组',
      groupName: '集成电路与图灵实验班拔尖组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 140,
      oldGaokaoRefRank: 5800,
      isDemoData: true,
      brochureText:
        '西安电子科技大学2027年招生章程摘录（预演示例）：一、本组含集成电路科学与工程、通信工程教改班及计算机拔尖方向，在南校区培养。二、公共外语只开设英语，非英语语种慎报；微电子及集成电路方向提示单色识别不全考生慎报。三、实验班保研率显著高于全校平均水平。',
      majors: [
        { majorCode: '080710T', name: '集成电路设计与集成系统', category: '电子信息类', planCount: 50, tuition: 6600, studyYears: 4, employmentScore: 95, postgradFriendly: 93, tags: ['5000-6000名王牌', '芯片'] },
        { majorCode: '080901', name: '计算机科学与技术（拔尖方向）', category: '计算机类', planCount: 45, tuition: 6600, studyYears: 4, employmentScore: 96, postgradFriendly: 93, tags: ['两电一邮'] },
        { majorCode: '080703', name: '通信工程（教改班）', category: '电子信息类', planCount: 45, tuition: 6600, studyYears: 4, employmentScore: 94, postgradFriendly: 92, tags: ['A+学科'] },
      ],
      history: [
        { year: 2026, minScore: 627, minRank: 5850, planCount: 135, majors: ['集成电路设计与集成系统', '计算机科学与技术（拔尖方向）', '通信工程（教改班）'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 628, minRank: 5620, planCount: 130, majors: ['集成电路设计与集成系统', '计算机科学与技术（拔尖方向）', '通信工程（教改班）'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10145-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10145',
      universityName: '东北大学',
      universityTiers: ['985', '211', '双一流'],
      city: '沈阳',
      provinceLocation: '辽宁',
      cityTier: '新一线',
      postgradRate: 23.6,
      disciplineGrade: 'A',
      groupCode: '101组',
      groupName: '自动化与计算机软件985高性价比组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 84,
      oldGaokaoRefRank: 6400,
      isDemoData: true,
      majors: [
        { majorCode: '080801', name: '自动化类', category: '自动化类', planCount: 30, tuition: 5200, studyYears: 4, employmentScore: 91, postgradFriendly: 89, tags: ['A类王牌控制', '985守门员'] },
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 30, tuition: 5200, studyYears: 4, employmentScore: 91, postgradFriendly: 88, tags: ['A-计算机'] },
        { majorCode: '080902', name: '软件工程', category: '计算机类', planCount: 24, tuition: 12000, studyYears: 4, employmentScore: 90, postgradFriendly: 86, tags: ['后两年高学费'] },
      ],
      history: [
        { year: 2026, minScore: 625, minRank: 6450, planCount: 82, majors: ['自动化类', '计算机类', '软件工程'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 624, minRank: 6720, planCount: 80, majors: ['自动化类', '计算机类', '软件工程'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10730-102',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10730',
      universityName: '兰州大学',
      universityTiers: ['985', '211', '双一流'],
      city: '兰州',
      provinceLocation: '甘肃',
      cityTier: '省会/二线',
      postgradRate: 29.8,
      disciplineGrade: 'A',
      groupCode: '102组',
      groupName: '信息数理与核工985保研组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 90,
      oldGaokaoRefRank: 7200,
      isDemoData: true,
      brochureText:
        '兰州大学2027年招生章程摘录（预演示例）：一、本科一二三年级主要在榆中校区就读（距兰州市区约45公里）。二、作为985基础学科强校，全校保研率接近30%，萃英班保研率极高。三、化学类、生态学、草业科学等对色盲、色弱受限。',
      majors: [
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 30, tuition: 4700, studyYears: 4, employmentScore: 87, postgradFriendly: 92, tags: ['高保研985'] },
        { majorCode: '082201', name: '核工程与核技术', category: '核工程类', planCount: 25, tuition: 4700, studyYears: 4, employmentScore: 88, postgradFriendly: 92, tags: ['中核央企'] },
        { majorCode: '070101', name: '数学类', category: '数学类', planCount: 35, tuition: 4600, studyYears: 4, employmentScore: 85, postgradFriendly: 94, tags: ['深造跳板'] },
      ],
      history: [
        { year: 2026, minScore: 622, minRank: 7250, planCount: 88, majors: ['计算机类', '核工程与核技术', '数学类'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 621, minRank: 7580, planCount: 86, majors: ['计算机类', '核工程与核技术', '数学类'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10288-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10288',
      universityName: '南京理工大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '南京',
      provinceLocation: '江苏',
      cityTier: '新一线',
      postgradRate: 23.2,
      disciplineGrade: 'A+',
      groupCode: '101组',
      groupName: '计算机自动化与兵器光电核心组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 76,
      oldGaokaoRefRank: 7850,
      isDemoData: true,
      majors: [
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 28, tuition: 6380, studyYears: 4, employmentScore: 92, postgradFriendly: 88, tags: ['国防七子', '长三角'] },
        { majorCode: '080801', name: '自动化类', category: '自动化类', planCount: 24, tuition: 6380, studyYears: 4, employmentScore: 90, postgradFriendly: 88, tags: ['工科扎实'] },
        { majorCode: '080705', name: '光电信息科学与工程', category: '电子信息类', planCount: 24, tuition: 6380, studyYears: 4, employmentScore: 89, postgradFriendly: 88, tags: ['A+光学'] },
      ],
      history: [
        { year: 2026, minScore: 620, minRank: 7900, planCount: 74, majors: ['计算机类', '自动化类', '光电信息科学与工程'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 619, minRank: 8200, planCount: 72, majors: ['计算机类', '自动化类', '光电信息科学与工程'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-10613-101',
      province: 'SN',
      batchType: '本科普通批',
      universityCode: '10613',
      universityName: '西南交通大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '成都',
      provinceLocation: '四川',
      cityTier: '新一线',
      postgradRate: 19.6,
      disciplineGrade: 'A+',
      groupCode: '101组',
      groupName: '电气轨交与计算机211核心组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 84,
      oldGaokaoRefRank: 11200,
      isDemoData: true,
      brochureText:
        '西南交通大学2027年招生章程摘录（预演示例）：一、犀浦校区为本科主校区。二、交通运输、轨道交通信号与控制等铁路核心专业不予录取色盲、色弱考生。三、电气工程及其自动化、轨道交通在铁路局及电网系统就业认可度极高。',
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 30, tuition: 5800, studyYears: 4, employmentScore: 91, postgradFriendly: 85, tags: ['电网/轨交强校'] },
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 28, tuition: 5800, studyYears: 4, employmentScore: 89, postgradFriendly: 84, tags: ['成都211'] },
        { majorCode: '081802', name: '轨道交通信号与控制', category: '交通运输类', planCount: 26, tuition: 5800, studyYears: 4, employmentScore: 88, postgradFriendly: 84, tags: ['A+交运'], medicalRestrictions: ['色盲', '色弱'] },
      ],
      history: [
        { year: 2026, minScore: 611, minRank: 11050, planCount: 82, majors: ['电气工程及其自动化', '计算机类', '轨道交通信号与控制'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 610, minRank: 11450, planCount: 80, majors: ['电气工程及其自动化', '计算机类', '轨道交通信号与控制'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'SN-90002-001',
      province: 'SN',
      batchType: '本科提前批',
      universityCode: '91002',
      universityName: '国防科技大学',
      universityTiers: ['985', '211', '双一流'],
      city: '长沙',
      provinceLocation: '湖南',
      cityTier: '新一线',
      postgradRate: 45.0,
      disciplineGrade: 'A+',
      groupCode: 'J01组',
      groupName: '军队生长军官非指挥技术类（提前批军检）',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 42,
      oldGaokaoRefRank: 4900,
      isDemoData: true,
      brochureText:
        '国防科技大学2027年军队院校招生章程摘录（预演示例）：一、仅招收政治考核、军检体检及面试全部合格的普通高中应届/往届毕业生；色盲、色弱、单色识别不全及裸眼视力不达标者不予录取（准分子激光手术须在规定日期前满半年）。二、在校免学费住宿费并享受军校津贴，毕业按计划分配至全军科研与技术岗位。三、提前批录取，一旦录取不再参加后续普通本科批投档。',
      majors: [
        { majorCode: '080901J', name: '计算机科学与技术（军校非指挥）', category: '计算机类', planCount: 16, tuition: 0, studyYears: 4, employmentScore: 95, postgradFriendly: 95, tags: ['提前批军校', 'A+顶尖'], medicalRestrictions: ['色盲', '色弱', '单色识别不全'] },
        { majorCode: '080701J', name: '电子信息工程（军校非指挥）', category: '电子信息类', planCount: 14, tuition: 0, studyYears: 4, employmentScore: 94, postgradFriendly: 94, tags: ['提前批军校'], medicalRestrictions: ['色盲', '色弱', '单色识别不全'] },
        { majorCode: '080801J', name: '自动化（军校非指挥）', category: '自动化类', planCount: 12, tuition: 0, studyYears: 4, employmentScore: 93, postgradFriendly: 93, tags: ['提前批军校'], medicalRestrictions: ['色盲', '色弱', '单色识别不全'] },
      ],
      history: [
        { year: 2026, minScore: 631, minRank: 4950, planCount: 40, majors: ['计算机科学与技术（军校非指挥）', '电子信息工程（军校非指挥）', '自动化（军校非指挥）'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 632, minRank: 4780, planCount: 38, majors: ['计算机科学与技术（军校非指挥）', '电子信息工程（军校非指挥）', '自动化（军校非指挥）'], subjectReq: '物理+化学' },
      ],
    },
  ];

  const hnGroups: MajorGroup[] = [
    {
      id: 'HN-10533-106',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10533',
      universityName: '中南大学',
      universityTiers: ['985', '211', '双一流'],
      city: '长沙',
      provinceLocation: '湖南',
      cityTier: '新一线',
      postgradRate: 27.4,
      disciplineGrade: 'A',
      groupCode: '106组',
      groupName: '计算机自动化与湘雅医学核心组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 380,
      isDemoData: true,
      brochureText:
        '中南大学2027年在湘招生章程摘录（预演示例）：一、本科批调档比例一般控制在105%以内，考生服从专业调剂且体检符合要求原则上提档不退档。二、湘雅医学院临床医学、口腔医学等专业不予录取色盲、色弱考生。三、大一结束根据绩点与综合测评进行大类分流，允许优秀学生申请转专业。',
      majors: [
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 140, tuition: 6500, studyYears: 4, employmentScore: 92, postgradFriendly: 90, tags: ['湘省985龙头'] },
        { majorCode: '080801', name: '自动化类', category: '自动化类', planCount: 120, tuition: 6500, studyYears: 4, employmentScore: 90, postgradFriendly: 89, tags: ['王牌控制'] },
        { majorCode: '080701', name: '电子信息类', category: '电子信息类', planCount: 120, tuition: 6500, studyYears: 4, employmentScore: 91, postgradFriendly: 89, tags: ['热门'] },
      ],
      history: [
        { year: 2026, minScore: 626, minRank: 7500, planCount: 375, majors: ['计算机类', '自动化类', '电子信息类'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 625, minRank: 7900, planCount: 370, majors: ['计算机类', '自动化类', '电子信息类'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 627, minRank: 7300, planCount: 365, majors: ['计算机类', '自动化类', '电子信息类'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'HN-10532-104',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10532',
      universityName: '湖南大学',
      universityTiers: ['985', '211', '双一流'],
      city: '长沙',
      provinceLocation: '湖南',
      cityTier: '新一线',
      postgradRate: 24.5,
      disciplineGrade: 'A-',
      groupCode: '104组',
      groupName: '电气车辆与土木混编组（含调剂风险）',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 280,
      isDemoData: true,
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 80, tuition: 5900, studyYears: 4, employmentScore: 91, postgradFriendly: 87, tags: ['强势学科'] },
        { majorCode: '080207', name: '车辆工程', category: '机械类', planCount: 70, tuition: 5900, studyYears: 4, employmentScore: 89, postgradFriendly: 86, tags: ['A-机械'] },
        { majorCode: '081001', name: '土木工程', category: '土木类', planCount: 80, tuition: 5900, studyYears: 4, employmentScore: 64, postgradFriendly: 80, tags: ['传统基建'] },
        { majorCode: '082502', name: '环境工程', category: '环境类', planCount: 50, tuition: 5900, studyYears: 4, employmentScore: 62, postgradFriendly: 79, tags: ['生化环材'], medicalRestrictions: ['色盲', '色弱'] },
      ],
      history: [
        { year: 2026, minScore: 616, minRank: 11200, planCount: 275, majors: ['电气工程及其自动化', '车辆工程', '土木工程', '环境工程'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 615, minRank: 11700, planCount: 270, majors: ['电气工程及其自动化', '车辆工程', '土木工程', '环境工程'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 614, minRank: 12100, planCount: 268, majors: ['电气工程及其自动化', '车辆工程', '土木工程', '环境工程'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'HN-10701-102',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10701',
      universityName: '西安电子科技大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '西安',
      provinceLocation: '陕西',
      cityTier: '新一线',
      postgradRate: 24.8,
      disciplineGrade: 'A+',
      groupCode: '102组',
      groupName: '电子通信计算机纯净组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 95,
      isDemoData: true,
      majors: [
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 35, tuition: 6600, studyYears: 4, employmentScore: 95, postgradFriendly: 90, tags: ['纯净高薪'] },
        { majorCode: '080703', name: '通信工程', category: '电子信息类', planCount: 30, tuition: 6600, studyYears: 4, employmentScore: 93, postgradFriendly: 91, tags: ['A+王牌'] },
        { majorCode: '080704', name: '微电子科学与工程', category: '电子信息类', planCount: 30, tuition: 6600, studyYears: 4, employmentScore: 94, postgradFriendly: 92, tags: ['芯片'] },
      ],
      history: [
        { year: 2026, minScore: 618, minRank: 10400, planCount: 92, majors: ['计算机类', '通信工程', '微电子科学与工程'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 617, minRank: 10800, planCount: 90, majors: ['计算机类', '通信工程', '微电子科学与工程'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 619, minRank: 10050, planCount: 88, majors: ['计算机类', '通信工程', '微电子科学与工程'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'HN-10497-103',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10497',
      universityName: '武汉理工大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '武汉',
      provinceLocation: '湖北',
      cityTier: '新一线',
      postgradRate: 21.0,
      disciplineGrade: 'A+',
      groupCode: '103组',
      groupName: '信息自动化与车辆核心组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 110,
      isDemoData: true,
      majors: [
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 40, tuition: 5850, studyYears: 4, employmentScore: 91, postgradFriendly: 86, tags: ['强就业'] },
        { majorCode: '080801', name: '自动化类', category: '自动化类', planCount: 35, tuition: 5850, studyYears: 4, employmentScore: 89, postgradFriendly: 85, tags: ['热门'] },
        { majorCode: '080207', name: '车辆工程', category: '机械类', planCount: 35, tuition: 5850, studyYears: 4, employmentScore: 88, postgradFriendly: 84, tags: ['新能源'] },
      ],
      history: [
        { year: 2026, minScore: 606, minRank: 15800, planCount: 108, majors: ['计算机类', '自动化类', '车辆工程'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 605, minRank: 16400, planCount: 105, majors: ['计算机类', '自动化类', '车辆工程'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 607, minRank: 15200, planCount: 102, majors: ['计算机类', '自动化类', '车辆工程'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'HN-10542-104',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10542',
      universityName: '湖南师范大学',
      universityTiers: ['211', '双一流'],
      city: '长沙',
      provinceLocation: '湖南',
      cityTier: '新一线',
      postgradRate: 18.6,
      disciplineGrade: 'B+',
      groupCode: '104组',
      groupName: '数理信工与医学稳健组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 240,
      isDemoData: true,
      majors: [
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 70, tuition: 5460, studyYears: 4, employmentScore: 86, postgradFriendly: 84, tags: ['省内211'] },
        { majorCode: '080701', name: '电子信息科学与技术', category: '电子信息类', planCount: 65, tuition: 5460, studyYears: 4, employmentScore: 85, postgradFriendly: 83, tags: ['热门'] },
        { majorCode: '070101', name: '数学与应用数学', category: '数学类', planCount: 60, tuition: 4800, studyYears: 4, employmentScore: 84, postgradFriendly: 86, tags: ['深造友好'] },
        { majorCode: '100201', name: '临床医学', category: '临床医学类', planCount: 45, tuition: 6500, studyYears: 5, employmentScore: 84, postgradFriendly: 82, tags: ['医学'], medicalRestrictions: ['色盲', '色弱'] },
      ],
      history: [
        { year: 2026, minScore: 598, minRank: 20400, planCount: 235, majors: ['计算机科学与技术', '电子信息科学与技术', '数学与应用数学', '临床医学'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 596, minRank: 21500, planCount: 230, majors: ['计算机科学与技术', '电子信息科学与技术', '数学与应用数学', '临床医学'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 597, minRank: 20900, planCount: 225, majors: ['计算机科学与技术', '电子信息科学与技术', '数学与应用数学', '临床医学'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'HN-10293-102',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10293',
      universityName: '南京邮电大学',
      universityTiers: ['双一流', '行业特色'],
      city: '南京',
      provinceLocation: '江苏',
      cityTier: '新一线',
      postgradRate: 13.5,
      disciplineGrade: 'B+',
      groupCode: '102组',
      groupName: '通信集成电路高薪纯净组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 72,
      isDemoData: true,
      majors: [
        { majorCode: '080703', name: '通信工程', category: '电子信息类', planCount: 26, tuition: 6380, studyYears: 4, employmentScore: 93, postgradFriendly: 83, tags: ['高薪IT'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 24, tuition: 6380, studyYears: 4, employmentScore: 93, postgradFriendly: 82, tags: ['热门'] },
        { majorCode: '080710T', name: '集成电路设计与集成系统', category: '电子信息类', planCount: 22, tuition: 6380, studyYears: 4, employmentScore: 92, postgradFriendly: 84, tags: ['芯片'] },
      ],
      history: [
        { year: 2026, minScore: 601, minRank: 18500, planCount: 70, majors: ['通信工程', '计算机科学与技术', '集成电路设计与集成系统'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 600, minRank: 19200, planCount: 68, majors: ['通信工程', '计算机科学与技术', '集成电路设计与集成系统'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 599, minRank: 19800, planCount: 68, majors: ['通信工程', '计算机科学与技术', '集成电路设计与集成系统'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'HN-10536-103',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10536',
      universityName: '长沙理工大学',
      universityTiers: ['省属重点', '行业特色'],
      city: '长沙',
      provinceLocation: '湖南',
      cityTier: '新一线',
      postgradRate: 8.6,
      disciplineGrade: 'B+',
      groupCode: '103组',
      groupName: '电气电网与计算机保底强组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 450,
      isDemoData: true,
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 180, tuition: 5900, studyYears: 4, employmentScore: 91, postgradFriendly: 78, tags: ['湘省电网王牌'] },
        { majorCode: '080801', name: '自动化', category: '自动化类', planCount: 140, tuition: 5900, studyYears: 4, employmentScore: 86, postgradFriendly: 76, tags: ['稳妥保底'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 130, tuition: 5900, studyYears: 4, employmentScore: 85, postgradFriendly: 75, tags: ['纯净无坑'] },
      ],
      history: [
        { year: 2026, minScore: 583, minRank: 30800, planCount: 440, majors: ['电气工程及其自动化', '自动化', '计算机科学与技术'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 582, minRank: 31700, planCount: 435, majors: ['电气工程及其自动化', '自动化', '计算机科学与技术'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 581, minRank: 32500, planCount: 430, majors: ['电气工程及其自动化', '自动化', '计算机科学与技术'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'HN-10530-102',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10530',
      universityName: '湘潭大学',
      universityTiers: ['双一流', '省属重点'],
      city: '湘潭',
      provinceLocation: '湖南',
      cityTier: '其他',
      postgradRate: 13.2,
      disciplineGrade: 'A-',
      groupCode: '102组',
      groupName: '数学计算与信息保研兜底组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 310,
      isDemoData: true,
      majors: [
        { majorCode: '070101', name: '数学与应用数学', category: '数学类', planCount: 100, tuition: 4800, studyYears: 4, employmentScore: 84, postgradFriendly: 90, tags: ['双一流王牌'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 110, tuition: 5900, studyYears: 4, employmentScore: 84, postgradFriendly: 82, tags: ['双一流兜底'] },
        { majorCode: '080801', name: '自动化', category: '自动化类', planCount: 100, tuition: 5900, studyYears: 4, employmentScore: 82, postgradFriendly: 81, tags: ['稳妥'] },
      ],
      history: [
        { year: 2026, minScore: 574, minRank: 38600, planCount: 300, majors: ['数学与应用数学', '计算机科学与技术', '自动化'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 572, minRank: 40500, planCount: 295, majors: ['数学与应用数学', '计算机科学与技术', '自动化'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 573, minRank: 39600, planCount: 290, majors: ['数学与应用数学', '计算机科学与技术', '自动化'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'HN-10555-102',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10555',
      universityName: '南华大学',
      universityTiers: ['省属重点', '行业特色'],
      city: '衡阳',
      provinceLocation: '湖南',
      cityTier: '其他',
      postgradRate: 7.5,
      disciplineGrade: 'B-',
      groupCode: '102组',
      groupName: '核工电气与临床兜底组',
      subjectReq: '物理+化学+生物',
      currentYear: 2027,
      currentPlanCount: 340,
      isDemoData: true,
      majors: [
        { majorCode: '100201', name: '临床医学', category: '临床医学类', planCount: 120, tuition: 6500, studyYears: 5, employmentScore: 83, postgradFriendly: 79, tags: ['物化生医学'], medicalRestrictions: ['色盲', '色弱'] },
        { majorCode: '082201', name: '核工程与核技术', category: '核工程类', planCount: 110, tuition: 5900, studyYears: 4, employmentScore: 86, postgradFriendly: 78, tags: ['中核央企'] },
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 110, tuition: 5900, studyYears: 4, employmentScore: 84, postgradFriendly: 76, tags: ['兜底'] },
      ],
      history: [
        { year: 2026, minScore: 562, minRank: 50800, planCount: 335, majors: ['临床医学', '核工程与核技术', '电气工程及其自动化'], subjectReq: '物理+化学+生物' },
        { year: 2025, minScore: 560, minRank: 53000, planCount: 330, majors: ['临床医学', '核工程与核技术', '电气工程及其自动化'], subjectReq: '物理+化学+生物' },
        { year: 2024, minScore: 561, minRank: 51900, planCount: 325, majors: ['临床医学', '核工程与核技术', '电气工程及其自动化'], subjectReq: '物理+化学+生物' },
      ],
    },
    // ===== 针对湖南物化生 3,000 ~ 10,000 位次高密度扩充院校专业组 =====
    {
      id: 'HN-91002-111',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '91002',
      universityName: '国防科技大学',
      universityTiers: ['985', '211', '双一流'],
      city: '长沙',
      provinceLocation: '湖南',
      cityTier: '新一线',
      postgradRate: 44.0,
      disciplineGrade: 'A+',
      groupCode: '111组',
      groupName: '无军籍地方本科生核心工科组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 75,
      isDemoData: true,
      brochureText:
        '国防科技大学2027年无军籍地方本科生招生章程摘录（预演示例）：一、面向湖南等部分省份普通本科批招收无军籍地方本科生，无需军检政审，毕业面向全国自主就业或深造。二、计算机、电子信息、自动化等专业保研率极高；非英语语种考生慎报。',
      majors: [
        { majorCode: '080901', name: '计算机科学与技术（无军籍）', category: '计算机类', planCount: 28, tuition: 5900, studyYears: 4, employmentScore: 96, postgradFriendly: 95, tags: ['湖南专属红利', 'A+顶尖'] },
        { majorCode: '080701', name: '电子信息工程（无军籍）', category: '电子信息类', planCount: 24, tuition: 5900, studyYears: 4, employmentScore: 95, postgradFriendly: 94, tags: ['高保研'] },
        { majorCode: '080801', name: '自动化（无军籍）', category: '自动化类', planCount: 23, tuition: 5900, studyYears: 4, employmentScore: 94, postgradFriendly: 94, tags: ['王牌工科'] },
      ],
      history: [
        { year: 2026, minScore: 644, minRank: 2950, planCount: 72, majors: ['计算机科学与技术（无军籍）', '电子信息工程（无军籍）', '自动化（无军籍）'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 645, minRank: 2820, planCount: 70, majors: ['计算机科学与技术（无军籍）', '电子信息工程（无军籍）', '自动化（无军籍）'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 644, minRank: 2980, planCount: 68, majors: ['计算机科学与技术（无军籍）', '电子信息工程（无军籍）', '自动化（无军籍）'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'HN-10487-104',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10487',
      universityName: '华中科技大学',
      universityTiers: ['985', '211', '双一流'],
      city: '武汉',
      provinceLocation: '湖北',
      cityTier: '新一线',
      postgradRate: 36.5,
      disciplineGrade: 'A+',
      groupCode: '104组',
      groupName: '光电电气与机械冲刺组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 92,
      isDemoData: true,
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 32, tuition: 5850, studyYears: 4, employmentScore: 96, postgradFriendly: 94, tags: ['电气四虎', 'A+'] },
        { majorCode: '080705', name: '光电信息科学与工程', category: '电子信息类', planCount: 30, tuition: 5850, studyYears: 4, employmentScore: 94, postgradFriendly: 93, tags: ['A+光电'] },
        { majorCode: '080201', name: '机械类', category: '机械类', planCount: 30, tuition: 5850, studyYears: 4, employmentScore: 91, postgradFriendly: 92, tags: ['A+机械'] },
      ],
      history: [
        { year: 2026, minScore: 641, minRank: 3650, planCount: 90, majors: ['电气工程及其自动化', '光电信息科学与工程', '机械类'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 642, minRank: 3480, planCount: 88, majors: ['电气工程及其自动化', '光电信息科学与工程', '机械类'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 640, minRank: 3820, planCount: 86, majors: ['电气工程及其自动化', '光电信息科学与工程', '机械类'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'HN-10533-107',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10533',
      universityName: '中南大学',
      universityTiers: ['985', '211', '双一流'],
      city: '长沙',
      provinceLocation: '湖南',
      cityTier: '新一线',
      postgradRate: 27.4,
      disciplineGrade: 'A',
      groupCode: '107组',
      groupName: '湘雅临床与口腔医学（物化生专属）',
      subjectReq: '物理+化学+生物',
      currentYear: 2027,
      currentPlanCount: 160,
      isDemoData: true,
      brochureText:
        '中南大学湘雅医学院2027年招生章程摘录（预演示例）：一、临床医学（五年制/5+3）、口腔医学须选考物理+化学+生物。二、体检严格限制：色盲、色弱、单色识别不全及任何一眼矫正到4.8镜片度数大于800度者不予录取。三、保研与三甲医院就业认可度极高。',
      majors: [
        { majorCode: '100201K', name: '临床医学（5+3一体化）', category: '临床医学类', planCount: 55, tuition: 7800, studyYears: 8, employmentScore: 94, postgradFriendly: 96, tags: ['南湘雅王牌'], medicalRestrictions: ['色盲', '色弱'] },
        { majorCode: '100301K', name: '口腔医学', category: '口腔医学类', planCount: 45, tuition: 7800, studyYears: 5, employmentScore: 94, postgradFriendly: 92, tags: ['医学高薪'], medicalRestrictions: ['色盲', '色弱'] },
        { majorCode: '100201', name: '临床医学（五年制）', category: '临床医学类', planCount: 60, tuition: 7800, studyYears: 5, employmentScore: 91, postgradFriendly: 91, tags: ['核心医学'], medicalRestrictions: ['色盲', '色弱'] },
      ],
      history: [
        { year: 2026, minScore: 632, minRank: 5750, planCount: 155, majors: ['临床医学（5+3一体化）', '口腔医学', '临床医学（五年制）'], subjectReq: '物理+化学+生物' },
        { year: 2025, minScore: 631, minRank: 6020, planCount: 150, majors: ['临床医学（5+3一体化）', '口腔医学', '临床医学（五年制）'], subjectReq: '物理+化学+生物' },
        { year: 2024, minScore: 633, minRank: 5500, planCount: 148, majors: ['临床医学（5+3一体化）', '口腔医学', '临床医学（五年制）'], subjectReq: '物理+化学+生物' },
      ],
    },
    {
      id: 'HN-10699-103',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10699',
      universityName: '西北工业大学',
      universityTiers: ['985', '211', '双一流'],
      city: '西安',
      provinceLocation: '陕西',
      cityTier: '新一线',
      postgradRate: 38.2,
      disciplineGrade: 'A+',
      groupCode: '103组',
      groupName: '计算机自动化与三航纯净985组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 72,
      isDemoData: true,
      majors: [
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 26, tuition: 6600, studyYears: 4, employmentScore: 93, postgradFriendly: 93, tags: ['高保研985'] },
        { majorCode: '080801', name: '自动化类', category: '自动化类', planCount: 24, tuition: 6600, studyYears: 4, employmentScore: 91, postgradFriendly: 92, tags: ['国防七子'] },
        { majorCode: '082002', name: '航空航天类', category: '航空航天类', planCount: 22, tuition: 6600, studyYears: 4, employmentScore: 89, postgradFriendly: 93, tags: ['A+王牌'] },
      ],
      history: [
        { year: 2026, minScore: 636, minRank: 4650, planCount: 70, majors: ['计算机类', '自动化类', '航空航天类'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 635, minRank: 4920, planCount: 68, majors: ['计算机类', '自动化类', '航空航天类'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 636, minRank: 4700, planCount: 66, majors: ['计算机类', '自动化类', '航空航天类'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'HN-10004-102',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10004',
      universityName: '北京交通大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '北京',
      provinceLocation: '北京',
      cityTier: '一线',
      postgradRate: 23.4,
      disciplineGrade: 'A+',
      groupCode: '102组',
      groupName: '计算机通信与电气一线211纯净组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 68,
      isDemoData: true,
      majors: [
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 24, tuition: 5500, studyYears: 4, employmentScore: 93, postgradFriendly: 89, tags: ['北京211'] },
        { majorCode: '080701', name: '电子信息类', category: '电子信息类', planCount: 22, tuition: 5500, studyYears: 4, employmentScore: 92, postgradFriendly: 88, tags: ['通信强'] },
        { majorCode: '080601', name: '电气类', category: '电气类', planCount: 22, tuition: 5500, studyYears: 4, employmentScore: 92, postgradFriendly: 88, tags: ['电网/铁总'] },
      ],
      history: [
        { year: 2026, minScore: 622, minRank: 8950, planCount: 66, majors: ['计算机类', '电子信息类', '电气类'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 621, minRank: 9280, planCount: 65, majors: ['计算机类', '电子信息类', '电气类'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 622, minRank: 8800, planCount: 64, majors: ['计算机类', '电子信息类', '电气类'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'HN-10359-102',
      province: 'HN',
      batchType: '本科普通批',
      universityCode: '10359',
      universityName: '合肥工业大学',
      universityTiers: ['211', '双一流', '行业特色'],
      city: '合肥',
      provinceLocation: '安徽',
      cityTier: '新一线',
      postgradRate: 18.2,
      disciplineGrade: 'B+',
      groupCode: '102组',
      groupName: '电气车辆与微电子稳妥保底211组',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 86,
      isDemoData: true,
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 30, tuition: 5500, studyYears: 4, employmentScore: 92, postgradFriendly: 85, tags: ['电网强校'] },
        { majorCode: '080207', name: '车辆工程', category: '机械类', planCount: 28, tuition: 5500, studyYears: 4, employmentScore: 90, postgradFriendly: 84, tags: ['新能源车'] },
        { majorCode: '080704', name: '微电子科学与工程', category: '电子信息类', planCount: 28, tuition: 5500, studyYears: 4, employmentScore: 91, postgradFriendly: 85, tags: ['芯片'] },
      ],
      history: [
        { year: 2026, minScore: 612, minRank: 12900, planCount: 84, majors: ['电气工程及其自动化', '车辆工程', '微电子科学与工程'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 611, minRank: 13400, planCount: 82, majors: ['电气工程及其自动化', '车辆工程', '微电子科学与工程'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 613, minRank: 12500, planCount: 80, majors: ['电气工程及其自动化', '车辆工程', '微电子科学与工程'], subjectReq: '物理+化学' },
      ],
    },
    {
      id: 'HN-10533-119',
      province: 'HN',
      batchType: '中外合作',
      universityCode: '10533',
      universityName: '中南大学',
      universityTiers: ['985', '211', '双一流'],
      city: '长沙',
      provinceLocation: '湖南',
      cityTier: '新一线',
      postgradRate: 27.4,
      disciplineGrade: 'A',
      groupCode: '119组',
      groupName: '中外合作办学（985 降分套利示例）',
      subjectReq: '物理+化学',
      currentYear: 2027,
      currentPlanCount: 70,
      isDemoData: true,
      brochureText:
        '中南大学邓迪国际学院2027年招生章程摘录（预演示例）：一、本组为中外合作办学项目，每年学费68000元人民币，采用全英文授课，建议高考英语单科成绩不低于115分。二、学生入学后不得转入非中外合作办学专业，毕业符合条件可获双学位。',
      majors: [
        { majorCode: '080901H', name: '计算机科学与技术（中外合作）', category: '计算机类', planCount: 35, tuition: 68000, studyYears: 4, employmentScore: 92, postgradFriendly: 92, tags: ['985套利', '高学费'], singleSubjectMin: { subject: '英语', minScore: 115 } },
        { majorCode: '080202H', name: '机械设计制造及其自动化（中外合作）', category: '机械类', planCount: 35, tuition: 68000, studyYears: 4, employmentScore: 88, postgradFriendly: 90, tags: ['985套利', '高学费'], singleSubjectMin: { subject: '英语', minScore: 115 } },
      ],
      history: [
        { year: 2026, minScore: 613, minRank: 12450, planCount: 68, majors: ['计算机科学与技术（中外合作）', '机械设计制造及其自动化（中外合作）'], subjectReq: '物理+化学' },
        { year: 2025, minScore: 612, minRank: 12950, planCount: 65, majors: ['计算机科学与技术（中外合作）', '机械设计制造及其自动化（中外合作）'], subjectReq: '物理+化学' },
        { year: 2024, minScore: 611, minRank: 13300, planCount: 65, majors: ['计算机科学与技术（中外合作）', '机械设计制造及其自动化（中外合作）'], subjectReq: '物理+化学' },
      ],
    },
  ];

  return [...snGroups, ...hnGroups];
}

export function createInitialSeedState(): WorkspaceState {
  const rankBands = [
    ...buildOfficialAnchoredRankTable('SN', 2025),
    ...buildOfficialAnchoredRankTable('SN', 2026),
    ...buildOfficialAnchoredRankTable('HN', 2025),
    ...buildOfficialAnchoredRankTable('HN', 2026),
  ];
  // 按组 ID 合并（陕西 & 湖南真实核实多组数据优先生效，过滤已被实录多组取代的旧演示组，避免同校重影与误导）
  const shaanxiRealGroups = buildShaanxiRealCalibratedGroups();
  const hunanRealGroups = buildHunanRealCalibratedGroups();
  const realPriorityIdSet = new Set([
    ...shaanxiRealGroups.map((g) => g.id),
    ...hunanRealGroups.map((g) => g.id),
  ]);
  const supersededDemoIds = new Set([
    // 陕西已被实录多组取代的旧演示组
    'SN-10698-108', // 已由实录 SN-10698-102(医学部102组 25:615/7946) & 104(医学部103组 25:604/10314) 取代
    'SN-10712-103', // 已由实录 SN-10712-105/107/106/110（西农4组实录）取代
    // 湖南已被实录多组取代的旧演示组
    'HN-10533-119', // 已由实录 HN-10533-211 邓迪国际学院 612分/13537名 取代
    'HN-10532-104', // 已由实录 HN-10532-106(634分)/105(630分)/310(国家专项609分) 取代
    'HN-10054-102', // 已由实录 HN-10054-103(649分)/101(物理不限612分) 取代
  ]);
  const isActiveLegacy = (g: MajorGroup) =>
    !realPriorityIdSet.has(g.id) && !supersededDemoIds.has(g.id);
  const rawBaseGroups = [
    ...buildSeedMajorGroups().filter(isActiveLegacy),
    ...buildFullDisciplineMajorGroups().filter(isActiveLegacy),
    ...buildFullScienceMajorGroups().filter(isActiveLegacy),
    ...buildBranchCampusMajorGroups().filter(isActiveLegacy),
    ...shaanxiRealGroups,
    ...hunanRealGroups,
  ];
  const applyHunanOfficial2526 = (groups: MajorGroup[]): MajorGroup[] =>
    groups.map((g) => {
      if (g.province !== 'HN' || g.isDemoData === false) return g;
      const uniKey = normalizeUniversityName(g.universityName);
      const rec = HUNAN_OFFICIAL_25_26[uniKey];
      if (!rec) return g;

      const list26 =
        g.batchType === '中外合作'
          ? (rec.coop2026 ?? [])
          : g.batchType === '本科普通批'
            ? rec.groups2026
            : [];
      const list25 =
        g.batchType === '中外合作'
          ? (rec.coop2025 ?? [])
          : g.batchType === '本科普通批'
            ? rec.groups2025
            : [];

      if (list26.length === 0 && list25.length === 0) return g;

      const pickRep = <T extends { code: string; score: number }>(arr: T[]): T | null => {
        if (arr.length === 0) return null;
        const idx = arr.length <= 2 ? 0 : Math.floor((arr.length - 1) / 2);
        return arr[idx];
      };

      const rep26 = pickRep(list26);
      const rep25 =
        (rep26 ? list25.find((x) => x.code === rep26.code) : undefined) ?? pickRep(list25);

      const rank26 = rep26
        ? scoreToRank(rep26.score, 'HN', rankBands, 2026)
        : rep25
          ? scoreToRank(rep25.score, 'HN', rankBands, 2025)
          : g.history.find((h) => h.year === 2026)?.minRank ?? 10000;
      const rank25 = rep25
        ? scoreToRank(rep25.score, 'HN', rankBands, 2025)
        : rank26;

      const nextHistory = g.history.map((h) => {
        if (h.year === 2026) {
          return {
            ...h,
            minScore: rep26 ? rep26.score : Math.round(rankToScore(rank26, 'HN', rankBands, 2026)),
            minRank: rank26,
            provenance: (rep26 ? 'official_exact' : 'proxy_equated') as DataProvenance,
            sourceNote: rep26
              ? `湖南省教育考试院 2026 本科批第一次投档原表 · ${rep26.name} ${rep26.score}分`
              : '2026 湖南普通批未检索到同口径组，暂以 2025 实录等位参考',
          };
        }
        if (h.year === 2025) {
          return {
            ...h,
            minScore: rep25 ? rep25.score : Math.round(rankToScore(rank25, 'HN', rankBands, 2025)),
            minRank: rank25,
            provenance: (rep25 ? 'official_exact' : 'proxy_equated') as DataProvenance,
            sourceNote: rep25
              ? `湖南省教育考试院 2025 本科批第一次投档原表 · ${rep25.name} ${rep25.score}分`
              : '2025 湖南普通批未检索到同口径组，暂以 2026 实录等位参考',
          };
        }
        return h;
      });

      const bothOfficial = Boolean(rep26 && rep25);
      const spec26 = list26.slice(0, 5).map((x) => `${x.code}:${x.score}分`).join(' / ');
      const spec25 = list25.slice(0, 5).map((x) => `${x.code}:${x.score}分`).join(' / ');
      const remarks = [rep26?.remark, rep25?.remark].filter(Boolean).join('；');

      return {
        ...g,
        history: nextHistory,
        isDemoData: false,
        dataProvenance: (bothOfficial ? 'official_exact' : 'proxy_equated') as DataProvenance,
        dataVerifiedAt: '2027-01-02',
        dataSourceNote: `湖南省教育考试院 2025/2026 投档原表校准（26普通组：${spec26 || '无'}；25普通组：${spec25 || '无'}${remarks ? `；官方备注：${remarks}` : ''}）`,
        brochureText:
          g.brochureText ||
          `${g.universityName} 2025/2026 湖南省教育考试院本科批第一次投档实录：2026 物理普通组 ${spec26 || '无记录'}；2025 物理普通组 ${spec25 || '无记录'}。${remarks ? `考试院官方备注：${remarks}。` : ''}`,
      };
    });

  const majorGroups = calibrateGroupsWithDualYearTables(
    applyHunanOfficial2526([
      ...rawBaseGroups,
      ...buildMissingDoubleFirstClassGroups(rawBaseGroups),
    ]),
    rankBands,
  );

  const snCandidate: CandidateProfile = {
    id: 'cand-sn-2027',
    name: '陕西考生（2027 物化生 · 3000-10000位次主档案）',
    province: 'SN',
    subjects: ['物理', '化学', '生物'],
    scenarios: {
      optimistic: {
        label: '超常发挥（26口径 ~3500名）',
        score: 646,
        rank: scoreToRank(646, 'SN', rankBands, 2026),
      },
      normal: {
        label: '正常发挥（26口径 ~5700名）',
        score: 633,
        rank: scoreToRank(633, 'SN', rankBands, 2026),
      },
      conservative: {
        label: '发挥失常（26口径 ~9500名）',
        score: 616,
        rank: scoreToRank(616, 'SN', rankBands, 2026),
      },
    },
    activeScenario: 'normal',
    medicalFlags: [],
    singleSubjectScores: { 英语: 128, 数学: 130, 语文: 115, 物理: 88 },
    maxTuition: 15000,
    weights: {
      prestige: 25,
      majorEmployment: 30,
      postgrad: 15,
      city: 10,
      purity: 20,
    },
    blacklistMajors: ['土木', '环境', '农学', '地质', '矿业', '护理'],
    preferredMajors: ['计算机', '电子信息', '通信', '电气', '自动化', '微电子', '集成电路', '人工智能'],
    blacklistCities: [],
    preferredCities: ['西安', '南京', '杭州', '成都', '北京', '武汉'],
    batchFilter: ['本科普通批', '本科提前批', '中外合作'],
  };

  const hnCandidate: CandidateProfile = {
    id: 'cand-hn-2027',
    name: '湖南考生（2027 物化生 · 3000-10000位次副档案）',
    province: 'HN',
    subjects: ['物理', '化学', '生物'],
    scenarios: {
      optimistic: {
        label: '超常发挥（26口径 ~3500名）',
        score: 648,
        rank: scoreToRank(648, 'HN', rankBands, 2026),
      },
      normal: {
        label: '正常发挥（26口径 ~5800名）',
        score: 637,
        rank: scoreToRank(637, 'HN', rankBands, 2026),
      },
      conservative: {
        label: '发挥失常（26口径 ~9600名）',
        score: 623,
        rank: scoreToRank(623, 'HN', rankBands, 2026),
      },
    },
    activeScenario: 'normal',
    medicalFlags: [],
    singleSubjectScores: { 英语: 126, 数学: 128, 语文: 114, 物理: 86 },
    maxTuition: 15000,
    weights: {
      prestige: 25,
      majorEmployment: 30,
      postgrad: 15,
      city: 15,
      purity: 15,
    },
    blacklistMajors: ['土木', '环境', '农学', '地质', '矿业'],
    preferredMajors: ['计算机', '电气', '电子信息', '通信', '自动化', '临床医学'],
    blacklistCities: [],
    preferredCities: ['长沙', '武汉', '南京', '北京', '西安'],
    batchFilter: ['本科普通批', '本科提前批', '中外合作'],
  };

  const candidates = [snCandidate, hnCandidate];
  const plans: PortfolioPlan[] = [];

  for (const cand of candidates) {
    const provGroups = majorGroups.filter((g) => g.province === cand.province);
    const evals = provGroups.map((g) => evaluateMajorGroup(g, cand));
    const presets: EliteStrategyPreset[] = [
      '均衡攻守流',
      '985保研名校流',
      '核心工科就业流',
      '医学体制稳健流',
    ];
    presets.forEach((preset, idx) => {
      const slots = generateEliteStrategySlots(evals, preset, cand, 12);
      plans.push({
        id: `plan-${cand.id}-${idx + 1}`,
        candidateId: cand.id,
        name: `${preset}志愿表`,
        strategyPreset: preset,
        slots,
        updatedAt: new Date().toISOString(),
      });
    });
  }

  const env = typeof process !== 'undefined' && process.env ? process.env : {};

  const snCalibrated = majorGroups.filter((g) => g.province === 'SN' && !g.isDemoData);
  const snCalibratedUnis = new Set(snCalibrated.map((g) => g.universityName)).size;
  const hnCalibrated = majorGroups.filter((g) => g.province === 'HN' && !g.isDemoData);
  const hnCalibratedUnis = new Set(hnCalibrated.map((g) => g.universityName)).size;

  return {
    version: 12,
    dataNotice: `已完整收录教育部【全部 39 所 985 + 全部 116 所 211 + 全部 147 所第二轮双一流高校】及【6大高性价比名校异地校区】，已完成【湖南 ${hnCalibratedUnis} 校 ${hnCalibrated.length} 组（省考试院 2025/2026 本科批官方投档表全量实录校准）+ 陕西 ${snCalibratedUnis} 校 ${snCalibrated.length} 组】投档校准；其余院校逐组标注血缘，支持在数据中心直拖省考试院原表 .xlsx 一键校准全库。`,
    rankBands,
    majorGroups,
    candidates,
    plans,
    brochureReports: {},
    softDiligence: {},
    completedMilestones: [],
    provinceRulesOverrides: {},
    policySources: buildDefaultPolicySources(),
    pendingUpdates: [],
    llmSettings: {
      enabled: false,
      baseUrl: env.LLM_BASE_URL || 'https://api.openai.com/v1',
      apiKey: env.LLM_API_KEY || '',
      model: env.LLM_MODEL || 'gpt-4o-mini',
    },
  };
}
