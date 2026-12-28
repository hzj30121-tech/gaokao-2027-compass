import React, { useMemo, useState } from 'react';
import {
  Search,
  PlusCircle,
  CheckCircle2,
  AlertTriangle,
  FileSearch,
  GitCompareArrows,
  Sparkles,
} from 'lucide-react';
import { assessGroupCareerPlaybook, CAREER_GOAL_META } from '@shared/careerPlaybook';
import type {
  BatchType,
  CareerGoal,
  GroupEvaluation,
  IndustryChannel,
  StrategyTag,
} from '@shared/types';

interface FilterExploreTabProps {
  evaluations: GroupEvaluation[];
  careerGoal?: CareerGoal;
  selectedGroupIds: Map<string, number>;
  onAddToPortfolio: (ev: GroupEvaluation) => void;
  onInspectBrochure: (ev: GroupEvaluation) => void;
  onInspectDiff: (groupId: string) => void;
}

const ALL_INDUSTRY_CHANNELS: IndustryChannel[] = [
  '国家电网/能源央企',
  '国防军工科研院所',
  '两电一邮/芯片大厂',
  '铁路轨交央企系',
  '985定向选调池',
  '考公核心专业',
  '医学5+3/八年制规培',
  '名校异地校区套利',
];

const TAG_COLORS: Record<StrategyTag, string> = {
  冲: 'bg-rose-50 text-rose-700 border-rose-200',
  稳: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  保: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  兜底: 'bg-slate-100 text-slate-700 border-slate-300',
};

