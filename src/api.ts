import type {
  BrochureAuditReport,
  CandidateProfile,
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
  generatePlan: (candidateId: string, preset: '名校优先' | '专业优先' | '均衡策略') =>
    requestJson<PortfolioPlan>('/api/plans/generate', {
      method: 'POST',
      body: JSON.stringify({ candidateId, preset, maxSlots: 12 }),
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
  resetDemo: () => requestJson<{ ok: boolean }>('/api/reset-demo', { method: 'POST' }),
};
