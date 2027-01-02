import React, { useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Trash2,
  Wand2,
  ShieldCheck,
  AlertOctagon,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
  Activity,
  FileSearch,
} from 'lucide-react';
import { PROVENANCE_META, resolveGroupProvenance } from '@shared/dataProvenance';
import type {
  EliteStrategyPreset,
  GroupEvaluation,
  LintIssue,
  MonteCarloResult,
  PortfolioPlan,
  PortfolioSlot,
} from '@shared/types';
import type { ProvinceRuleConfig } from '@shared/provinceRules';

interface PortfolioSandboxTabProps {
  rule: ProvinceRuleConfig;
  plans: PortfolioPlan[];
  activePlan: PortfolioPlan | undefined;
  evaluationMap: Map<string, GroupEvaluation>;
  simulation: MonteCarloResult | null;
  lintIssues: LintIssue[];
  auditedBrochureCount: number;
  batchAuditing: boolean;
  onSelectPlan: (id: string) => void;
  onDeletePlan: (id: string) => void;
  onUpdateSlots: (slots: PortfolioSlot[]) => void;
  onGenerateElitePreset: (preset: EliteStrategyPreset) => void;
  onBatchAuditBrochures: () => void;
}

export const PortfolioSandboxTab: React.FC<PortfolioSandboxTabProps> = ({
  rule,
  plans,
  activePlan,
  evaluationMap,
  simulation,
  lintIssues,
  auditedBrochureCount,
  batchAuditing,
  onSelectPlan,
  onDeletePlan,
  onUpdateSlots,
  onGenerateElitePreset,
  onBatchAuditBrochures,
}) => {
  const [expandedSlotId, setExpandedSlotId] = useState<string | null>(null);

  const slots = activePlan ? [...activePlan.slots].sort((a, b) => a.order - b.order) : [];
  const outcomeMap = new Map((simulation?.slotOutcomes ?? []).map((o) => [o.groupId, o]));

  const moveSlot = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= slots.length) return;
    const next = [...slots];
    [next[index], next[target]] = [next[target], next[index]];
    onUpdateSlots(next.map((s, i) => ({ ...s, order: i + 1 })));
  };

  const removeSlot = (index: number) => {
    const next = slots.filter((_, i) => i !== index).map((s, i) => ({ ...s, order: i + 1 }));
    onUpdateSlots(next);
  };

  const toggleObey = (index: number) => {
    const next = slots.map((s, i) =>
      i === index ? { ...s, obeyAdjustment: !s.obeyAdjustment } : s,
    );
    onUpdateSlots(next);
  };

  const moveMajorInSlot = (slotIdx: number, majorIdx: number, delta: -1 | 1) => {
    const slot = slots[slotIdx];
    const target = majorIdx + delta;
    if (target < 0 || target >= slot.majorOrder.length) return;
    const nextMajors = [...slot.majorOrder];
    [nextMajors[majorIdx], nextMajors[target]] = [nextMajors[target], nextMajors[majorIdx]];
    const next = slots.map((s, i) => (i === slotIdx ? { ...s, majorOrder: nextMajors } : s));
    onUpdateSlots(next);
  };

  const sortByRankAntiInversion = () => {
    const next = [...slots].sort((a, b) => {
      const ra = evaluationMap.get(a.groupId)?.projectedMinRank ?? 999999;
      const rb = evaluationMap.get(b.groupId)?.projectedMinRank ?? 999999;
      return ra - rb;
    });
    onUpdateSlots(next.map((s, i) => ({ ...s, order: i + 1 })));
  };

  const errorCount = lintIssues.filter((i) => i.severity === 'error').length;
  const warnCount = lintIssues.filter((i) => i.severity === 'warning').length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* 左侧 7 列：45×6 平行志愿编排沙盘 */}
      <div className="lg:col-span-7 space-y-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <select
                value={activePlan?.id ?? ''}
                onChange={(e) => onSelectPlan(e.target.value)}
                className="text-sm font-semibold border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}（{p.slots.length} 志愿）
                  </option>
                ))}
              </select>
              {activePlan && plans.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeletePlan(activePlan.id)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  title="删除当前方案"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="text-xs text-slate-500">
                上限 {rule.maxParallelGroups} 组 × {rule.maxMajorsPerGroup} 专业
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={batchAuditing || slots.length === 0}
                onClick={onBatchAuditBrochures}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
                title="方案C闭环：对本表内所有自带招生章程的高校批量尽调，并将已核验高风险暗坑自动同步至右侧 Linter"
              >
                <FileSearch className="w-3.5 h-3.5" />
                {batchAuditing
                  ? '批量章程排雷中...'
                  : `一键批量章程排雷（已联动 ${auditedBrochureCount} 组）`}
              </button>

              <button
                type="button"
                onClick={sortByRankAntiInversion}
                className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                按预测位次重排（消倒挂）
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500 inline-flex items-center gap-1">
              <Wand2 className="w-3.5 h-3.5 text-indigo-600" />
              3000-10000 优选流派一键生成：
            </span>
            {(
              ['均衡攻守流', '985保研名校流', '核心工科就业流', '医学体制稳健流'] as const
            ).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onGenerateElitePreset(preset)}
                className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-medium cursor-pointer"
              >
                + {preset}
              </button>
            ))}
          </div>
        </div>

        {/* 槽位列表 */}
        {slots.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
            志愿表为空，请前往「筛选与排雷池」挑选专业组，或点击上方一键生成组合方案。
          </div>
        ) : (
          <div className="space-y-2.5">
            {slots.map((slot, idx) => {
              const ev = evaluationMap.get(slot.groupId);
              if (!ev) return null;
              const sim = outcomeMap.get(slot.groupId);
              const isExpanded = expandedSlotId === slot.groupId;
              const majorByCode = new Map(ev.group.majors.map((m) => [m.majorCode, m]));

              return (
                <div
                  key={`${slot.groupId}-${slot.order}`}
                  className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs hover:border-indigo-200 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 flex-1">
                      <div className="w-7 h-7 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {slot.order}
                      </div>
                      <div className="space-y-1 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-sm text-slate-900">
                            {ev.group.universityName}
                          </span>
                          <span className="text-xs font-medium text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                            {ev.group.groupCode}
                          </span>
                          <span className="text-xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                            {ev.strategyTag}
                          </span>
                          {(() => {
                            const prov = resolveGroupProvenance(ev.group);
                            return (
                              <span
                                title={prov.note}
                                className={`text-[11px] px-1.5 py-0.5 rounded font-semibold border ${PROVENANCE_META[prov.level].badgeClass}`}
                              >
                                {prov.level === 'official_exact'
                                  ? '✓ 官方实录'
                                  : prov.level === 'proxy_equated'
                                    ? '⚠ 等位估算'
                                    : '预演参考'}
                              </span>
                            );
                          })()}
                          {ev.poisonPillPct >= 25 && (
                            <span className="text-[11px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-semibold">
                              毒丸 {ev.poisonPillPct}%
                            </span>
                          )}
                          {ev.diffReport.confidence === '低' && (
                            <span className="text-[11px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                              低置信度
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                          <span>预测位次：{ev.projectedMinRank.toLocaleString()}</span>
                          <span>
                            单组过线：
                            <strong>{((sim?.standaloneProb ?? ev.standaloneAdmitProb) * 100).toFixed(1)}%</strong>
                          </span>
                          <span className="text-indigo-700">
                            本序位有效录中：
                            <strong>{((sim?.effectiveAdmitProb ?? 0) * 100).toFixed(1)}%</strong>
                          </span>
                          {sim && sim.poisonAdjustmentRisk > 0.05 && (
                            <span className="text-rose-600 font-medium">
                              调剂进坑险：{(sim.poisonAdjustmentRisk * 100).toFixed(0)}%
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 右侧排序与调剂开关 */}
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSlot(idx, -1)}
                          className="p-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="上移志愿"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === slots.length - 1}
                          onClick={() => moveSlot(idx, 1)}
                          className="p-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="下移志愿"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSlot(idx)}
                          className="p-1 rounded border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="移出志愿表"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <label
                          className={`inline-flex items-center gap-1 cursor-pointer font-medium ${
                            slot.obeyAdjustment ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={slot.obeyAdjustment}
                            onChange={() => toggleObey(idx)}
                            className="accent-indigo-600"
                          />
                          {slot.obeyAdjustment ? '服从调剂' : '不服从（退档高危）'}
                        </label>

                        <button
                          type="button"
                          onClick={() => setExpandedSlotId(isExpanded ? null : slot.groupId)}
                          className="inline-flex items-center gap-0.5 text-slate-500 hover:text-indigo-700 cursor-pointer"
                        >
                          组内专业
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 展开：组内最多 6 专业志愿排序 */}
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
                      <div className="text-[11px] text-slate-500">
                        组内专业志愿顺序（平行志愿进组后按分数清/专业级差检索，请将最心仪且无体检冲突专业置顶）：
                      </div>
                      {slot.majorOrder.map((code, mIdx) => {
                        const major = majorByCode.get(code);
                        if (!major) return null;
                        const isBlack = ev.blacklistedMajorsInGroup.includes(major.name);
                        return (
                          <div
                            key={code}
                            className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded border ${
                              isBlack
                                ? 'bg-rose-50 border-rose-200 text-rose-800'
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-500">专业 {mIdx + 1}</span>
                              <span className="font-medium">{major.name}</span>
                              <span className="text-slate-500">
                                计划 {major.planCount}人 · ¥{major.tuition.toLocaleString()}/年
                              </span>
                              {isBlack && (
                                <span className="text-[10px] font-bold text-rose-700">
                                  [黑名单]
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={mIdx === 0}
                                onClick={() => moveMajorInSlot(idx, mIdx, -1)}
                                className="p-0.5 rounded hover:bg-white disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={mIdx === slot.majorOrder.length - 1}
                                onClick={() => moveMajorInSlot(idx, mIdx, 1)}
                                className="p-0.5 rounded hover:bg-white disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 右侧 5 列：蒙特卡洛风险仪表盘 + Linter 排雷审计器 */}
      <div className="lg:col-span-5 space-y-4">
        {/* 蒙特卡洛模拟器结果卡片 */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-indigo-600" />
              蒙特卡洛组合风险模拟（{simulation?.iterations.toLocaleString() ?? 4000} 次）
            </h3>
            <span className="text-[11px] text-slate-500">
              位次基准：{simulation?.candidateRank.toLocaleString() ?? '-'} 名
            </span>
          </div>

          {simulation && (
            <>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5">
                  <div className="text-[11px] text-emerald-700">全表安全录取率</div>
                  <div className="text-xl font-extrabold text-emerald-800">
                    {(simulation.overallAdmitProb * 100).toFixed(1)}%
                  </div>
                </div>
                <div
                  className={`rounded-lg border p-2.5 ${
                    simulation.slipOutProb > 0.03
                      ? 'bg-rose-50 border-rose-300'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="text-[11px] text-slate-600">全表滑档/退档率</div>
                  <div
                    className={`text-xl font-extrabold ${
                      simulation.slipOutProb > 0.03 ? 'text-rose-700' : 'text-slate-900'
                    }`}
                  >
                    {(simulation.slipOutProb * 100).toFixed(1)}%
                  </div>
                  {simulation.rejectSlipProb > 0.005 && (
                    <div className="text-[10px] text-rose-600">
                      含退档 {(simulation.rejectSlipProb * 100).toFixed(1)}%
                    </div>
                  )}
                </div>
                <div
                  className={`rounded-lg border p-2.5 ${
                    simulation.overallPoisonRisk > 0.1
                      ? 'bg-amber-50 border-amber-300'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="text-[11px] text-slate-600">调剂进坑 CVaR</div>
                  <div
                    className={`text-xl font-extrabold ${
                      simulation.overallPoisonRisk > 0.1 ? 'text-amber-700' : 'text-slate-900'
                    }`}
                  >
                    {(simulation.overallPoisonRisk * 100).toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* 冲稳保预期落点条 */}
              <div className="space-y-1.5 pt-1">
                <div className="text-xs font-medium text-slate-700">预期录取档位概率分布</div>
                <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
                  <div
                    className="bg-rose-500 h-full"
                    style={{ width: `${simulation.expectedTierSummary.rushProb * 100}%` }}
                    title="冲"
                  />
                  <div
                    className="bg-indigo-500 h-full"
                    style={{ width: `${simulation.expectedTierSummary.stableProb * 100}%` }}
                    title="稳"
                  />
                  <div
                    className="bg-emerald-500 h-full"
                    style={{ width: `${simulation.expectedTierSummary.safeProb * 100}%` }}
                    title="保"
                  />
                  <div
                    className="bg-slate-400 h-full"
                    style={{ width: `${simulation.expectedTierSummary.floorProb * 100}%` }}
                    title="兜底"
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>冲 {(simulation.expectedTierSummary.rushProb * 100).toFixed(0)}%</span>
                  <span>稳 {(simulation.expectedTierSummary.stableProb * 100).toFixed(0)}%</span>
                  <span>保 {(simulation.expectedTierSummary.safeProb * 100).toFixed(0)}%</span>
                  <span>兜底 {(simulation.expectedTierSummary.floorProb * 100).toFixed(0)}%</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* 志愿表 Linter 静态排雷审计器 */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              志愿表 Linter 排雷审计器
            </h3>
            <div className="flex items-center gap-1.5 text-xs">
              <span
                className={`px-2 py-0.5 rounded-full font-semibold ${
                  errorCount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                红灯 {errorCount}
              </span>
              <span className="px-2 py-0.5 rounded-full font-semibold bg-amber-100 text-amber-800">
                黄灯 {warnCount}
              </span>
            </div>
          </div>

          {lintIssues.length === 0 ? (
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              全部静态排雷规则通过！未发现选科冲突、梯度倒挂、高危退档或滑档风险。
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {lintIssues.map((issue) => {
                const isErr = issue.severity === 'error';
                return (
                  <div
                    key={issue.id}
                    className={`rounded-lg border p-3 text-xs space-y-1 ${
                      isErr
                        ? 'bg-rose-50/70 border-rose-200 text-rose-950'
                        : 'bg-amber-50/70 border-amber-200 text-amber-950'
                    }`}
                  >
                    <div className="font-bold flex items-start gap-1.5">
                      {isErr ? (
                        <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <span>{issue.title}</span>
                    </div>
                    <p className="text-[11px] opacity-90 leading-relaxed">{issue.detail}</p>
                    <p className="text-[11px] font-medium pt-0.5">
                      建议：{issue.suggestion}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
