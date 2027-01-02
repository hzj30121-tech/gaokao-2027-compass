export type ProvinceCode = 'SN' | 'HN';

export type SubjectCode = '物理' | '化学' | '生物' | '历史' | '政治' | '地理';

export type SubjectRequirement =
  | '物理不限'
  | '物理+化学'
  | '物理+化学+生物'
  | '物理+生物';

export type BatchType =
  | '本科普通批'
  | '本科提前批'
  | '国家专项'
  | '地方专项'
  | '中外合作';

export type ScenarioKey = 'optimistic' | 'normal' | 'conservative';

export type ConfidenceLevel = '高' | '中' | '低';

export type StrategyTag = '冲' | '稳' | '保' | '兜底';

/**
 * 细粒度数据血缘标签（缺失留空、可溯源、代理估算绝不冒充实录）
 * - official_exact: 省考试院/高校官方原表实录（用户正式导入或双年官方公布投档线）
 * - proxy_equated: 等位校准/代理估算（单年实录+一分一段等位推算，或分段锚点插值）
 * - demo_seed: 系统内置预演参考数据（2027 正式填报前须替换为官方实录）
 */
export type DataProvenance = 'official_exact' | 'proxy_equated' | 'demo_seed';

export interface RankBandEntry {
  year: number;
  province: ProvinceCode;
  score: number;
  count: number;
  cumulativeRank: number;
  provenance?: DataProvenance;
}

export interface SingleSubjectMin {
  subject: '英语' | '数学' | '语文' | '物理';
  minScore: number;
}

export interface MajorItem {
  majorCode: string;
  name: string;
  category: string;
  planCount: number;
  tuition: number;
  studyYears: number;
  lastYearMinRank?: number;
  lastYearMinScore?: number;
  /** 2026 年该具体专业在省内的历史最低录取位次与最低分 */
  history2026Rank?: number;
  history2026Score?: number;
  /** 2025 年该具体专业在省内的历史最低录取位次与最低分 */
  history2025Rank?: number;
  history2025Score?: number;
  /** 0-100 行业就业/薪资景气度评分（透明可编辑） */
  employmentScore: number;
  /** 0-100 升学/深造友好度评分 */
  postgradFriendly: number;
  tags: string[];
  /** 体检受限关键词，如：色弱、色盲、单色识别不全、裸眼视力 */
  medicalRestrictions?: string[];
  singleSubjectMin?: SingleSubjectMin;
  note?: string;
}

export interface HistoricalGroupSnapshot {
  year: number;
  minScore: number;
  minRank: number;
  avgRank?: number;
  planCount: number;
  majors: string[];
  subjectReq: SubjectRequirement;
  provenance?: DataProvenance;
  sourceNote?: string;
}

export interface MajorGroup {
  id: string;
  province: ProvinceCode;
  batchType: BatchType;
  universityCode: string;
  universityName: string;
  /** 如 985 / 211 / 双一流 / 省属重点 / 行业特色 */
  universityTiers: string[];
  city: string;
  provinceLocation: string;
  cityTier: '一线' | '新一线' | '省会/二线' | '其他';
  /** 保研率百分比，如 28.5 表示 28.5% */
  postgradRate: number;
  disciplineGrade: string;
  groupCode: string;
  groupName: string;
  subjectReq: SubjectRequirement;
  currentYear: number;
  currentPlanCount: number;
  majors: MajorItem[];
  history: HistoricalGroupSnapshot[];
  /** 针对陕西2年浅样本：2023-2024老高考物理类同校等效位次参考 */
  oldGaokaoRefRank?: number;
  /** 高校招生章程摘录或全文（用于方案C尽调） */
  brochureText?: string;
  isDemoData?: boolean;
  /** 细粒度数据血缘级别：明确区分官方实录、等位校准代理与预演参考 */
  dataProvenance?: DataProvenance;
  /** 数据来源/校准口径说明（可追溯） */
  dataSourceNote?: string;
  /** 数据核验/导入日期（YYYY-MM-DD） */
  dataVerifiedAt?: string;
}

