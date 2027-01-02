import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import {
  validateMajorDetailRows,
  validateMajorGroupRows,
  validateRankBandRows,
} from '../shared/dataValidator';
import { calibrateGroupsFromProvincialCutoffRows } from '../shared/officialCutoffCalibrator';
import {
  CLOUD_POLICY_FEED_RAW_URL,
  parsePolicyFeedJson,
  reconcilePolicyFeedIntoState,
} from '../shared/policyFeed';
import { lintPortfolio } from '../shared/portfolioLinter';
import { runPortfolioMonteCarlo } from '../shared/monteCarlo';
import { resolveProvinceRules } from '../shared/provinceRules';
import { evaluateMajorGroup, generateRecommendedSlots } from '../shared/purityAndFilter';
import { generateEliteStrategySlots } from '../shared/rankBandStrategy';
import { rankToScore, scoreToRank } from '../shared/rankConverter';
import type {
  BatchType,
  CandidateProfile,
  EliteStrategyPreset,
  LlmSettings,
  MajorGroup,
  PolicyFeedSnapshot,
  PolicySyncSummary,
  PortfolioPlan,
  PortfolioSlot,
  ProvinceCode,
  SoftDueDiligenceRecord,
  SubjectRequirement,
} from '../shared/types';
import { runBrochureDueDiligence } from './brochureDueDiligence';
import {
  MAJOR_DETAIL_CSV_TEMPLATE,
  MAJOR_GROUP_CSV_TEMPLATE,
  parseDelimitedTable,
  RANK_BAND_CSV_TEMPLATE,
} from './csvImporter';
import {
  approvePendingUpdate,
  probePolicySourcesBatch,
  rejectPendingUpdate,
  rollbackPendingUpdate,
  stageBrochureUpdate,
  stageMajorGroupPatch,
  stageProvinceRuleUpdate,
  stageSmartAnnouncement,
} from './policyWatcher';
import { LocalWorkspaceStore } from './store';

const app = express();
const store = new LocalWorkspaceStore();
const PORT = Number(process.env.PORT || 3080);

