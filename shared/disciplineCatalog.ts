import type { DisciplineBucket } from './types';

export const ALL_DISCIPLINE_BUCKETS: DisciplineBucket[] = [
  '工学·电子信息与计算机',
  '工学·电气自动化与能源',
  '工学·机械航空与交通',
  '工学·土建化材与生医',
  '医学（物化生核心）',
  '理学（数理化生统计）',
  '经济学（金融财税）',
  '管理学（会计信管工商）',
  '法学与政治社会',
  '教育学与师范',
  '农学与动物生命',
  '文学外语与新闻传播',
];

export type ScienceSubCategory =
  | '0701 数学类'
  | '0702 物理学类'
  | '0703 化学类'
  | '0704 天文学类'
  | '0705 地理科学类'
  | '0706 大气科学类'
  | '0707 海洋科学类'
  | '0708 地球物理学类'
  | '0709 地质学类'
  | '0710 生物科学类'
  | '0711 心理学类'
  | '0712 统计学类';

export const ALL_SCIENCE_SUBCATEGORIES: ScienceSubCategory[] = [
  '0701 数学类',
  '0702 物理学类',
  '0703 化学类',
  '0704 天文学类',
  '0705 地理科学类',
  '0706 大气科学类',
  '0707 海洋科学类',
  '0708 地球物理学类',
  '0709 地质学类',
  '0710 生物科学类',
  '0711 心理学类',
  '0712 统计学类',
];

const SCIENCE_SUBCATEGORY_RULES: Array<{ sub: ScienceSubCategory; pattern: RegExp }> = [
  { sub: '0701 数学类', pattern: /数学|信息与计算科学|数理基础科学|数据计算及应用/ },
  { sub: '0702 物理学类', pattern: /(?<!地球)物理|核物理|声学|系统科学与工程/ },
  { sub: '0703 化学类', pattern: /(?<!地球)化学(?!工程)|应用化学|化学生物学|能源化学|分子科学与工程/ },
  { sub: '0704 天文学类', pattern: /天文学/ },
  { sub: '0705 地理科学类', pattern: /地理科学|自然地理|人文地理|地理信息科学/ },
  { sub: '0706 大气科学类', pattern: /大气科学|应用气象学|气象/ },
  { sub: '0707 海洋科学类', pattern: /海洋科学|海洋技术|海洋资源与环境/ },
  { sub: '0708 地球物理学类', pattern: /地球物理|空间科学与技术/ },
  { sub: '0709 地质学类', pattern: /地质学|地球化学|地球信息科学与技术/ },
  { sub: '0710 生物科学类', pattern: /生物科学|生物技术|生物信息学|生态学|神经科学/ },
  { sub: '0711 心理学类', pattern: /心理学/ },
  { sub: '0712 统计学类', pattern: /统计学/ },
];

/**
 * 规则优先级经过红队回归校验：
 * 1. 先匹配教育师范/医学/法学/经管/农学/文学外语
 * 2. 完整覆盖教育部理学 0701-0712 全部 12 个专业类（含 GIS、生物信息学、空间科学、核物理、能源化学等），排在工学之前避免误归入工科
 * 3. 工学内先匹配“机械/轨道交通/航空船舶”（防“机械设计制造及其自动化”/“轨道交通信号与控制”误分类）
 */
const DISCIPLINE_RULES: Array<{ bucket: DisciplineBucket; pattern: RegExp }> = [
  {
    bucket: '教育学与师范',
    pattern: /师范|教育学|教育技术|优师/,
  },
  {
    bucket: '医学（物化生核心）',
    pattern:
      /临床医学|口腔医学|麻醉|医学影像|眼视光|预防医学|药学|基础医学|法医学|中医|护理|康复|医学检验|公共卫生/,
  },
  {
    bucket: '法学与政治社会',
    pattern: /法学|知识产权|政治学|国际政治|外交|社会学|治安|侦查|公安/,
  },
  {
    bucket: '经济学（金融财税）',
    pattern: /金融|经济|财政|税收|精算|保险|投资学|国际经济与贸易|数字经济/,
  },
  {
    bucket: '管理学（会计信管工商）',
    pattern:
      /会计|财务管理|审计|工商管理|信息管理|大数据管理|工业工程|工程管理|物流|供应链|行政管理|公共事业管理|管理科学/,
  },
  {
    bucket: '农学与动物生命',
    pattern: /农学|林学|动物医学|动物科学|园艺|园林|智慧农业|水产|草业|植物保护|茶学/,
  },
  {
    bucket: '文学外语与新闻传播',
    pattern: /汉语言|英语|翻译|日语|法语|德语|新闻|传播|广告|网络与新媒体|数字媒体艺术|外语/,
  },
  {
    bucket: '理学（数理化生统计）',
    pattern:
      /数学|信息与计算科学|数理基础科学|数据计算及应用|统计学|物理学|应用物理|核物理|声学|化学(?!工程)|应用化学|化学生物学|能源化学|分子科学|天文学|地理科学|自然地理|人文地理|地理信息科学|大气科学|应用气象学|海洋科学|海洋技术|海洋资源|地球物理|空间科学与技术|地质学|地球化学|地球信息科学|生物科学|生物技术|生物信息学|生态学|神经科学|心理学/,
  },
  {
    bucket: '工学·机械航空与交通',
    pattern:
      /机械|车辆|智能制造|飞行器|航空|航天|武器|兵器|轨道交通|交通运输|船舶|海洋工程|航海|轮机|工业设计/,
  },
  {
    bucket: '工学·电子信息与计算机',
    pattern:
      /计算机|软件|人工智能|网络空间|信息安全|大数据|数据科学|电子信息|通信工程|信息与通信|通信类|微电子|集成电路|光电|电子科学|物联网|数字媒体技术/,
  },
  {
    bucket: '工学·电气自动化与能源',
    pattern: /电气|自动化|机器人|智能电网|能源|动力|新能源|核工程|测控|储能/,
  },
  {
    bucket: '工学·土建化材与生医',
    pattern:
      /土木|建筑|城乡规划|风景园林|水利|化工|化学工程|制药|材料|高分子|环境|地质工程|采矿|矿业|冶金|食品|生物医学工程|安全工程|轻工|纺织/,
  },
];

/**
 * 将任意高校具体专业自动归类至物理类 12 大学科门类之一
 */
export function classifyMajorDiscipline(
  majorName: string,
  category = '',
): DisciplineBucket {
  const combined = `${majorName} ${category}`;
  for (const rule of DISCIPLINE_RULES) {
    if (rule.pattern.test(combined)) {
      return rule.bucket;
    }
  }
  return '工学·土建化材与生医';
}

/**
 * 细分识别教育部理学门类 0701-0712 全部 12 个专业类（非理学或师范类返回 null）
 */
export function classifyScienceSubCategory(
  majorName: string,
  category = '',
): ScienceSubCategory | null {
  if (classifyMajorDiscipline(majorName, category) !== '理学（数理化生统计）') {
    return null;
  }
  const combined = `${majorName} ${category}`;
  for (const r of SCIENCE_SUBCATEGORY_RULES) {
    if (r.pattern.test(combined)) return r.sub;
  }
  return null;
}