export interface ScenarioPoint {
  label: string;
  score: number;
  rank: number;
}

export interface PreferenceWeights {
  prestige: number;
  majorEmployment: number;
  postgrad: number;
  city: number;
  purity: number;
}

export type CareerGoal =
  | 'direct_employment'
  | 'postgrad_985'
  | 'civil_service_xuandiao'
  | 'medical_long_cycle';

export type IndustryChannel =
  | '国家电网/能源央企'
  | '国防军工科研院所'
  | '两电一邮/芯片大厂'
  | '铁路轨交央企系'
  | '985定向选调池'
  | '考公核心专业'
  | '医学5+3/八年制规培'
  | '名校异地校区套利';

export interface CareerPlaybookAssessment {
  channels: IndustryChannel[];
  broadStreamingRisk: boolean;
  broadStreamingDetail?: string;
  med5yrPostgradNote: boolean;
  noTransferCoopTrap: boolean;
  careerFitVerdict: '高度契合' | '中性可选' | '路径错配预警';
  careerFitReason: string;
}

export interface CandidateProfile {
  id: string;
  name: string;
  province: ProvinceCode;
  subjects: SubjectCode[];
  /** 毕业出口路径画像（峰学蔚来实战决策前提） */
  careerGoal?: CareerGoal;
  scenarios: Record<ScenarioKey, ScenarioPoint>;
  activeScenario: ScenarioKey;
  /** 考生自身体检标记，如 ['色弱'] */
  medicalFlags: string[];
  singleSubjectScores: Partial<Record<'英语' | '数学' | '语文' | '物理', number>>;
  maxTuition: number;
  weights: PreferenceWeights;
  blacklistMajors: string[];
  preferredMajors: string[];
  blacklistCities: string[];
  preferredCities: string[];
  batchFilter: BatchType[];
}

export interface PortfolioSlot {
  order: number;
  groupId: string;
  /** 组内最多 6 个专业志愿（按 majorCode 排序） */
  majorOrder: string[];
  obeyAdjustment: boolean;
  userNote?: string;
}

export type EliteStrategyPreset =
  | '均衡攻守流'
  | '985保研名校流'
  | '核心工科就业流'
  | '医学体制稳健流';

export interface PortfolioPlan {
  id: string;
  candidateId: string;
  name: string;
  strategyPreset:
    | '名校优先'
    | '专业优先'
    | '均衡策略'
    | EliteStrategyPreset
    | '自定义';
  slots: PortfolioSlot[];
  updatedAt: string;
}

export type TimelineTrack =
  | '全员必做'
  | '强基计划'
  | '综合评价与专项'
  | '提前批（军校/公师）'
  | '普通本科批志愿';

export type ConceptCategory =
  | '录取机制与规则'
  | '特殊类型招生赛道'
  | '院校专业组与志愿技巧'
  | '专业培养与升学就业';

export interface GaokaoConcept {
  id: string;
  term: string;
  category: ConceptCategory;
  shortDefinition: string;
  mechanism: string;
  strategyFor3k10k: string;
  commonTrap: string;
  provinceNote?: {
    SN?: string;
    HN?: string;
  };
}

export interface TimelineMilestone {
  id: string;
  month: 1 | 2 | 3 | 4 | 5 | 6;
  dateWindow: string;
  title: string;
  track: TimelineTrack;
  provinces: ProvinceCode[];
  priority: 'critical' | 'high' | 'normal';
  /** 角色分工：家长主责还是考生主责 */
  ownerRole?: string;
  /** 本环节完成后应产出的明确交付物 */
  deliverable?: string;
  /** 对 3000-10000 位次物化生考生的核心意义 */
  whyItMatters: string;
  /** 陕西 vs 湖南本节点差异化操作要点 */
  provinceSpecificTip?: {
    SN?: string;
    HN?: string;
  };
  actionChecklist: string[];
  /** 高频误区与反直觉避坑提示 */
  pitfallAvoidance?: string;
  /** 关联核心概念 ID（可在页面一键点开解析） */
  relatedConceptIds?: string[];
  /** 快捷跳转的工作站模块 */
  jumpTarget?: {
    tab: 'lookup' | 'university' | 'strategy' | 'sandbox' | 'diff' | 'brochure' | 'policy' | 'data';
    label: string;
  };
  lockWarning?: string;
}

