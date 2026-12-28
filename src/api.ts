import type {
  BrochureAuditReport,
  CandidateProfile,
  EliteStrategyPreset,
  ImportValidationResult,
  LintIssue,
  LlmSettings,
  MajorGroup,
  MonteCarloResult,
  PortfolioPlan,
  PortfolioSlot,
  ProvinceCode,
  RankBandEntry,
} from '@shared/types';
import type { ProvinceRuleConfig } from '@shared/provinceRules';

export interface BootstrapPayload {
  dataNotice: string;
  provinceRules: Record<ProvinceCode, ProvinceRuleConfig>;
  rankBands: RankBandEntry[];
  majorGroups: MajorGroup[];
  candidates: CandidateProfile[];
  plans: PortfolioPlan[];
  brochureReports: Record<string, BrochureAuditReport>;
  completedMilestones: string[];
  llmSettings: LlmSettings & { hasApiKey?: boolean };
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const data = await res.json();
  if (!res.ok) {
    throw data;
  }
  return data as T;
}

export const api = {
  bootstrap: () => requestJson<BootstrapPayload>('/api/bootstrap'),
  updateCandidate: (id: string, patch: Partial<CandidateProfile>) =>
    requestJson<CandidateProfile>(`/api/candidates/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  createCandidate: (body: { name: string; province: ProvinceCode; normalScore: number }) =>
    requestJson<CandidateProfile>('/api/candidates', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  savePlan: (id: string, patch: Partial<PortfolioPlan>) =>
    requestJson<PortfolioPlan>(`/api/plans/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  deletePlan: (id: string) =>
    requestJson<{ ok: boolean; deletedId: string }>(`/api/plans/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  generatePlan: (candidateId: string, preset: '名校优先' | '专业优先' | '均衡策略') =>
    requestJson<PortfolioPlan>('/api/plans/generate', {
      method: 'POST',
      body: JSON.stringify({ candidateId, preset, maxSlots: 12 }),
    }),
  generateElitePlan: (candidateId: string, preset: EliteStrategyPreset, maxSlots = 15) =>
    requestJson<PortfolioPlan>('/api/plans/generate-elite', {
      method: 'POST',
      body: JSON.stringify({ candidateId, preset, maxSlots }),
    }),
  toggleMilestone: (milestoneId: string) =>
    requestJson<{ completedMilestones: string[] }>('/api/timeline/toggle', {
      method: 'PUT',
      body: JSON.stringify({ milestoneId }),
    }),
  batchAuditBrochures: (groupIds: string[]) =>
    requestJson<{
      auditedCount: number;
      skippedCount: number;
      brochureReports: Record<string, BrochureAuditReport>;
    }>('/api/brochure/batch-audit', {
      method: 'POST',
      body: JSON.stringify({ groupIds }),
    }),
  simulate: (candidateId: string, slots: PortfolioSlot[], iterations = 4000) =>
    requestJson<{ simulation: MonteCarloResult; lintIssues: LintIssue[] }>('/api/simulate', {
      method: 'POST',
      body: JSON.stringify({ candidateId, slots, iterations }),
    }),
  auditBrochure: (body: { universityName: string; rawText: string; groupId?: string }) =>
    requestJson<BrochureAuditReport>('/api/brochure/audit', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateLlmSettings: (patch: Partial<LlmSettings>) =>
    requestJson<LlmSettings & { hasApiKey?: boolean }>('/api/settings/llm', {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  importRankBands: (csvText: string) =>
    requestJson<ImportValidationResult<RankBandEntry>>('/api/import/rank-bands', {
      method: 'POST',
      body: JSON.stringify({ csvText }),
    }),
  importMajorGroups: (csvText: string, mode: 'merge' | 'replace' = 'merge') =>
    requestJson<ImportValidationResult<MajorGroup>>('/api/import/major-groups', {
      method: 'POST',
      body: JSON.stringify({ csvText, mode }),
    }),
  importMajorDetails: (csvText: string, mode: 'merge' | 'replace' = 'merge') =>
    requestJson<ImportValidationResult<MajorGroup>>('/api/import/major-details', {
      method: 'POST',
      body: JSON.stringify({ csvText, mode }),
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
    requestJson<MajorGroup>('/api/major-groups/quick-add', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  resetDemo: () => requestJson<{ ok: boolean }>('/api/reset-demo', { method: 'POST' }),
};
