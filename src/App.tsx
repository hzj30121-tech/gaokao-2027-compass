import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  ArrowRightLeft,
  Building2,
  Target,
  Compass,
  Layers,
  GitCompareArrows,
  FileSearch,
  Database,
  Radar,
  Loader2,
} from 'lucide-react';
import { lintPortfolio } from '@shared/portfolioLinter';
import { runPortfolioMonteCarlo } from '@shared/monteCarlo';
import { evaluateMajorGroup } from '@shared/purityAndFilter';
import { filterTimeline } from '@shared/timeline2027';
import type {
  CandidateProfile,
  EliteStrategyPreset,
  GroupEvaluation,
  MajorGroup,
  PortfolioSlot,
  ProvinceCode,
} from '@shared/types';
import { api, type BootstrapPayload } from './api';
import { CandidateHeader } from './components/CandidateHeader';
import { ScoreLookupTab } from './components/ScoreLookupTab';
import { UniversityLookupTab } from './components/UniversityLookupTab';
import { TimelineRoadmapTab } from './components/TimelineRoadmapTab';
import { EliteStrategyTab } from './components/EliteStrategyTab';
import { FilterExploreTab } from './components/FilterExploreTab';
import { PortfolioSandboxTab } from './components/PortfolioSandboxTab';
import { GroupDiffAuditTab } from './components/GroupDiffAuditTab';
import { BrochureAgentTab } from './components/BrochureAgentTab';
import { PolicyRadarTab } from './components/PolicyRadarTab';
import { DataImportCompareTab } from './components/DataImportCompareTab';

type TabKey =
  | 'lookup'
  | 'university'
  | 'timeline'
  | 'strategy'
  | 'sandbox'
  | 'explore'
  | 'diff'
  | 'brochure'
  | 'policy'
  | 'data';