export interface RankSubBandProfile {
  bandKey: 'top_985' | 'mid_985_top_211' | 'strong_211_arbitrage' | 'outside_band';
  label: string;
  rankRangeText: string;
  coreDilemma: string;
  recommendedGradient: {
    rushCount: number;
    stableCount: number;
    safeCount: number;
    floorCount: number;
    rushRankRange: [number, number];
    stableRankRange: [number, number];
    safeRankRange: [number, number];
    floorRankRange: [number, number];
  };
  pathwayAdvice: Array<{
    track: string;
    fitLevel: '强推荐' | '可尝试' | '谨慎评估';
    summary: string;
  }>;
  topTraps: string[];
}

export interface GroupDiffReport {
  groupId: string;
  fromYear: number | null;
  toYear: number;
  addedMajors: string[];
  removedMajors: string[];
  retainedMajors: string[];
  planDelta: number;
  planChangePct: number;
  subjectReqChanged: boolean;
  rankVolatilityPct: number;
  hasStructuralShift: boolean;
  confidence: ConfidenceLevel;
  warnings: string[];
}

export interface GroupEvaluation {
  group: MajorGroup;
  eligibleBySubjects: boolean;
  blockedByCity: boolean;
  blockedByTuition: boolean;
  blockedByBatch: boolean;
  /** 专业组纯净度：非黑名单专业计划数占比 (0-100) */
  purityPct: number;
  /** 调剂毒丸指数：黑名单专业计划数占比 (0-100) */
  poisonPillPct: number;
  preferredMajorRatioPct: number;
  blacklistedMajorsInGroup: string[];
  preferredMajorsInGroup: string[];
  medicalConflicts: string[];
  singleSubjectConflicts: string[];
  /** 综合预测有效投档位次（结合历史趋势与计划变化） */
  projectedMinRank: number;
  /** 位次估计标准差（用于蒙特卡洛模拟，结合置信度自动放大） */
  rankStdDev: number;
  /** 单志愿直接录取参考概率 (0-1) */
  standaloneAdmitProb: number;
  strategyTag: StrategyTag;
  compositeScore: number;
  scoreBreakdown: {
    prestige: number;
    majorEmployment: number;
    postgrad: number;
    city: number;
    purity: number;
  };
  diffReport: GroupDiffReport;
}

export interface SlotSimulationOutcome {
  order: number;
  groupId: string;
  universityName: string;
  groupCode: string;
  strategyTag: StrategyTag;
  /** 该志愿被实际投档录中的概率 (0-1)，受前面志愿拦截影响 */
  effectiveAdmitProb: number;
  /** 单独看该志愿的过线概率 (0-1) */
  standaloneProb: number;
  /** 投中该组后被调剂到黑名单专业的条件概率 (0-1) */
  poisonAdjustmentRisk: number;
  /** 投中该组后因不服从调剂或体检/单科受限被退档的条件概率 (0-1) */
  rejectionRisk: number;
  confidence: ConfidenceLevel;
}

export interface MonteCarloResult {
  iterations: number;
  candidateRank: number;
  /** 整张志愿表成功录取总概率 (0-1) */
  overallAdmitProb: number;
  /** 整张志愿表滑档概率 (0-1) */
  slipOutProb: number;
  /** 因退档导致的滑档概率 (0-1) */
  rejectSlipProb: number;
  /** 录中但被调剂到黑名单专业的总体概率（条件风险价值 CVaR 近似） */
  overallPoisonRisk: number;
  expectedTierSummary: {
    rushProb: number;
    stableProb: number;
    safeProb: number;
    floorProb: number;
  };
  slotOutcomes: SlotSimulationOutcome[];
}