const CONFIDENCE_COLORS = {
  高: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  中: 'bg-amber-50 text-amber-700 border-amber-200',
  低: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const FilterExploreTab: React.FC<FilterExploreTabProps> = ({
  evaluations,
  careerGoal = 'direct_employment',
  selectedGroupIds,
  onAddToPortfolio,
  onInspectBrochure,
  onInspectDiff,
}) => {
  const [keyword, setKeyword] = useState('');
  const [tagFilter, setTagFilter] = useState<StrategyTag | '全部'>('全部');
  const [batchFilter, setBatchFilter] = useState<BatchType | '全部'>('全部');
  const [channelFilter, setChannelFilter] = useState<IndustryChannel | '全部'>('全部');
  const [hideHighPoison, setHideHighPoison] = useState(false);
  const [onlyPure, setOnlyPure] = useState(false);
  const [sortBy, setSortBy] = useState<'composite' | 'rank' | 'purity'>('composite');

  const playbookMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof assessGroupCareerPlaybook>>();
    for (const ev of evaluations) {
      map.set(ev.group.id, assessGroupCareerPlaybook(ev.group, ev, careerGoal));
    }
    return map;
  }, [evaluations, careerGoal]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return evaluations
      .filter((e) => {
        if (!e.eligibleBySubjects) return false;
        if (tagFilter !== '全部' && e.strategyTag !== tagFilter) return false;
        if (batchFilter !== '全部' && e.group.batchType !== batchFilter) return false;
        if (channelFilter !== '全部') {
          const pb = playbookMap.get(e.group.id);
          if (!pb || !pb.channels.includes(channelFilter)) return false;
        }
        if (hideHighPoison && e.poisonPillPct >= 40) return false;
        if (onlyPure && e.purityPct < 90) return false;
        if (q) {
          const hay = [
            e.group.universityName,
            e.group.city,
            e.group.groupCode,
            e.group.groupName,
            e.group.universityTiers.join(' '),
            ...(playbookMap.get(e.group.id)?.channels ?? []),
            ...e.group.majors.map((m) => m.name),
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rank') return a.projectedMinRank - b.projectedMinRank;
        if (sortBy === 'purity') return b.purityPct - a.purityPct || b.compositeScore - a.compositeScore;
        return b.compositeScore - a.compositeScore;
      });
  }, [evaluations, keyword, tagFilter, batchFilter, channelFilter, playbookMap, hideHighPoison, onlyPure, sortBy]);

  const counts = useMemo(() => {
    const map: Record<StrategyTag, number> = { 冲: 0, 稳: 0, 保: 0, 兜底: 0 };
    evaluations.forEach((e) => {
      if (e.eligibleBySubjects) map[e.strategyTag]++;
    });
    return map;
  }, [evaluations]);

  return (
    <div className="space-y-4">
      {/* 顶部去噪控制条 */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索学校、城市、专业（如：西安、计算机、电气、985、临床）..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value as BatchType | '全部')}
              className="border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
            >
              <option value="全部">全部批次</option>
              <option value="本科普通批">本科普通批</option>
              <option value="本科提前批">本科提前批</option>
              <option value="中外合作">中外合作</option>
              <option value="国家专项">国家专项</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'composite' | 'rank' | 'purity')}
              className="border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
            >
              <option value="composite">按综合推荐分排序</option>
              <option value="rank">按预测位次由高到低</option>
              <option value="purity">按专业组纯净度优先</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(['全部', '冲', '稳', '保', '兜底'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTagFilter(t)}
                className={`px-2.5 py-1 rounded-full border font-medium cursor-pointer transition-colors ${
                  tagFilter === t
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {t}
                {t !== '全部' && <span className="ml-1 opacity-75">({counts[t]})</span>}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={hideHighPoison}
                onChange={(e) => setHideHighPoison(e.target.checked)}
                className="accent-indigo-600 rounded"
              />
              隐藏高毒丸专业组（黑名单占比 ≥ 40%）
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyPure}
                onChange={(e) => setOnlyPure(e.target.checked)}
                className="accent-indigo-600 rounded"
              />
              只看极纯净专业组（纯净度 ≥ 90%）
            </label>
          </div>
        </div>

        {/* 8 大行业直通车快捷筛选（电网/军工/两电一邮/铁路/定向选调/考公/5+3医学/异地校区套利） */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
          <span className="text-[11px] font-bold text-slate-500 mr-1">
            行业直通车（出口：{CAREER_GOAL_META[careerGoal].shortLabel}）：
          </span>
          <button
            type="button"
            onClick={() => setChannelFilter('全部')}
            className={`px-2 py-1 rounded-md border font-semibold cursor-pointer ${
              channelFilter === '全部'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            全部通道
          </button>
          {ALL_INDUSTRY_CHANNELS.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannelFilter(ch)}
              className={`px-2 py-1 rounded-md border font-medium cursor-pointer ${
                channelFilter === ch
                  ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>
      </div>

      {/* 结果列表 */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            当前筛选条件下暂无匹配专业组，可放宽过滤条件或在「数据中心」导入更多目标省专业组数据。
          </div>
        )}

        {filtered.map((ev) => {
          const { group } = ev;
          const pb = playbookMap.get(group.id);
          const existingOrder = selectedGroupIds.get(group.id);
          const maxTuition = Math.max(...group.majors.map((m) => m.tuition));
          const hasHardWarning =
            ev.medicalConflicts.length > 0 ||
            ev.singleSubjectConflicts.length > 0 ||
            ev.blockedByTuition;

          return (
            <div
              key={group.id}
              className={`bg-white rounded-xl border p-4 shadow-xs transition-all ${
                hasHardWarning
                  ? 'border-rose-300 bg-rose-50/20'
                  : 'border-slate-200 hover:border-indigo-300'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                {/* 左侧：院校与专业组详情 */}
                <div className="flex-1 min-w-[280px] space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 text-xs font-bold rounded border ${TAG_COLORS[ev.strategyTag]}`}
                    >
                      {ev.strategyTag} · {(ev.standaloneAdmitProb * 100).toFixed(0)}%
                    </span>
                    <h3 className="text-base font-bold text-slate-900">
                      {group.universityName}
                    </h3>
                    <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                      {group.groupCode} · {group.groupName}
                    </span>
                    {group.batchType !== '本科普通批' && (
                      <span className="text-xs font-medium px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                        {group.batchType}
                      </span>
                    )}
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded border ${CONFIDENCE_COLORS[ev.diffReport.confidence]}`}
                    >
                      位次置信度：{ev.diffReport.confidence}
                    </span>
                    {pb && pb.careerFitVerdict !== '中性可选' && (
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                          pb.careerFitVerdict === '高度契合'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-900 border-amber-300'
                        }`}
                      >
                        {pb.careerFitVerdict === '高度契合' ? '✓ 出口高度契合' : '⚠ 路径错配'}
                      </span>
                    )}
                  </div>

                  {/* 行业直通车徽章 */}
                  {pb && pb.channels.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {pb.channels.map((ch) => (
                        <span
                          key={ch}
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200"
                        >
                          {ch}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="font-medium text-slate-800">{group.city}</span>
                    <span>·</span>
                    <span>{group.universityTiers.join(' / ')}</span>
                    <span>·</span>
                    <span>选科：{group.subjectReq}</span>
                    <span>·</span>
                    <span>保研率约 {group.postgradRate}%</span>
                    <span>·</span>
                    <span>2027计划 {group.currentPlanCount}人</span>
                    <span>·</span>
                    <span className={ev.blockedByTuition ? 'text-rose-700 font-bold' : ''}>
                      学费最高 ¥{maxTuition.toLocaleString()}/年
                    </span>
                  </div>

                  {/* 组内专业标签（区分偏好、普通、黑名单毒丸） */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {group.majors.map((m) => {
                      const isBlack = ev.blacklistedMajorsInGroup.includes(m.name);
                      const isPref = ev.preferredMajorsInGroup.includes(m.name);
                      return (
                        <span
                          key={m.majorCode}
                          className={`text-xs px-2 py-0.5 rounded border ${
                            isBlack
                              ? 'bg-rose-100 text-rose-800 border-rose-300 font-medium'
                              : isPref
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 font-medium'
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {isBlack ? '⚠ ' : isPref ? '★ ' : ''}
                          {m.name} ({m.planCount}人)
                        </span>
                      );
                    })}
                  </div>

                  {/* 风险与 Diff 提示条 */}
                  {(ev.diffReport.hasStructuralShift ||
                    ev.medicalConflicts.length > 0 ||
                    ev.singleSubjectConflicts.length > 0 ||
                    ev.blockedByTuition ||
                    pb?.broadStreamingRisk ||
                    pb?.med5yrPostgradNote ||
                    pb?.noTransferCoopTrap) && (
                    <div className="flex flex-wrap gap-2 pt-1 text-xs">
                      {pb?.broadStreamingRisk && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          大类分流二次内卷预警
                        </span>
                      )}
                      {pb?.med5yrPostgradNote && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 text-sky-900 border border-sky-200 font-medium">
                          普通5年制医学·须做好考研规培准备
                        </span>
                      )}
                      {pb?.noTransferCoopTrap && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-100 text-purple-900 border border-purple-200 font-medium">
                          中外合作原则上不可转入普通本科专业
                        </span>
                      )}
                      {ev.diffReport.hasStructuralShift && (
                        <button
                          type="button"
                          onClick={() => onInspectDiff(group.id)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 hover:bg-amber-200 cursor-pointer"
                        >
                          <GitCompareArrows className="w-3.5 h-3.5" />
                          检测到历年拆组/计划大幅变化（点击查看 Diff）
                        </button>
                      )}
                      {ev.medicalConflicts.map((c) => (
                        <span
                          key={c}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          体检冲突：{c}
                        </span>
                      ))}
                      {ev.singleSubjectConflicts.map((c) => (
                        <span
                          key={c}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          单科不达标：{c}
                        </span>
                      ))}
                      {ev.blockedByTuition && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          学费超出预算上限
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* 右侧：量化指标与操作按钮 */}
                <div className="w-full sm:w-64 shrink-0 flex flex-col justify-between gap-2.5 border-t sm:border-t-0 sm:border-l border-slate-100 pt-3 sm:pt-0 sm:pl-4">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-slate-50 rounded-lg p-2">
                      <div className="text-slate-500">预测有效位次</div>
                      <div className="text-sm font-bold text-slate-900">
                        {ev.projectedMinRank.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        波动 ±{ev.rankStdDev.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-2">
                      <div className="text-slate-500 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-indigo-500" />
                        综合分
                      </div>
                      <div className="text-sm font-bold text-indigo-700">{ev.compositeScore}</div>
                      <div className="text-[10px] text-slate-400">
                        纯净度 {ev.purityPct}%
                      </div>
                    </div>
                  </div>

                  {/* 纯净度 / 毒丸条 */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500">专业组纯净度 vs 毒丸</span>
                      <span
                        className={
                          ev.poisonPillPct > 0
                            ? 'text-rose-600 font-semibold'
                            : 'text-emerald-600 font-semibold'
                        }
                      >
                        {ev.poisonPillPct > 0 ? `毒丸 ${ev.poisonPillPct}%` : '100% 零毒丸'}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden flex">
                      <div
                        className="bg-emerald-500 h-full"
                        style={{ width: `${ev.purityPct}%` }}
                      />
                      <div
                        className="bg-rose-500 h-full"
                        style={{ width: `${ev.poisonPillPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {existingOrder ? (
                      <span className="flex-1 inline-flex items-center justify-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        已在第 {existingOrder} 志愿
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAddToPortfolio(ev)}
                        className="flex-1 inline-flex items-center justify-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        加入志愿表
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onInspectBrochure(ev)}
                      title="进入方案C招生章程尽调室"
                      className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <FileSearch className="w-3.5 h-3.5" />
                      章程
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
