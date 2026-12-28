import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  AlertOctagon,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { BATCH_LOCK_CHAIN, filterTimeline } from '@shared/timeline2027';
import type { ProvinceCode, TimelineTrack } from '@shared/types';
import type { ProvinceRuleConfig } from '@shared/provinceRules';

interface TimelineRoadmapTabProps {
  province: ProvinceCode;
  rule: ProvinceRuleConfig;
  completedMilestones: string[];
  onToggleMilestone: (id: string) => void;
  onJumpToTab: (tab: 'strategy' | 'sandbox' | 'brochure' | 'data') => void;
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

const MONTH_TITLES: Record<number, { name: string; focus: string }> = {
  1: { name: '2027年 1月', focus: '体检定性 · 模考定锚' },
  2: { name: '2027年 2月', focus: '建窄带目标池 · 强基选校' },
  3: { name: '2027年 3月', focus: '综评网申 · 二模三版预演' },
  4: { name: '2027年 4月', focus: '强基/高校专项硬截止' },
  5: { name: '2027年 5月', focus: '章程批量排雷 · 军检政审' },
  6: { name: '2027年 6月', focus: '高考 · 强基确认 · 提前批 & 45志愿决战' },
};

export const TimelineRoadmapTab: React.FC<TimelineRoadmapTabProps> = ({
  province,
  rule,
  completedMilestones,
  onToggleMilestone,
  onJumpToTab,
}) => {
  const [selectedTrack, setSelectedTrack] = useState<TimelineTrack | '全部'>('全部');
  const [selectedMonth, setSelectedMonth] = useState<number | '全部'>('全部');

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

  return (
    <div className="space-y-5">
      {/* 1. 顶部总览与进度条 */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-indigo-600" />
              2027年 1月–6月 高考志愿与多赛道全周期作战图（{rule.name} · 物化生 3,000–10,000 位次）
            </h2>
            <p className="text-xs text-slate-600">
              按时间先后统筹【体检 → 窄带投研 → 强基/综评/专项 → 5月章程批量排雷 → 6月高考/军检/提前批/45组普通批】，不错过任何硬截止时间节点。
            </p>
          </div>

          <div className="w-full sm:w-64 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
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

        {/* 批次单向锁档红线链路（极重要防截胡提示） */}
        <div className="rounded-xl bg-rose-50/70 border border-rose-200 p-3.5 space-y-2">
          <div className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            防“被截胡锁档”铁律：2027 录取批次严格单向拦截顺序（前一步录中，后续全部作废！）
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {BATCH_LOCK_CHAIN.map((stage, idx) => (
              <div
                key={stage.step}
                className="bg-white rounded-lg border border-rose-200/80 p-2.5 text-xs relative"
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

        {/* 月份快速切换 + 赛道筛选 */}
        <div className="space-y-2.5 pt-1 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-600 mr-1">月份阶段：</span>
            <button
              type="button"
              onClick={() => setSelectedMonth('全部')}
              className={`px-2.5 py-1 rounded-lg border font-medium cursor-pointer ${
                selectedMonth === '全部'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              1–6月全景
            </button>
            {[1, 2, 3, 4, 5, 6].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setSelectedMonth(m)}
                className={`px-2.5 py-1 rounded-lg border font-medium cursor-pointer ${
                  selectedMonth === m
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {m}月 {m === 6 ? '🔥决战' : m === 4 ? '⏰强基' : ''}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-600 mr-1">招生赛道：</span>
            {TRACKS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedTrack(t)}
                className={`px-2.5 py-1 rounded-full border font-medium cursor-pointer ${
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
      </div>

      {/* 2. 分月作战卡片 */}
      <div className="space-y-5">
        {groupedByMonth.map(([month, items]) => (
          <div key={month} className="space-y-2.5">
            <div className="flex items-center gap-2.5 px-1">
              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  month === 6
                    ? 'bg-rose-600 text-white'
                    : month === 4 || month === 5
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-white'
                }`}
              >
                {MONTH_TITLES[month].name}
              </span>
              <span className="text-xs font-semibold text-slate-600">
                {MONTH_TITLES[month].focus}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {items.map((item) => {
                const done = completedSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`bg-white rounded-xl border p-4 transition-all shadow-xs ${
                      done
                        ? 'border-emerald-200 bg-emerald-50/20 opacity-85'
                        : item.priority === 'critical'
                          ? 'border-indigo-200 hover:border-indigo-400'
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

                      <div className="flex-1 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${TRACK_STYLE[item.track]}`}
                            >
                              {item.track}
                            </span>
                            <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                              {item.dateWindow}
                            </span>
                            {item.priority === 'critical' && (
                              <span className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                                关键红线
                              </span>
                            )}
                          </div>

                          {/* 快捷直达工具按钮 */}
                          <div className="flex items-center gap-1.5 text-[11px]">
                            {item.id === 'm05-brochure-audit' && (
                              <button
                                type="button"
                                onClick={() => onJumpToTab('brochure')}
                                className="px-2 py-1 rounded bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold cursor-pointer"
                              >
                                去章程尽调室 →
                              </button>
                            )}
                            {(item.id === 'm03-mock2-rehearsal' || item.id === 'm02-narrow-pool') && (
                              <button
                                type="button"
                                onClick={() => onJumpToTab('strategy')}
                                className="px-2 py-1 rounded bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold cursor-pointer"
                              >
                                去 3000-10000 优选策略 →
                              </button>
                            )}
                            {item.id === 'm06-score-release' && (
                              <button
                                type="button"
                                onClick={() => onJumpToTab('data')}
                                className="px-2 py-1 rounded bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold cursor-pointer"
                              >
                                去导入 2027 官方数据 →
                              </button>
                            )}
                            {item.id === 'm06-main-batch' && (
                              <button
                                type="button"
                                onClick={() => onJumpToTab('sandbox')}
                                className="px-2 py-1 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold cursor-pointer"
                              >
                                进入 45×6 决战沙盘 →
                              </button>
                            )}
                          </div>
                        </div>

                        <h3
                          className={`text-sm font-bold ${
                            done ? 'line-through text-slate-500' : 'text-slate-900'
                          }`}
                        >
                          {item.title}
                        </h3>

                        <p className="text-xs text-slate-700 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                          <strong className="text-slate-900">对 3000–10000 位次的意义：</strong>
                          {item.whyItMatters}
                        </p>

                        <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                          {item.actionChecklist.map((step, i) => (
                            <li key={i} className="leading-relaxed">
                              {step}
                            </li>
                          ))}
                        </ul>

                        {item.lockWarning && (
                          <div className="flex items-start gap-1.5 text-xs text-rose-900 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                            <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            <span>{item.lockWarning}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