export type LintSeverity = 'error' | 'warning' | 'info';

export interface LintIssue {
  id: string;
  code: string;
  severity: LintSeverity;
  slotOrder?: number;
  groupId?: string;
  title: string;
  detail: string;
  suggestion: string;
}

export type BrochureCategory =
  | '单科成绩限制'
  | '体检与身体条件'
  | '学费与合作办学'
  | '专业分流与转专业'
  | '校区与培养模式'
  | '外语语种限制'
  | '保研与升学信息';

export interface BrochureFinding {
  id: string;
  category: BrochureCategory;
  severity: 'high' | 'medium' | 'low';
  summary: string;
  /** 强制原文逐字引用（防幻觉核心约束） */
  quote: string;
  /** 确定性校验器核验 quote 是否真实存在于原文中 */
  quoteVerified: boolean;
  startIndex: number;
  endIndex: number;
  actionAdvice: string;
}

export interface BrochureAuditReport {
  groupId?: string;
  universityName: string;
  engineMode: 'deterministic-local' | 'llm-verified';
  modelUsed?: string;
  analyzedAt: string;
  findings: BrochureFinding[];
  unverifiedCount: number;
  rawTextLength: number;
  disclaimer: string;
}

export interface ImportValidationIssue {
  row: number;
  field: string;
  message: string;
}

export interface ImportValidationResult<T> {
  valid: boolean;
  totalRows: number;
  acceptedRows: T[];
  issues: ImportValidationIssue[];
  /** 中文/别名表头自动映射明细（原始列名 -> 标准字段名） */
  mappedHeaders?: Record<string, string>;
  /** 脏格式自动清洗/修正提示（如去单位、省名归一化、分位填反互换） */
  autoFixNotes?: string[];
}

export interface LlmSettings {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  model: string;
}

export type BenchmarkYear = 2025 | 2026;

export interface DualYearScoreMapping {
  province: ProvinceCode;
  baseYear: BenchmarkYear;
  inputScore: number;
  /** 以 baseYear 一分一段表换算得到的目标省内位次 */
  targetRank: number;
  sameScoreCount: number;
  /** 同一目标位次在 2026 年对应的等位分与位次 */
  equivScore2026: number;
  /** 同一输入分数在 2026 年一分一段表的直接位次 */
  sameScoreRank2026: number;
  /** 同一目标位次在 2025 年对应的等位分与位次 */
  equivScore2025: number;
  /** 同一输入分数在 2025 年一分一段表的直接位次 */
  sameScoreRank2025: number;
  /** 同一分数 2026 相对 2025 的位次漂移（正数表示 2026 同分排名更靠后） */
  sameScoreRankDrift: number;
  /** 同一位次 2026 相对 2025 的等位分差（正数表示 2026 同位次分数更高） */
  equivScoreDelta: number;
}

export type DisciplineBucket =
  | '工学·电子信息与计算机'
  | '工学·电气自动化与能源'
  | '工学·机械航空与交通'
  | '工学·土建化材与生医'
  | '医学（物化生核心）'
  | '理学（数理化生统计）'
  | '经济学（金融财税）'
  | '管理学（会计信管工商）'
  | '法学与政治社会'
  | '教育学与师范'
  | '农学与动物生命'
  | '文学外语与新闻传播';

export type MajorHistoryVerdict =
  | '两年稳录该专业'
  | '单年/压线可录该专业'
  | '过组线·该热门专业易被调剂'
  | '两年均未达线';

export interface MajorHistoricalMatch {
  major: MajorItem;
  discipline: DisciplineBucket;
  rank2026: number | null;
  score2026: number | null;
  rank2025: number | null;
  score2025: number | null;
  admitted2026: boolean | null;
  admitted2025: boolean | null;
  rankMargin2026: number | null;
  rankMargin2025: number | null;
  verdict: MajorHistoryVerdict;
  isBlacklisted: boolean;
  isPreferred: boolean;
  hasMedicalConflict: boolean;
  hasSingleSubjectConflict: boolean;
}

