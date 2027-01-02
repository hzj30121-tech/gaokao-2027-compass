import {
  validateMajorDetailRows,
  validateMajorGroupRows,
  validateRankBandRows,
} from '@shared/dataValidator';
import { runPortfolioMonteCarlo } from '@shared/monteCarlo';
import {
  calibrateGroupsFromProvincialCutoffRows,
  type ProvincialCutoffCalibrationReport,
} from '@shared/officialCutoffCalibrator';
import {
  CLOUD_POLICY_FEED_RAW_URL,
  LOCAL_STATIC_POLICY_FEED_URL,
  parsePolicyFeedJson,
  reconcilePolicyFeedIntoState,
} from '@shared/policyFeed';
import { lintPortfolio } from '@shared/portfolioLinter';
import { resolveProvinceRules } from '@shared/provinceRules';
import { evaluateMajorGroup, generateRecommendedSlots } from '@shared/purityAndFilter';
import { generateEliteStrategySlots } from '@shared/rankBandStrategy';
import { rankToScore, scoreToRank } from '@shared/rankConverter';
import type {
  BatchType,
  BrochureAuditReport,
  CandidateProfile,
  EliteStrategyPreset,
  ImportValidationResult,
  LintIssue,
  LlmSettings,
  MajorGroup,
  MonteCarloResult,
  PendingPolicyUpdate,
  PolicyFeedSnapshot,
  PolicySourceConfig,
  PolicySyncSummary,
  PortfolioPlan,
  PortfolioSlot,
  ProvinceCode,
  RankBandEntry,
  SoftDueDiligenceRecord,
  SubjectRequirement,
  WorkspaceState,
} from '@shared/types';
import { runBrochureDueDiligence } from '../server/brochureDueDiligence';
import {
  MAJOR_DETAIL_CSV_TEMPLATE,
  MAJOR_GROUP_CSV_TEMPLATE,
  parseDelimitedTable,
  RANK_BAND_CSV_TEMPLATE,
} from '../server/csvImporter';
import {
  approvePendingUpdate,
  ensureDefaultPolicySources,
  rejectPendingUpdate,
  rollbackPendingUpdate,
  stageBrochureUpdate,
  stageMajorGroupPatch,
  stageProvinceRuleUpdate,
  stageSmartAnnouncement,
} from '../server/policyWatcher';
import { createInitialSeedState } from '../server/seedData';
import type { BootstrapPayload } from './api';

const STORAGE_KEY = 'gaokao-2027-compass-browser-state-v12';

class BrowserWorkspaceStore {
  private memState: WorkspaceState | null = null;

  private load(): WorkspaceState {
    if (this.memState) return this.memState;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as WorkspaceState;
          if (
            parsed &&
            parsed.version >= 12 &&
            Array.isArray(parsed.majorGroups) &&
            Array.isArray(parsed.candidates)
          ) {
            if (!Array.isArray(parsed.completedMilestones)) parsed.completedMilestones = [];
            if (!parsed.provinceRulesOverrides) parsed.provinceRulesOverrides = {};
            parsed.policySources = ensureDefaultPolicySources(parsed.policySources);
            if (!Array.isArray(parsed.pendingUpdates)) parsed.pendingUpdates = [];
            this.memState = parsed;
            return parsed;
          }
        }
      }
    } catch {
      // ignore corrupted localStorage and recreate clean seed
    }
    const seed = createInitialSeedState();
    this.save(seed);
    return seed;
  }

  private save(next: WorkspaceState): void {
    this.memState = next;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
    } catch {
      // 存储配额受限时仍维持内存态正常运行
    }
  }

  getState(): WorkspaceState {
    return this.load();
  }

  update(mutator: (draft: WorkspaceState) => void): WorkspaceState {
    const state = this.load();
    mutator(state);
    this.save(state);
    return state;
  }

  replaceAll(next: WorkspaceState): WorkspaceState {
    this.save(next);
    return next;
  }

  reset(): WorkspaceState {
    const seed = createInitialSeedState();
    this.save(seed);
    return seed;
  }
}

const browserStore = new BrowserWorkspaceStore();

export function getCsvTemplateContent(kind: 'rank-band' | 'major-detail' | 'major-group'): {
  filename: string;
  content: string;
} {
  if (kind === 'rank-band') {
    return { filename: 'rank-band-template.csv', content: RANK_BAND_CSV_TEMPLATE };
  }
  if (kind === 'major-detail') {
    return { filename: 'major-detail-25-26-template.csv', content: MAJOR_DETAIL_CSV_TEMPLATE };
  }
  return { filename: 'major-group-template.csv', content: MAJOR_GROUP_CSV_TEMPLATE };
}

