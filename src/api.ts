import type {
  BrochureAuditReport,
  CandidateProfile,
  EliteStrategyPreset,
  ImportValidationResult,
  LintIssue,
  LlmSettings,
  MajorGroup,
  MonteCarloResult,
  PendingPolicyUpdate,
  PolicySourceConfig,
  PolicySyncSummary,
  PortfolioPlan,
  PortfolioSlot,
  ProvinceCode,
  ProvinceRuleOverride,
  RankBandEntry,
  SoftDueDiligenceRecord,
  SubjectRequirement,
} from '@shared/types';
import type { ProvincialCutoffCalibrationReport } from '@shared/officialCutoffCalibrator';
import type { ProvinceRuleConfig } from '@shared/provinceRules';
import { buildChineseExcelTemplate } from '../server/csvImporter';
import { browserLocalApi, getCsvTemplateContent } from './localEngine';

export interface BootstrapPayload {
  dataNotice: string;
  provinceRules: Record<ProvinceCode, ProvinceRuleConfig>;
  provinceRulesOverrides: Partial<Record<ProvinceCode, ProvinceRuleOverride>>;
  policySources: PolicySourceConfig[];
  pendingUpdates: PendingPolicyUpdate[];
  lastPolicyFeedSyncedAt?: string;
  lastPolicyFeedGenerator?: string;
  rankBands: RankBandEntry[];
  majorGroups: MajorGroup[];
  candidates: CandidateProfile[];
  plans: PortfolioPlan[];
  brochureReports: Record<string, BrochureAuditReport>;
  softDiligence: Record<string, SoftDueDiligenceRecord>;
  completedMilestones: string[];
  llmSettings: LlmSettings & { hasApiKey?: boolean };
}

/**
 * 双模式运行开关：
 * - 静态部署分享版（VITE_STATIC_MODE=true）或后端不可达时，自动切至浏览器 localStorage 引擎（每人独立、100% 隐私隔离不串台）
 * - 本地开发（npm run dev）优先连接本机 Express 服务端（支持本地文件存储与服务端官网联网巡检）
 */
const FORCE_STATIC =
  typeof import.meta !== 'undefined' &&
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_STATIC_MODE === 'true';

let runtimeStaticMode = FORCE_STATIC;

export function isStaticShareMode(): boolean {
  return runtimeStaticMode;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`NON_JSON_RESPONSE_${res.status}`);
  }
  const data = await res.json();
  if (!res.ok) {
    throw data;
  }
  return data as T;
}