app.use(cors());
app.use(express.json({ limit: '12mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'gaokao-2027-compass', time: new Date().toISOString() });
});

app.get('/api/bootstrap', (_req, res) => {
  const state = store.getState();
  res.json({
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
  });
});

app.put('/api/soft-diligence/:groupId', (req, res) => {
  const { groupId } = req.params;
  const record = req.body as SoftDueDiligenceRecord;
  if (!groupId || !record || !record.checks) {
    res.status(400).json({ error: '软排雷尽调数据格式不完整' });
    return;
  }
  const saved: SoftDueDiligenceRecord = {
    ...record,
    groupId,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  store.updateState((draft) => {
    if (!draft.softDiligence) draft.softDiligence = {};
    draft.softDiligence[groupId] = saved;
  });
  res.json(saved);
});

app.put('/api/timeline/toggle', (req, res) => {
  const { milestoneId } = req.body as { milestoneId: string };
  if (!milestoneId) {
    res.status(400).json({ error: 'milestoneId 不能为空' });
    return;
  }
  const next = store.updateState((draft) => {
    const list = draft.completedMilestones ?? [];
    if (list.includes(milestoneId)) {
      draft.completedMilestones = list.filter((id) => id !== milestoneId);
    } else {
      draft.completedMilestones = [...list, milestoneId];
    }
  });
  res.json({ completedMilestones: next.completedMilestones });
});

app.put('/api/candidates/:id', (req, res) => {
  const { id } = req.params;
  const patch = req.body as Partial<CandidateProfile>;
  const next = store.updateState((draft) => {
    const idx = draft.candidates.findIndex((c) => c.id === id);
    if (idx === -1) return;
    const current = draft.candidates[idx];
    const merged: CandidateProfile = {
      ...current,
      ...patch,
      scenarios: patch.scenarios ? { ...current.scenarios, ...patch.scenarios } : current.scenarios,
      weights: patch.weights ? { ...current.weights, ...patch.weights } : current.weights,
    };
    // 分数变化时自动根据 2026 最新一分一段表刷新对应位次（若未手动指定位次覆盖）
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
  if (!updated) {
    res.status(404).json({ error: '未找到考生档案' });
    return;
  }
  res.json(updated);
});

app.post('/api/candidates', (req, res) => {
  const body = req.body as { name: string; province: ProvinceCode; normalScore?: number };
  const province: ProvinceCode = body.province === 'HN' ? 'HN' : 'SN';
  const normalScore = Number(body.normalScore || 600);
  const state = store.getState();

  const newCand: CandidateProfile = {
    id: `cand-${province.toLowerCase()}-${Date.now()}`,
    name: (body.name || `${province === 'SN' ? '陕西' : '湖南'}新考生`).trim(),
    province,
    subjects: ['物理', '化学', '生物'],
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

  store.updateState((draft) => {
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

  res.status(201).json(newCand);
});

app.put('/api/plans/:id', (req, res) => {
  const { id } = req.params;
  const patch = req.body as Partial<PortfolioPlan>;
  let saved: PortfolioPlan | undefined;
  store.updateState((draft) => {
    const idx = draft.plans.findIndex((p) => p.id === id);
    if (idx === -1) return;
    const normalizedSlots: PortfolioSlot[] = (patch.slots ?? draft.plans[idx].slots).map(
      (s, i) => ({
        ...s,
        order: i + 1,
      }),
    );
    saved = {
      ...draft.plans[idx],
      ...patch,
      slots: normalizedSlots,
      updatedAt: new Date().toISOString(),
    };
    draft.plans[idx] = saved;
  });
  if (!saved) {
    res.status(404).json({ error: '未找到志愿方案' });
    return;
  }
  res.json(saved);
});

app.delete('/api/plans/:id', (req, res) => {
  const { id } = req.params;
  const state = store.getState();
  const target = state.plans.find((p) => p.id === id);
  if (!target) {
    res.status(404).json({ error: '未找到志愿方案' });
    return;
  }
  const sameCandCount = state.plans.filter((p) => p.candidateId === target.candidateId).length;
  if (sameCandCount <= 1) {
    res.status(400).json({ error: '每位考生至少需保留 1 套志愿方案' });
    return;
  }
  store.updateState((draft) => {
    draft.plans = draft.plans.filter((p) => p.id !== id);
  });
  res.json({ ok: true, deletedId: id });
});

app.post('/api/plans/generate', (req, res) => {
  const { candidateId, preset, maxSlots } = req.body as {
    candidateId: string;
    preset: '名校优先' | '专业优先' | '均衡策略';
    maxSlots?: number;
  };
  const state = store.getState();
  const cand = state.candidates.find((c) => c.id === candidateId);
  if (!cand) {
    res.status(404).json({ error: '考生不存在' });
    return;
  }
  const evals = state.majorGroups
    .filter((g) => g.province === cand.province)
    .map((g) => evaluateMajorGroup(g, cand));
  const rec = generateRecommendedSlots(evals, preset, maxSlots || 12);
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
  store.updateState((draft) => {
    draft.plans.push(newPlan);
  });
  res.status(201).json(newPlan);
});

app.post('/api/plans/generate-elite', (req, res) => {
  const { candidateId, preset, maxSlots } = req.body as {
    candidateId: string;
    preset: EliteStrategyPreset;
    maxSlots?: number;
  };
  const state = store.getState();
  const cand = state.candidates.find((c) => c.id === candidateId);
  if (!cand) {
    res.status(404).json({ error: '考生不存在' });
    return;
  }
  const evals = state.majorGroups
    .filter((g) => g.province === cand.province)
    .map((g) => evaluateMajorGroup(g, cand));
  const slots = generateEliteStrategySlots(evals, preset, cand, maxSlots || 15);
  const newPlan: PortfolioPlan = {
    id: `plan-elite-${cand.id}-${Date.now()}`,
    candidateId: cand.id,
    name: `${preset}（${cand.scenarios[cand.activeScenario].rank.toLocaleString()}名）`,
    strategyPreset: preset,
    slots,
    updatedAt: new Date().toISOString(),
  };
  store.updateState((draft) => {
    draft.plans.push(newPlan);
  });
  res.status(201).json(newPlan);
});

app.post('/api/simulate', (req, res) => {
  const { candidateId, slots, iterations } = req.body as {
    candidateId: string;
    slots: PortfolioSlot[];
    iterations?: number;
  };
  const state = store.getState();
  const cand = state.candidates.find((c) => c.id === candidateId);
  if (!cand) {
    res.status(404).json({ error: '考生不存在' });
    return;
  }
  const provGroups = state.majorGroups.filter((g) => g.province === cand.province);
  const evalMap = new Map(provGroups.map((g) => [g.id, evaluateMajorGroup(g, cand)]));
  const simulation = runPortfolioMonteCarlo(
    slots,
    evalMap,
    cand,
    Math.min(10000, Math.max(500, iterations || 4000)),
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
  res.json({ simulation, lintIssues });
});

app.post('/api/brochure/batch-audit', async (req, res) => {
  const { groupIds } = req.body as { groupIds: string[] };
  if (!Array.isArray(groupIds) || groupIds.length === 0) {
    res.status(400).json({ error: 'groupIds 不能为空' });
    return;
  }
  const state = store.getState();
  const auditedIds: string[] = [];
  const skippedIds: string[] = [];

  for (const gid of groupIds) {
    const group = state.majorGroups.find((g) => g.id === gid);
    if (!group || !group.brochureText || group.brochureText.trim().length < 10) {
      skippedIds.push(gid);
      continue;
    }
    const report = await runBrochureDueDiligence(
      group.universityName,
      group.brochureText,
      state.llmSettings,
      group.id,
    );
    store.updateState((draft) => {
      draft.brochureReports[group.id] = report;
    });
    auditedIds.push(group.id);
  }

  res.json({
    auditedCount: auditedIds.length,
    skippedCount: skippedIds.length,
    brochureReports: store.getState().brochureReports,
  });
});

app.post('/api/brochure/audit', async (req, res) => {
  const { universityName, rawText, groupId } = req.body as {
    universityName: string;
    rawText: string;
    groupId?: string;
  };
  if (!rawText || rawText.trim().length < 10) {
    res.status(400).json({ error: '请粘贴至少 10 个字符的高校招生章程文本。' });
    return;
  }
  const state = store.getState();
  const report = await runBrochureDueDiligence(
    (universityName || '目标高校').trim(),
    rawText,
    state.llmSettings,
    groupId,
  );
  const cacheKey = groupId || `custom-${report.universityName}`;
  store.updateState((draft) => {
    draft.brochureReports[cacheKey] = report;
  });
  res.json(report);
});

app.put('/api/settings/llm', (req, res) => {
  const body = req.body as Partial<LlmSettings>;
  const updated = store.updateState((draft) => {
    draft.llmSettings = {
      enabled: body.enabled ?? draft.llmSettings.enabled,
      baseUrl: body.baseUrl ?? draft.llmSettings.baseUrl,
      model: body.model ?? draft.llmSettings.model,
      apiKey:
        body.apiKey && body.apiKey !== '••••••••'
          ? body.apiKey.trim()
          : draft.llmSettings.apiKey,
    };
  });
  res.json({
    enabled: updated.llmSettings.enabled,
    baseUrl: updated.llmSettings.baseUrl,
    model: updated.llmSettings.model,
    hasApiKey: Boolean(updated.llmSettings.apiKey),
  });
});

app.get('/api/templates/:kind', (req, res) => {
  const { kind } = req.params;
  if (kind === 'rank-band') {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="rank-band-template.csv"');
    res.send(RANK_BAND_CSV_TEMPLATE);
    return;
  }
  if (kind === 'major-detail') {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="major-detail-25-26-template.csv"');
    res.send(MAJOR_DETAIL_CSV_TEMPLATE);
    return;
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="major-group-template.csv"');
  res.send(MAJOR_GROUP_CSV_TEMPLATE);
});

app.post('/api/import/rank-bands', (req, res) => {
  const { csvText, replaceProvince } = req.body as {
    csvText: string;
    replaceProvince?: ProvinceCode;
  };
  const parsed = parseDelimitedTable(csvText || '');
  const validation = validateRankBandRows(parsed);
  if (!validation.valid) {
    res.status(400).json(validation);
    return;
  }
  store.updateState((draft) => {
    const keysInImport = new Set(
      validation.acceptedRows.map((r) => `${r.province}-${r.year}`),
    );
    draft.rankBands = [
      ...draft.rankBands.filter((r) =>
        replaceProvince
          ? r.province !== replaceProvince
          : !keysInImport.has(`${r.province}-${r.year}`),
      ),
      ...validation.acceptedRows,
    ];
  });
  res.json(validation);
});

app.post('/api/import/major-groups', (req, res) => {
  const { csvText, mode } = req.body as { csvText: string; mode?: 'merge' | 'replace' };
  const parsed = parseDelimitedTable(csvText || '');
  const validation = validateMajorGroupRows(parsed);
  if (!validation.valid) {
    res.status(400).json(validation);
    return;
  }
  store.updateState((draft) => {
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
    draft.dataNotice = `已于 ${new Date().toLocaleDateString('zh-CN')} 成功导入 ${validation.acceptedRows.length} 条自定义院校专业组数据（已通过强 Schema 校验）。`;
  });
  res.json(validation);
});

app.post('/api/import/major-details', (req, res) => {
  const { csvText, mode } = req.body as { csvText: string; mode?: 'merge' | 'replace' };
  const parsed = parseDelimitedTable(csvText || '');
  const validation = validateMajorDetailRows(parsed);
  if (!validation.valid) {
    res.status(400).json(validation);
    return;
  }
  store.updateState((draft) => {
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
    draft.dataNotice = `已于 ${new Date().toLocaleDateString('zh-CN')} 成功导入 ${validation.acceptedRows.length} 个院校专业组的逐专业 25/26 历史实录明细（共 ${validation.totalRows} 条专业记录）。`;
  });
  res.json(validation);
});

app.post('/api/import/official-cutoffs', (req, res) => {
  const { csvText, province, year, sourceLabel } = req.body as {
    csvText: string;
    province?: ProvinceCode;
    year?: 2025 | 2026 | 2027;
    sourceLabel?: string;
  };
  const targetProvince: ProvinceCode = province === 'HN' ? 'HN' : 'SN';
  const targetYear: 2025 | 2026 | 2027 = year === 2025 || year === 2027 ? year : 2026;
  const rows = parseDelimitedTable(csvText || '');
  const state = store.getState();
  const { updatedGroups, report } = calibrateGroupsFromProvincialCutoffRows(
    state.majorGroups,
    rows,
    state.rankBands,
    { province: targetProvince, year: targetYear, sourceLabel },
  );
  if (report.physicsRowsParsed === 0) {
    res.status(400).json({
      error:
        '未识别到有效的物理类投档记录。请确认表格包含「院校名称」与「投档线/投档最低分/最低分」列（支持直拖省考试院原表 .xlsx/.csv）。',
      report,
    });
    return;
  }
  if (report.matchedGroupsCount === 0) {
    res.status(400).json({
      error: `已解析 ${report.physicsRowsParsed} 条物理类记录，但未能匹配到工作站内${targetProvince === 'HN' ? '湖南' : '陕西'}院校专业组，请检查目标省份是否选对。`,
      report,
    });
    return;
  }
  store.updateState((draft) => {
    draft.majorGroups = updatedGroups;
    draft.dataNotice = `已于 ${new Date().toLocaleDateString('zh-CN')} 使用${targetProvince === 'HN' ? '湖南' : '陕西'} ${targetYear} 官方投档线原表一键校准 ${report.matchedGroupsCount} 个院校专业组（其中新升级为双年官方实录 ${report.upgradedToOfficialCount} 组）。`;
  });
  res.json(report);
});

app.post('/api/major-groups/quick-add', (req, res) => {
  const body = req.body as {
    province: ProvinceCode;
    batchType?: BatchType;
    universityName: string;
    universityCode?: string;
    universityTiers?: string[];
    city?: string;
    postgradRate?: number;
    groupCode: string;
    groupName?: string;
    subjectReq: SubjectRequirement;
    planCount2027: number;
    minScore2026?: number;
    minRank2026?: number;
    minScore2025?: number;
    minRank2025?: number;
    tuition?: number;
    majorsText: string;
  };

  const province: ProvinceCode = body.province === 'HN' ? 'HN' : 'SN';
  const universityName = (body.universityName || '').trim();
  const groupCode = (body.groupCode || '').trim();
  const majorsList = (body.majorsText || '')
    .split(/[|;；、,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (!universityName || !groupCode || majorsList.length === 0) {
    res.status(400).json({ error: '高校名称、专业组代号与至少 1 个专业名称不能为空' });
    return;
  }

  const state = store.getState();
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
    res.status(400).json({ error: '请至少填写 2026 最低投档分或 2026 最低位次之一' });
    return;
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
  const groupId = `${province}-${uniCode}-${groupCode}`;

  const verifiedDate = new Date().toISOString().slice(0, 10);
  const history: MajorGroup['history'] = [
    {
      year: 2026,
      minScore: score26,
      minRank: rank26,
      planCount: totalPlan,
      majors: majorsList,
      subjectReq: body.subjectReq,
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
      subjectReq: body.subjectReq,
      provenance: 'official_exact',
      sourceNote: `用户单校快捷补录（${verifiedDate}）`,
    });
  }

  const newGroup: MajorGroup = {
    id: groupId,
    province,
    batchType: body.batchType || '本科普通批',
    universityCode: uniCode,
    universityName,
    universityTiers:
      body.universityTiers && body.universityTiers.length > 0
        ? body.universityTiers
        : ['用户补录院校'],
    city: (body.city || '待补充').trim(),
    provinceLocation: '',
    cityTier: '省会/二线',
    postgradRate: Number.isFinite(Number(body.postgradRate)) ? Number(body.postgradRate) : 12,
    disciplineGrade: 'B+',
    groupCode,
    groupName: (body.groupName || `${universityName}${groupCode}`).trim(),
    subjectReq: body.subjectReq,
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

  store.updateState((draft) => {
    draft.majorGroups = draft.majorGroups.filter((g) => g.id !== newGroup.id);
    draft.majorGroups.push(newGroup);
  });

  res.status(201).json(newGroup);
});

// ==================== 方案 B：2027 政策信源雷达 + Staging 审批回滚 API ====================

app.post('/api/policy/sources', (req, res) => {
  const body = req.body as {
    name?: string;
    province?: ProvinceCode | 'ALL';
    kind?: 'province_policy' | 'rank_band_notice' | 'brochure_2027' | 'admission_plan_2027';
    url?: string;
    expectedWindow?: string;
    targetUniversityName?: string;
  };
  const name = (body.name || '').trim();
  const url = (body.url || '').trim();
  if (!name || !/^https?:\/\//i.test(url)) {
    res.status(400).json({ error: '信源名称与合法的 http(s) 官方网址不能为空' });
    return;
  }
  const created = {
    id: `src-custom-${Date.now()}`,
    name,
    province: body.province === 'SN' || body.province === 'HN' ? body.province : ('ALL' as const),
    kind: body.kind ?? ('brochure_2027' as const),
    url,
    expectedWindow: (body.expectedWindow || '2027 年 4–6 月官方发布窗口').trim(),
    checkFrequency: 'weekly' as const,
    enabled: true,
    lastStatus: 'idle' as const,
    targetUniversityName: body.targetUniversityName?.trim() || undefined,
  };
  store.updateState((draft) => {
    draft.policySources.push(created);
  });
  res.status(201).json(created);
});

app.put('/api/policy/sources/:id/toggle', (req, res) => {
  const { id } = req.params;
  let found = false;
  const next = store.updateState((draft) => {
    const src = draft.policySources.find((s) => s.id === id);
    if (src) {
      src.enabled = !src.enabled;
      found = true;
    }
  });
  if (!found) {
    res.status(404).json({ error: '未找到信源' });
    return;
  }
  res.json({ policySources: next.policySources });
});

app.post('/api/policy/check', async (req, res) => {
  const { sourceId } = (req.body || {}) as { sourceId?: string };
  const state = store.getState();
  const targets = sourceId
    ? state.policySources.filter((s) => s.id === sourceId)
    : state.policySources.filter((s) => s.enabled);

  if (targets.length === 0) {
    res.status(400).json({ error: '没有可巡检的已启用官方信源' });
    return;
  }

  const batchResults = await probePolicySourcesBatch(targets, state, undefined, 4);

  let reachableCount = 0;
  let changedCount = 0;
  let stagedNewCount = 0;
  let manualRequiredCount = 0;
  let noticesDiscoveredCount = 0;

  store.updateState((draft) => {
    for (const { updatedSource, stagedUpdate } of batchResults) {
      if (updatedSource.lastStatus === 'unchanged' || updatedSource.lastStatus === 'changed') {
        reachableCount++;
      }
      if (updatedSource.lastStatus === 'changed') changedCount++;
      if (updatedSource.lastStatus === 'manual_required' || updatedSource.lastStatus === 'error') {
        manualRequiredCount++;
      }
      noticesDiscoveredCount += updatedSource.recentNotices?.length ?? 0;

      const idx = draft.policySources.findIndex((s) => s.id === updatedSource.id);
      if (idx !== -1) draft.policySources[idx] = updatedSource;
      if (stagedUpdate) {
        draft.pendingUpdates.unshift(stagedUpdate);
        stagedNewCount++;
      }
    }
    draft.lastPolicyFeedSyncedAt = new Date().toISOString();
    draft.lastPolicyFeedGenerator = 'local-express-live-radar';
  });

  const finalState = store.getState();
  const summary: PolicySyncSummary = {
    mode: 'local-live',
    feedGeneratedAt: finalState.lastPolicyFeedSyncedAt,
    feedGenerator: 'local-express-live-radar',
    checkedCount: targets.length,
    reachableCount,
    changedCount,
    stagedNewCount,
    manualRequiredCount,
    noticesDiscoveredCount,
    policySources: finalState.policySources,
    pendingUpdates: finalState.pendingUpdates,
  };
  res.json(summary);
});

app.post('/api/policy/sync-feed', async (req, res) => {
  const { sourceId } = (req.body || {}) as { sourceId?: string };
  let pickedFeed: PolicyFeedSnapshot | null = null;
  let feedUrlUsed = '';

  // 1) 优先尝试云端 GitHub Raw 实时最新快照（免缓存）
  try {
    const rawUrl = `${CLOUD_POLICY_FEED_RAW_URL}?t=${Date.now()}`;
    const r = await fetch(rawUrl, { signal: AbortSignal.timeout(8000) });
    if (r.ok) {
      const parsed = parsePolicyFeedJson(await r.json());
      if (parsed.ok) {
        pickedFeed = parsed.feed;
        feedUrlUsed = CLOUD_POLICY_FEED_RAW_URL;
      }
    }
  } catch {
    // 断网时无缝回退到本地 public/policy-feed.json
  }

  // 2) 比较本地仓库 public/policy-feed.json，择优取最新 generatedAt
  try {
    const localFeedPath = path.resolve(process.cwd(), 'public', 'policy-feed.json');
    if (fs.existsSync(localFeedPath)) {
      const parsed = parsePolicyFeedJson(JSON.parse(fs.readFileSync(localFeedPath, 'utf-8')));
      if (
        parsed.ok &&
        (!pickedFeed || new Date(parsed.feed.generatedAt).getTime() > new Date(pickedFeed.generatedAt).getTime())
      ) {
        pickedFeed = parsed.feed;
        feedUrlUsed = 'local:public/policy-feed.json';
      }
    }
  } catch {
    // ignore
  }

  if (!pickedFeed) {
    res.status(502).json({
      error: '未能获取到云端或本地 policy-feed.json 快照，请先运行 npm run policy:sync 或检查网络连接。',
    });
    return;
  }

  let summary: PolicySyncSummary | null = null;
  store.updateState((draft) => {
    summary = reconcilePolicyFeedIntoState(draft, pickedFeed!, {
      sourceId,
      mode: 'cloud-feed',
      feedUrlUsed,
    });
  });
  res.json(summary);
});

app.post('/api/policy/import-feed', (req, res) => {
  const { rawJson } = (req.body || {}) as { rawJson?: string };
  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(rawJson || '');
  } catch {
    res.status(400).json({ error: '上传的文件不是合法 JSON 格式' });
    return;
  }
  const checked = parsePolicyFeedJson(parsedRaw);
  if (!checked.ok) {
    res.status(400).json({ error: checked.error });
    return;
  }
  let summary: PolicySyncSummary | null = null;
  store.updateState((draft) => {
    summary = reconcilePolicyFeedIntoState(draft, checked.feed, {
      mode: 'imported-json',
      feedUrlUsed: 'imported-json',
    });
  });
  res.json(summary);
});

app.post('/api/policy/stage/smart', (req, res) => {
  const result = stageSmartAnnouncement(store.getState(), req.body);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  store.updateState((draft) => {
    draft.pendingUpdates.unshift(result.update);
  });
  res.status(201).json(result.update);
});

app.post('/api/policy/stage/province-rule', (req, res) => {
  const result = stageProvinceRuleUpdate(store.getState(), req.body);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  store.updateState((draft) => {
    draft.pendingUpdates.unshift(result.update);
  });
  res.status(201).json(result.update);
});

app.post('/api/policy/stage/brochure', (req, res) => {
  const result = stageBrochureUpdate(store.getState(), req.body);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  store.updateState((draft) => {
    draft.pendingUpdates.unshift(result.update);
  });
  res.status(201).json(result.update);
});

app.post('/api/policy/stage/major-group', (req, res) => {
  const result = stageMajorGroupPatch(store.getState(), req.body);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  store.updateState((draft) => {
    draft.pendingUpdates.unshift(result.update);
  });
  res.status(201).json(result.update);
});

app.post('/api/policy/updates/:id/approve', (req, res) => {
  const { id } = req.params;
  const { reviewNote } = (req.body || {}) as { reviewNote?: string };
  let outcome: ReturnType<typeof approvePendingUpdate> | null = null;
  store.updateState((draft) => {
    outcome = approvePendingUpdate(draft, id, reviewNote);
  });
  const finalOutcome = outcome as ReturnType<typeof approvePendingUpdate> | null;
  if (!finalOutcome || !finalOutcome.ok) {
    res.status(400).json({ error: finalOutcome ? finalOutcome.error : '未知错误' });
    return;
  }
  res.json(finalOutcome.update);
});

app.post('/api/policy/updates/:id/reject', (req, res) => {
  const { id } = req.params;
  const { reviewNote } = (req.body || {}) as { reviewNote?: string };
  let outcome: ReturnType<typeof rejectPendingUpdate> | null = null;
  store.updateState((draft) => {
    outcome = rejectPendingUpdate(draft, id, reviewNote);
  });
  const finalOutcome = outcome as ReturnType<typeof rejectPendingUpdate> | null;
  if (!finalOutcome || !finalOutcome.ok) {
    res.status(400).json({ error: finalOutcome ? finalOutcome.error : '未知错误' });
    return;
  }
  res.json(finalOutcome.update);
});

app.post('/api/policy/updates/:id/rollback', (req, res) => {
  const { id } = req.params;
  let outcome: ReturnType<typeof rollbackPendingUpdate> | null = null;
  store.updateState((draft) => {
    outcome = rollbackPendingUpdate(draft, id);
  });
  const finalOutcome = outcome as ReturnType<typeof rollbackPendingUpdate> | null;
  if (!finalOutcome || !finalOutcome.ok) {
    res.status(400).json({ error: finalOutcome ? finalOutcome.error : '未知错误' });
    return;
  }
  res.json(finalOutcome.update);
});

app.post('/api/reset-demo', (_req, res) => {
  const state = store.resetToSeed();
  res.json({ ok: true, candidates: state.candidates.length, majorGroups: state.majorGroups.length });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`[gaokao-2027-compass] API server running at http://127.0.0.1:${PORT}`);
});
