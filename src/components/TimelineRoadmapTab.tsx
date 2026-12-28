import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  AlertOctagon,
  ArrowRight,
  ShieldAlert,
  BookOpenCheck,
  Search,
  UserCheck,
  PackageCheck,
  Lightbulb,
  MapPin,
  ChevronDown,
  ChevronUp,
  X,
  ChevronsUpDown,
} from 'lucide-react';
import {
  BATCH_LOCK_CHAIN,
  CONCEPT_CATEGORIES,
  filterTimeline,
  GAOKAO_CONCEPTS,
  getConceptById,
} from '@shared/timeline2027';
import type {
  ConceptCategory,
  GaokaoConcept,
  ProvinceCode,
  TimelineTrack,
} from '@shared/types';
import type { ProvinceRuleConfig } from '@shared/provinceRules';

export type TimelineJumpTab =
  | 'lookup'
  | 'university'
  | 'strategy'
  | 'sandbox'
  | 'diff'
  | 'brochure'
  | 'policy'
  | 'data';

interface TimelineRoadmapTabProps {
  province: ProvinceCode;
  rule: ProvinceRuleConfig;
  completedMilestones: string[];
  onToggleMilestone: (id: string) => void;
  onJumpToTab: (tab: TimelineJumpTab) => void;
}

const TRACKS: Array<TimelineTrack | '全部'> = [
  '全部',
  '全员必做',
  '强基计划',
  '综合评价与专项',
  '提前批（军校/公师）',
  '普通本科批志愿',
];

const TRACK_STYLE: Record<TimelineTrack, string> = {
  全员必做: 'bg-slate-900 text-white',
  强基计划: 'bg-rose-100 text-rose-800 border border-rose-200',
  综合评价与专项: 'bg-purple-100 text-purple-800 border border-purple-200',
  '提前批（军校/公师）': 'bg-amber-100 text-amber-900 border border-amber-200',
  普通本科批志愿: 'bg-indigo-100 text-indigo-800 border border-indigo-200',
};

const MONTH_TITLES: Record<number, { name: string; focus: string; goal: string }> = {
  1: { name: '2027年 1月', focus: '体检定性 · 家庭底线共识 · 军校手术红线', goal: '把硬件限制与家庭分歧消灭在寒假前' },
  2: { name: '2027年 2月', focus: '寒假建窄带目标池 · 强基选校 · 异地校区摸底', goal: '家长利用整块时间沉淀 60–100 组白名单' },
  3: { name: '2027年 3月', focus: '综评网申 · 三大专项资格核验 · 二模四流派预演', goal: '锁死全部政策降分资格并跑通预演表' },
  4: { name: '2027年 4月', focus: '强基/高校专项硬截止 · 单科短板排雷', goal: '零失误完成全年最重要特殊类型网申' },
  5: { name: '2027年 5月', focus: '27章程批量排雷 · 政策雷达签核 · 军检政审', goal: '提前排空所有章程暗坑，省出 6 月 20 小时' },
  6: { name: '2027年 6月', focus: '高考 · 强基止损 · 计划书Diff · 出分 · 提前批 & 45×6锁单', goal: '黄金 72 小时零误差双人核验提交' },
};

const CATEGORY_COLOR: Record<ConceptCategory, string> = {
  录取机制与规则: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  院校专业组与志愿技巧: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  特殊类型招生赛道: 'bg-amber-50 text-amber-900 border-amber-200',
  专业培养与升学就业: 'bg-rose-50 text-rose-800 border-rose-200',
};

