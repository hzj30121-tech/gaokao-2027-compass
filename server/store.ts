import fs from 'node:fs';
import path from 'node:path';
import type {
  BrochureAuditReport,
  CandidateProfile,
  LlmSettings,
  MajorGroup,
  PendingPolicyUpdate,
  PolicySourceConfig,
  PortfolioPlan,
  ProvinceCode,
  ProvinceRuleOverride,
  RankBandEntry,
} from '../shared/types';
import { buildDefaultPolicySources } from './policyWatcher';
import { createInitialSeedState } from './seedData';

export interface WorkspaceState {
  version: number;
  dataNotice: string;
  rankBands: RankBandEntry[];
  majorGroups: MajorGroup[];
  candidates: CandidateProfile[];
  plans: PortfolioPlan[];
  brochureReports: Record<string, BrochureAuditReport>;
  completedMilestones: string[];
  provinceRulesOverrides: Partial<Record<ProvinceCode, ProvinceRuleOverride>>;
  policySources: PolicySourceConfig[];
  pendingUpdates: PendingPolicyUpdate[];
  llmSettings: LlmSettings;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'user-state.json');

export class LocalWorkspaceStore {
  private state: WorkspaceState;

  constructor() {
    this.state = this.loadFromDisk();
  }

  private loadFromDisk(): WorkspaceState {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const raw = fs.readFileSync(STATE_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as WorkspaceState;
        if (
          parsed &&
          parsed.version >= 10 &&
          Array.isArray(parsed.majorGroups) &&
          Array.isArray(parsed.candidates)
        ) {
          if (!Array.isArray(parsed.completedMilestones)) {
            parsed.completedMilestones = [];
          }
          if (!parsed.provinceRulesOverrides || typeof parsed.provinceRulesOverrides !== 'object') {
            parsed.provinceRulesOverrides = {};
          }
          if (!Array.isArray(parsed.policySources) || parsed.policySources.length === 0) {
            parsed.policySources = buildDefaultPolicySources();
          }
          if (!Array.isArray(parsed.pendingUpdates)) {
            parsed.pendingUpdates = [];
          }
          parsed.version = Math.max(parsed.version, 9);
          return parsed;
        }
      }
    } catch {
      // 损坏或旧版本时自动重建最新种子数据
    }
    const seed = createInitialSeedState();
    this.saveToDisk(seed);
    return seed;
  }

  private saveToDisk(next: WorkspaceState): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(next, null, 2), 'utf-8');
  }

  getState(): WorkspaceState {
    return this.state;
  }

  updateState(mutator: (draft: WorkspaceState) => void): WorkspaceState {
    mutator(this.state);
    this.saveToDisk(this.state);
    return this.state;
  }

  resetToSeed(): WorkspaceState {
    this.state = createInitialSeedState();
    this.saveToDisk(this.state);
    return this.state;
  }
}