export interface CrossSchoolMajorOption {
  groupId: string;
  universityName: string;
  universityTiers: string[];
  city: string;
  batchType: BatchType;
  groupCode: string;
  subjectReq: SubjectRequirement;
  postgradRate: number;
  majorMatch: MajorHistoricalMatch;
  evaluation: GroupEvaluation;
}

export interface MajorCrossSchoolSummary {
  normalizedMajorName: string;
  discipline: DisciplineBucket;
  totalSchools: number;
  bothYearsSafeSchools: number;
  admissibleSchools: number;
  options: CrossSchoolMajorOption[];
}

export type GroupHistoryVerdict =
  | '25+26两年历史稳录'
  | '25+26两年历史可录（含压线）'
  | '单年历史可录·可冲刺'
  | '历史线偏高（需超常发挥）';

export interface GroupHistoricalMatch {
  group: MajorGroup;
  evaluation: GroupEvaluation;
  groupMinRank2026: number | null;
  groupMinScore2026: number | null;
  admittedGroup2026: boolean;
  rankMargin2026: number | null;
  scoreMargin2026: number | null;
  groupMinRank2025: number | null;
  groupMinScore2025: number | null;
  admittedGroup2025: boolean;
  rankMargin2025: number | null;
  scoreMargin2025: number | null;
  verdict: GroupHistoryVerdict;
  majorMatches: MajorHistoricalMatch[];
  admissibleMajorsCount: number;
  safeNonBlacklistMajorsCount: number;
}

export interface ScoreLookupResult {
  mapping: DualYearScoreMapping;
  summary: {
    totalCheckedGroups: number;
    bothYearsSafeCount: number;
    bothYearsAdmitCount: number;
    singleYearRushCount: number;
    tooHighCount: number;
    totalAdmissibleMajors: number;
    totalSafeNonBlacklistMajors: number;
    coveredDisciplinesCount: number;
    uniqueMajorNamesCount: number;
  };
  disciplineStats: Array<{
    discipline: DisciplineBucket;
    totalMajors: number;
    admissibleMajors: number;
    bothYearsSafeMajors: number;
  }>;
  matches: GroupHistoricalMatch[];
  byMajorIndex: MajorCrossSchoolSummary[];
}

// ==================== 方案 B：2027 政策信源雷达 + Staging 审批回滚模型 ====================

export type PolicySourceKind =
  | 'province_policy'
  | 'rank_band_notice'
  | 'brochure_2027'
  | 'admission_plan_2027';

export type PolicyCheckStatus =
  | 'idle'
  | 'unchanged'
  | 'changed'
  | 'manual_required'
  | 'error';

export interface PolicyNoticeItem {
  title: string;
  url: string;
  publishedDate?: string;
  has2027?: boolean;
}

export interface PolicySourceConfig {
  id: string;
  name: string;
  province: ProvinceCode | 'ALL';
  kind: PolicySourceKind;
  url: string;
  expectedWindow: string;
  checkFrequency: 'weekly' | 'daily_peak';
  enabled: boolean;
  lastCheckedAt?: string;
  lastStatus: PolicyCheckStatus;
  lastHash?: string;
  lastHeadline?: string;
  lastError?: string;
  recentNotices?: PolicyNoticeItem[];
  targetGroupId?: string;
  targetUniversityName?: string;
}

export interface ProvinceRuleOverride {
  maxParallelGroups?: number;
  maxMajorsPerGroup?: number;
  filingRatioPct?: number;
  specialNotes?: string[];
  effectiveYear: number;
  updatedAt: string;
  sourceNote: string;
}

export type PendingUpdateKind =
  | 'province_rule'
  | 'brochure_text'
  | 'major_group_patch'
  | 'policy_notice';

export type PendingUpdateStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'rolled_back';

export interface PolicyDiffField {
  field: string;
  label: string;
  before: string;
  after: string;
  riskLevel: 'high' | 'medium' | 'low';
}

