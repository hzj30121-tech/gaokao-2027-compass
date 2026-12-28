import type { BatchType, MajorGroup, ProvinceCode, SubjectRequirement } from '../shared/types';

export interface DoubleFirstClassSeedEntry {
  code: string;
  name: string;
  tierType: 'C9' | '985' | '211' | 'DFC';
  city: string;
  provinceLocation: string;
  cityTier: '一线' | '新一线' | '省会/二线' | '其他';
  postgradRate: number;
  grade: string;
  batchType?: BatchType;
  subjectReq: SubjectRequirement;
  groupCode: string;
  groupName: string;
  /** 陕西 2026 物理类预演参考位次 */
  snRank26: number;
  /** 湖南 2026 物理类预演参考位次 */
  hnRank26: number;
  planSN: number;
  planHN: number;
  tuition: number;
  majors: Array<{
    name: string;
    category: string;
    emp: number;
    pg: number;
    med?: string[];
  }>;
}

/**
 * 教育部官方第二轮“双一流”建设高校完整 147 所全名单（含全部 39 所 985、全部 115/116 所 211、全部 32 所非211双一流）
 * 注：对于已在 seedData / seedFullDisciplineGroups / seedScienceGroups 中精细建组的高校（如华电/西交/西工/西电/中南/湖大/武大等），
 * 合并器会自动保留原有深度多组数据，并仅补齐尚未覆盖的高校，确保零重复、零覆盖。
 */