export const TimelineRoadmapTab: React.FC<TimelineRoadmapTabProps> = ({
  province,
  rule,
  completedMilestones,
  onToggleMilestone,
  onJumpToTab,
}) => {
  const [subView, setSubView] = useState<'timeline' | 'concepts'>('timeline');
  const [selectedTrack, setSelectedTrack] = useState<TimelineTrack | '全部'>('全部');
  const [selectedMonth, setSelectedMonth] = useState<number | '全部'>('全部');
  const [expandedSteps, setExpandedSteps] = useState<Set<string>>(
    () => new Set(['m01-medical-check', 'm04-strong-base-apply', 'm06-score-release', 'm06-main-batch']),
  );

  // 概念百科弹窗（时间轴节点点击胶囊直接弹出解析）与概念百科搜索
  const [modalConcept, setModalConcept] = useState<GaokaoConcept | null>(null);
  const [conceptCategory, setConceptCategory] = useState<ConceptCategory | '全部'>('全部');
  const [conceptSearch, setConceptSearch] = useState('');

  const allProvinceItems = useMemo(() => filterTimeline(province, '全部'), [province]);
  const completedSet = useMemo(() => new Set(completedMilestones), [completedMilestones]);

  const filteredItems = useMemo(() => {
    return filterTimeline(province, selectedTrack).filter(
      (m) => selectedMonth === '全部' || m.month === selectedMonth,
    );
  }, [province, selectedTrack, selectedMonth]);

  const completedCount = allProvinceItems.filter((m) => completedSet.has(m.id)).length;
  const progressPct =
    allProvinceItems.length > 0 ? Math.round((completedCount / allProvinceItems.length) * 100) : 0;

  const groupedByMonth = useMemo(() => {
    const map = new Map<number, typeof filteredItems>();
    for (const item of filteredItems) {
      const list = map.get(item.month) ?? [];
      list.push(item);
      map.set(item.month, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [filteredItems]);

  const filteredConcepts = useMemo(() => {
    const q = conceptSearch.trim().toLowerCase();
    return GAOKAO_CONCEPTS.filter((c) => {
      if (conceptCategory !== '全部' && c.category !== conceptCategory) return false;
      if (!q) return true;
      const hay = `${c.term} ${c.shortDefinition} ${c.mechanism} ${c.strategyFor3k10k} ${c.commonTrap}`.toLowerCase();
      return hay.includes(q);
    });
  }, [conceptCategory, conceptSearch]);

  const toggleExpandStep = (id: string) => {
    setExpandedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleExpandAllSteps = () => {
    if (expandedSteps.size >= filteredItems.length) {
      setExpandedSteps(new Set());
    } else {
      setExpandedSteps(new Set(filteredItems.map((i) => i.id)));
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. 顶部作战指挥头 + 双子视图切换（1-6月作战图 vs 16大核心概念百科） */}
      <div className="bg-white/95 rounded-2xl border border-indigo-200/80 p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-indigo-600" />
              2027年 1–6月 深化作战时间轴 & 高考志愿核心概念解析（{rule.name} · 物化生 3,000–10,000 位次）
            </h2>
            <p className="text-xs text-slate-600">
              细化至 <strong>21 个可执行作战环节</strong>（明确家长/考生分工、交付物、陕/湘差异与防坑反例），配套{' '}
              <strong>16 大核心志愿术语深度解析</strong>，点击任意环节的蓝色概念标签即可即时弹窗看懂底层机制。
            </p>
          </div>

          <div className="w-full sm:w-64 bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
            <div className="flex justify-between text-xs font-bold tabular-nums">
              <span className="text-slate-700">全周期推进进度</span>
              <span className="text-indigo-700">
                {completedCount} / {allProvinceItems.length} 项（{progressPct}%）
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* 双子视图切换条 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-indigo-200 bg-indigo-50/70 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setSubView('timeline')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg cursor-pointer transition-all ${
                subView === 'timeline'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 hover:text-indigo-700'
              }`}
            >
              <CalendarClock className="w-4 h-4" />
              1–6月全周期深化作战图（{allProvinceItems.length} 环节）
            </button>
            <button
              type="button"
              onClick={() => setSubView('concepts')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg cursor-pointer transition-all ${
                subView === 'concepts'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 hover:text-indigo-700'
              }`}
            >
              <BookOpenCheck className="w-4 h-4" />
              核心概念深度解析百科（{GAOKAO_CONCEPTS.length} 术语）
            </button>
          </div>

          {subView === 'timeline' && (
            <button
              type="button"
              onClick={toggleExpandAllSteps}
              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronsUpDown className="w-3.5 h-3.5" />
              {expandedSteps.size >= filteredItems.length ? '收起全部 SOP 明细' : '展开全部 SOP 明细'}
            </button>
          )}
        </div>

        {/* 批次单向锁档红线链路（始终醒目置顶） */}
        <div className="rounded-xl bg-rose-50/75 border border-rose-200 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-rose-900 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              防“被截胡锁档”核心铁律：2027 录取批次严格单向拦截顺序（前一步录中，后续全部作废！）
            </div>
            <button
              type="button"
              onClick={() => setModalConcept(getConceptById('batch_lock_chain') ?? null)}
              className="text-[11px] font-bold text-rose-700 hover:underline cursor-pointer"
            >
              看“批次锁档”机制深度解析 →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {BATCH_LOCK_CHAIN.map((stage, idx) => (
              <div
                key={stage.step}
                className="bg-white rounded-lg border border-rose-200/80 p-2.5 text-xs"
              >
                <div className="font-bold text-slate-900 flex items-center justify-between">
                  <span>
                    第 {stage.step} 顺位 · {stage.name}
                  </span>
                  {idx < 2 && <ArrowRight className="w-3.5 h-3.5 text-rose-400 hidden md:block" />}
                </div>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{stage.rule}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 视图 1 筛选条：月份 + 赛道 */}
        {subView === 'timeline' && (
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-bold text-slate-600 mr-1">月份阶段：</span>
              <button
                type="button"
                onClick={() => setSelectedMonth('全部')}
                className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                  selectedMonth === '全部'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                1–6月全景（{allProvinceItems.length}）
              </button>
              {[1, 2, 3, 4, 5, 6].map((m) => {
                const monthTotal = allProvinceItems.filter((x) => x.month === m).length;
                const monthDone = allProvinceItems.filter(
                  (x) => x.month === m && completedSet.has(x.id),
                ).length;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSelectedMonth(m)}
                    className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer tabular-nums ${
                      selectedMonth === m
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {m}月 {m === 6 ? '🔥决战' : m === 4 ? '⏰强基' : ''} ({monthDone}/{monthTotal})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-bold text-slate-600 mr-1">招生赛道：</span>
              {TRACKS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedTrack(t)}
                  className={`px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                    selectedTrack === t
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ==================== 子视图 A：1–6 月深化作战路线图 ==================== */}
      {subView === 'timeline' && (
        <div className="space-y-5">
          {groupedByMonth.map(([month, items]) => (
            <section key={month} className="space-y-3">
              {/* 月份阶段 Banner */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`px-3 py-1 rounded-xl text-xs font-extrabold shadow-2xs ${
                      month === 6
                        ? 'bg-gradient-to-r from-rose-600 to-orange-600 text-white'
                        : month === 4 || month === 5
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-800 text-white'
                    }`}
                  >
                    {MONTH_TITLES[month].name}
                  </span>
                  <span className="text-xs font-bold text-slate-800">
                    {MONTH_TITLES[month].focus}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 bg-white border border-slate-200 px-2.5 py-0.5 rounded-full">
                  本月核心目标：{MONTH_TITLES[month].goal}
                </span>
              </div>

              {/* 本月所有深化作战环节 */}
              <div className="space-y-3">
                {items.map((item) => {
                  const done = completedSet.has(item.id);
                  const isExpanded = expandedSteps.has(item.id);
                  const provTip = item.provinceSpecificTip?.[province];
                  const concepts = (item.relatedConceptIds ?? [])
                    .map((cid) => getConceptById(cid))
                    .filter((c): c is GaokaoConcept => Boolean(c));

                  return (
                    <div
                      key={item.id}
                      className={`bg-white rounded-2xl border p-4 transition-all shadow-xs ${
                        done
                          ? 'border-emerald-200 bg-emerald-50/20 opacity-85'
                          : item.priority === 'critical'
                            ? 'border-indigo-200/90 hover:border-indigo-400'
                            : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleMilestone(item.id)}
                          className="mt-0.5 shrink-0 cursor-pointer text-slate-400 hover:text-indigo-600"
                          title={done ? '标记为未完成' : '标记为已完成'}
                        >
                          {done ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>

                        <div className="flex-1 space-y-2.5 min-w-0">
                          {/* 第一排：标签 + 分工 + 动作按钮 */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${TRACK_STYLE[item.track]}`}
                              >
                                {item.track}
                              </span>
                              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded tabular-nums">
                                {item.dateWindow}
                              </span>
                              {item.priority === 'critical' && (
                                <span className="text-[11px] font-extrabold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                                  关键红线
                                </span>
                              )}
                              {item.ownerRole && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                                  <UserCheck className="w-3 h-3 text-slate-500" />
                                  {item.ownerRole}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 text-[11px]">
                              {item.jumpTarget && (
                                <button
                                  type="button"
                                  onClick={() => onJumpToTab(item.jumpTarget!.tab)}
                                  className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 font-bold cursor-pointer"
                                >
                                  {item.jumpTarget.label} →
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => toggleExpandStep(item.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                              >
                                {isExpanded ? '收起实操SOP' : '展开实操SOP'}
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* 标题 + 交付物 */}
                          <div className="space-y-1">
                            <h3
                              className={`text-sm font-extrabold ${
                                done ? 'line-through text-slate-500' : 'text-slate-900'
                              }`}
                            >
                              {item.title}
                            </h3>
                            {item.deliverable && (
                              <div className="inline-flex items-center gap-1.5 text-[11px] text-emerald-800 bg-emerald-50/70 border border-emerald-200/80 px-2.5 py-0.5 rounded-md font-semibold">
                                <PackageCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span>本环节标准交付物：{item.deliverable}</span>
                              </div>
                            )}
                          </div>

                          {/* 核心战略意义 */}
                          <p className="text-xs text-slate-700 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100 leading-relaxed">
                            <strong className="text-slate-900">底层逻辑（3,000–10,000 位次）：</strong>
                            {item.whyItMatters}
                          </p>

                          {/* 陕/湘本省专属差异化提示 */}
                          {provTip && (
                            <div className="flex items-start gap-1.5 text-xs text-indigo-950 bg-indigo-50/70 border border-indigo-200/80 rounded-xl px-3 py-2 leading-relaxed">
                              <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                              <span>
                                <strong>{rule.name}专属实操提示：</strong>
                                {provTip}
                              </span>
                            </div>
                          )}

                          {/* 展开区：逐条落地 SOP 清单 + 高发踩坑反例 */}
                          {isExpanded && (
                            <div className="space-y-2.5 pt-1">
                              <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5">
                                <div className="text-[11px] font-extrabold text-slate-800">
                                  落地执行 SOP 清单（共 {item.actionChecklist.length} 步）：
                                </div>
                                <ol className="space-y-1.5 text-xs text-slate-700 list-decimal pl-4">
                                  {item.actionChecklist.map((step, i) => (
                                    <li key={i} className="leading-relaxed">
                                      {step}
                                    </li>
                                  ))}
                                </ol>
                              </div>

                              {item.pitfallAvoidance && (
                                <div className="flex items-start gap-1.5 text-xs text-amber-950 bg-amber-50/80 border border-amber-200 rounded-xl px-3 py-2 leading-relaxed">
                                  <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                  <span>
                                    <strong>高频踩坑反例：</strong>
                                    {item.pitfallAvoidance}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          {/* 锁档红线警告 */}
                          {item.lockWarning && (
                            <div className="flex items-start gap-1.5 text-xs text-rose-900 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                              <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                              <span>{item.lockWarning}</span>
                            </div>
                          )}

                          {/* 关联核心概念一键解析胶囊 */}
                          {concepts.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <span className="text-[11px] font-bold text-slate-500">
                                点击看本环节核心概念解析：
                              </span>
                              {concepts.map((c) => (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => setModalConcept(c)}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200 hover:bg-sky-100 hover:border-sky-400 cursor-pointer transition-colors"
                                >
                                  <BookOpenCheck className="w-3 h-3" />
                                  {c.term}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* ==================== 子视图 B：16 大高考志愿核心概念深度解析百科 ==================== */}
      {subView === 'concepts' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setConceptCategory('全部')}
                className={`px-3 py-1.5 rounded-lg border font-bold cursor-pointer ${
                  conceptCategory === '全部'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                全部 {GAOKAO_CONCEPTS.length} 项术语
              </button>
              {CONCEPT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setConceptCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                    conceptCategory === cat
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={conceptSearch}
                onChange={(e) => setConceptSearch(e.target.value)}
                placeholder="搜概念（如：退档 / 强基 / 5+3 / 拆组 / 选调）"
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredConcepts.map((c) => {
              const pNote = c.provinceNote?.[province];
              return (
                <article
                  key={c.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 shadow-xs hover:border-indigo-300 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900">{c.term}</h3>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${CATEGORY_COLOR[c.category]}`}
                    >
                      {c.category}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-indigo-950 bg-indigo-50/60 border border-indigo-100 rounded-lg px-3 py-2 leading-relaxed">
                    一句话理解：{c.shortDefinition}
                  </p>

                  <div className="text-xs text-slate-700 leading-relaxed space-y-1.5">
                    <div>
                      <strong className="text-slate-900">底层机制：</strong>
                      {c.mechanism}
                    </div>
                    <div className="bg-emerald-50/60 border border-emerald-200/70 rounded-lg px-2.5 py-1.5 text-emerald-950">
                      <strong>3,000–10,000 位次用法：</strong>
                      {c.strategyFor3k10k}
                    </div>
                    <div className="bg-rose-50/70 border border-rose-200/70 rounded-lg px-2.5 py-1.5 text-rose-950">
                      <strong>高发踩坑反例：</strong>
                      {c.commonTrap}
                    </div>
                    {pNote && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800">
                        <strong>{rule.name}口径：</strong>
                        {pNote}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== 概念即时解析弹窗（在时间轴任意环节点击蓝色标签弹出） ==================== */}
      {modalConcept && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalConcept(null)}
        >
          <div
            className="bg-white rounded-2xl border border-indigo-200 max-w-xl w-full p-5 space-y-3 shadow-2xl max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="space-y-1">
                <span
                  className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${CATEGORY_COLOR[modalConcept.category]}`}
                >
                  {modalConcept.category}
                </span>
                <h3 className="text-base font-extrabold text-slate-900">{modalConcept.term}</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalConcept(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs leading-relaxed">
              <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-3 text-indigo-950 font-semibold">
                一句话定义：{modalConcept.shortDefinition}
              </div>
              <div className="text-slate-700">
                <strong className="text-slate-900 block mb-0.5">一、底层运行机制</strong>
                {modalConcept.mechanism}
              </div>
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3 text-emerald-950">
                <strong className="block mb-0.5">二、对 3,000–10,000 位次物化生考生的实战策略</strong>
                {modalConcept.strategyFor3k10k}
              </div>
              <div className="rounded-xl bg-rose-50/80 border border-rose-200 p-3 text-rose-950">
                <strong className="block mb-0.5">三、家长最高发踩坑反例</strong>
                {modalConcept.commonTrap}
              </div>
              {modalConcept.provinceNote?.[province] && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-800">
                  <strong className="block mb-0.5">四、{rule.name}专属口径</strong>
                  {modalConcept.provinceNote[province]}
                </div>
              )}
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-xs">
              <button
                type="button"
                onClick={() => {
                  setModalConcept(null);
                  setSubView('concepts');
                }}
                className="text-indigo-700 font-semibold hover:underline cursor-pointer"
              >
                查看全部 {GAOKAO_CONCEPTS.length} 项概念解析百科 →
              </button>
              <button
                type="button"
                onClick={() => setModalConcept(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