export interface PendingPolicyUpdate {
  id: string;
  sourceId: string;
  sourceName: string;
  province: ProvinceCode | 'ALL';
  kind: PendingUpdateKind;
  title: string;
  detectedAt: string;
  sourceUrl: string;
  summary: string;
  diffFields: PolicyDiffField[];
  /** 结构化变更载荷（审批通过后按类型写入正式库） */
  payload: {
    provinceRulePatch?: ProvinceRuleOverride & { province: ProvinceCode };
    brochurePatch?: {
      groupId: string;
      universityName: string;
      newBrochureText: string;
    };
    majorGroupPatch?: {
      groupId: string;
      currentPlanCount?: number;
      subjectReq?: SubjectRequirement;
      groupName?: string;
      addedMajors?: string[];
      removedMajors?: string[];
    };
    noticeText?: string;
  };
  status: PendingUpdateStatus;
  dedupeKey?: string;
  reviewedAt?: string;
  reviewNote?: string;
  /** 审批合入前留存的精确快照，用于一键回滚 */
  snapshotBefore?: {
    provinceRuleOverride?: ProvinceRuleOverride | null;
    brochureText?: string | null;
    majorGroup?: MajorGroup | null;
  };
}

export interface PolicyFeedSourceSnapshot {
  sourceId: string;
  name: string;
  province: ProvinceCode | 'ALL';
  kind: PolicySourceKind;
  url: string;
  expectedWindow?: string;
  checkedAt: string;
  status: PolicyCheckStatus;
  hash?: string;
  headline?: string;
  error?: string;
  matchedKeywords?: string[];
  detectedYear2027?: boolean;
  detectedRuleHints?: Partial<ProvinceRuleOverride>;
  recentNotices?: PolicyNoticeItem[];
}

export interface PolicyFeedCuratedProposal {
  proposalId: string;
  sourceId: string;
  sourceName: string;
  province: ProvinceCode | 'ALL';
  kind: PendingUpdateKind;
  title: string;
  detectedAt: string;
  sourceUrl: string;
  summary: string;
  payload: PendingPolicyUpdate['payload'];
}

export interface PolicyFeedSnapshot {
  schemaVersion: number;
  generatedAt: string;
  generator: string;
  cycleYear: number;
  summaryNote: string;
  sources: PolicyFeedSourceSnapshot[];
  curatedProposals: PolicyFeedCuratedProposal[];
}

export interface PolicySyncSummary {
  mode: 'cloud-feed' | 'local-live' | 'imported-json';
  feedGeneratedAt?: string;
  feedGenerator?: string;
  feedUrlUsed?: string;
  checkedCount: number;
  reachableCount: number;
  changedCount: number;
  stagedNewCount: number;
  manualRequiredCount: number;
  noticesDiscoveredCount: number;
  policySources: PolicySourceConfig[];
  pendingUpdates: PendingPolicyUpdate[];
}

export type SoftCheckKey =
  | 'campusLife'
  | 'transferReality'
  | 'streamingReality'
  | 'postgradAndCulture'
  | 'safetyAndReputation';

export type SoftDueDiligenceStatus = 'unchecked' | 'pass' | 'caution' | 'blocker';

export interface SoftDueDiligenceRecord {
  groupId: string;
  universityName: string;
  checks: Record<SoftCheckKey, SoftDueDiligenceStatus>;
  notes: string;
  updatedAt: string;
}

export interface WorkspaceState {
  version: number;
  dataNotice: string;
  rankBands: RankBandEntry[];
  majorGroups: MajorGroup[];
  candidates: CandidateProfile[];
  plans: PortfolioPlan[];
  brochureReports: Record<string, BrochureAuditReport>;
  softDiligence?: Record<string, SoftDueDiligenceRecord>;
  completedMilestones: string[];
  provinceRulesOverrides: Partial<Record<ProvinceCode, ProvinceRuleOverride>>;
  policySources: PolicySourceConfig[];
  pendingUpdates: PendingPolicyUpdate[];
  lastPolicyFeedSyncedAt?: string;
  lastPolicyFeedGenerator?: string;
  llmSettings: LlmSettings;
}