export function App() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [batchAuditing, setBatchAuditing] = useState(false);

  const [activeTab, setActiveTab] = useState<TabKey>('lookup');
  const [activeCandidateId, setActiveCandidateId] = useState<string>('');
  const [activePlanId, setActivePlanId] = useState<string>('');
  const [highlightDiffGroupId, setHighlightDiffGroupId] = useState<string | null>(null);
  const [brochureTargetGroup, setBrochureTargetGroup] = useState<MajorGroup | null>(null);

  const loadBootstrap = useCallback(async () => {
    try {
      const payload = await api.bootstrap();
      setData(payload);
      setActiveCandidateId((prev) =>
        payload.candidates.some((c) => c.id === prev)
          ? prev
          : payload.candidates[0]?.id ?? '',
      );
      setLoadError(null);
    } catch {
      setLoadError('无法连接到本地决策引擎服务（端口 3080），请确认已执行 npm run dev。');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const activeCandidate = useMemo(() => {
    if (!data) return undefined;
    return data.candidates.find((c) => c.id === activeCandidateId) ?? data.candidates[0];
  }, [data, activeCandidateId]);

  const candidatePlans = useMemo(() => {
    if (!data || !activeCandidate) return [];
    return data.plans.filter((p) => p.candidateId === activeCandidate.id);
  }, [data, activeCandidate]);

  useEffect(() => {
    if (candidatePlans.length > 0 && !candidatePlans.some((p) => p.id === activePlanId)) {
      setActivePlanId(candidatePlans[0].id);
    }
  }, [candidatePlans, activePlanId]);

  const activePlan = useMemo(
    () => candidatePlans.find((p) => p.id === activePlanId) ?? candidatePlans[0],
    [candidatePlans, activePlanId],
  );

  // 当前省份所有专业组的实时确定性评估
  const provinceGroups = useMemo(() => {
    if (!data || !activeCandidate) return [];
    return data.majorGroups.filter((g) => g.province === activeCandidate.province);
  }, [data, activeCandidate]);

  const evaluations = useMemo<GroupEvaluation[]>(() => {
    if (!activeCandidate) return [];
    return provinceGroups.map((g) => evaluateMajorGroup(g, activeCandidate));
  }, [provinceGroups, activeCandidate]);

  const evaluationMap = useMemo(
    () => new Map(evaluations.map((e) => [e.group.id, e])),
    [evaluations],
  );

  // 实时蒙特卡洛模拟 + Linter 排雷（含方案 C 章程尽调暗坑自动联动！）
  const simulation = useMemo(() => {
    if (!activeCandidate || !activePlan) return null;
    return runPortfolioMonteCarlo(activePlan.slots, evaluationMap, activeCandidate, 4000);
  }, [activeCandidate, activePlan, evaluationMap]);

  const lintIssues = useMemo(() => {
    if (!activeCandidate || !activePlan || !simulation || !data) return [];
    return lintPortfolio(
      activePlan.slots,
      evaluationMap,
      activeCandidate,
      simulation,
      data.brochureReports,
      data.provinceRules[activeCandidate.province],
    );
  }, [activeCandidate, activePlan, evaluationMap, simulation, data]);

  const selectedGroupIds = useMemo(() => {
    const map = new Map<string, number>();
    (activePlan?.slots ?? []).forEach((s) => map.set(s.groupId, s.order));
    return map;
  }, [activePlan]);

  const auditedBrochureCountInPlan = useMemo(() => {
    if (!activePlan || !data) return 0;
    return activePlan.slots.filter((s) => Boolean(data.brochureReports[s.groupId])).length;
  }, [activePlan, data]);

  const handleUpdateCandidate = async (patch: Partial<CandidateProfile>) => {
    if (!activeCandidate) return;
    const updated = await api.updateCandidate(activeCandidate.id, patch);
    setData((prev) =>
      prev
        ? {
            ...prev,
            candidates: prev.candidates.map((c) => (c.id === updated.id ? updated : c)),
          }
        : prev,
    );
  };

  const handleCreateCandidate = async (
    name: string,
    province: ProvinceCode,
    normalScore: number,
  ) => {
    const created = await api.createCandidate({ name, province, normalScore });
    await loadBootstrap();
    setActiveCandidateId(created.id);
  };

  const handleUpdateSlots = async (nextSlots: PortfolioSlot[]) => {
    if (!activePlan) return;
    setData((prev) =>
      prev
        ? {
            ...prev,
            plans: prev.plans.map((p) =>
              p.id === activePlan.id ? { ...p, slots: nextSlots } : p,
            ),
          }
        : prev,
    );
    await api.savePlan(activePlan.id, { slots: nextSlots });
  };

  const handleAddToPortfolio = async (ev: GroupEvaluation) => {
    if (!activePlan) return;
    const nextOrder = activePlan.slots.length + 1;
    const majorOrder = [...ev.group.majors]
      .sort((a, b) => {
        const aBlack = ev.blacklistedMajorsInGroup.includes(a.name) ? 1 : 0;
        const bBlack = ev.blacklistedMajorsInGroup.includes(b.name) ? 1 : 0;
        if (aBlack !== bBlack) return aBlack - bBlack;
        return b.employmentScore - a.employmentScore;
      })
      .slice(0, 6)
      .map((m) => m.majorCode);

    const nextSlots: PortfolioSlot[] = [
      ...activePlan.slots,
      {
        order: nextOrder,
        groupId: ev.group.id,
        majorOrder,
        obeyAdjustment: ev.poisonPillPct < 60,
      },
    ];
    await handleUpdateSlots(nextSlots);
  };

  const handleGenerateElitePreset = async (
    preset: EliteStrategyPreset,
    switchToSandbox = false,
  ) => {
    if (!activeCandidate) return;
    const created = await api.generateElitePlan(activeCandidate.id, preset, 12);
    setData((prev) => (prev ? { ...prev, plans: [...prev.plans, created] } : prev));
    setActivePlanId(created.id);
    if (switchToSandbox) {
      setActiveTab('sandbox');
    }
  };

  const handleDeletePlan = async (planId: string) => {
    await api.deletePlan(planId);
    setData((prev) =>
      prev ? { ...prev, plans: prev.plans.filter((p) => p.id !== planId) } : prev,
    );
  };

  const handleToggleMilestone = async (milestoneId: string) => {
    const res = await api.toggleMilestone(milestoneId);
    setData((prev) => (prev ? { ...prev, completedMilestones: res.completedMilestones } : prev));
  };

  const handleBatchAuditBrochures = async () => {
    if (!activePlan || activePlan.slots.length === 0) return;
    setBatchAuditing(true);
    try {
      const groupIds = activePlan.slots.map((s) => s.groupId);
      const res = await api.batchAuditBrochures(groupIds);
      setData((prev) =>
        prev ? { ...prev, brochureReports: res.brochureReports } : prev,
      );
    } finally {
      setBatchAuditing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
        正在加载 2027 高考志愿决策工作站...
      </div>
    );
  }

  if (loadError || !data || !activeCandidate) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md bg-white border border-rose-200 rounded-xl p-6 text-center space-y-2 shadow-xs">
          <h2 className="font-bold text-rose-700">服务连接异常</h2>
          <p className="text-xs text-slate-600">{loadError || '数据加载失败'}</p>
        </div>
      </div>
    );
  }

  const rule = data.provinceRules[activeCandidate.province];
  const lintErrCount = lintIssues.filter((i) => i.severity === 'error').length;
  const diffAlertCount = evaluations.filter((e) => e.diffReport.hasStructuralShift).length;
  const totalMilestones = filterTimeline(activeCandidate.province, '全部').length;
  const doneMilestones = data.completedMilestones.length;
  const pendingPolicyCount = (data.pendingUpdates ?? []).filter((u) => u.status === 'pending').length;

  const tabs: Array<{
    key: TabKey;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
    badgeTone?: string;
  }> = [
    {
      key: 'lookup',
      label: '25/26 分数查可录院校专业',
      icon: <ArrowRightLeft className="w-4 h-4" />,
      badge: '双年表',
      badgeTone: 'bg-emerald-100 text-emerald-700',
    },
    {
      key: 'university',
      label: '目标院校招生全景',
      icon: <Building2 className="w-4 h-4" />,
      badge: '按校查',
      badgeTone: 'bg-indigo-100 text-indigo-700',
    },
    {
      key: 'timeline',
      label: '1–6月作战时间轴',
      icon: <CalendarClock className="w-4 h-4" />,
      badge: `${doneMilestones}/${totalMilestones}`,
      badgeTone: 'bg-slate-100 text-slate-700',
    },
    {
      key: 'strategy',
      label: '3000–10000 优选策略',
      icon: <Target className="w-4 h-4" />,
      badge: '核心',
      badgeTone: 'bg-indigo-100 text-indigo-700',
    },
    {
      key: 'sandbox',
      label: '45×6 志愿组合沙盘',
      icon: <Layers className="w-4 h-4" />,
      badge: lintErrCount > 0 ? `${lintErrCount} 红灯` : `${activePlan?.slots.length ?? 0} 志愿`,
      badgeTone:
        lintErrCount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700',
    },
    {
      key: 'explore',
      label: '物化生筛选排雷池',
      icon: <Compass className="w-4 h-4" />,
      badge: evaluations.length,
      badgeTone: 'bg-slate-100 text-slate-700',
    },
    {
      key: 'diff',
      label: '专业组 Diff 审计',
      icon: <GitCompareArrows className="w-4 h-4" />,
      badge: diffAlertCount > 0 ? `${diffAlertCount} 异动` : undefined,
      badgeTone: 'bg-amber-100 text-amber-800',
    },
    {
      key: 'brochure',
      label: 'AI 章程尽调室',
      icon: <FileSearch className="w-4 h-4" />,
      badge: Object.keys(data.brochureReports).length || undefined,
      badgeTone: 'bg-indigo-100 text-indigo-700',
    },
    {
      key: 'policy',
      label: '2027政策雷达',
      icon: <Radar className="w-4 h-4" />,
      badge: pendingPolicyCount > 0 ? `${pendingPolicyCount} 待签核` : '方案B',
      badgeTone:
        pendingPolicyCount > 0
          ? 'bg-amber-100 text-amber-800'
          : 'bg-emerald-100 text-emerald-700',
    },
    {
      key: 'data',
      label: '方案对比与数据中心',
      icon: <Database className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <CandidateHeader
        candidates={data.candidates}
        activeCandidate={activeCandidate}
        rule={rule}
        dataNotice={data.dataNotice}
        onSelectCandidate={setActiveCandidateId}
        onUpdateCandidate={handleUpdateCandidate}
        onCreateCandidate={handleCreateCandidate}
      />

      {/* 导航标签页（磨砂玻璃悬浮导航条） */}
      <nav className="bg-white/90 backdrop-blur-md border-b border-slate-200/90 sticky top-0 z-20 shadow-2xs no-print">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex items-center gap-1 overflow-x-auto">
          {tabs.map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100/90'
                }`}
              >
                {t.icon}
                {t.label}
                {t.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : t.badgeTone
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* 主内容区域 */}
      <main className="max-w-7xl w-full mx-auto px-4 py-5 flex-1">
        {activeTab === 'lookup' && (
          <ScoreLookupTab
            candidate={activeCandidate}
            rule={rule}
            majorGroups={data.majorGroups}
            rankBands={data.rankBands}
            selectedGroupIds={selectedGroupIds}
            onAddToPortfolio={handleAddToPortfolio}
            onInspectBrochure={(ev) => {
              setBrochureTargetGroup(ev.group);
              setActiveTab('brochure');
            }}
          />
        )}

        {activeTab === 'university' && (
          <UniversityLookupTab
            candidate={activeCandidate}
            rule={rule}
            majorGroups={data.majorGroups}
            rankBands={data.rankBands}
            selectedGroupIds={selectedGroupIds}
            onAddToPortfolio={handleAddToPortfolio}
            onInspectBrochure={(ev) => {
              setBrochureTargetGroup(ev.group);
              setActiveTab('brochure');
            }}
            onInspectDiff={(groupId) => {
              setHighlightDiffGroupId(groupId);
              setActiveTab('diff');
            }}
            onDataChanged={loadBootstrap}
          />
        )}

        {activeTab === 'timeline' && (
          <TimelineRoadmapTab
            province={activeCandidate.province}
            rule={rule}
            completedMilestones={data.completedMilestones}
            onToggleMilestone={handleToggleMilestone}
            onJumpToTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'strategy' && (
          <EliteStrategyTab
            candidate={activeCandidate}
            rule={rule}
            evaluations={evaluations}
            onApplyEliteStrategy={(preset) => handleGenerateElitePreset(preset, true)}
            onUpdateCareerGoal={(careerGoal) => handleUpdateCandidate({ careerGoal })}
          />
        )}

        {activeTab === 'sandbox' && (
          <PortfolioSandboxTab
            rule={rule}
            plans={candidatePlans}
            activePlan={activePlan}
            evaluationMap={evaluationMap}
            simulation={simulation}
            lintIssues={lintIssues}
            auditedBrochureCount={auditedBrochureCountInPlan}
            batchAuditing={batchAuditing}
            onSelectPlan={setActivePlanId}
            onDeletePlan={handleDeletePlan}
            onUpdateSlots={handleUpdateSlots}
            onGenerateElitePreset={(preset) => handleGenerateElitePreset(preset, false)}
            onBatchAuditBrochures={handleBatchAuditBrochures}
          />
        )}

        {activeTab === 'explore' && (
          <FilterExploreTab
            evaluations={evaluations}
            careerGoal={activeCandidate.careerGoal}
            selectedGroupIds={selectedGroupIds}
            onAddToPortfolio={handleAddToPortfolio}
            onInspectBrochure={(ev) => {
              setBrochureTargetGroup(ev.group);
              setActiveTab('brochure');
            }}
            onInspectDiff={(groupId) => {
              setHighlightDiffGroupId(groupId);
              setActiveTab('diff');
            }}
          />
        )}

        {activeTab === 'diff' && (
          <GroupDiffAuditTab
            rule={rule}
            evaluations={evaluations}
            highlightGroupId={highlightDiffGroupId}
          />
        )}

        {activeTab === 'brochure' && (
          <BrochureAgentTab
            majorGroups={data.majorGroups}
            initialGroup={brochureTargetGroup}
            llmSettings={data.llmSettings}
            onLlmSettingsUpdated={(next) =>
              setData((prev) => (prev ? { ...prev, llmSettings: next } : prev))
            }
            onReportAudited={(cacheKey, report) =>
              setData((prev) =>
                prev
                  ? {
                      ...prev,
                      brochureReports: { ...prev.brochureReports, [cacheKey]: report },
                    }
                  : prev,
              )
            }
          />
        )}

        {activeTab === 'policy' && (
          <PolicyRadarTab
            province={activeCandidate.province}
            provinceRules={data.provinceRules}
            policySources={data.policySources ?? []}
            pendingUpdates={data.pendingUpdates ?? []}
            majorGroups={data.majorGroups}
            onDataChanged={loadBootstrap}
          />
        )}

        {activeTab === 'data' && (
          <DataImportCompareTab
            candidate={activeCandidate}
            plans={candidatePlans}
            evaluationMap={evaluationMap}
            brochureReports={data.brochureReports}
            onDataChanged={loadBootstrap}
          />
        )}
      </main>
      <footer className="no-print border-t border-slate-200/80 bg-white/70 mt-8">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            2027 高考志愿决策工作站 · 陕西 / 湖南 物化生（39所985 · 116所211 · 148双一流全覆盖）
          </span>
          <span>
            确定性位次/蒙特卡洛引擎 · 严禁AI参与分数线计算 · 所有章程条款强制原文逐字验真
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