export const api = {
  bootstrap: async (): Promise<BootstrapPayload> => {
    if (runtimeStaticMode) {
      return browserLocalApi.bootstrap();
    }
    try {
      return await requestJson<BootstrapPayload>('/api/bootstrap');
    } catch {
      // 托管到纯静态空间（无 Node 后端）时自动无缝降级至浏览器本地引擎
      runtimeStaticMode = true;
      return browserLocalApi.bootstrap();
    }
  },

  updateCandidate: (id: string, patch: Partial<CandidateProfile>) =>
    runtimeStaticMode
      ? browserLocalApi.updateCandidate(id, patch)
      : requestJson<CandidateProfile>(`/api/candidates/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(patch),
        }),

  createCandidate: (body: { name: string; province: ProvinceCode; normalScore: number }) =>
    runtimeStaticMode
      ? browserLocalApi.createCandidate(body)
      : requestJson<CandidateProfile>('/api/candidates', {
          method: 'POST',
          body: JSON.stringify(body),
        }),

  savePlan: (id: string, patch: Partial<PortfolioPlan>) =>
    runtimeStaticMode
      ? browserLocalApi.savePlan(id, patch)
      : requestJson<PortfolioPlan>(`/api/plans/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(patch),
        }),

  deletePlan: (id: string) =>
    runtimeStaticMode
      ? browserLocalApi.deletePlan(id)
      : requestJson<{ ok: boolean; deletedId: string }>(`/api/plans/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        }),

  generatePlan: (candidateId: string, preset: '名校优先' | '专业优先' | '均衡策略') =>
    runtimeStaticMode
      ? browserLocalApi.generatePlan(candidateId, preset)
      : requestJson<PortfolioPlan>('/api/plans/generate', {
          method: 'POST',
          body: JSON.stringify({ candidateId, preset, maxSlots: 12 }),
        }),

  generateElitePlan: (candidateId: string, preset: EliteStrategyPreset, maxSlots = 15) =>
    runtimeStaticMode
      ? browserLocalApi.generateElitePlan(candidateId, preset, maxSlots)
      : requestJson<PortfolioPlan>('/api/plans/generate-elite', {
          method: 'POST',
          body: JSON.stringify({ candidateId, preset, maxSlots }),
        }),

  toggleMilestone: (milestoneId: string) =>
    runtimeStaticMode
      ? browserLocalApi.toggleMilestone(milestoneId)
      : requestJson<{ completedMilestones: string[] }>('/api/timeline/toggle', {
          method: 'PUT',
          body: JSON.stringify({ milestoneId }),
        }),

  batchAuditBrochures: (groupIds: string[]) =>
    runtimeStaticMode
      ? browserLocalApi.batchAuditBrochures(groupIds)
      : requestJson<{
          auditedCount: number;
          skippedCount: number;
          brochureReports: Record<string, BrochureAuditReport>;
        }>('/api/brochure/batch-audit', {
          method: 'POST',
          body: JSON.stringify({ groupIds }),
        }),

  simulate: (candidateId: string, slots: PortfolioSlot[], iterations = 4000) =>
    runtimeStaticMode
      ? browserLocalApi.simulate(candidateId, slots, iterations)
      : requestJson<{ simulation: MonteCarloResult; lintIssues: LintIssue[] }>('/api/simulate', {
          method: 'POST',
          body: JSON.stringify({ candidateId, slots, iterations }),
        }),

  auditBrochure: (body: { universityName: string; rawText: string; groupId?: string }) =>
    runtimeStaticMode
      ? browserLocalApi.auditBrochure(body)
      : requestJson<BrochureAuditReport>('/api/brochure/audit', {
          method: 'POST',
          body: JSON.stringify(body),
        }),

  updateLlmSettings: (patch: Partial<LlmSettings>) =>
    runtimeStaticMode
      ? browserLocalApi.updateLlmSettings(patch)
      : requestJson<LlmSettings & { hasApiKey?: boolean }>('/api/settings/llm', {
          method: 'PUT',
          body: JSON.stringify(patch),
        }),

  importRankBands: (csvText: string) =>
    runtimeStaticMode
      ? browserLocalApi.importRankBands(csvText)
      : requestJson<ImportValidationResult<RankBandEntry>>('/api/import/rank-bands', {
          method: 'POST',
          body: JSON.stringify({ csvText }),
        }),

  importMajorGroups: (csvText: string, mode: 'merge' | 'replace' = 'merge') =>
    runtimeStaticMode
      ? browserLocalApi.importMajorGroups(csvText, mode)
      : requestJson<ImportValidationResult<MajorGroup>>('/api/import/major-groups', {
          method: 'POST',
          body: JSON.stringify({ csvText, mode }),
        }),

  importMajorDetails: (csvText: string, mode: 'merge' | 'replace' = 'merge') =>
    runtimeStaticMode
      ? browserLocalApi.importMajorDetails(csvText, mode)
      : requestJson<ImportValidationResult<MajorGroup>>('/api/import/major-details', {
          method: 'POST',
          body: JSON.stringify({ csvText, mode }),
        }),

  importOfficialCutoffs: (
    csvText: string,
    province: ProvinceCode,
    year: 2025 | 2026 | 2027,
    sourceLabel?: string,
  ) =>
    runtimeStaticMode
      ? browserLocalApi.importOfficialCutoffs(csvText, province, year, sourceLabel)
      : requestJson<ProvincialCutoffCalibrationReport>('/api/import/official-cutoffs', {
          method: 'POST',
          body: JSON.stringify({ csvText, province, year, sourceLabel }),
        }),

  quickAddMajorGroup: (body: {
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
  }) =>
    runtimeStaticMode
      ? browserLocalApi.quickAddMajorGroup(body)
      : requestJson<MajorGroup>('/api/major-groups/quick-add', {
          method: 'POST',
          body: JSON.stringify(body),
        }),

  addPolicySource: (body: {
    name: string;
    province: ProvinceCode | 'ALL';
    kind: PolicySourceConfig['kind'];
    url: string;
    expectedWindow?: string;
    targetUniversityName?: string;
  }) =>
    runtimeStaticMode
      ? browserLocalApi.addPolicySource(body)
      : requestJson<PolicySourceConfig>('/api/policy/sources', {
          method: 'POST',
          body: JSON.stringify(body),
        }),

  togglePolicySource: (id: string) =>
    runtimeStaticMode
      ? browserLocalApi.togglePolicySource(id)
      : requestJson<{ policySources: PolicySourceConfig[] }>(
          `/api/policy/sources/${encodeURIComponent(id)}/toggle`,
          { method: 'PUT' },
        ),

  checkPolicySources: (sourceId?: string) =>
    runtimeStaticMode
      ? browserLocalApi.checkPolicySources(sourceId)
      : requestJson<PolicySyncSummary>('/api/policy/check', {
          method: 'POST',
          body: JSON.stringify(sourceId ? { sourceId } : {}),
        }),

  syncPolicyFeed: (sourceId?: string) =>
    runtimeStaticMode
      ? browserLocalApi.syncPolicyFeed(sourceId)
      : requestJson<PolicySyncSummary>('/api/policy/sync-feed', {
          method: 'POST',
          body: JSON.stringify(sourceId ? { sourceId } : {}),
        }),

  importPolicyFeedJson: (rawJson: string) =>
    runtimeStaticMode
      ? browserLocalApi.importPolicyFeedJson(rawJson)
      : requestJson<PolicySyncSummary>('/api/policy/import-feed', {
          method: 'POST',
          body: JSON.stringify({ rawJson }),
        }),

  stageSmartAnnouncement: (body: {
    rawText: string;
    defaultProvince: ProvinceCode;
    sourceUrl?: string;
    sourceNote?: string;
  }) =>
    runtimeStaticMode
      ? browserLocalApi.stageSmartAnnouncement(body)
      : requestJson<PendingPolicyUpdate>('/api/policy/stage/smart', {
          method: 'POST',
          body: JSON.stringify(body),
        }),

  stageProvinceRule: (body: {
    province: ProvinceCode;
    maxParallelGroups?: number;
    maxMajorsPerGroup?: number;
    filingRatioPct?: number;
    specialNotes?: string[];
    sourceNote: string;
    sourceUrl?: string;
  }) =>
    runtimeStaticMode
      ? browserLocalApi.stageProvinceRule(body)
      : requestJson<PendingPolicyUpdate>('/api/policy/stage/province-rule', {
          method: 'POST',
          body: JSON.stringify(body),
        }),

  stageBrochureUpdate: (body: {
    groupId: string;
    newBrochureText: string;
    sourceUrl?: string;
    sourceNote?: string;
  }) =>
    runtimeStaticMode
      ? browserLocalApi.stageBrochureUpdate(body)
      : requestJson<PendingPolicyUpdate>('/api/policy/stage/brochure', {
          method: 'POST',
          body: JSON.stringify(body),
        }),

  stageMajorGroupPatch: (body: {
    groupId: string;
    currentPlanCount?: number;
    subjectReq?: SubjectRequirement;
    groupName?: string;
    addedMajors?: string[];
    removedMajors?: string[];
    sourceUrl?: string;
    sourceNote?: string;
  }) =>
    runtimeStaticMode
      ? browserLocalApi.stageMajorGroupPatch(body)
      : requestJson<PendingPolicyUpdate>('/api/policy/stage/major-group', {
          method: 'POST',
          body: JSON.stringify(body),
        }),

  approvePolicyUpdate: (id: string, reviewNote?: string) =>
    runtimeStaticMode
      ? browserLocalApi.approvePolicyUpdate(id, reviewNote)
      : requestJson<PendingPolicyUpdate>(`/api/policy/updates/${encodeURIComponent(id)}/approve`, {
          method: 'POST',
          body: JSON.stringify({ reviewNote }),
        }),

  rejectPolicyUpdate: (id: string, reviewNote?: string) =>
    runtimeStaticMode
      ? browserLocalApi.rejectPolicyUpdate(id, reviewNote)
      : requestJson<PendingPolicyUpdate>(`/api/policy/updates/${encodeURIComponent(id)}/reject`, {
          method: 'POST',
          body: JSON.stringify({ reviewNote }),
        }),

  rollbackPolicyUpdate: (id: string) =>
    runtimeStaticMode
      ? browserLocalApi.rollbackPolicyUpdate(id)
      : requestJson<PendingPolicyUpdate>(`/api/policy/updates/${encodeURIComponent(id)}/rollback`, {
          method: 'POST',
        }),

  resetDemo: () =>
    runtimeStaticMode
      ? browserLocalApi.resetDemo()
      : requestJson<{ ok: boolean }>('/api/reset-demo', { method: 'POST' }),

  downloadCsvTemplate: (kind: 'rank-band' | 'major-detail' | 'major-group') => {
    const { filename, content } = getCsvTemplateContent(kind);
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },

  downloadXlsxTemplate: (kind: 'rank-band' | 'major-detail' | 'major-group') => {
    const { filename, bytes } = buildChineseExcelTemplate(kind);
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },

  saveSoftDiligence: (groupId: string, record: SoftDueDiligenceRecord) =>
    runtimeStaticMode
      ? browserLocalApi.saveSoftDiligence(groupId, record)
      : requestJson<SoftDueDiligenceRecord>(`/api/soft-diligence/${encodeURIComponent(groupId)}`, {
          method: 'PUT',
          body: JSON.stringify(record),
        }),

  exportPersonalBackupJson: async (): Promise<string> => {
    if (runtimeStaticMode) {
      return browserLocalApi.exportWorkspaceBackup();
    }
    const payload = await requestJson<BootstrapPayload>('/api/bootstrap');
    return JSON.stringify(
      {
        version: 11,
        dataNotice: payload.dataNotice,
        rankBands: payload.rankBands,
        majorGroups: payload.majorGroups,
        candidates: payload.candidates,
        plans: payload.plans,
        brochureReports: payload.brochureReports,
        softDiligence: payload.softDiligence ?? {},
        completedMilestones: payload.completedMilestones,
        provinceRulesOverrides: payload.provinceRulesOverrides,
        policySources: payload.policySources,
        pendingUpdates: payload.pendingUpdates,
        llmSettings: { ...payload.llmSettings, apiKey: '' },
      },
      null,
      2,
    );
  },

  importPersonalBackupJson: async (rawJson: string) => {
    return browserLocalApi.importWorkspaceBackup(rawJson);
  },
};
