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
  SoftDueDiligenceRecord,
} from '@shared/types';
import { api, isStaticShareMode, type BootstrapPayload } from './api';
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
import { WorkspaceNavDock, type NavTabItem } from './components/WorkspaceNavDock';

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
  const [compactNav, setCompactNav] = useState(false);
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
      data.softDiligence,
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

  const handleSaveSoftDiligence = async (groupId: string, record: SoftDueDiligenceRecord) => {
    const saved = await api.saveSoftDiligence(groupId, record);
    setData((prev) =>
      prev
        ? {
            ...prev,
            softDiligence: { ...(prev.softDiligence ?? {}), [groupId]: saved },
          }
        : prev,
    );
  };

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

  const tabs: NavTabItem<TabKey>[] = [
    {
      key: 'lookup',
      stepNum: '01',
      label: '25/26 分数查可录',
      subtitle: '双年等位分 · 12门类全专业',
      group: 'core',
      icon: <ArrowRightLeft className="w-4 h-4" />,
      iconBg: 'bg-emerald-100 text-emerald-700',
      activeGradient: 'bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600',
      badge: '双年表',
      badgeTone: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    },
    {
      key: 'university',
      stepNum: '02',
      label: '目标院校招生全景',
      subtitle: '39·985 / 116·211 / 6异地校区',
      group: 'core',
      icon: <Building2 className="w-4 h-4" />,
      iconBg: 'bg-blue-100 text-blue-700',
      activeGradient: 'bg-gradient-to-br from-blue-600 via-indigo-600 to-indigo-700',
      badge: '全名录',
      badgeTone: 'bg-blue-100 text-blue-800 border border-blue-200',
    },
    {
      key: 'strategy',
      stepNum: '03',
      label: '3000–10000 优选策略',
      subtitle: '毕业出口 · 4流派 · 反共识纠偏',
      group: 'core',
      icon: <Target className="w-4 h-4" />,
      iconBg: 'bg-amber-100 text-amber-700',
      activeGradient: 'bg-gradient-to-br from-amber-600 via-orange-600 to-rose-600',
      badge: '核心策略',
      badgeTone: 'bg-amber-100 text-amber-900 border border-amber-200',
    },
    {
      key: 'sandbox',
      stepNum: '04',
      label: '45×6 志愿组合沙盘',
      subtitle: '蒙特卡洛仿真 · 实时红绿灯',
      group: 'core',
      icon: <Layers className="w-4 h-4" />,
      iconBg: 'bg-indigo-100 text-indigo-700',
      activeGradient: 'bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600',
      badge: lintErrCount > 0 ? `${lintErrCount} 红灯` : `${activePlan?.slots.length ?? 0} 志愿`,
      badgeTone:
        lintErrCount > 0
          ? 'bg-rose-100 text-rose-800 border border-rose-300'
          : 'bg-emerald-100 text-emerald-800 border border-emerald-200',
      alertPulse: lintErrCount > 0,
    },
    {
      key: 'explore',
      stepNum: '05',
      label: '物化生筛选排雷池',
      subtitle: '8大行业直通车 · 纯净度筛查',
      group: 'core',
      icon: <Compass className="w-4 h-4" />,
      iconBg: 'bg-sky-100 text-sky-700',
      activeGradient: 'bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-600',
      badge: `${evaluations.length} 组`,
      badgeTone: 'bg-sky-100 text-sky-800 border border-sky-200',
    },
    {
      key: 'timeline',
      stepNum: '06',
      label: '1–6月作战时间轴',
      subtitle: '强基 · 提前批 · 锁档红线',
      group: 'audit',
      icon: <CalendarClock className="w-4 h-4" />,
      iconBg: 'bg-violet-100 text-violet-700',
      activeGradient: 'bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600',
      badge: `${doneMilestones}/${totalMilestones}`,
      badgeTone: 'bg-violet-100 text-violet-800 border border-violet-200',
    },
    {
      key: 'diff',
      stepNum: '07',
      label: '专业组 Diff 审计',
      subtitle: '拆组/并组/缩招置信度透视',
      group: 'audit',
      icon: <GitCompareArrows className="w-4 h-4" />,
      iconBg: 'bg-orange-100 text-orange-700',
      activeGradient: 'bg-gradient-to-br from-orange-600 via-amber-600 to-amber-700',
      badge: diffAlertCount > 0 ? `${diffAlertCount} 异动` : '平稳',
      badgeTone:
        diffAlertCount > 0
          ? 'bg-amber-100 text-amber-900 border border-amber-300'
          : 'bg-slate-200 text-slate-700',
    },
    {
      key: 'brochure',
      stepNum: '08',
      label: 'AI 章程尽调室',
      subtitle: '原文逐字验真 · 防幻觉排雷',
      group: 'audit',
      icon: <FileSearch className="w-4 h-4" />,
      iconBg: 'bg-rose-100 text-rose-700',
      activeGradient: 'bg-gradient-to-br from-rose-600 via-pink-600 to-indigo-600',
      badge:
        Object.keys(data.brochureReports).length > 0
          ? `已审 ${Object.keys(data.brochureReports).length}`
          : '方案C',
      badgeTone: 'bg-rose-100 text-rose-800 border border-rose-200',
    },
    {
      key: 'policy',
      stepNum: '09',
      label: '2027 政策雷达',
      subtitle: '官网巡检 · Staging签核回滚',
      group: 'audit',
      icon: <Radar className="w-4 h-4" />,
      iconBg: 'bg-teal-100 text-teal-700',
      activeGradient: 'bg-gradient-to-br from-teal-600 via-emerald-600 to-green-600',
      badge: pendingPolicyCount > 0 ? `${pendingPolicyCount} 待签核` : '方案B',
      badgeTone:
        pendingPolicyCount > 0
          ? 'bg-amber-100 text-amber-900 border border-amber-300'
          : 'bg-teal-100 text-teal-800 border border-teal-200',
      alertPulse: pendingPolicyCount > 0,
    },
    {
      key: 'data',
      stepNum: '10',
      label: '方案对比与数据中心',
      subtitle: '多方案PK · 27官方CSV热导入',
      group: 'audit',
      icon: <Database className="w-4 h-4" />,
      iconBg: 'bg-slate-200 text-slate-700',
      activeGradient: 'bg-gradient-to-br from-slate-800 via-slate-700 to-indigo-800',
      badge: 'CSV热更',
      badgeTone: 'bg-slate-200 text-slate-700 border border-slate-300',
    },
  ];

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <CandidateHeader
        candidates={data.candidates}
        activeCandidate={activeCandidate}
        rule={rule}
        dataNotice={data.dataNotice}
        onSelectCandidate={setActiveCandidateId}
        onUpdateCandidate={handleUpdateCandidate}
        onCreateCandidate={handleCreateCandidate}
      />

      {/* 高对比度双排全览决策导航坞（10 大模块一屏直达，支持一键切换吸顶紧凑条） */}
      <WorkspaceNavDock
        tabs={tabs}
        activeTab={activeTab}
        compact={compactNav}
        onSelectTab={setActiveTab}
        onToggleCompact={() => setCompactNav((v) => !v)}
      />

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
            candidate={activeCandidate}
            rule={rule}
            plans={candidatePlans}
            activePlan={activePlan}
            evaluationMap={evaluationMap}
            simulation={simulation}
            lintIssues={lintIssues}
            auditedBrochureCount={auditedBrochureCountInPlan}
            batchAuditing={batchAuditing}
            softDiligence={data.softDiligence ?? {}}
            onSelectPlan={setActivePlanId}
            onDeletePlan={handleDeletePlan}
            onUpdateSlots={handleUpdateSlots}
            onGenerateElitePreset={(preset) => handleGenerateElitePreset(preset, false)}
            onBatchAuditBrochures={handleBatchAuditBrochures}
            onSaveSoftDiligence={handleSaveSoftDiligence}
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
            lastPolicyFeedSyncedAt={data.lastPolicyFeedSyncedAt}
            lastPolicyFeedGenerator={data.lastPolicyFeedGenerator}
            onDataChanged={loadBootstrap}
          />
        )}

        {activeTab === 'data' && (
          <DataImportCompareTab
            candidate={activeCandidate}
            plans={candidatePlans}
            majorGroups={data.majorGroups}
            evaluationMap={evaluationMap}
            brochureReports={data.brochureReports}
            softDiligence={data.softDiligence ?? {}}
            onDataChanged={loadBootstrap}
          />
        )}
      </main>
      <footer className="no-print border-t border-slate-200/80 bg-white/75 mt-8">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700">
              2027 高考志愿决策工作站 · 陕西 / 湖南 物化生
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-semibold ${
                isStaticShareMode()
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
              }`}
            >
              {isStaticShareMode()
                ? '在线分享隐私隔离模式（数据仅存于您的浏览器）'
                : '本机全功能决策服务模式'}
            </span>
          </div>
          <span>
            公益辅助工具 · 仅标注“✓ 25/26 实录投档校准”为实录值，正式填报请以 2027 省考试院终版计划为准
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