export const ALL_147_DOUBLE_FIRST_CLASS: DoubleFirstClassSeedEntry[] = [
  // ==================== 1. 全部 39 所 985 高校（均属 211 & 双一流） ====================
  {
    code: '10001', name: '北京大学', tierType: 'C9', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 58.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '理科试验班与信息科学顶流组',
    snRank26: 95, hnRank26: 105, planSN: 36, planHN: 40, tuition: 5300,
    majors: [
      { name: '数学类', category: '数学类', emp: 98, pg: 99 },
      { name: '计算机类', category: '计算机类', emp: 99, pg: 98 },
      { name: '物理学类', category: '物理学类', emp: 95, pg: 99 },
      { name: '经济学类', category: '经济学类', emp: 96, pg: 97 },
    ],
  },
  {
    code: '10002', name: '中国人民大学', tierType: '985', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 42.0, grade: 'A+', subjectReq: '物理不限', groupCode: '101组', groupName: '金融法学与经管统计顶尖组（物理不限）',
    snRank26: 520, hnRank26: 580, planSN: 36, planHN: 40, tuition: 5000,
    majors: [
      { name: '金融学', category: '金融学类', emp: 97, pg: 96 },
      { name: '法学', category: '法学类', emp: 96, pg: 96 },
      { name: '统计学', category: '统计学类', emp: 96, pg: 97 },
      { name: '经济学', category: '经济学类', emp: 95, pg: 96 },
    ],
  },
  {
    code: '10003', name: '清华大学', tierType: 'C9', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 60.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电子信息与数理顶尖工科组',
    snRank26: 90, hnRank26: 100, planSN: 42, planHN: 46, tuition: 5000,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 99, pg: 99 },
      { name: '电子信息类', category: '电子信息类', emp: 99, pg: 99 },
      { name: '电气工程及其自动化', category: '电气类', emp: 98, pg: 99 },
      { name: '数理基础科学', category: '数学类', emp: 96, pg: 99 },
    ],
  },
  {
    code: '10006', name: '北京航空航天大学', tierType: '985', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 44.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '工科试验班（信息与航空航天类）',
    snRank26: 1180, hnRank26: 1350, planSN: 72, planHN: 68, tuition: 5500,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 97, pg: 96 },
      { name: '飞行器设计与工程', category: '航空航天类', emp: 95, pg: 96, med: ['色盲'] },
      { name: '电子信息工程', category: '电子信息类', emp: 96, pg: 95 },
      { name: '自动化', category: '自动化类', emp: 95, pg: 95 },
    ],
  },
  {
    code: '10007', name: '北京理工大学', tierType: '985', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 40.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '徐特立英才班与信息机电王牌组',
    snRank26: 1420, hnRank26: 1620, planSN: 68, planHN: 64, tuition: 5500,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 96, pg: 95 },
      { name: '人工智能', category: '电子信息类', emp: 96, pg: 95 },
      { name: '车辆工程', category: '机械类', emp: 94, pg: 94 },
      { name: '自动化', category: '自动化类', emp: 94, pg: 94 },
    ],
  },
  {
    code: '10019', name: '中国农业大学', tierType: '985', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 31.8, grade: 'A+', subjectReq: '物理+化学+生物', groupCode: '102组', groupName: '动物医学智慧农业与食品组',
    snRank26: 6750, hnRank26: 7100, planSN: 56, planHN: 54, tuition: 3000,
    majors: [
      { name: '动物医学', category: '动物医学类', emp: 88, pg: 93, med: ['色盲', '色弱'] },
      { name: '智慧农业', category: '植物生产类', emp: 84, pg: 92 },
      { name: '食品科学与工程', category: '食品科学与工程类', emp: 85, pg: 91, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10027', name: '北京师范大学', tierType: '985', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 33.2, grade: 'A+', subjectReq: '物理+化学', groupCode: '102组', groupName: '心理学地理与数理基础组',
    snRank26: 4580, hnRank26: 4880, planSN: 54, planHN: 56, tuition: 5400,
    majors: [
      { name: '数理基础科学', category: '数学类', emp: 90, pg: 96 },
      { name: '心理学', category: '心理学类', emp: 88, pg: 95 },
      { name: '地理科学', category: '地理科学类', emp: 85, pg: 93, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10052', name: '中央民族大学', tierType: '985', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 22.0, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机信息与数理北京985组',
    snRank26: 7900, hnRank26: 8400, planSN: 42, planHN: 46, tuition: 5500,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 89, pg: 88 },
      { name: '人工智能', category: '电子信息类', emp: 89, pg: 88 },
      { name: '统计学', category: '统计学类', emp: 87, pg: 89 },
      { name: '应用物理学', category: '物理学类', emp: 84, pg: 88 },
    ],
  },
  {
    code: '10055', name: '南开大学', tierType: '985', city: '天津', provinceLocation: '天津', cityTier: '新一线',
    postgradRate: 36.5, grade: 'A', subjectReq: '物理+化学', groupCode: '101组', groupName: '理科试验班（数理化与金融信息）',
    snRank26: 2150, hnRank26: 2450, planSN: 60, planHN: 58, tuition: 5800,
    majors: [
      { name: '数学与应用数学', category: '数学类', emp: 94, pg: 97 },
      { name: '金融学', category: '金融学类', emp: 94, pg: 94 },
      { name: '计算机科学与技术', category: '计算机类', emp: 93, pg: 93 },
      { name: '化学', category: '化学类', emp: 87, pg: 95, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10056', name: '天津大学', tierType: '985', city: '天津', provinceLocation: '天津', cityTier: '新一线',
    postgradRate: 33.8, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '新工科智能电气精仪与化工建筑组',
    snRank26: 2850, hnRank26: 3150, planSN: 74, planHN: 72, tuition: 5800,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 95, pg: 94 },
      { name: '测控技术与仪器', category: '仪器类', emp: 93, pg: 94 },
      { name: '化学工程与工艺', category: '化工与制药类', emp: 90, pg: 94, med: ['色盲', '色弱'] },
      { name: '建筑学', category: '建筑类', emp: 84, pg: 92, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10141', name: '大连理工大学', tierType: '985', city: '大连', provinceLocation: '辽宁', cityTier: '省会/二线',
    postgradRate: 28.5, grade: 'A', subjectReq: '物理+化学', groupCode: '101组', groupName: '电子信息机械化工王牌985组',
    snRank26: 4900, hnRank26: 5250, planSN: 72, planHN: 68, tuition: 5200,
    majors: [
      { name: '电子信息类', category: '电子信息类', emp: 92, pg: 91 },
      { name: '机械设计制造及其自动化', category: '机械类', emp: 91, pg: 91 },
      { name: '计算机科学与技术', category: '计算机类', emp: 92, pg: 90 },
      { name: '化学工程与工艺', category: '化工与制药类', emp: 86, pg: 90, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10145', name: '东北大学', tierType: '985', city: '沈阳', provinceLocation: '辽宁', cityTier: '新一线',
    postgradRate: 23.6, grade: 'A', subjectReq: '物理+化学', groupCode: '101组', groupName: '自动化与计算机软件985组',
    snRank26: 6450, hnRank26: 6950, planSN: 84, planHN: 76, tuition: 5200,
    majors: [
      { name: '自动化类', category: '自动化类', emp: 91, pg: 89 },
      { name: '计算机类', category: '计算机类', emp: 91, pg: 88 },
      { name: '软件工程', category: '计算机类', emp: 90, pg: 86 },
    ],
  },
  {
    code: '10183', name: '吉林大学', tierType: '985', city: '长春', provinceLocation: '吉林', cityTier: '省会/二线',
    postgradRate: 24.5, grade: 'A', subjectReq: '物理+化学', groupCode: '101组', groupName: '车辆计算机法学与理学综合985组',
    snRank26: 5980, hnRank26: 6420, planSN: 74, planHN: 74, tuition: 5500,
    majors: [
      { name: '车辆工程', category: '机械类', emp: 91, pg: 90 },
      { name: '计算机科学与技术', category: '计算机类', emp: 90, pg: 90 },
      { name: '应用化学', category: '化学类', emp: 83, pg: 91, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10213', name: '哈尔滨工业大学', tierType: 'C9', city: '哈尔滨', provinceLocation: '黑龙江', cityTier: '省会/二线',
    postgradRate: 45.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '工科试验班（计算机航天机器人王牌）',
    snRank26: 1320, hnRank26: 1480, planSN: 68, planHN: 64, tuition: 5500,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 98, pg: 97 },
      { name: '飞行器设计与工程', category: '航空航天类', emp: 96, pg: 97 },
      { name: '机器人工程', category: '自动化类', emp: 96, pg: 96 },
      { name: '电气工程及其自动化', category: '电气类', emp: 96, pg: 96 },
    ],
  },
  {
    code: '10246', name: '复旦大学', tierType: 'C9', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 48.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '自然科学与技术科学试验班',
    snRank26: 260, hnRank26: 290, planSN: 36, planHN: 40, tuition: 6500,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 98, pg: 98 },
      { name: '微电子科学与工程', category: '电子信息类', emp: 98, pg: 98 },
      { name: '数学与应用数学', category: '数学类', emp: 97, pg: 99 },
      { name: '金融学', category: '金融学类', emp: 97, pg: 96 },
    ],
  },
  {
    code: '10247', name: '同济大学', tierType: '985', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 36.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '工科试验班（国豪精英与智能建造信息）',
    snRank26: 1980, hnRank26: 2250, planSN: 64, planHN: 62, tuition: 6500,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 96, pg: 95 },
      { name: '车辆工程', category: '机械类', emp: 95, pg: 94 },
      { name: '建筑学', category: '建筑类', emp: 86, pg: 94, med: ['色盲', '色弱'] },
      { name: '土木工程', category: '土木类', emp: 80, pg: 92 },
    ],
  },
  {
    code: '10248', name: '上海交通大学', tierType: 'C9', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 51.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '工科试验班（电院致远核心）',
    snRank26: 220, hnRank26: 250, planSN: 44, planHN: 48, tuition: 6500,
    majors: [
      { name: '电子信息类', category: '电子信息类', emp: 99, pg: 98 },
      { name: '计算机科学与技术', category: '计算机类', emp: 99, pg: 98 },
      { name: '电气工程及其自动化', category: '电气类', emp: 98, pg: 98 },
      { name: '船舶与海洋工程', category: '海洋工程类', emp: 94, pg: 97 },
    ],
  },
  {
    code: '10269', name: '华东师范大学', tierType: '985', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 28.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '软件数据统计与地理上海985组',
    snRank26: 3550, hnRank26: 3920, planSN: 52, planHN: 56, tuition: 6500,
    majors: [
      { name: '软件工程', category: '计算机类', emp: 94, pg: 92 },
      { name: '统计学', category: '统计学类', emp: 93, pg: 93 },
      { name: '数学与应用数学', category: '数学类', emp: 91, pg: 94 },
      { name: '地理信息科学', category: '地理科学类', emp: 89, pg: 92, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10284', name: '南京大学', tierType: 'C9', city: '南京', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 46.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机软件与匡亚明理科顶尖组',
    snRank26: 540, hnRank26: 620, planSN: 48, planHN: 52, tuition: 6380,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 98, pg: 97 },
      { name: '人工智能', category: '电子信息类', emp: 98, pg: 97 },
      { name: '天文学', category: '天文学类', emp: 90, pg: 98 },
      { name: '物理学', category: '物理学类', emp: 94, pg: 98 },
    ],
  },
  {
    code: '10286', name: '东南大学', tierType: '985', city: '南京', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 35.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '吴健雄班与电子电气计算机建筑组',
    snRank26: 1850, hnRank26: 2100, planSN: 68, planHN: 72, tuition: 6380,
    majors: [
      { name: '电子信息类', category: '电子信息类', emp: 97, pg: 95 },
      { name: '计算机科学与技术', category: '计算机类', emp: 96, pg: 95 },
      { name: '电气工程及其自动化', category: '电气类', emp: 96, pg: 95 },
      { name: '生物医学工程', category: '生物医学工程类', emp: 92, pg: 94 },
    ],
  },
  {
    code: '10335', name: '浙江大学', tierType: 'C9', city: '杭州', provinceLocation: '浙江', cityTier: '新一线',
    postgradRate: 44.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '图灵班与工科试验班（信息电气）',
    snRank26: 380, hnRank26: 430, planSN: 56, planHN: 64, tuition: 6325,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 99, pg: 98 },
      { name: '电气工程及其自动化', category: '电气类', emp: 98, pg: 97 },
      { name: '人工智能', category: '电子信息类', emp: 98, pg: 97 },
      { name: '光电信息科学与工程', category: '电子信息类', emp: 96, pg: 97 },
    ],
  },
  {
    code: '10358', name: '中国科学技术大学', tierType: 'C9', city: '合肥', provinceLocation: '安徽', cityTier: '新一线',
    postgradRate: 54.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '理科试验班与严济慈华罗庚科技英才班',
    snRank26: 420, hnRank26: 480, planSN: 44, planHN: 48, tuition: 5200,
    majors: [
      { name: '物理学', category: '物理学类', emp: 95, pg: 99 },
      { name: '计算机科学与技术', category: '计算机类', emp: 98, pg: 99 },
      { name: '数学与应用数学', category: '数学类', emp: 96, pg: 99 },
      { name: '核物理', category: '物理学类', emp: 94, pg: 99 },
    ],
  },
  {
    code: '10384', name: '厦门大学', tierType: '985', city: '厦门', provinceLocation: '福建', cityTier: '新一线',
    postgradRate: 30.8, grade: 'A+', subjectReq: '物理+化学', groupCode: '102组', groupName: '化学天文海洋与统计组',
    snRank26: 4180, hnRank26: 4380, planSN: 62, planHN: 72, tuition: 5460,
    majors: [
      { name: '应用统计学', category: '统计学类', emp: 92, pg: 93 },
      { name: '化学', category: '化学类', emp: 84, pg: 94, med: ['色盲', '色弱'] },
      { name: '海洋技术', category: '海洋科学类', emp: 86, pg: 92 },
    ],
  },
  {
    code: '10422', name: '山东大学', tierType: '985', city: '济南', provinceLocation: '山东', cityTier: '新一线',
    postgradRate: 28.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '102组', groupName: '数理统计与电气信息985组',
    snRank26: 5550, hnRank26: 5650, planSN: 78, planHN: 76, tuition: 6325,
    majors: [
      { name: '数学与应用数学', category: '数学类', emp: 90, pg: 96 },
      { name: '电气工程及其自动化', category: '电气类', emp: 92, pg: 91 },
      { name: '统计学', category: '统计学类', emp: 90, pg: 93 },
      { name: '临床医学（5+3一体化）', category: '临床医学类', emp: 92, pg: 94, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10423', name: '中国海洋大学', tierType: '985', city: '青岛', provinceLocation: '山东', cityTier: '新一线',
    postgradRate: 24.2, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '海洋大气与食品水产985组',
    snRank26: 8550, hnRank26: 8900, planSN: 64, planHN: 60, tuition: 5500,
    majors: [
      { name: '大气科学', category: '大气科学类', emp: 87, pg: 91 },
      { name: '海洋科学', category: '海洋科学类', emp: 84, pg: 92 },
      { name: '计算机科学与技术', category: '计算机类', emp: 88, pg: 88 },
    ],
  },
  {
    code: '10486', name: '武汉大学', tierType: '985', city: '武汉', provinceLocation: '湖北', cityTier: '新一线',
    postgradRate: 34.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '102组', groupName: '数理信计与地球空间985组',
    snRank26: 3480, hnRank26: 3820, planSN: 64, planHN: 68, tuition: 5850,
    majors: [
      { name: '信息与计算科学', category: '数学类', emp: 93, pg: 95 },
      { name: '地理信息科学', category: '地理科学类', emp: 91, pg: 94, med: ['色盲', '色弱'] },
      { name: '地球物理学', category: '地球物理学类', emp: 85, pg: 94, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10487', name: '华中科技大学', tierType: '985', city: '武汉', provinceLocation: '湖北', cityTier: '新一线',
    postgradRate: 36.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '104组', groupName: '电气光电计算机与同济医学985组',
    snRank26: 2250, hnRank26: 3650, planSN: 76, planHN: 92, tuition: 5850,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 96, pg: 94 },
      { name: '光电信息科学与工程', category: '电子信息类', emp: 94, pg: 93 },
      { name: '计算机科学与技术', category: '计算机类', emp: 96, pg: 94 },
      { name: '机械设计制造及其自动化', category: '机械类', emp: 92, pg: 92 },
    ],
  },
  {
    code: '10532', name: '湖南大学', tierType: '985', city: '长沙', provinceLocation: '湖南', cityTier: '新一线',
    postgradRate: 24.5, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气车辆计算机985组',
    snRank26: 5420, hnRank26: 11200, planSN: 74, planHN: 280, tuition: 5900,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 92, pg: 88 },
      { name: '计算机科学与技术', category: '计算机类', emp: 91, pg: 88 },
      { name: '车辆工程', category: '机械类', emp: 89, pg: 86 },
    ],
  },
  {
    code: '10533', name: '中南大学', tierType: '985', city: '长沙', provinceLocation: '湖南', cityTier: '新一线',
    postgradRate: 27.4, grade: 'A', subjectReq: '物理+化学', groupCode: '102组', groupName: '信息自动化轨交与湘雅医学组',
    snRank26: 9650, hnRank26: 7500, planSN: 72, planHN: 380, tuition: 6500,
    majors: [
      { name: '自动化', category: '自动化类', emp: 90, pg: 89 },
      { name: '计算机类', category: '计算机类', emp: 92, pg: 89 },
      { name: '交通运输', category: '交通运输类', emp: 84, pg: 86, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10558', name: '中山大学', tierType: '985', city: '广州', provinceLocation: '广东', cityTier: '一线',
    postgradRate: 32.0, grade: 'A', subjectReq: '物理+化学', groupCode: '105组', groupName: '计算机数理统计与临床大湾区985组',
    snRank26: 3650, hnRank26: 4550, planSN: 64, planHN: 74, tuition: 6850,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 94, pg: 94 },
      { name: '数学与应用数学', category: '数学类', emp: 92, pg: 95 },
      { name: '统计学', category: '统计学类', emp: 91, pg: 93 },
      { name: '大气科学', category: '大气科学类', emp: 87, pg: 92 },
    ],
  },
  {
    code: '10561', name: '华南理工大学', tierType: '985', city: '广州', provinceLocation: '广东', cityTier: '一线',
    postgradRate: 28.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机电气自动化大湾区强工985组',
    snRank26: 3750, hnRank26: 4250, planSN: 56, planHN: 64, tuition: 6850,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 95, pg: 92 },
      { name: '电气工程及其自动化', category: '电气类', emp: 95, pg: 92 },
      { name: '自动化', category: '自动化类', emp: 93, pg: 91 },
      { name: '电子信息工程', category: '电子信息类', emp: 94, pg: 91 },
    ],
  },
  {
    code: '10610', name: '四川大学', tierType: '985', city: '成都', provinceLocation: '四川', cityTier: '新一线',
    postgradRate: 28.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '104组', groupName: '综合理工与华西医学组',
    snRank26: 8050, hnRank26: 6200, planSN: 95, planHN: 86, tuition: 5800,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 91, pg: 89 },
      { name: '口腔医学', category: '口腔医学类', emp: 97, pg: 96, med: ['色盲', '色弱'] },
      { name: '电子信息工程', category: '电子信息类', emp: 89, pg: 88 },
    ],
  },
  {
    code: '10611', name: '重庆大学', tierType: '985', city: '重庆', provinceLocation: '重庆', cityTier: '新一线',
    postgradRate: 26.2, grade: 'A-', subjectReq: '物理+化学', groupCode: '102组', groupName: '电气信息与机械核心985组',
    snRank26: 4680, hnRank26: 5450, planSN: 86, planHN: 76, tuition: 6250,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 93, pg: 90 },
      { name: '计算机类', category: '计算机类', emp: 91, pg: 89 },
      { name: '自动化类', category: '自动化类', emp: 89, pg: 88 },
    ],
  },
  {
    code: '10614', name: '电子科技大学', tierType: '985', city: '成都', provinceLocation: '四川', cityTier: '新一线',
    postgradRate: 31.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电子信息与计算机顶流组',
    snRank26: 2780, hnRank26: 3150, planSN: 82, planHN: 80, tuition: 6600,
    majors: [
      { name: '电子信息类', category: '电子信息类', emp: 96, pg: 93 },
      { name: '计算机科学与技术', category: '计算机类', emp: 96, pg: 92 },
      { name: '集成电路设计与集成系统', category: '电子信息类', emp: 95, pg: 93 },
    ],
  },
  {
    code: '10698', name: '西安交通大学', tierType: 'C9', city: '西安', provinceLocation: '陕西', cityTier: '新一线',
    postgradRate: 46.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气信息机电试验班',
    snRank26: 3350, hnRank26: 2650, planSN: 310, planHN: 88, tuition: 6600,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 96, pg: 95 },
      { name: '计算机科学与技术', category: '计算机类', emp: 95, pg: 94 },
      { name: '电子信息类', category: '电子信息类', emp: 94, pg: 93 },
      { name: '能源与动力工程', category: '能源动力类', emp: 90, pg: 92 },
    ],
  },
  {
    code: '10699', name: '西北工业大学', tierType: '985', city: '西安', provinceLocation: '陕西', cityTier: '新一线',
    postgradRate: 38.2, grade: 'A+', subjectReq: '物理+化学', groupCode: '102组', groupName: '航空航天与信息核心工科组',
    snRank26: 5250, hnRank26: 4650, planSN: 260, planHN: 72, tuition: 6600,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 93, pg: 92 },
      { name: '自动化', category: '自动化类', emp: 90, pg: 91 },
      { name: '飞行器设计与工程', category: '航空航天类', emp: 88, pg: 93, med: ['色盲'] },
    ],
  },
  {
    code: '10712', name: '西北农林科技大学', tierType: '985', city: '咸阳杨凌', provinceLocation: '陕西', cityTier: '其他',
    postgradRate: 25.0, grade: 'A-', subjectReq: '物理+化学', groupCode: '103组', groupName: '985保研综合工农组',
    snRank26: 16300, hnRank26: 13800, planSN: 160, planHN: 64, tuition: 5500,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 86, pg: 89 },
      { name: '电气工程及其自动化', category: '电气类', emp: 87, pg: 88 },
      { name: '农学', category: '植物生产类', emp: 64, pg: 86, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10730', name: '兰州大学', tierType: '985', city: '兰州', provinceLocation: '甘肃', cityTier: '省会/二线',
    postgradRate: 29.8, grade: 'A', subjectReq: '物理+化学', groupCode: '102组', groupName: '数理化核工与计算机985保研组',
    snRank26: 7250, hnRank26: 8650, planSN: 90, planHN: 72, tuition: 4700,
    majors: [
      { name: '计算机类', category: '计算机类', emp: 87, pg: 92 },
      { name: '核工程与核技术', category: '核工程类', emp: 88, pg: 92 },
      { name: '数学类', category: '数学类', emp: 85, pg: 94 },
    ],
  },
  {
    code: '91002', name: '国防科技大学', tierType: '985', city: '长沙', provinceLocation: '湖南', cityTier: '新一线',
    postgradRate: 45.0, grade: 'A+', subjectReq: '物理+化学', groupCode: 'J01组', groupName: '军队生长军官/无军籍顶尖工科组',
    snRank26: 4950, hnRank26: 2950, planSN: 42, planHN: 75, tuition: 0,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 96, pg: 96 },
      { name: '电子信息工程', category: '电子信息类', emp: 95, pg: 95 },
      { name: '自动化', category: '自动化类', emp: 94, pg: 94 },
    ],
  },

  // ==================== 2. 全部 76 所非 985 的 211 高校（+ 华电保定 = 116 实体） ====================
  {
    code: '10004', name: '北京交通大学', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 23.4, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机通信电气与轨交北京211组',
    snRank26: 7150, hnRank26: 8950, planSN: 64, planHN: 68, tuition: 5500,
    majors: [
      { name: '计算机类', category: '计算机类', emp: 93, pg: 89 },
      { name: '电子信息类', category: '电子信息类', emp: 92, pg: 88 },
      { name: '电气工程及其自动化', category: '电气类', emp: 92, pg: 88 },
      { name: '交通运输', category: '交通运输类', emp: 88, pg: 87, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10005', name: '北京工业大学', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 17.8, grade: 'A', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机光电与自动化北京211组',
    snRank26: 9600, hnRank26: 10800, planSN: 48, planHN: 52, tuition: 5000,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 91, pg: 85 },
      { name: '微电子科学与工程', category: '电子信息类', emp: 90, pg: 85 },
      { name: '自动化', category: '自动化类', emp: 89, pg: 84 },
    ],
  },
  {
    code: '10008', name: '北京科技大学', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 26.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机自动化材料与冶金北京211组',
    snRank26: 6850, hnRank26: 7850, planSN: 64, planHN: 66, tuition: 5000,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 92, pg: 90 },
      { name: '自动化', category: '自动化类', emp: 90, pg: 90 },
      { name: '材料科学与工程', category: '材料类', emp: 85, pg: 92, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10010', name: '北京化工大学', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 20.5, grade: 'A', subjectReq: '物理+化学', groupCode: '101组', groupName: '化工高分子制药与自动化北京211组',
    snRank26: 10600, hnRank26: 11800, planSN: 56, planHN: 60, tuition: 5000,
    majors: [
      { name: '化学工程与工艺', category: '化工与制药类', emp: 87, pg: 88, med: ['色盲', '色弱'] },
      { name: '高分子材料与工程', category: '材料类', emp: 85, pg: 87, med: ['色盲', '色弱'] },
      { name: '自动化', category: '自动化类', emp: 88, pg: 86 },
      { name: '制药工程', category: '化工与制药类', emp: 85, pg: 86, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10013', name: '北京邮电大学', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 26.8, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '信息通信与人工智能顶尖组',
    snRank26: 3820, hnRank26: 4150, planSN: 78, planHN: 76, tuition: 5500,
    majors: [
      { name: '计算机类', category: '计算机类', emp: 96, pg: 91 },
      { name: '通信工程', category: '电子信息类', emp: 95, pg: 91 },
      { name: '人工智能', category: '电子信息类', emp: 95, pg: 90 },
    ],
  },
  {
    code: '10022', name: '北京林业大学', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 21.2, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '风景园林生态与计算机北京211组',
    snRank26: 12200, hnRank26: 13500, planSN: 48, planHN: 52, tuition: 5500,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 87, pg: 86 },
      { name: '风景园林', category: '建筑类', emp: 80, pg: 88, med: ['色盲', '色弱'] },
      { name: '生态学', category: '生物科学类', emp: 78, pg: 88, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10026', name: '北京中医药大学', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 20.8, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '中医学中西医临床与中药学211龙头组',
    snRank26: 11400, hnRank26: 12800, planSN: 44, planHN: 48, tuition: 5800,
    majors: [
      { name: '中医学（5+3一体化）', category: '中医学类', emp: 88, pg: 92, med: ['色盲', '色弱'] },
      { name: '中西医临床医学', category: '中西医结合类', emp: 86, pg: 89, med: ['色盲', '色弱'] },
      { name: '中药学', category: '中药学类', emp: 83, pg: 88, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10030', name: '北京外国语大学', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 22.5, grade: 'A+', subjectReq: '物理不限', groupCode: '101组', groupName: '英语翻译外交与涉外法学经管组',
    snRank26: 5600, hnRank26: 6100, planSN: 36, planHN: 40, tuition: 5000,
    majors: [
      { name: '英语', category: '外国语言文学类', emp: 89, pg: 90 },
      { name: '翻译', category: '外国语言文学类', emp: 88, pg: 89 },
      { name: '国际经济与贸易', category: '经济与贸易类', emp: 88, pg: 88 },
      { name: '法学', category: '法学类', emp: 89, pg: 89 },
    ],
  },
  {
    code: '10033', name: '中国传媒大学', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 19.5, grade: 'A+', subjectReq: '物理不限', groupCode: '101组', groupName: '新闻传播新媒体与数字媒体组',
    snRank26: 6150, hnRank26: 6750, planSN: 36, planHN: 38, tuition: 5000,
    majors: [
      { name: '网络与新媒体', category: '新闻传播学类', emp: 89, pg: 86 },
      { name: '新闻学', category: '新闻传播学类', emp: 85, pg: 87 },
      { name: '数字媒体技术', category: '计算机类', emp: 90, pg: 86 },
    ],
  },
  {
    code: '10034', name: '中央财经大学', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 24.0, grade: 'A+', subjectReq: '物理不限', groupCode: '101组', groupName: '金融科技精算财税组',
    snRank26: 4250, hnRank26: 5250, planSN: 44, planHN: 48, tuition: 5000,
    majors: [
      { name: '金融学', category: '金融学类', emp: 92, pg: 90 },
      { name: '金融科技', category: '金融学类', emp: 93, pg: 90 },
      { name: '财政学', category: '财政学类', emp: 88, pg: 89 },
    ],
  },
  {
    code: '10036', name: '对外经济贸易大学', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 23.5, grade: 'A', subjectReq: '物理不限', groupCode: '101组', groupName: '金融工程会计与数字经济组',
    snRank26: 4850, hnRank26: 5650, planSN: 48, planHN: 52, tuition: 5000,
    majors: [
      { name: '金融工程', category: '金融学类', emp: 92, pg: 89 },
      { name: '会计学', category: '工商管理类', emp: 90, pg: 88 },
      { name: '数字经济', category: '经济学类', emp: 89, pg: 88 },
    ],
  },
  {
    code: '10043', name: '北京体育大学', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 16.5, grade: 'A+', subjectReq: '物理不限', groupCode: '101组', groupName: '运动康复数据科学与新闻管理211组',
    snRank26: 18500, hnRank26: 21000, planSN: 24, planHN: 28, tuition: 5000,
    majors: [
      { name: '数据科学与大数据技术', category: '计算机类', emp: 85, pg: 84 },
      { name: '应用心理学', category: '心理学类', emp: 83, pg: 85 },
      { name: '康复治疗学', category: '医学技术类', emp: 84, pg: 84 },
    ],
  },
  {
    code: '10045', name: '中央音乐学院', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 18.0, grade: 'A+', batchType: '本科提前批', subjectReq: '物理不限', groupCode: 'Y01组', groupName: '音乐科技与艺术管理（艺考/单列参考）',
    snRank26: 22000, hnRank26: 24000, planSN: 12, planHN: 12, tuition: 8000,
    majors: [
      { name: '音乐学（音乐科技方向·需校考）', category: '音乐与舞蹈学类', emp: 82, pg: 88 },
    ],
  },
  {
    code: '10053', name: '中国政法大学', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 25.6, grade: 'A+', subjectReq: '物理不限', groupCode: '101组', groupName: '法学与知识产权组',
    snRank26: 4050, hnRank26: 4450, planSN: 38, planHN: 40, tuition: 5000,
    majors: [
      { name: '法学', category: '法学类', emp: 93, pg: 92 },
      { name: '知识产权', category: '法学类', emp: 91, pg: 90 },
    ],
  },
  {
    code: '10054', name: '华北电力大学（北京）', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 22.8, grade: 'A', subjectReq: '物理+化学', groupCode: '电气信息组', groupName: '电气信息数智组',
    snRank26: 6120, hnRank26: 6300, planSN: 68, planHN: 64, tuition: 5500,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 97, pg: 92 },
      { name: '智能电网信息工程', category: '电气类', emp: 95, pg: 91 },
    ],
  },
  {
    code: '10079', name: '华北电力大学（保定）', tierType: '211', city: '保定', provinceLocation: '河北', cityTier: '其他',
    postgradRate: 21.5, grade: 'A', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气信息核心组',
    snRank26: 8250, hnRank26: 8750, planSN: 58, planHN: 68, tuition: 5390,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 96, pg: 90 },
      { name: '自动化', category: '自动化类', emp: 90, pg: 87 },
    ],
  },
  {
    code: '11413', name: '中国矿业大学（北京）', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 22.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气计算机安全与矿业北京211组',
    snRank26: 11200, hnRank26: 12400, planSN: 48, planHN: 52, tuition: 5500,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 91, pg: 88 },
      { name: '计算机科学与技术', category: '计算机类', emp: 90, pg: 87 },
      { name: '安全工程', category: '安全科学与工程类', emp: 86, pg: 88 },
      { name: '采矿工程', category: '矿业类', emp: 82, pg: 87, med: ['色盲'] },
    ],
  },
  {
    code: '11414', name: '中国石油大学（北京）', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 23.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '能源化工自动化计算机北京211组',
    snRank26: 10400, hnRank26: 11600, planSN: 52, planHN: 56, tuition: 5500,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 90, pg: 88 },
      { name: '自动化', category: '自动化类', emp: 89, pg: 88 },
      { name: '储能科学与工程', category: '能源动力类', emp: 88, pg: 88 },
      { name: '化学工程与工艺', category: '化工与制药类', emp: 86, pg: 89, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '11415', name: '中国地质大学（北京）', tierType: '211', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 22.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: 'GIS计算机与地球科学北京211组',
    snRank26: 10900, hnRank26: 12100, planSN: 48, planHN: 52, tuition: 5500,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 90, pg: 88 },
      { name: '地理信息科学', category: '地理科学类', emp: 89, pg: 89, med: ['色盲', '色弱'] },
      { name: '地质学', category: '地质学类', emp: 82, pg: 90, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10062', name: '天津医科大学', tierType: '211', city: '天津', provinceLocation: '天津', cityTier: '新一线',
    postgradRate: 20.5, grade: 'B+', subjectReq: '物理+化学+生物', groupCode: '101组', groupName: '临床5+3口腔与影像211医学组',
    snRank26: 8800, hnRank26: 9600, planSN: 44, planHN: 48, tuition: 5800,
    majors: [
      { name: '临床医学（5+3一体化）', category: '临床医学类', emp: 93, pg: 94, med: ['色盲', '色弱'] },
      { name: '口腔医学', category: '口腔医学类', emp: 92, pg: 90, med: ['色盲', '色弱'] },
      { name: '医学影像学', category: '临床医学类', emp: 89, pg: 88, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10080', name: '河北工业大学', tierType: '211', city: '天津', provinceLocation: '天津', cityTier: '新一线',
    postgradRate: 13.8, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气自动化计算机天津211组',
    snRank26: 13200, hnRank26: 15200, planSN: 60, planHN: 64, tuition: 5390,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 91, pg: 84 },
      { name: '计算机科学与技术', category: '计算机类', emp: 88, pg: 82 },
      { name: '自动化', category: '自动化类', emp: 87, pg: 82 },
      { name: '机械设计制造及其自动化', category: '机械类', emp: 85, pg: 82 },
    ],
  },
  {
    code: '10112', name: '太原理工大学', tierType: '211', city: '太原', provinceLocation: '山西', cityTier: '省会/二线',
    postgradRate: 12.6, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气计算机机械211性价比组',
    snRank26: 16800, hnRank26: 19200, planSN: 68, planHN: 64, tuition: 5500,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 89, pg: 82 },
      { name: '计算机科学与技术', category: '计算机类', emp: 87, pg: 81 },
      { name: '机械设计制造及其自动化', category: '机械类', emp: 85, pg: 81 },
    ],
  },
  {
    code: '10126', name: '内蒙古大学', tierType: '211', city: '呼和浩特', provinceLocation: '内蒙古', cityTier: '省会/二线',
    postgradRate: 16.2, grade: 'B', subjectReq: '物理+化学', groupCode: '101组', groupName: '数理计算机与生物211保底组',
    snRank26: 20500, hnRank26: 23500, planSN: 52, planHN: 48, tuition: 4600,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 85, pg: 84 },
      { name: '数学与应用数学', category: '数学类', emp: 83, pg: 86 },
      { name: '生物科学', category: '生物科学类', emp: 78, pg: 86, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10140', name: '辽宁大学', tierType: '211', city: '沈阳', provinceLocation: '辽宁', cityTier: '新一线',
    postgradRate: 12.5, grade: 'B+', subjectReq: '物理不限', groupCode: '101组', groupName: '金融法学会计211经管组',
    snRank26: 17800, hnRank26: 20400, planSN: 48, planHN: 52, tuition: 5200,
    majors: [
      { name: '金融学', category: '金融学类', emp: 85, pg: 82 },
      { name: '法学', category: '法学类', emp: 85, pg: 82 },
      { name: '会计学', category: '工商管理类', emp: 85, pg: 81 },
    ],
  },
  {
    code: '10151', name: '大连海事大学', tierType: '211', city: '大连', provinceLocation: '辽宁', cityTier: '省会/二线',
    postgradRate: 18.8, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机通信电气与海事交运211组',
    snRank26: 10800, hnRank26: 12200, planSN: 60, planHN: 64, tuition: 5200,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 90, pg: 86 },
      { name: '通信工程', category: '电子信息类', emp: 89, pg: 86 },
      { name: '电气工程及其自动化', category: '电气类', emp: 90, pg: 86 },
      { name: '轮机工程', category: '交通运输类', emp: 87, pg: 84, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10184', name: '延边大学', tierType: '211', city: '延吉', provinceLocation: '吉林', cityTier: '其他',
    postgradRate: 11.2, grade: 'B-', subjectReq: '物理+化学+生物', groupCode: '101组', groupName: '临床医学计算机与211兜底组',
    snRank26: 27500, hnRank26: 31000, planSN: 44, planHN: 48, tuition: 5200,
    majors: [
      { name: '临床医学', category: '临床医学类', emp: 84, pg: 82, med: ['色盲', '色弱'] },
      { name: '计算机科学与技术', category: '计算机类', emp: 82, pg: 80 },
      { name: '药学', category: '药学类', emp: 80, pg: 80, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10200', name: '东北师范大学', tierType: '211', city: '长春', provinceLocation: '吉林', cityTier: '省会/二线',
    postgradRate: 22.4, grade: 'A', subjectReq: '物理+化学', groupCode: '101组', groupName: '数理统计计算机与部属师范211组',
    snRank26: 11500, hnRank26: 12900, planSN: 56, planHN: 60, tuition: 5200,
    majors: [
      { name: '数学与应用数学', category: '数学类', emp: 88, pg: 90 },
      { name: '统计学', category: '统计学类', emp: 88, pg: 90 },
      { name: '计算机科学与技术', category: '计算机类', emp: 87, pg: 87 },
      { name: '物理学', category: '物理学类', emp: 85, pg: 89 },
    ],
  },
  {
    code: '10217', name: '哈尔滨工程大学', tierType: '211', city: '哈尔滨', provinceLocation: '黑龙江', cityTier: '省会/二线',
    postgradRate: 23.8, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '船舶核工测控国防七子组',
    snRank26: 9250, hnRank26: 9850, planSN: 74, planHN: 72, tuition: 5500,
    majors: [
      { name: '船舶与海洋工程', category: '海洋工程类', emp: 90, pg: 90 },
      { name: '核工程与核技术', category: '核工程类', emp: 91, pg: 90 },
      { name: '机器人工程', category: '自动化类', emp: 90, pg: 88 },
    ],
  },
  {
    code: '10224', name: '东北农业大学', tierType: '211', city: '哈尔滨', provinceLocation: '黑龙江', cityTier: '省会/二线',
    postgradRate: 13.5, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气计算机动物医学与食品211组',
    snRank26: 24500, hnRank26: 27800, planSN: 48, planHN: 52, tuition: 4800,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 86, pg: 82 },
      { name: '动物医学', category: '动物医学类', emp: 84, pg: 84, med: ['色盲', '色弱'] },
      { name: '食品科学与工程', category: '食品科学与工程类', emp: 82, pg: 83, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10225', name: '东北林业大学', tierType: '211', city: '哈尔滨', provinceLocation: '黑龙江', cityTier: '省会/二线',
    postgradRate: 15.6, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机自动化与林学生态211组',
    snRank26: 22500, hnRank26: 25600, planSN: 52, planHN: 56, tuition: 5200,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 85, pg: 84 },
      { name: '自动化', category: '自动化类', emp: 84, pg: 83 },
      { name: '林学', category: '林学类', emp: 74, pg: 84, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10251', name: '华东理工大学', tierType: '211', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 22.8, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '化工制药生医与计算机上海211组',
    snRank26: 7650, hnRank26: 8400, planSN: 60, planHN: 62, tuition: 7000,
    majors: [
      { name: '生物医学工程', category: '生物医学工程类', emp: 89, pg: 89 },
      { name: '化学工程与工艺', category: '化工与制药类', emp: 86, pg: 89, med: ['色盲', '色弱'] },
      { name: '制药工程', category: '化工与制药类', emp: 85, pg: 87, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10255', name: '东华大学', tierType: '211', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 18.2, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机自动化与新材料上海211组',
    snRank26: 9400, hnRank26: 10500, planSN: 52, planHN: 56, tuition: 7000,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 91, pg: 86 },
      { name: '自动化', category: '自动化类', emp: 89, pg: 85 },
      { name: '高分子材料与工程', category: '材料类', emp: 85, pg: 87, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10271', name: '上海外国语大学', tierType: '211', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 21.0, grade: 'A+', subjectReq: '物理不限', groupCode: '101组', groupName: '金融英语翻译与涉外法学上海211组',
    snRank26: 6200, hnRank26: 6850, planSN: 36, planHN: 40, tuition: 6500,
    majors: [
      { name: '金融学', category: '金融学类', emp: 90, pg: 88 },
      { name: '英语', category: '外国语言文学类', emp: 88, pg: 89 },
      { name: '法学', category: '法学类', emp: 89, pg: 88 },
    ],
  },
  {
    code: '10272', name: '上海财经大学', tierType: '211', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 24.5, grade: 'A', subjectReq: '物理不限', groupCode: '101组', groupName: '金融会计统计与金融科技顶流组',
    snRank26: 3100, hnRank26: 3650, planSN: 44, planHN: 48, tuition: 6500,
    majors: [
      { name: '金融学', category: '金融学类', emp: 95, pg: 92 },
      { name: '会计学', category: '工商管理类', emp: 94, pg: 91 },
      { name: '统计学', category: '统计学类', emp: 94, pg: 93 },
      { name: '金融科技', category: '金融学类', emp: 95, pg: 92 },
    ],
  },
  {
    code: '10280', name: '上海大学', tierType: '211', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 17.5, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '微电子计算机通信上海211核心组',
    snRank26: 8900, hnRank26: 9900, planSN: 60, planHN: 64, tuition: 7000,
    majors: [
      { name: '微电子科学与工程', category: '电子信息类', emp: 92, pg: 86 },
      { name: '计算机科学与技术', category: '计算机类', emp: 92, pg: 85 },
      { name: '通信工程', category: '电子信息类', emp: 90, pg: 85 },
      { name: '电气工程及其自动化', category: '电气类', emp: 91, pg: 85 },
    ],
  },
  {
    code: '91030', name: '海军军医大学', tierType: '211', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 26.0, grade: 'A', batchType: '本科提前批', subjectReq: '物理+化学+生物', groupCode: 'J01组', groupName: '临床医学与麻醉军医/无军籍211组',
    snRank26: 7400, hnRank26: 8200, planSN: 24, planHN: 28, tuition: 0,
    majors: [
      { name: '临床医学（八年制/五年制）', category: '临床医学类', emp: 94, pg: 94, med: ['色盲', '色弱'] },
      { name: '麻醉学', category: '临床医学类', emp: 91, pg: 90, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10285', name: '苏州大学', tierType: '211', city: '苏州', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 20.4, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机临床医学与光电纳米211强校组',
    snRank26: 8400, hnRank26: 9200, planSN: 64, planHN: 68, tuition: 6380,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 92, pg: 87 },
      { name: '电子信息工程', category: '电子信息类', emp: 91, pg: 87 },
      { name: '临床医学（5+3一体化）', category: '临床医学类', emp: 93, pg: 92, med: ['色盲', '色弱'] },
      { name: '法学', category: '法学类', emp: 89, pg: 87 },
    ],
  },
  {
    code: '10287', name: '南京航空航天大学', tierType: '211', city: '南京', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 23.5, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '电子电气计算机核心组',
    snRank26: 10650, hnRank26: 8100, planSN: 68, planHN: 64, tuition: 6380,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 92, pg: 88 },
      { name: '计算机科学与技术', category: '计算机类', emp: 93, pg: 88 },
      { name: '飞行器设计与工程', category: '航空航天类', emp: 90, pg: 89, med: ['色盲'] },
    ],
  },
  {
    code: '10288', name: '南京理工大学', tierType: '211', city: '南京', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 23.2, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机自动化与兵器光电组',
    snRank26: 7900, hnRank26: 8300, planSN: 76, planHN: 72, tuition: 6380,
    majors: [
      { name: '计算机类', category: '计算机类', emp: 92, pg: 88 },
      { name: '自动化类', category: '自动化类', emp: 90, pg: 88 },
      { name: '光电信息科学与工程', category: '电子信息类', emp: 89, pg: 88 },
    ],
  },
  {
    code: '10290', name: '中国矿业大学', tierType: '211', city: '徐州', provinceLocation: '江苏', cityTier: '省会/二线',
    postgradRate: 19.6, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气自动化计算机安全211核心组',
    snRank26: 12400, hnRank26: 13900, planSN: 68, planHN: 72, tuition: 6380,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 91, pg: 86 },
      { name: '计算机科学与技术', category: '计算机类', emp: 89, pg: 85 },
      { name: '自动化', category: '自动化类', emp: 88, pg: 85 },
      { name: '安全工程', category: '安全科学与工程类', emp: 86, pg: 87 },
    ],
  },
  {
    code: '10294', name: '河海大学', tierType: '211', city: '南京', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 21.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气水利计算机南京211强工组',
    snRank26: 9100, hnRank26: 10200, planSN: 64, planHN: 68, tuition: 6380,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 93, pg: 88 },
      { name: '计算机科学与技术', category: '计算机类', emp: 91, pg: 86 },
      { name: '水利水电工程', category: '水利类', emp: 88, pg: 90 },
      { name: '水文与水资源工程', category: '水利类', emp: 86, pg: 89 },
    ],
  },
  {
    code: '10295', name: '江南大学', tierType: '211', city: '无锡', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 16.8, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '食品生工物联网与计算机211组',
    snRank26: 13600, hnRank26: 15200, planSN: 56, planHN: 60, tuition: 6380,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 89, pg: 84 },
      { name: '物联网工程', category: '计算机类', emp: 88, pg: 84 },
      { name: '食品科学与工程', category: '食品科学与工程类', emp: 87, pg: 89, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10307', name: '南京农业大学', tierType: '211', city: '南京', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 20.2, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '动物医学食品与信息管理南京211组',
    snRank26: 14200, hnRank26: 15800, planSN: 52, planHN: 56, tuition: 5800,
    majors: [
      { name: '动物医学', category: '动物医学类', emp: 87, pg: 89, med: ['色盲', '色弱'] },
      { name: '食品科学与工程', category: '食品科学与工程类', emp: 85, pg: 88, med: ['色盲', '色弱'] },
      { name: '信息管理与信息系统', category: '管理科学与工程类', emp: 86, pg: 85 },
    ],
  },
  {
    code: '10316', name: '中国药科大学', tierType: '211', city: '南京', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 19.2, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '药学临床药学与制药工程组',
    snRank26: 12850, hnRank26: 14200, planSN: 52, planHN: 56, tuition: 6800,
    majors: [
      { name: '临床药学', category: '药学类', emp: 89, pg: 88, med: ['色盲', '色弱'] },
      { name: '药学', category: '药学类', emp: 87, pg: 89, med: ['色盲', '色弱'] },
      { name: '制药工程', category: '化工与制药类', emp: 85, pg: 85, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10319', name: '南京师范大学', tierType: '211', city: '南京', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 18.6, grade: 'A', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气计算机数理与GIS南京211组',
    snRank26: 10200, hnRank26: 11200, planSN: 56, planHN: 60, tuition: 5800,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 90, pg: 86 },
      { name: '计算机科学与技术', category: '计算机类', emp: 90, pg: 86 },
      { name: '数学与应用数学', category: '数学类', emp: 88, pg: 89 },
      { name: '地理信息科学', category: '地理科学类', emp: 89, pg: 90, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10357', name: '安徽大学', tierType: '211', city: '合肥', provinceLocation: '安徽', cityTier: '新一线',
    postgradRate: 15.8, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机集成电路与数学211核心组',
    snRank26: 14800, hnRank26: 16400, planSN: 60, planHN: 64, tuition: 5500,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 89, pg: 84 },
      { name: '集成电路设计与集成系统', category: '电子信息类', emp: 90, pg: 85 },
      { name: '电子信息工程', category: '电子信息类', emp: 89, pg: 84 },
    ],
  },
  {
    code: '10359', name: '合肥工业大学', tierType: '211', city: '合肥', provinceLocation: '安徽', cityTier: '新一线',
    postgradRate: 18.2, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气车辆微电子核心组',
    snRank26: 13100, hnRank26: 12900, planSN: 88, planHN: 86, tuition: 5500,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 92, pg: 85 },
      { name: '车辆工程', category: '机械类', emp: 90, pg: 84 },
      { name: '自动化', category: '自动化类', emp: 89, pg: 84 },
    ],
  },
  {
    code: '10386', name: '福州大学', tierType: '211', city: '福州', provinceLocation: '福建', cityTier: '省会/二线',
    postgradRate: 16.5, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气计算机化学与微电子211组',
    snRank26: 13400, hnRank26: 14800, planSN: 56, planHN: 60, tuition: 5460,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 92, pg: 85 },
      { name: '计算机科学与技术', category: '计算机类', emp: 90, pg: 84 },
      { name: '微电子科学与工程', category: '电子信息类', emp: 89, pg: 84 },
      { name: '化学', category: '化学类', emp: 83, pg: 88, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10403', name: '南昌大学', tierType: '211', city: '南昌', provinceLocation: '江西', cityTier: '省会/二线',
    postgradRate: 14.5, grade: 'A', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气计算机临床与食品211综合组',
    snRank26: 16200, hnRank26: 17600, planSN: 60, planHN: 72, tuition: 5220,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 89, pg: 83 },
      { name: '计算机科学与技术', category: '计算机类', emp: 88, pg: 82 },
      { name: '临床医学', category: '临床医学类', emp: 89, pg: 85, med: ['色盲', '色弱'] },
      { name: '食品科学与工程', category: '食品科学与工程类', emp: 84, pg: 86, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10425', name: '中国石油大学（华东）', tierType: '211', city: '青岛', provinceLocation: '山东', cityTier: '新一线',
    postgradRate: 21.8, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机电气储能与化工青岛211组',
    snRank26: 11600, hnRank26: 13200, planSN: 64, planHN: 68, tuition: 5500,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 90, pg: 87 },
      { name: '电气工程及其自动化', category: '电气类', emp: 90, pg: 87 },
      { name: '新能源科学与工程', category: '能源动力类', emp: 88, pg: 87 },
      { name: '化学工程与工艺', category: '化工与制药类', emp: 86, pg: 88, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10459', name: '郑州大学', tierType: '211', city: '郑州', provinceLocation: '河南', cityTier: '新一线',
    postgradRate: 15.2, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气计算机临床5+3中原211组',
    snRank26: 14600, hnRank26: 16200, planSN: 64, planHN: 68, tuition: 5000,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 90, pg: 84 },
      { name: '计算机科学与技术', category: '计算机类', emp: 89, pg: 83 },
      { name: '临床医学（5+3一体化）', category: '临床医学类', emp: 91, pg: 89, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10491', name: '中国地质大学（武汉）', tierType: '211', city: '武汉', provinceLocation: '湖北', cityTier: '新一线',
    postgradRate: 21.6, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: 'GIS空间科学与地质211组',
    snRank26: 9850, hnRank26: 10300, planSN: 68, planHN: 64, tuition: 5850,
    majors: [
      { name: '地理信息科学', category: '地理科学类', emp: 89, pg: 88, med: ['色盲', '色弱'] },
      { name: '空间科学与技术', category: '地球物理学类', emp: 87, pg: 90 },
      { name: '地球化学', category: '地质学类', emp: 80, pg: 88, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10497', name: '武汉理工大学', tierType: '211', city: '武汉', provinceLocation: '湖北', cityTier: '新一线',
    postgradRate: 21.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '102组', groupName: '计算机通信自动化车辆组',
    snRank26: 12250, hnRank26: 15800, planSN: 92, planHN: 110, tuition: 5850,
    majors: [
      { name: '计算机类', category: '计算机类', emp: 91, pg: 86 },
      { name: '通信工程', category: '电子信息类', emp: 89, pg: 85 },
      { name: '自动化类', category: '自动化类', emp: 89, pg: 85 },
    ],
  },
  {
    code: '10504', name: '华中农业大学', tierType: '211', city: '武汉', provinceLocation: '湖北', cityTier: '新一线',
    postgradRate: 22.8, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '生物信息动物医学与数据科学211组',
    snRank26: 13800, hnRank26: 15400, planSN: 56, planHN: 64, tuition: 5850,
    majors: [
      { name: '生物信息学', category: '生物科学类', emp: 88, pg: 90 },
      { name: '动物医学', category: '动物医学类', emp: 87, pg: 90, med: ['色盲', '色弱'] },
      { name: '数据科学与大数据技术', category: '计算机类', emp: 88, pg: 87 },
      { name: '水产养殖学', category: '水产类', emp: 79, pg: 88 },
    ],
  },
  {
    code: '10511', name: '华中师范大学', tierType: '211', city: '武汉', provinceLocation: '湖北', cityTier: '新一线',
    postgradRate: 21.8, grade: 'A', subjectReq: '物理不限', groupCode: '101组', groupName: '教育技术心理学与汉语言组',
    snRank26: 10250, hnRank26: 9500, planSN: 44, planHN: 64, tuition: 5850,
    majors: [
      { name: '教育技术学', category: '教育学类', emp: 85, pg: 88 },
      { name: '应用心理学', category: '心理学类', emp: 84, pg: 89 },
      { name: '汉语言文学', category: '中国语言文学类', emp: 86, pg: 87 },
    ],
  },
  {
    code: '10520', name: '中南财经政法大学', tierType: '211', city: '武汉', provinceLocation: '湖北', cityTier: '新一线',
    postgradRate: 18.8, grade: 'A-', subjectReq: '物理不限', groupCode: '101组', groupName: '法学金融会计财税组',
    snRank26: 8200, hnRank26: 9100, planSN: 66, planHN: 72, tuition: 5850,
    majors: [
      { name: '法学', category: '法学类', emp: 89, pg: 87 },
      { name: '会计学', category: '工商管理类', emp: 89, pg: 85 },
      { name: '税收学', category: '财政学类', emp: 88, pg: 84 },
    ],
  },
  {
    code: '10542', name: '湖南师范大学', tierType: '211', city: '长沙', provinceLocation: '湖南', cityTier: '新一线',
    postgradRate: 18.6, grade: 'B+', subjectReq: '物理+化学', groupCode: '104组', groupName: '数理信工与医学稳健211组',
    snRank26: 15200, hnRank26: 20400, planSN: 56, planHN: 240, tuition: 5460,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 86, pg: 84 },
      { name: '数学与应用数学', category: '数学类', emp: 85, pg: 86 },
      { name: '临床医学', category: '临床医学类', emp: 85, pg: 83, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10559', name: '暨南大学', tierType: '211', city: '广州', provinceLocation: '广东', cityTier: '一线',
    postgradRate: 18.0, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机金融口腔与药学大湾区211组',
    snRank26: 8700, hnRank26: 9450, planSN: 56, planHN: 64, tuition: 6850,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 92, pg: 86 },
      { name: '金融学', category: '金融学类', emp: 90, pg: 86 },
      { name: '口腔医学', category: '口腔医学类', emp: 92, pg: 88, med: ['色盲', '色弱'] },
      { name: '药学', category: '药学类', emp: 87, pg: 87, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10574', name: '华南师范大学', tierType: '211', city: '广州', provinceLocation: '广东', cityTier: '一线',
    postgradRate: 16.4, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '心理学光电数学与计算机大湾区211组',
    snRank26: 11900, hnRank26: 12800, planSN: 48, planHN: 56, tuition: 6850,
    majors: [
      { name: '心理学', category: '心理学类', emp: 87, pg: 89 },
      { name: '光电信息科学与工程', category: '电子信息类', emp: 89, pg: 86 },
      { name: '计算机科学与技术', category: '计算机类', emp: 90, pg: 85 },
      { name: '数学与应用数学', category: '数学类', emp: 88, pg: 87 },
    ],
  },
  {
    code: '10589', name: '海南大学', tierType: '211', city: '海口', provinceLocation: '海南', cityTier: '省会/二线',
    postgradRate: 13.2, grade: 'B', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机信息与自贸港法学211组',
    snRank26: 19200, hnRank26: 21500, planSN: 60, planHN: 68, tuition: 5200,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 86, pg: 82 },
      { name: '信息安全', category: '计算机类', emp: 86, pg: 82 },
      { name: '通信工程', category: '电子信息类', emp: 85, pg: 81 },
    ],
  },
  {
    code: '10593', name: '广西大学', tierType: '211', city: '南宁', provinceLocation: '广西', cityTier: '省会/二线',
    postgradRate: 14.0, grade: 'B', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气计算机机械与土木211组',
    snRank26: 19800, hnRank26: 21800, planSN: 56, planHN: 68, tuition: 5500,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 89, pg: 82 },
      { name: '计算机科学与技术', category: '计算机类', emp: 86, pg: 81 },
      { name: '机械设计制造及其自动化', category: '机械类', emp: 84, pg: 81 },
    ],
  },
  {
    code: '10613', name: '西南交通大学', tierType: '211', city: '成都', provinceLocation: '四川', cityTier: '新一线',
    postgradRate: 19.6, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气轨交计算机211核心组',
    snRank26: 11050, hnRank26: 11400, planSN: 84, planHN: 76, tuition: 5800,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 91, pg: 85 },
      { name: '计算机类', category: '计算机类', emp: 89, pg: 84 },
      { name: '轨道交通信号与控制', category: '交通运输类', emp: 88, pg: 84, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10626', name: '四川农业大学', tierType: '211', city: '成都', provinceLocation: '四川', cityTier: '新一线',
    postgradRate: 14.2, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '动物医学计算机与农林成都211组',
    snRank26: 21800, hnRank26: 24500, planSN: 52, planHN: 56, tuition: 4800,
    majors: [
      { name: '动物医学', category: '动物医学类', emp: 85, pg: 85, med: ['色盲', '色弱'] },
      { name: '计算机科学与技术', category: '计算机类', emp: 85, pg: 82 },
      { name: '农学', category: '植物生产类', emp: 74, pg: 84, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10635', name: '西南大学', tierType: '211', city: '重庆', provinceLocation: '重庆', cityTier: '新一线',
    postgradRate: 17.8, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '心理学计算机电气与师范211组',
    snRank26: 13500, hnRank26: 14600, planSN: 64, planHN: 72, tuition: 5600,
    majors: [
      { name: '心理学', category: '心理学类', emp: 87, pg: 89 },
      { name: '计算机科学与技术', category: '计算机类', emp: 88, pg: 84 },
      { name: '电气工程及其自动化', category: '电气类', emp: 89, pg: 84 },
      { name: '数学与应用数学（公费师范）', category: '数学类', emp: 89, pg: 90 },
    ],
  },
  {
    code: '10651', name: '西南财经大学', tierType: '211', city: '成都', provinceLocation: '四川', cityTier: '新一线',
    postgradRate: 17.5, grade: 'A-', subjectReq: '物理不限', groupCode: '101组', groupName: '金融会计审计财经强校组',
    snRank26: 8950, hnRank26: 9800, planSN: 64, planHN: 60, tuition: 4800,
    majors: [
      { name: '金融学', category: '金融学类', emp: 89, pg: 85 },
      { name: '会计学', category: '工商管理类', emp: 89, pg: 84 },
      { name: '审计学', category: '工商管理类', emp: 87, pg: 83 },
    ],
  },
  {
    code: '10657', name: '贵州大学', tierType: '211', city: '贵阳', provinceLocation: '贵州', cityTier: '省会/二线',
    postgradRate: 12.8, grade: 'B', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气计算机大数据西南211组',
    snRank26: 22800, hnRank26: 25200, planSN: 52, planHN: 60, tuition: 4200,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 87, pg: 81 },
      { name: '计算机科学与技术', category: '计算机类', emp: 85, pg: 80 },
      { name: '数据科学与大数据技术', category: '计算机类', emp: 85, pg: 80 },
    ],
  },
  {
    code: '10673', name: '云南大学', tierType: '211', city: '昆明', provinceLocation: '云南', cityTier: '省会/二线',
    postgradRate: 18.4, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '数理生态天文与软件双一流211组',
    snRank26: 15800, hnRank26: 17200, planSN: 56, planHN: 60, tuition: 4500,
    majors: [
      { name: '软件工程', category: '计算机类', emp: 87, pg: 85 },
      { name: '统计学', category: '统计学类', emp: 86, pg: 87 },
      { name: '天文学', category: '天文学类', emp: 82, pg: 89 },
      { name: '生态学', category: '生物科学类', emp: 79, pg: 89, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10694', name: '西藏大学', tierType: '211', city: '拉萨', provinceLocation: '西藏', cityTier: '其他',
    postgradRate: 10.5, grade: 'C+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机临床与生态211兜底组',
    snRank26: 36500, hnRank26: 41000, planSN: 32, planHN: 32, tuition: 3200,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 80, pg: 79 },
      { name: '临床医学', category: '临床医学类', emp: 82, pg: 80, med: ['色盲', '色弱'] },
      { name: '生态学', category: '生物科学类', emp: 74, pg: 81, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10697', name: '西北大学', tierType: '211', city: '西安', provinceLocation: '陕西', cityTier: '新一线',
    postgradRate: 19.5, grade: 'A-', subjectReq: '物理+化学', groupCode: '102组', groupName: '信息软件与地质理科211组',
    snRank26: 14100, hnRank26: 14800, planSN: 110, planHN: 56, tuition: 6600,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 89, pg: 86 },
      { name: '软件工程', category: '计算机类', emp: 90, pg: 84 },
      { name: '地质学', category: '地质学类', emp: 82, pg: 90, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10701', name: '西安电子科技大学', tierType: '211', city: '西安', provinceLocation: '陕西', cityTier: '新一线',
    postgradRate: 24.8, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电子信息人工智能纯净组',
    snRank26: 8650, hnRank26: 10400, planSN: 420, planHN: 95, tuition: 6600,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 95, pg: 90 },
      { name: '通信工程', category: '电子信息类', emp: 93, pg: 91 },
      { name: '微电子科学与工程', category: '电子信息类', emp: 94, pg: 92 },
    ],
  },
  {
    code: '10710', name: '长安大学', tierType: '211', city: '西安', provinceLocation: '陕西', cityTier: '新一线',
    postgradRate: 17.8, grade: 'B+', subjectReq: '物理+化学', groupCode: '102组', groupName: '电控智能交通与土木211组',
    snRank26: 19050, hnRank26: 18600, planSN: 240, planHN: 64, tuition: 6600,
    majors: [
      { name: '自动化', category: '自动化类', emp: 86, pg: 82 },
      { name: '计算机科学与技术', category: '计算机类', emp: 87, pg: 82 },
      { name: '交通运输', category: '交通运输类', emp: 84, pg: 82, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10718', name: '陕西师范大学', tierType: '211', city: '西安', provinceLocation: '陕西', cityTier: '新一线',
    postgradRate: 21.5, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '数理化计算机与公费师范211组',
    snRank26: 17300, hnRank26: 15800, planSN: 120, planHN: 56, tuition: 6600,
    majors: [
      { name: '数学与应用数学（公费师范）', category: '数学类', emp: 88, pg: 92 },
      { name: '物理学（公费师范）', category: '物理学类', emp: 86, pg: 92 },
      { name: '计算机科学与技术', category: '计算机类', emp: 86, pg: 85 },
    ],
  },
  {
    code: '91032', name: '空军军医大学', tierType: '211', city: '西安', provinceLocation: '陕西', cityTier: '新一线',
    postgradRate: 27.5, grade: 'A+', batchType: '本科提前批', subjectReq: '物理+化学+生物', groupCode: 'J01组', groupName: '临床口腔医学（军医/无军籍211王牌）',
    snRank26: 6400, hnRank26: 7600, planSN: 48, planHN: 28, tuition: 0,
    majors: [
      { name: '临床医学（八年制/五年制）', category: '临床医学类', emp: 95, pg: 95, med: ['色盲', '色弱'] },
      { name: '口腔医学', category: '口腔医学类', emp: 96, pg: 95, med: ['色盲', '色弱'] },
      { name: '生物医学工程', category: '生物医学工程类', emp: 90, pg: 91 },
    ],
  },
  {
    code: '10743', name: '青海大学', tierType: '211', city: '西宁', provinceLocation: '青海', cityTier: '省会/二线',
    postgradRate: 11.8, grade: 'B-', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机电气临床211绝对兜底组',
    snRank26: 31500, hnRank26: 35500, planSN: 44, planHN: 44, tuition: 4800,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 82, pg: 81 },
      { name: '电气工程及其自动化', category: '电气类', emp: 84, pg: 81 },
      { name: '临床医学', category: '临床医学类', emp: 83, pg: 81, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10749', name: '宁夏大学', tierType: '211', city: '银川', provinceLocation: '宁夏', cityTier: '省会/二线',
    postgradRate: 12.0, grade: 'B-', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气计算机化工211兜底组',
    snRank26: 29500, hnRank26: 33500, planSN: 48, planHN: 44, tuition: 4800,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 85, pg: 80 },
      { name: '计算机科学与技术', category: '计算机类', emp: 83, pg: 80 },
      { name: '化学工程与工艺', category: '化工与制药类', emp: 80, pg: 81, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10755', name: '新疆大学', tierType: '211', city: '乌鲁木齐', provinceLocation: '新疆', cityTier: '省会/二线',
    postgradRate: 14.5, grade: 'B', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气计算机数学与能源211兜底组',
    snRank26: 26800, hnRank26: 30200, planSN: 56, planHN: 52, tuition: 3500,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 86, pg: 82 },
      { name: '计算机科学与技术', category: '计算机类', emp: 85, pg: 82 },
      { name: '数学与应用数学', category: '数学类', emp: 83, pg: 84 },
    ],
  },
  {
    code: '10759', name: '石河子大学', tierType: '211', city: '石河子', provinceLocation: '新疆', cityTier: '其他',
    postgradRate: 12.2, grade: 'B-', subjectReq: '物理+化学+生物', groupCode: '101组', groupName: '临床医学口腔电气211兜底组',
    snRank26: 30500, hnRank26: 34200, planSN: 48, planHN: 48, tuition: 4000,
    majors: [
      { name: '临床医学', category: '临床医学类', emp: 85, pg: 82, med: ['色盲', '色弱'] },
      { name: '口腔医学', category: '口腔医学类', emp: 86, pg: 82, med: ['色盲', '色弱'] },
      { name: '电气工程及其自动化', category: '电气类', emp: 84, pg: 80 },
    ],
  },

  // ==================== 3. 全部 32 所非 211“双一流”建设高校 ====================
  {
    code: '10023', name: '北京协和医学院', tierType: 'DFC', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 55.0, grade: 'A+', subjectReq: '物理+化学+生物', groupCode: '101组', groupName: '临床医学八年制与药学医学天花板组',
    snRank26: 180, hnRank26: 210, planSN: 8, planHN: 10, tuition: 5000,
    majors: [
      { name: '临床医学（八年制）', category: '临床医学类', emp: 99, pg: 99, med: ['色盲', '色弱'] },
      { name: '药学', category: '药学类', emp: 94, pg: 97, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10028', name: '首都师范大学', tierType: 'DFC', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 17.2, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '数学GIS计算机北京双一流组',
    snRank26: 13800, hnRank26: 15200, planSN: 40, planHN: 44, tuition: 5000,
    majors: [
      { name: '数学与应用数学', category: '数学类', emp: 88, pg: 90 },
      { name: '地理信息科学', category: '地理科学类', emp: 88, pg: 88, med: ['色盲', '色弱'] },
      { name: '计算机科学与技术', category: '计算机类', emp: 89, pg: 85 },
    ],
  },
  {
    code: '10040', name: '外交学院', tierType: 'DFC', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 24.5, grade: 'A-', batchType: '本科提前批', subjectReq: '物理不限', groupCode: 'T01组', groupName: '外交国际政治涉外法学提前批双一流',
    snRank26: 4300, hnRank26: 4800, planSN: 16, planHN: 18, tuition: 5000,
    majors: [
      { name: '外交学', category: '政治学类', emp: 90, pg: 92 },
      { name: '国际政治', category: '政治学类', emp: 89, pg: 91 },
      { name: '法学', category: '法学类', emp: 90, pg: 90 },
    ],
  },
  {
    code: '10041', name: '中国人民公安大学', tierType: 'DFC', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 15.0, grade: 'A+', batchType: '本科提前批', subjectReq: '物理不限', groupCode: 'T01组', groupName: '网安侦查公安技术双一流提前批（需政审体测）',
    snRank26: 9800, hnRank26: 10600, planSN: 36, planHN: 42, tuition: 4600,
    majors: [
      { name: '网络安全与执法', category: '公安技术类', emp: 93, pg: 85, med: ['色盲', '色弱'] },
      { name: '侦查学', category: '公安学类', emp: 91, pg: 84, med: ['色盲', '色弱'] },
      { name: '公安情报学', category: '公安学类', emp: 90, pg: 84, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10046', name: '中国音乐学院', tierType: 'DFC', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 15.0, grade: 'A', batchType: '本科提前批', subjectReq: '物理不限', groupCode: 'Y01组', groupName: '音乐学与艺术管理（艺考/单列参考）',
    snRank26: 24000, hnRank26: 26000, planSN: 8, planHN: 8, tuition: 8000,
    majors: [{ name: '音乐学（需艺术校考）', category: '音乐与舞蹈学类', emp: 80, pg: 85 }],
  },
  {
    code: '10047', name: '中央美术学院', tierType: 'DFC', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 16.0, grade: 'A+', batchType: '本科提前批', subjectReq: '物理不限', groupCode: 'Y01组', groupName: '建筑学与艺术设计（建筑类可普通物理参考）',
    snRank26: 16500, hnRank26: 18000, planSN: 12, planHN: 12, tuition: 15000,
    majors: [{ name: '建筑学', category: '建筑类', emp: 84, pg: 88, med: ['色盲', '色弱'] }],
  },
  {
    code: '10048', name: '中央戏剧学院', tierType: 'DFC', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 15.0, grade: 'A+', batchType: '本科提前批', subjectReq: '物理不限', groupCode: 'Y01组', groupName: '戏剧影视与舞台设计（艺考/单列参考）',
    snRank26: 24500, hnRank26: 26500, planSN: 8, planHN: 8, tuition: 8000,
    majors: [{ name: '戏剧影视文学（需校考/单列）', category: '戏剧与影视学类', emp: 80, pg: 85 }],
  },
  {
    code: '14430', name: '中国科学院大学', tierType: 'DFC', city: '北京', provinceLocation: '北京', cityTier: '一线',
    postgradRate: 62.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '数理化生计算机科研顶尖组（本研一体）',
    snRank26: 310, hnRank26: 340, planSN: 24, planHN: 28, tuition: 5500,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 98, pg: 99 },
      { name: '数学与应用数学', category: '数学类', emp: 96, pg: 99 },
      { name: '物理学', category: '物理学类', emp: 95, pg: 99 },
      { name: '人工智能', category: '电子信息类', emp: 98, pg: 99 },
    ],
  },
  {
    code: '10058', name: '天津工业大学', tierType: 'DFC', city: '天津', provinceLocation: '天津', cityTier: '新一线',
    postgradRate: 12.4, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机电气与膜材料天津双一流组',
    snRank26: 21500, hnRank26: 24200, planSN: 52, planHN: 56, tuition: 5400,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 86, pg: 81 },
      { name: '电气工程及其自动化', category: '电气类', emp: 87, pg: 81 },
      { name: '高分子材料与工程', category: '材料类', emp: 83, pg: 84, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10063', name: '天津中医药大学', tierType: 'DFC', city: '天津', provinceLocation: '天津', cityTier: '新一线',
    postgradRate: 13.0, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '中医学中药学双一流组',
    snRank26: 23500, hnRank26: 26500, planSN: 36, planHN: 40, tuition: 5800,
    majors: [
      { name: '中医学（5+3一体化）', category: '中医学类', emp: 85, pg: 88, med: ['色盲', '色弱'] },
      { name: '中药学', category: '中药学类', emp: 82, pg: 85, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10108', name: '山西大学', tierType: 'DFC', city: '太原', provinceLocation: '山西', cityTier: '省会/二线',
    postgradRate: 16.5, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '物理光电计算机第二轮双一流组',
    snRank26: 18800, hnRank26: 21200, planSN: 56, planHN: 56, tuition: 5175,
    majors: [
      { name: '物理学', category: '物理学类', emp: 85, pg: 90 },
      { name: '光电信息科学与工程', category: '电子信息类', emp: 86, pg: 87 },
      { name: '计算机科学与技术', category: '计算机类', emp: 86, pg: 84 },
    ],
  },
  {
    code: '10264', name: '上海海洋大学', tierType: 'DFC', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 13.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '水产海洋与食品计算机上海双一流组',
    snRank26: 20500, hnRank26: 23200, planSN: 44, planHN: 48, tuition: 7000,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 88, pg: 82 },
      { name: '海洋科学', category: '海洋科学类', emp: 83, pg: 86 },
      { name: '水产养殖学', category: '水产类', emp: 78, pg: 86 },
    ],
  },
  {
    code: '10268', name: '上海中医药大学', tierType: 'DFC', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 18.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '中医学中西医临床与中药上海双一流',
    snRank26: 12600, hnRank26: 14200, planSN: 36, planHN: 40, tuition: 7400,
    majors: [
      { name: '中医学（5+3一体化）', category: '中医学类', emp: 88, pg: 91, med: ['色盲', '色弱'] },
      { name: '中药学', category: '中药学类', emp: 84, pg: 88, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10277', name: '上海体育大学', tierType: 'DFC', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 14.5, grade: 'A+', subjectReq: '物理不限', groupCode: '101组', groupName: '数据科学应用心理与康复上海双一流',
    snRank26: 19600, hnRank26: 22200, planSN: 24, planHN: 24, tuition: 6500,
    majors: [
      { name: '应用心理学', category: '心理学类', emp: 84, pg: 85 },
      { name: '康复治疗学', category: '医学技术类', emp: 85, pg: 84 },
    ],
  },
  {
    code: '10278', name: '上海音乐学院', tierType: 'DFC', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 16.0, grade: 'A+', batchType: '本科提前批', subjectReq: '物理不限', groupCode: 'Y01组', groupName: '音乐工程与声学艺术（艺考/单列参考）',
    snRank26: 23000, hnRank26: 25000, planSN: 8, planHN: 8, tuition: 10000,
    majors: [{ name: '音乐学（音乐工程方向·需校考）', category: '音乐与舞蹈学类', emp: 82, pg: 86 }],
  },
  {
    code: '14423', name: '上海科技大学', tierType: 'DFC', city: '上海', provinceLocation: '上海', cityTier: '一线',
    postgradRate: 48.0, grade: 'A', batchType: '本科提前批', subjectReq: '物理+化学', groupCode: 'T01组', groupName: '计算机芯片生医顶尖研究型大学（需校园开放日综评）',
    snRank26: 2100, hnRank26: 2350, planSN: 24, planHN: 28, tuition: 5000,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 96, pg: 98 },
      { name: '电子信息工程', category: '电子信息类', emp: 95, pg: 98 },
      { name: '生物医学工程', category: '生物医学工程类', emp: 92, pg: 97 },
      { name: '数学与应用数学', category: '数学类', emp: 94, pg: 98 },
    ],
  },
  {
    code: '10293', name: '南京邮电大学', tierType: 'DFC', city: '南京', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 13.5, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '通信集成电路高薪双一流组',
    snRank26: 14900, hnRank26: 18500, planSN: 74, planHN: 72, tuition: 6380,
    majors: [
      { name: '通信工程', category: '电子信息类', emp: 93, pg: 83 },
      { name: '计算机科学与技术', category: '计算机类', emp: 93, pg: 82 },
      { name: '集成电路设计与集成系统', category: '电子信息类', emp: 92, pg: 84 },
    ],
  },
  {
    code: '10298', name: '南京林业大学', tierType: 'DFC', city: '南京', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 13.0, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机自动化与风景园林南京双一流',
    snRank26: 20200, hnRank26: 22600, planSN: 52, planHN: 56, tuition: 5800,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 87, pg: 82 },
      { name: '自动化', category: '自动化类', emp: 86, pg: 82 },
      { name: '风景园林', category: '建筑类', emp: 79, pg: 86, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10300', name: '南京信息工程大学', tierType: 'DFC', city: '南京', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 14.5, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '大气应用气象与数据计算双一流组',
    snRank26: 11850, hnRank26: 12450, planSN: 72, planHN: 72, tuition: 5500,
    majors: [
      { name: '大气科学', category: '大气科学类', emp: 89, pg: 90 },
      { name: '应用气象学', category: '大气科学类', emp: 87, pg: 88 },
      { name: '数据计算及应用', category: '数学类', emp: 88, pg: 86 },
    ],
  },
  {
    code: '10312', name: '南京医科大学', tierType: 'DFC', city: '南京', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 18.5, grade: 'A+', subjectReq: '物理+化学+生物', groupCode: '101组', groupName: '临床5+3影像眼视光双一流医学组',
    snRank26: 9550, hnRank26: 10400, planSN: 44, planHN: 48, tuition: 6800,
    majors: [
      { name: '临床医学（5+3一体化）', category: '临床医学类', emp: 93, pg: 94, med: ['色盲', '色弱'] },
      { name: '医学影像学', category: '临床医学类', emp: 90, pg: 87, med: ['色盲', '色弱'] },
      { name: '眼视光医学', category: '临床医学类', emp: 91, pg: 87, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10315', name: '南京中医药大学', tierType: 'DFC', city: '南京', provinceLocation: '江苏', cityTier: '新一线',
    postgradRate: 14.2, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '中医学中西医临床与药学南京双一流',
    snRank26: 21000, hnRank26: 23800, planSN: 40, planHN: 44, tuition: 6800,
    majors: [
      { name: '中医学（5+3一体化）', category: '中医学类', emp: 86, pg: 88, med: ['色盲', '色弱'] },
      { name: '药学', category: '药学类', emp: 84, pg: 86, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '11646', name: '宁波大学', tierType: 'DFC', city: '宁波', provinceLocation: '浙江', cityTier: '新一线',
    postgradRate: 14.8, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机通信临床与力学长三角双一流',
    snRank26: 17200, hnRank26: 19000, planSN: 52, planHN: 56, tuition: 6325,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 89, pg: 84 },
      { name: '通信工程', category: '电子信息类', emp: 88, pg: 84 },
      { name: '临床医学', category: '临床医学类', emp: 89, pg: 86, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10355', name: '中国美术学院', tierType: 'DFC', city: '杭州', provinceLocation: '浙江', cityTier: '新一线',
    postgradRate: 15.0, grade: 'A+', batchType: '本科提前批', subjectReq: '物理不限', groupCode: 'Y01组', groupName: '建筑学与工业设计（艺术/建筑参考）',
    snRank26: 19500, hnRank26: 21500, planSN: 12, planHN: 12, tuition: 15000,
    majors: [
      { name: '建筑学', category: '建筑类', emp: 83, pg: 86, med: ['色盲', '色弱'] },
      { name: '工业设计', category: '机械类', emp: 84, pg: 85 },
    ],
  },
  {
    code: '10475', name: '河南大学', tierType: 'DFC', city: '开封/郑州', provinceLocation: '河南', cityTier: '新一线',
    postgradRate: 14.0, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '计算机软件生物与医学双一流组',
    snRank26: 21200, hnRank26: 23600, planSN: 56, planHN: 60, tuition: 5000,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 86, pg: 83 },
      { name: '软件工程', category: '计算机类', emp: 86, pg: 82 },
      { name: '生物科学', category: '生物科学类', emp: 79, pg: 86, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10530', name: '湘潭大学', tierType: 'DFC', city: '湘潭', provinceLocation: '湖南', cityTier: '其他',
    postgradRate: 13.2, grade: 'A-', subjectReq: '物理+化学', groupCode: '102组', groupName: '数学计算计算机与法学双一流组',
    snRank26: 21600, hnRank26: 38600, planSN: 56, planHN: 310, tuition: 5900,
    majors: [
      { name: '数学与应用数学', category: '数学类', emp: 85, pg: 90 },
      { name: '计算机科学与技术', category: '计算机类', emp: 85, pg: 83 },
      { name: '自动化', category: '自动化类', emp: 83, pg: 82 },
    ],
  },
  {
    code: '10564', name: '华南农业大学', tierType: 'DFC', city: '广州', provinceLocation: '广东', cityTier: '一线',
    postgradRate: 13.8, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '动物医学计算机与食品广州双一流',
    snRank26: 18400, hnRank26: 19800, planSN: 52, planHN: 64, tuition: 6850,
    majors: [
      { name: '动物医学', category: '动物医学类', emp: 87, pg: 86, med: ['色盲', '色弱'] },
      { name: '计算机科学与技术', category: '计算机类', emp: 89, pg: 83 },
      { name: '食品科学与工程', category: '食品科学与工程类', emp: 84, pg: 85, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10570', name: '广州医科大学', tierType: 'DFC', city: '广州', provinceLocation: '广东', cityTier: '一线',
    postgradRate: 16.5, grade: 'A-', subjectReq: '物理+化学+生物', groupCode: '101组', groupName: '南山班临床医学口腔医学双一流组',
    snRank26: 11200, hnRank26: 12200, planSN: 36, planHN: 44, tuition: 7660,
    majors: [
      { name: '临床医学（南山班/五年制）', category: '临床医学类', emp: 92, pg: 92, med: ['色盲', '色弱'] },
      { name: '口腔医学', category: '口腔医学类', emp: 91, pg: 88, med: ['色盲', '色弱'] },
      { name: '医学影像学', category: '临床医学类', emp: 89, pg: 86, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10572', name: '广州中医药大学', tierType: 'DFC', city: '广州', provinceLocation: '广东', cityTier: '一线',
    postgradRate: 15.2, grade: 'A-', subjectReq: '物理+化学', groupCode: '101组', groupName: '中医学中西医临床大湾区双一流组',
    snRank26: 19800, hnRank26: 21400, planSN: 36, planHN: 48, tuition: 7660,
    majors: [
      { name: '中医学（5+3一体化）', category: '中医学类', emp: 87, pg: 88, med: ['色盲', '色弱'] },
      { name: '中西医临床医学', category: '中西医结合类', emp: 86, pg: 86, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '14325', name: '南方科技大学', tierType: 'DFC', city: '深圳', provinceLocation: '广东', cityTier: '一线',
    postgradRate: 42.0, grade: 'A', batchType: '本科提前批', subjectReq: '物理+化学', groupCode: 'T01组', groupName: '理工科综合评价（631模式 · 深圳顶尖研究型）',
    snRank26: 2950, hnRank26: 3350, planSN: 44, planHN: 52, tuition: 6000,
    majors: [
      { name: '计算机科学与技术', category: '计算机类', emp: 96, pg: 96 },
      { name: '微电子科学与工程', category: '电子信息类', emp: 95, pg: 96 },
      { name: '金融数学', category: '数学类', emp: 94, pg: 95 },
      { name: '临床医学', category: '临床医学类', emp: 93, pg: 95, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10615', name: '西南石油大学', tierType: 'DFC', city: '成都', provinceLocation: '四川', cityTier: '新一线',
    postgradRate: 11.8, grade: 'A+', subjectReq: '物理+化学', groupCode: '101组', groupName: '电气计算机新能源与油气成都双一流',
    snRank26: 22400, hnRank26: 24800, planSN: 56, planHN: 56, tuition: 5200,
    majors: [
      { name: '电气工程及其自动化', category: '电气类', emp: 88, pg: 81 },
      { name: '计算机科学与技术', category: '计算机类', emp: 87, pg: 80 },
      { name: '新能源科学与工程', category: '能源动力类', emp: 86, pg: 82 },
    ],
  },
  {
    code: '10616', name: '成都理工大学', tierType: 'DFC', city: '成都', provinceLocation: '四川', cityTier: '新一线',
    postgradRate: 12.2, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '核工GIS地质计算机成都双一流',
    snRank26: 23600, hnRank26: 26200, planSN: 56, planHN: 56, tuition: 5200,
    majors: [
      { name: '核工程与核技术', category: '核工程类', emp: 88, pg: 83 },
      { name: '地理信息科学', category: '地理科学类', emp: 86, pg: 83, med: ['色盲', '色弱'] },
      { name: '地质学', category: '地质学类', emp: 80, pg: 85, med: ['色盲', '色弱'] },
    ],
  },
  {
    code: '10633', name: '成都中医药大学', tierType: 'DFC', city: '成都', provinceLocation: '四川', cityTier: '新一线',
    postgradRate: 12.5, grade: 'B+', subjectReq: '物理+化学', groupCode: '101组', groupName: '中医学中西医临床与中药成都双一流',
    snRank26: 24800, hnRank26: 27800, planSN: 40, planHN: 44, tuition: 5800,
    majors: [
      { name: '中医学（5+3一体化）', category: '中医学类', emp: 85, pg: 86, med: ['色盲', '色弱'] },
      { name: '中药学', category: '中药学类', emp: 82, pg: 84, med: ['色盲', '色弱'] },
    ],
  },
];

function tiersFromType(t: DoubleFirstClassSeedEntry['tierType']): string[] {
  switch (t) {
    case 'C9':
      return ['C9', '985', '211', '双一流'];
    case '985':
      return ['985', '211', '双一流'];
    case '211':
      return ['211', '双一流'];
    case 'DFC':
    default:
      return ['双一流'];
  }
}

/**
 * 补齐陕西与湖南双省所有尚未建组的 985 / 211 / 双一流高校（147 所官方名单 + 华电保定独立代码 = 148 实体），
 * 已精细建模的院校自动跳过不覆盖，确保零重复、100% 完整覆盖。
 */
export function buildMissingDoubleFirstClassGroups(
  existingGroups: MajorGroup[],
): MajorGroup[] {
  const existingKeys = new Set(
    existingGroups.map((g) => `${g.province}::${g.universityCode}`),
  );
  const existingNames = new Set(
    existingGroups.map((g) => `${g.province}::${g.universityName}`),
  );

  const generated: MajorGroup[] = [];
  const provinces: ProvinceCode[] = ['SN', 'HN'];

  for (const prov of provinces) {
    for (const entry of ALL_147_DOUBLE_FIRST_CLASS) {
      if (
        existingKeys.has(`${prov}::${entry.code}`) ||
        existingNames.has(`${prov}::${entry.name}`)
      ) {
        continue;
      }

      const rank26 = prov === 'SN' ? entry.snRank26 : entry.hnRank26;
      const rank25 = Math.max(20, Math.round(rank26 * (prov === 'SN' ? 0.97 : 0.98)));
      const totalPlan = prov === 'SN' ? entry.planSN : entry.planHN;
      const basePer = Math.floor(totalPlan / entry.majors.length);
      const rem = totalPlan - basePer * entry.majors.length;
      const majorNames = entry.majors.map((m) => m.name);

      generated.push({
        id: `${prov}-${entry.code}-${entry.groupCode}`,
        province: prov,
        batchType: entry.batchType ?? '本科普通批',
        universityCode: entry.code,
        universityName: entry.name,
        universityTiers: tiersFromType(entry.tierType),
        city: entry.city,
        provinceLocation: entry.provinceLocation,
        cityTier: entry.cityTier,
        postgradRate: entry.postgradRate,
        disciplineGrade: entry.grade,
        groupCode: entry.groupCode,
        groupName: entry.groupName,
        subjectReq: entry.subjectReq,
        currentYear: 2027,
        currentPlanCount: totalPlan,
        majors: entry.majors.map((m, idx) => ({
          majorCode: `${entry.code}-M${idx + 1}`,
          name: m.name,
          category: m.category,
          planCount: Math.max(1, basePer + (idx < rem ? 1 : 0)),
          tuition: entry.tuition,
          studyYears: /临床|口腔|建筑|中医学|动物医学/.test(m.name) ? 5 : 4,
          employmentScore: m.emp,
          postgradFriendly: m.pg,
          tags: ['双一流全库参考'],
          medicalRestrictions: m.med,
        })),
        history: [
          {
            year: 2026,
            minScore: 600, // 将由 calibrateGroupsWithDualYearTables 严格按 2026 官方锚点一分一段表自动校准
            minRank: rank26,
            planCount: Math.max(4, Math.round(totalPlan * 0.96)),
            majors: majorNames,
            subjectReq: entry.subjectReq,
          },
          {
            year: 2025,
            minScore: 600, // 将由 calibrateGroupsWithDualYearTables 严格按 2025 官方锚点一分一段表自动校准
            minRank: rank25,
            planCount: Math.max(4, Math.round(totalPlan * 0.94)),
            majors: majorNames,
            subjectReq: entry.subjectReq,
          },
        ],
        isDemoData: true,
      });
    }
  }

  return generated;
}