export const browserLocalApi = {
  async bootstrap(): Promise<BootstrapPayload> {
    const state = browserStore.getState();
    return {
      dataNotice: state.dataNotice,
      provinceRules: resolveProvinceRules(state.provinceRulesOverrides),
      provinceRulesOverrides: state.provinceRulesOverrides ?? {},
      policySources: state.policySources ?? [],
      pendingUpdates: state.pendingUpdates ?? [],
      lastPolicyFeedSyncedAt: state.lastPolicyFeedSyncedAt,
      lastPolicyFeedGenerator: state.lastPolicyFeedGenerator,
      rankBands: state.rankBands,
      majorGroups: state.majorGroups,
      candidates: state.candidates,
      plans: state.plans,
      brochureReports: state.brochureReports,
      softDiligence: state.softDiligence ?? {},
      completedMilestones: state.completedMilestones ?? [],
      llmSettings: {
        ...state.llmSettings,
        apiKey: state.llmSettings.apiKey ? '••••••••' : '',
        hasApiKey: Boolean(state.llmSettings.apiKey),
      },
    };
  },

  async saveSoftDiligence(
    groupId: string,
    record: SoftDueDiligenceRecord,
  ): Promise<SoftDueDiligenceRecord> {
    const saved: SoftDueDiligenceRecord = {
      ...record,
      groupId,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    browserStore.update((draft) => {
      if (!draft.softDiligence) draft.softDiligence = {};
      draft.softDiligence[groupId] = saved;
    });
    return saved;
  },

  async updateCandidate(id: string, patch: Partial<CandidateProfile>): Promise<CandidateProfile> {
    const next = browserStore.update((draft) => {
      const idx = draft.candidates.findIndex((c) => c.id === id);
      if (idx === -1) return;
      const current = draft.candidates[idx];
      const merged: CandidateProfile = {
        ...current,
        ...patch,
        scenarios: patch.scenarios ? { ...current.scenarios, ...patch.scenarios } : current.scenarios,
        weights: patch.weights ? { ...current.weights, ...patch.weights } : current.weights,
      };
      (['optimistic', 'normal', 'conservative'] as const).forEach((key) => {
        if (patch.scenarios?.[key]?.score !== undefined && patch.scenarios?.[key]?.rank === undefined) {
          merged.scenarios[key].rank = scoreToRank(
            merged.scenarios[key].score,
            merged.province,
            draft.rankBands,
            2026,
          );
        }
      });
      draft.candidates[idx] = merged;
    });
    const updated = next.candidates.find((c) => c.id === id);
    if (!updated) throw { error: '未找到考生档案' };
    return updated;
  },

  async createCandidate(body: {
    name: string;
    province: ProvinceCode;
    normalScore: number;
  }): Promise<CandidateProfile> {
    const province: ProvinceCode = body.province === 'HN' ? 'HN' : 'SN';
    const normalScore = Number(body.normalScore || 600);
    const state = browserStore.getState();
    const newCand: CandidateProfile = {
      id: `cand-${province.toLowerCase()}-${Date.now()}`,
      name: (body.name || `${province === 'SN' ? '陕西' : '湖南'}新考生`).trim(),
      province,
      subjects: ['物理', '化学', '生物'],
      careerGoal: 'direct_employment',
      scenarios: {
        optimistic: {
          label: '超常发挥（26口径）',
          score: Math.min(720, normalScore + 14),
          rank: scoreToRank(Math.min(720, normalScore + 14), province, state.rankBands, 2026),
        },
        normal: {
          label: '正常发挥（26口径）',
          score: normalScore,
          rank: scoreToRank(normalScore, province, state.rankBands, 2026),
        },
        conservative: {
          label: '发挥失常（26口径）',
          score: Math.max(400, normalScore - 16),
          rank: scoreToRank(Math.max(400, normalScore - 16), province, state.rankBands, 2026),
        },
      },
      activeScenario: 'normal',
      medicalFlags: [],
      singleSubjectScores: { 英语: 120, 数学: 120, 语文: 110, 物理: 80 },
      maxTuition: 15000,
      weights: { prestige: 25, majorEmployment: 30, postgrad: 15, city: 10, purity: 20 },
      blacklistMajors: ['土木', '环境', '农学', '地质', '矿业'],
      preferredMajors: ['计算机', '电子信息', '电气', '自动化', '通信'],
      blacklistCities: [],
      preferredCities: province === 'SN' ? ['西安', '南京', '杭州'] : ['长沙', '武汉', '南京'],
      batchFilter: ['本科普通批', '本科提前批', '中外合作'],
    };

    browserStore.update((draft) => {
      draft.candidates.push(newCand);
      const provGroups = draft.majorGroups.filter((g) => g.province === province);
      const evals = provGroups.map((g) => evaluateMajorGroup(g, newCand));
      const presets: EliteStrategyPreset[] = [
        '均衡攻守流',
        '985保研名校流',
        '核心工科就业流',
        '医学体制稳健流',
      ];
      presets.forEach((preset, idx) => {
        draft.plans.push({
          id: `plan-${newCand.id}-${idx + 1}`,
          candidateId: newCand.id,
          name: `${preset}志愿表`,
          strategyPreset: preset,
          slots: generateEliteStrategySlots(evals, preset, newCand, 12),
          updatedAt: new Date().toISOString(),
        });
      });
    });

    return newCand;
  },

  async savePlan(id: string, patch: Partial<PortfolioPlan>): Promise<PortfolioPlan> {
    let saved: PortfolioPlan | undefined;
    browserStore.update((draft) => {
      const idx = draft.plans.findIndex((p) => p.id === id);
      if (idx === -1) return;
      const normalizedSlots: PortfolioSlot[] = (patch.slots ?? draft.plans[idx].slots).map(
        (s, i) => ({ ...s, order: i + 1 }),
      );
      saved = {
        ...draft.plans[idx],
        ...patch,
        slots: normalizedSlots,
        updatedAt: new Date().toISOString(),
      };
      draft.plans[idx] = saved;
    });
    if (!saved) throw { error: '未找到志愿方案' };
    return saved;
  },

  async deletePlan(id: string): Promise<{ ok: boolean; deletedId: string }> {
    const state = browserStore.getState();
    const target = state.plans.find((p) => p.id === id);
    if (!target) throw { error: '未找到志愿方案' };
    if (state.plans.filter((p) => p.candidateId === target.candidateId).length <= 1) {
      throw { error: '每位考生至少需保留 1 套志愿方案' };
    }
    browserStore.update((draft) => {
      draft.plans = draft.plans.filter((p) => p.id !== id);
    });
    return { ok: true, deletedId: id };
  },

  async generatePlan(
    candidateId: string,
    preset: '名校优先' | '专业优先' | '均衡策略',
  ): Promise<PortfolioPlan> {
    const state = browserStore.getState();
    const cand = state.candidates.find((c) => c.id === candidateId);
    if (!cand) throw { error: '考生不存在' };
    const evals = state.majorGroups
      .filter((g) => g.province === cand.province)
      .map((g) => evaluateMajorGroup(g, cand));
    const rec = generateRecommendedSlots(evals, preset, 12);
    const newPlan: PortfolioPlan = {
      id: `plan-${cand.id}-${Date.now()}`,
      candidateId: cand.id,
      name: `${preset}（${cand.scenarios[cand.activeScenario].label}）`,
      strategyPreset: preset,
      slots: rec.map((r, i) => ({
        order: i + 1,
        groupId: r.groupId,
        majorOrder: r.majorOrder,
        obeyAdjustment: r.obeyAdjustment,
      })),
      updatedAt: new Date().toISOString(),
    };
    browserStore.update((draft) => {
      draft.plans.push(newPlan);
    });
    return newPlan;
  },

  async generateElitePlan(
    candidateId: string,
    preset: EliteStrategyPreset,
    maxSlots = 15,
  ): Promise<PortfolioPlan> {
    const state = browserStore.getState();
    const cand = state.candidates.find((c) => c.id === candidateId);
    if (!cand) throw { error: '考生不存在' };
    const evals = state.majorGroups
      .filter((g) => g.province === cand.province)
      .map((g) => evaluateMajorGroup(g, cand));
    const slots = generateEliteStrategySlots(evals, preset, cand, maxSlots);
    const newPlan: PortfolioPlan = {
      id: `plan-elite-${cand.id}-${Date.now()}`,
      candidateId: cand.id,
      name: `${preset}（${cand.scenarios[cand.activeScenario].rank.toLocaleString()}名）`,
      strategyPreset: preset,
      slots,
      updatedAt: new Date().toISOString(),
    };
    browserStore.update((draft) => {
      draft.plans.push(newPlan);
    });
    return newPlan;
  },

  async toggleMilestone(milestoneId: string): Promise<{ completedMilestones: string[] }> {
    const next = browserStore.update((draft) => {
      const list = draft.completedMilestones ?? [];
      draft.completedMilestones = list.includes(milestoneId)
        ? list.filter((id) => id !== milestoneId)
        : [...list, milestoneId];
    });
    return { completedMilestones: next.completedMilestones };
  },

  async batchAuditBrochures(groupIds: string[]): Promise<{
    auditedCount: number;
    skippedCount: number;
    brochureReports: Record<string, BrochureAuditReport>;
  }> {
    const state = browserStore.getState();
    let auditedCount = 0;
    let skippedCount = 0;
    for (const gid of groupIds) {
      const group = state.majorGroups.find((g) => g.id === gid);
      if (!group || !group.brochureText || group.brochureText.trim().length < 10) {
        skippedCount++;
        continue;
      }
      const report = await runBrochureDueDiligence(
        group.universityName,
        group.brochureText,
        state.llmSettings,
        group.id,
      );
      browserStore.update((draft) => {
        draft.brochureReports[group.id] = report;
      });
      auditedCount++;
    }
    return {
      auditedCount,
      skippedCount,
      brochureReports: browserStore.getState().brochureReports,
    };
  },

  async simulate(
    candidateId: string,
    slots: PortfolioSlot[],
    iterations = 4000,
  ): Promise<{ simulation: MonteCarloResult; lintIssues: LintIssue[] }> {
    const state = browserStore.getState();
    const cand = state.candidates.find((c) => c.id === candidateId);
    if (!cand) throw { error: '考生不存在' };
    const provGroups = state.majorGroups.filter((g) => g.province === cand.province);
    const evalMap = new Map(provGroups.map((g) => [g.id, evaluateMajorGroup(g, cand)]));
    const simulation = runPortfolioMonteCarlo(
      slots,
      evalMap,
      cand,
      Math.min(10000, Math.max(500, iterations)),
    );
    const activeRule = resolveProvinceRules(state.provinceRulesOverrides)[cand.province];
    const lintIssues = lintPortfolio(
      slots,
      evalMap,
      cand,
      simulation,
      state.brochureReports,
      activeRule,
      state.softDiligence,
    );
    return { simulation, lintIssues };
  },

  async auditBrochure(body: {
    universityName: string;
    rawText: string;
    groupId?: string;
  }): Promise<BrochureAuditReport> {
    if (!body.rawText || body.rawText.trim().length < 10) {
      throw { error: '请粘贴至少 10 个字符的高校招生章程文本。' };
    }
    const state = browserStore.getState();
    const report = await runBrochureDueDiligence(
      (body.universityName || '目标高校').trim(),
      body.rawText,
      state.llmSettings,
      body.groupId,
    );
    const cacheKey = body.groupId || `custom-${report.universityName}`;
    browserStore.update((draft) => {
      draft.brochureReports[cacheKey] = report;
    });
    return report;
  },

  async updateLlmSettings(
    patch: Partial<LlmSettings>,
  ): Promise<LlmSettings & { hasApiKey?: boolean }> {
    const updated = browserStore.update((draft) => {
      draft.llmSettings = {
        enabled: patch.enabled ?? draft.llmSettings.enabled,
        baseUrl: patch.baseUrl ?? draft.llmSettings.baseUrl,
        model: patch.model ?? draft.llmSettings.model,
        apiKey:
          patch.apiKey && patch.apiKey !== '••••••••'
            ? patch.apiKey.trim()
            : draft.llmSettings.apiKey,
      };
    });
    return {
      enabled: updated.llmSettings.enabled,
      baseUrl: updated.llmSettings.baseUrl,
      model: updated.llmSettings.model,
      apiKey: updated.llmSettings.apiKey ? '••••••••' : '',
      hasApiKey: Boolean(updated.llmSettings.apiKey),
    };
  },

  async importRankBands(csvText: string): Promise<ImportValidationResult<RankBandEntry>> {
    const validation = validateRankBandRows(parseDelimitedTable(csvText || ''));
    if (!validation.valid) throw validation;
    browserStore.update((draft) => {
      const keys = new Set(validation.acceptedRows.map((r) => `${r.province}-${r.year}`));
      draft.rankBands = [
        ...draft.rankBands.filter((r) => !keys.has(`${r.province}-${r.year}`)),
        ...validation.acceptedRows,
      ];
    });
    return validation;
  },

  async importMajorGroups(
    csvText: string,
    mode: 'merge' | 'replace' = 'merge',
  ): Promise<ImportValidationResult<MajorGroup>> {
    const validation = validateMajorGroupRows(parseDelimitedTable(csvText || ''));
    if (!validation.valid) throw validation;
    browserStore.update((draft) => {
      if (mode === 'replace') {
        const provs = new Set(validation.acceptedRows.map((g) => g.province));
        draft.majorGroups = [
          ...draft.majorGroups.filter((g) => !provs.has(g.province)),
          ...validation.acceptedRows,
        ];
      } else {
        const incomingMap = new Map(validation.acceptedRows.map((g) => [g.id, g]));
        draft.majorGroups = draft.majorGroups.filter((g) => !incomingMap.has(g.id));
        draft.majorGroups.push(...validation.acceptedRows);
      }
      draft.dataNotice = `已在本机浏览器成功导入 ${validation.acceptedRows.length} 条自定义院校专业组数据（仅保存在您的浏览器中）。`;
    });
    return validation;
  },

  async importMajorDetails(
    csvText: string,
    mode: 'merge' | 'replace' = 'merge',
  ): Promise<ImportValidationResult<MajorGroup>> {
    const validation = validateMajorDetailRows(parseDelimitedTable(csvText || ''));
    if (!validation.valid) throw validation;
    browserStore.update((draft) => {
      if (mode === 'replace') {
        const provs = new Set(validation.acceptedRows.map((g) => g.province));
        draft.majorGroups = [
          ...draft.majorGroups.filter((g) => !provs.has(g.province)),
          ...validation.acceptedRows,
        ];
      } else {
        const incomingMap = new Map(validation.acceptedRows.map((g) => [g.id, g]));
        draft.majorGroups = draft.majorGroups.filter((g) => !incomingMap.has(g.id));
        draft.majorGroups.push(...validation.acceptedRows);
      }
      draft.dataNotice = `已在本机浏览器成功导入 ${validation.acceptedRows.length} 个院校专业组的逐专业 25/26 实录明细（共 ${validation.totalRows} 条）。`;
    });
    return validation;
  },

  async importOfficialCutoffs(
    csvText: string,
    province: ProvinceCode,
    year: 2025 | 2026 | 2027,
    sourceLabel?: string,
  ): Promise<ProvincialCutoffCalibrationReport> {
    const targetProvince: ProvinceCode = province === 'HN' ? 'HN' : 'SN';
    const targetYear: 2025 | 2026 | 2027 = year === 2025 || year === 2027 ? year : 2026;
    const rows = parseDelimitedTable(csvText || '');
    const state = browserStore.getState();
    const { updatedGroups, report } = calibrateGroupsFromProvincialCutoffRows(
      state.majorGroups,
      rows,
      state.rankBands,
      { province: targetProvince, year: targetYear, sourceLabel },
    );
    if (report.physicsRowsParsed === 0) {
      throw {
        error:
          '未识别到有效的物理类投档记录。请确认表格包含「院校名称」与「投档线/投档最低分/最低分」列（支持直拖省考试院原表 .xlsx/.csv）。',
        report,
      };
    }
    if (report.matchedGroupsCount === 0) {
      throw {
        error: `已解析 ${report.physicsRowsParsed} 条物理类记录，但未能匹配到工作站内${targetProvince === 'HN' ? '湖南' : '陕西'}院校专业组，请检查目标省份是否选对。`,
        report,
      };
    }
    browserStore.update((draft) => {
      draft.majorGroups = updatedGroups;
      draft.dataNotice = `已在本机浏览器使用${targetProvince === 'HN' ? '湖南' : '陕西'} ${targetYear} 官方投档线原表一键校准 ${report.matchedGroupsCount} 个院校专业组（新升级双年官方实录 ${report.upgradedToOfficialCount} 组）。`;
    });
    return report;
  },

  async quickAddMajorGroup(body: {
    province: ProvinceCode;
    batchType?: string;
    universityName: string;
    universityCode?: string;
    universityTiers?: string[];
    city?: string;
    postgradRate?: number;
    groupCode: string;
    groupName?: string;
    subjectReq: string;
    planCount2027: number;
    minScore2026?: number;
    minRank2026?: number;
    minScore2025?: number;
    minRank2025?: number;
    tuition?: number;
    majorsText: string;
  }): Promise<MajorGroup> {
    const province: ProvinceCode = body.province === 'HN' ? 'HN' : 'SN';
    const universityName = (body.universityName || '').trim();
    const groupCode = (body.groupCode || '').trim();
    const majorsList = (body.majorsText || '')
      .split(/[|;；、,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!universityName || !groupCode || majorsList.length === 0) {
      throw { error: '高校名称、专业组代号与至少 1 个专业名称不能为空' };
    }
    const state = browserStore.getState();
    const rank26 =
      body.minRank2026 && body.minRank2026 > 0
        ? Math.round(body.minRank2026)
        : body.minScore2026 && body.minScore2026 >= 350
          ? scoreToRank(body.minScore2026, province, state.rankBands, 2026)
          : null;
    const score26 =
      body.minScore2026 && body.minScore2026 >= 350
        ? body.minScore2026
        : rank26
          ? Math.round(rankToScore(rank26, province, state.rankBands, 2026))
          : null;
    if (!rank26 || !score26) {
      throw { error: '请至少填写 2026 最低投档分或 2026 最低位次之一' };
    }
    const rank25 =
      body.minRank2025 && body.minRank2025 > 0
        ? Math.round(body.minRank2025)
        : body.minScore2025 && body.minScore2025 >= 350
          ? scoreToRank(body.minScore2025, province, state.rankBands, 2025)
          : null;
    const score25 =
      body.minScore2025 && body.minScore2025 >= 350
        ? body.minScore2025
        : rank25
          ? Math.round(rankToScore(rank25, province, state.rankBands, 2025))
          : null;
    const totalPlan = Math.max(majorsList.length, Math.round(Number(body.planCount2027) || 20));
    const basePerMajor = Math.floor(totalPlan / majorsList.length);
    const remainder = totalPlan - basePerMajor * majorsList.length;
    const tuition = Number.isFinite(Number(body.tuition)) ? Number(body.tuition) : 5500;
    const uniCode = (body.universityCode || `${Date.now().toString().slice(-5)}`).trim();
    const subjectReq = (body.subjectReq || '物理+化学') as SubjectRequirement;
    const verifiedDate = new Date().toISOString().slice(0, 10);
    const history: MajorGroup['history'] = [
      {
        year: 2026,
        minScore: score26,
        minRank: rank26,
        planCount: totalPlan,
        majors: majorsList,
        subjectReq,
        provenance: 'official_exact',
        sourceNote: `用户单校快捷补录（${verifiedDate}）`,
      },
    ];
    if (rank25 && score25) {
      history.push({
        year: 2025,
        minScore: score25,
        minRank: rank25,
        planCount: totalPlan,
        majors: majorsList,
        subjectReq,
        provenance: 'official_exact',
        sourceNote: `用户单校快捷补录（${verifiedDate}）`,
      });
    }
    const newGroup: MajorGroup = {
      id: `${province}-${uniCode}-${groupCode}`,
      province,
      batchType: (body.batchType as BatchType) || '本科普通批',
      universityCode: uniCode,
      universityName,
      universityTiers:
        body.universityTiers && body.universityTiers.length > 0 ? body.universityTiers : ['用户补录院校'],
      city: (body.city || '待补充').trim(),
      provinceLocation: '',
      cityTier: '省会/二线',
      postgradRate: Number.isFinite(Number(body.postgradRate)) ? Number(body.postgradRate) : 12,
      disciplineGrade: 'B+',
      groupCode,
      groupName: (body.groupName || `${universityName}${groupCode}`).trim(),
      subjectReq,
      currentYear: 2027,
      currentPlanCount: totalPlan,
      majors: majorsList.map((name, idx) => ({
        majorCode: `${groupCode}-Q${idx + 1}`,
        name,
        category: '用户补录专业',
        planCount: basePerMajor + (idx < remainder ? 1 : 0),
        tuition,
        studyYears: /临床|口腔|建筑|城乡规划|动物医学/.test(name) ? 5 : 4,
        lastYearMinRank: rank26,
        lastYearMinScore: score26,
        history2026Rank: rank26,
        history2026Score: score26,
        history2025Rank: rank25 ?? undefined,
        history2025Score: score25 ?? undefined,
        employmentScore: 84,
        postgradFriendly: 82,
        tags: ['单校补录'],
      })),
      history,
      isDemoData: false,
      dataProvenance: 'official_exact',
      dataSourceNote: `用户单校快捷补录（${verifiedDate}）`,
      dataVerifiedAt: verifiedDate,
    };
    browserStore.update((draft) => {
      draft.majorGroups = draft.majorGroups.filter((g) => g.id !== newGroup.id);
      draft.majorGroups.push(newGroup);
    });
    return newGroup;
  },

  async addPolicySource(body: {
    name: string;
    province: ProvinceCode | 'ALL';
    kind: PolicySourceConfig['kind'];
    url: string;
    expectedWindow?: string;
    targetUniversityName?: string;
  }): Promise<PolicySourceConfig> {
    const name = (body.name || '').trim();
    const url = (body.url || '').trim();
    if (!name || !/^https?:\/\//i.test(url)) {
      throw { error: '信源名称与合法的 http(s) 官方网址不能为空' };
    }
    const created: PolicySourceConfig = {
      id: `src-custom-${Date.now()}`,
      name,
      province: body.province === 'SN' || body.province === 'HN' ? body.province : 'ALL',
      kind: body.kind ?? 'brochure_2027',
      url,
      expectedWindow: (body.expectedWindow || '2027 年 4–6 月官方发布窗口').trim(),
      checkFrequency: 'weekly',
      enabled: true,
      lastStatus: 'idle',
      targetUniversityName: body.targetUniversityName?.trim() || undefined,
    };
    browserStore.update((draft) => {
      draft.policySources.push(created);
    });
    return created;
  },

  async togglePolicySource(id: string): Promise<{ policySources: PolicySourceConfig[] }> {
    let found = false;
    const next = browserStore.update((draft) => {
      const src = draft.policySources.find((s) => s.id === id);
      if (src) {
        src.enabled = !src.enabled;
        found = true;
      }
    });
    if (!found) throw { error: '未找到信源' };
    return { policySources: next.policySources };
  },

  async syncPolicyFeed(sourceId?: string): Promise<PolicySyncSummary> {
    const bust = Date.now();
    const candidates = [
      { url: `${CLOUD_POLICY_FEED_RAW_URL}?t=${bust}`, label: 'GitHub 云端实时雷达' },
      { url: `${LOCAL_STATIC_POLICY_FEED_URL}?t=${bust}`, label: '站点内置最新快照' },
    ];

    const settled = await Promise.all(
      candidates.map(async (item) => {
        try {
          const res = await fetch(item.url, {
            cache: 'no-store',
            signal: AbortSignal.timeout(7000),
          });
          if (!res.ok) return null;
          const json = await res.json();
          const parsed = parsePolicyFeedJson(json);
          if (!parsed.ok) return null;
          return { feed: parsed.feed, url: item.label };
        } catch {
          return null;
        }
      }),
    );

    const validFeeds = settled.filter(
      (x): x is { feed: PolicyFeedSnapshot; url: string } => x !== null,
    );
    if (validFeeds.length === 0) {
      throw {
        error:
          '未能拉取到云端政策快照（请检查网络连接）。您也可点击各官网链接人工查看，或直接粘贴 2027 公告正文至右侧「⚡ 智能粘贴」一键解析送审。',
      };
    }

    // 多路并发取 generatedAt 最新的那份官方雷达快照
    validFeeds.sort(
      (a, b) => new Date(b.feed.generatedAt).getTime() - new Date(a.feed.generatedAt).getTime(),
    );
    const chosen = validFeeds[0];

    let summary: PolicySyncSummary | null = null;
    browserStore.update((draft) => {
      draft.policySources = ensureDefaultPolicySources(draft.policySources);
      summary = reconcilePolicyFeedIntoState(draft, chosen.feed, {
        sourceId,
        mode: 'cloud-feed',
        feedUrlUsed: chosen.url,
      });
    });

    return summary!;
  },

  async checkPolicySources(sourceId?: string): Promise<PolicySyncSummary> {
    // 线上静态版无缝走云端定时巡检 Feed（GitHub Actions 每日抓官网 -> 静态 JSON 免 CORS 一键同步）
    return browserLocalApi.syncPolicyFeed(sourceId);
  },

  async importPolicyFeedJson(rawJson: string): Promise<PolicySyncSummary> {
    let parsedRaw: unknown;
    try {
      parsedRaw = JSON.parse(rawJson || '');
    } catch {
      throw { error: '上传的政策包不是合法 JSON 格式' };
    }
    const checked = parsePolicyFeedJson(parsedRaw);
    if (!checked.ok) throw { error: checked.error };

    let summary: PolicySyncSummary | null = null;
    browserStore.update((draft) => {
      draft.policySources = ensureDefaultPolicySources(draft.policySources);
      summary = reconcilePolicyFeedIntoState(draft, checked.feed, {
        mode: 'imported-json',
        feedUrlUsed: '手动导入 JSON 政策包',
      });
    });
    return summary!;
  },

  async stageSmartAnnouncement(
    body: Parameters<typeof stageSmartAnnouncement>[1],
  ): Promise<PendingPolicyUpdate> {
    const res = stageSmartAnnouncement(browserStore.getState(), body);
    if (!res.ok) throw { error: res.error };
    browserStore.update((draft) => {
      draft.pendingUpdates.unshift(res.update);
    });
    return res.update;
  },

  async stageProvinceRule(body: Parameters<typeof stageProvinceRuleUpdate>[1]): Promise<PendingPolicyUpdate> {
    const res = stageProvinceRuleUpdate(browserStore.getState(), body);
    if (!res.ok) throw { error: res.error };
    browserStore.update((draft) => {
      draft.pendingUpdates.unshift(res.update);
    });
    return res.update;
  },

  async stageBrochureUpdate(body: Parameters<typeof stageBrochureUpdate>[1]): Promise<PendingPolicyUpdate> {
    const res = stageBrochureUpdate(browserStore.getState(), body);
    if (!res.ok) throw { error: res.error };
    browserStore.update((draft) => {
      draft.pendingUpdates.unshift(res.update);
    });
    return res.update;
  },

  async stageMajorGroupPatch(body: Parameters<typeof stageMajorGroupPatch>[1]): Promise<PendingPolicyUpdate> {
    const res = stageMajorGroupPatch(browserStore.getState(), body);
    if (!res.ok) throw { error: res.error };
    browserStore.update((draft) => {
      draft.pendingUpdates.unshift(res.update);
    });
    return res.update;
  },

  async approvePolicyUpdate(id: string, reviewNote?: string): Promise<PendingPolicyUpdate> {
    let outcome: ReturnType<typeof approvePendingUpdate> | null = null;
    browserStore.update((draft) => {
      outcome = approvePendingUpdate(draft, id, reviewNote);
    });
    const finalOutcome = outcome as ReturnType<typeof approvePendingUpdate> | null;
    if (!finalOutcome || !finalOutcome.ok) {
      throw { error: finalOutcome ? finalOutcome.error : '签核失败' };
    }
    return finalOutcome.update;
  },

  async rejectPolicyUpdate(id: string, reviewNote?: string): Promise<PendingPolicyUpdate> {
    let outcome: ReturnType<typeof rejectPendingUpdate> | null = null;
    browserStore.update((draft) => {
      outcome = rejectPendingUpdate(draft, id, reviewNote);
    });
    const finalOutcome = outcome as ReturnType<typeof rejectPendingUpdate> | null;
    if (!finalOutcome || !finalOutcome.ok) {
      throw { error: finalOutcome ? finalOutcome.error : '驳回失败' };
    }
    return finalOutcome.update;
  },

  async rollbackPolicyUpdate(id: string): Promise<PendingPolicyUpdate> {
    let outcome: ReturnType<typeof rollbackPendingUpdate> | null = null;
    browserStore.update((draft) => {
      outcome = rollbackPendingUpdate(draft, id);
    });
    const finalOutcome = outcome as ReturnType<typeof rollbackPendingUpdate> | null;
    if (!finalOutcome || !finalOutcome.ok) {
      throw { error: finalOutcome ? finalOutcome.error : '回滚失败' };
    }
    return finalOutcome.update;
  },

  async resetDemo(): Promise<{ ok: boolean }> {
    browserStore.reset();
    return { ok: true };
  },

  exportWorkspaceBackup(): string {
    const clone = structuredClone(browserStore.getState());
    // 导出个人备份时绝不导出任何明文 LLM API Key，保护隐私
    clone.llmSettings = { ...clone.llmSettings, apiKey: '' };
    return JSON.stringify(clone, null, 2);
  },

  importWorkspaceBackup(rawJson: string): { candidates: number; plans: number; majorGroups: number } {
    let parsed: WorkspaceState;
    try {
      parsed = JSON.parse(rawJson) as WorkspaceState;
    } catch {
      throw { error: '备份文件不是合法的 JSON 格式' };
    }
    if (
      !parsed ||
      !Array.isArray(parsed.candidates) ||
      !Array.isArray(parsed.plans) ||
      !Array.isArray(parsed.majorGroups) ||
      !Array.isArray(parsed.rankBands)
    ) {
      throw { error: '备份文件缺少必要的考生/志愿/专业组结构，已拒绝导入' };
    }
    parsed.version = Math.max(12, Number(parsed.version) || 12);
    if (!parsed.provinceRulesOverrides) parsed.provinceRulesOverrides = {};
    parsed.policySources = ensureDefaultPolicySources(parsed.policySources);
    if (!Array.isArray(parsed.pendingUpdates)) parsed.pendingUpdates = [];
    if (!Array.isArray(parsed.completedMilestones)) parsed.completedMilestones = [];
    browserStore.replaceAll(parsed);
    return {
      candidates: parsed.candidates.length,
      plans: parsed.plans.length,
      majorGroups: parsed.majorGroups.length,
    };
  },
};
