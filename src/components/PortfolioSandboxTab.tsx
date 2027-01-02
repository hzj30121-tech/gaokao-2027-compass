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
  ClipboardCheck,
  Copy,
  Check,
} from 'lucide-react';
import {
  formatPortfolioSafetyBand,
  formatRelativeConfidence,
} from '@shared/backtest2026';
import { PROVENANCE_META, resolveGroupProvenance } from '@shared/dataProvenance';
import {
  buildAiDueDiligencePrompt,
  createEmptySoftDiligence,
  SOFT_CHECK_ITEMS,
  SOFT_STATUS_META,
  summarizeSoftDiligence,
} from '@shared/softDueDiligence';
import type {
  CandidateProfile,
  EliteStrategyPreset,
  GroupEvaluation,
  LintIssue,
  MonteCarloResult,
  PortfolioPlan,
  PortfolioSlot,
  SoftCheckKey,
  SoftDueDiligenceRecord,
} from '@shared/types';
import type { ProvinceRuleConfig } from '@shared/provinceRules';

interface PortfolioSandboxTabProps {
  candidate: CandidateProfile;
  rule: ProvinceRuleConfig;
  plans: PortfolioPlan[];
  activePlan: PortfolioPlan | undefined;
  evaluationMap: Map<string, GroupEvaluation>;
  simulation: MonteCarloResult | null;
  lintIssues: LintIssue[];
  auditedBrochureCount: number;
  batchAuditing: boolean;
  softDiligence: Record<string, SoftDueDiligenceRecord>;
  onSelectPlan: (id: string) => void;
  onDeletePlan: (id: string) => void;
  onUpdateSlots: (slots: PortfolioSlot[]) => void;
  onGenerateElitePreset: (preset: EliteStrategyPreset) => void;
  onBatchAuditBrochures: () => void;
  onSaveSoftDiligence: (groupId: string, record: SoftDueDiligenceRecord) => Promise<void>;
}

export const PortfolioSandboxTab: React.FC<PortfolioSandboxTabProps> = ({
  candidate,
  rule,
  plans,
  activePlan,
  evaluationMap,
  simulation,
  lintIssues,
  auditedBrochureCount,
  batchAuditing,
  softDiligence,
  onSelectPlan,
  onDeletePlan,
  onUpdateSlots,
  onGenerateElitePreset,
  onBatchAuditBrochures,
  onSaveSoftDiligence,
}) => {
  const [expandedSlotId, setExpandedSlotId] = useState<string | null>(null);
  const [expandedDiligenceId, setExpandedDiligenceId] = useState<string | null>(null);
  const [copiedPromptGroupId, setCopiedPromptGroupId] = useState<string | null>(null);
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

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

  const handleCycleSoftCheck = async (ev: GroupEvaluation, key: SoftCheckKey) => {
    const current = softDiligence[ev.group.id] ?? createEmptySoftDiligence(ev.group);
    const curStatus = current.checks[key] ?? 'unchecked';
    const nextStatus = SOFT_STATUS_META[curStatus].next;
    await onSaveSoftDiligence(ev.group.id, {
      ...current,
      checks: { ...current.checks, [key]: nextStatus },
      notes: draftNotes[ev.group.id] ?? current.notes,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const handleSaveNote = async (ev: GroupEvaluation) => {
    const current = softDiligence[ev.group.id] ?? createEmptySoftDiligence(ev.group);
    const text = (draftNotes[ev.group.id] ?? current.notes).trim();
    await onSaveSoftDiligence(ev.group.id, {
      ...current,
      notes: text,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const handleCopyAiPrompt = async (ev: GroupEvaluation) => {
    const prompt = buildAiDueDiligencePrompt(ev.group, candidate);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPromptGroupId(ev.group.id);
      setTimeout(() => {
        setCopiedPromptGroupId((cur) => (cur === ev.group.id ? null : cur));
      }, 2200);
    } catch {
      // 兼容不支持 clipboard API 的旧环境
      window.prompt('复制下方 AI 反滤镜尽调提示词，粘贴到 Gemini / DeepSeek 联网核查：', prompt);
    }
  };

  const errorCount = lintIssues.filter((i) => i.severity === 'error').length;
  const warnCount = lintIssues.filter((i) => i.severity === 'warning').length;
  const safetyBand = simulation
    ? formatPortfolioSafetyBand(
        simulation.overallAdmitProb,
        simulation.slipOutProb,
        simulation.overallPoisonRisk,
      )
    : null;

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
              const isDiligenceOpen = expandedDiligenceId === slot.groupId;
              const majorByCode = new Map(ev.group.majors.map((m) => [m.majorCode, m]));
              const prov = resolveGroupProvenance(ev.group);
              const relConf = formatRelativeConfidence(
                sim?.standaloneProb ?? ev.standaloneAdmitProb,
                ev.diffReport.confidence,
              );
              const sdRecord = softDiligence[ev.group.id];
              const sdSummary = summarizeSoftDiligence(sdRecord);

              return (
                <div
                  key={`${slot.groupId}-${slot.order}`}
                  className={`bg-white rounded-xl border p-3.5 shadow-xs transition-colors ${
                    sdSummary.blockerCount > 0
                      ? 'border-rose-300 bg-rose-50/20'
                      : 'border-slate-200 hover:border-indigo-200'
                  }`}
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
                          {sdSummary.blockerCount > 0 && (
                            <span className="text-[11px] px-1.5 py-0.5 rounded bg-rose-600 text-white font-semibold">
                              软排雷否决 ({sdSummary.blockerLabels.join('/')})
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                          <span>预测位次：{ev.projectedMinRank.toLocaleString()}</span>
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[11px] font-semibold ${relConf.badgeClass}`}
                            title={`去伪精确区间表达（模拟参考点值 ${relConf.rawPctText}，按置信度「${ev.diffReport.confidence}」自动展宽区间）`}
                          >
                            {relConf.bandLabel} {relConf.rangeText}
                          </span>
                          <span
                            className="text-indigo-700 text-[11px]"
                            title="考虑前面平行志愿拦截后的本序位落点占比（模拟参考点值）"
                          >
                            序位落点：~{((sim?.effectiveAdmitProb ?? 0) * 100).toFixed(0)}%
                          </span>
                          {sim && sim.poisonAdjustmentRisk > 0.05 && (
                            <span className="text-rose-600 font-medium">
                              调剂进坑险：~{(sim.poisonAdjustmentRisk * 100).toFixed(0)}%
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

                      <div className="flex flex-wrap items-center justify-end gap-2 text-xs">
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
                          onClick={() =>
                            setExpandedDiligenceId(isDiligenceOpen ? null : slot.groupId)
                          }
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border cursor-pointer text-[11px] font-medium ${
                            sdSummary.blockerCount > 0
                              ? 'bg-rose-50 border-rose-300 text-rose-700'
                              : sdSummary.cautionCount > 0
                                ? 'bg-amber-50 border-amber-300 text-amber-800'
                                : sdSummary.checkedCount > 0
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-indigo-700'
                          }`}
                          title="招生章程之外的 5 项软排雷尽调（校区住宿 / 转专业 / 分流 / 保研校风 / 底线舆情）"
                        >
                          <ClipboardCheck className="w-3 h-3" />
                          软排雷 {sdSummary.checkedCount}/{sdSummary.total}
                        </button>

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

                  {/* 展开 A：终选校 5 项软排雷尽调卡 + 一键复制 AI 反滤镜提示词 */}
                  {isDiligenceOpen && (
                    <div className="mt-3 pt-3 border-t border-indigo-100 bg-indigo-50/30 rounded-lg p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                          <ClipboardCheck className="w-4 h-4 text-indigo-600" />
                          终选校软排雷尽调卡（点击状态标签循环切换：待核查 → 通过 → 存疑 → 一票否决）
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyAiPrompt(ev)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          {copiedPromptGroupId === ev.group.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              已复制尽调提示词（贴给 Gemini / DeepSeek）
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              一键复制 AI 反滤镜尽调提示词
                            </>
                          )}
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        {SOFT_CHECK_ITEMS.map((item) => {
                          const curStatus = sdRecord?.checks[item.key] ?? 'unchecked';
                          const meta = SOFT_STATUS_META[curStatus];
                          return (
                            <div
                              key={item.key}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
                            >
                              <div className="space-y-0.5 flex-1">
                                <div className="font-semibold text-slate-900">{item.label}</div>
                                <div className="text-[11px] text-slate-600">{item.question}</div>
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleCycleSoftCheck(ev, item.key)}
                                className={`shrink-0 px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${meta.badgeClass}`}
                                title={`风险提示：${item.redFlagHint}`}
                              >
                                {meta.label}
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={draftNotes[ev.group.id] ?? sdRecord?.notes ?? ''}
                          onChange={(e) =>
                            setDraftNotes((prev) => ({
                              ...prev,
                              [ev.group.id]: e.target.value,
                            }))
                          }
                          placeholder="家长核验备忘（如：大一在长安校区，转专业需前15%，4人间有空调独卫）..."
                          className="flex-1 min-w-[220px] text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveNote(ev)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900 cursor-pointer"
                        >
                          保存备忘
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 展开 B：组内最多 6 专业志愿排序 */}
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

      {/* 右侧 5 列：蒙特卡洛风险仪表盘（相对把握度区间表达） + Linter 排雷审计器 */}
      <div className="lg:col-span-5 space-y-4">
        {/* 蒙特卡洛模拟器结果卡片 */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-indigo-600" />
              蒙特卡洛相对把握度模拟（{simulation?.iterations.toLocaleString() ?? 4000} 次）
            </h3>
            <span className="text-[11px] text-slate-500">
              位次基准：{simulation?.candidateRank.toLocaleString() ?? '-'} 名
            </span>
          </div>

          {simulation && safetyBand && (
            <>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5">
                  <div className="text-[11px] text-emerald-700">全表相对把握度</div>
                  <div className="text-base font-extrabold text-emerald-900 mt-0.5">
                    {safetyBand.admitLabel}
                  </div>
                  <div className="text-xs font-bold text-emerald-700">{safetyBand.admitRangeText}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    点值参考 {(simulation.overallAdmitProb * 100).toFixed(1)}%
                  </div>
                </div>
                <div
                  className={`rounded-lg border p-2.5 ${
                    safetyBand.slipTone === 'danger'
                      ? 'bg-rose-50 border-rose-300'
                      : safetyBand.slipTone === 'warn'
                        ? 'bg-amber-50 border-amber-300'
                        : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="text-[11px] text-slate-600">全表滑档风险</div>
                  <div
                    className={`text-base font-extrabold mt-0.5 ${
                      safetyBand.slipTone === 'danger'
                        ? 'text-rose-700'
                        : safetyBand.slipTone === 'warn'
                          ? 'text-amber-800'
                          : 'text-slate-900'
                    }`}
                  >
                    {safetyBand.slipLabel}
                  </div>
                  <div className="text-xs font-bold text-slate-700">{safetyBand.slipRangeText}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    点值 {(simulation.slipOutProb * 100).toFixed(1)}%
                    {simulation.rejectSlipProb > 0.005
                      ? ` · 退档 ${(simulation.rejectSlipProb * 100).toFixed(1)}%`
                      : ''}
                  </div>
                </div>
                <div
                  className={`rounded-lg border p-2.5 ${
                    safetyBand.poisonTone === 'danger'
                      ? 'bg-rose-50 border-rose-300'
                      : safetyBand.poisonTone === 'warn'
                        ? 'bg-amber-50 border-amber-300'
                        : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="text-[11px] text-slate-600">调剂进坑风险</div>
                  <div
                    className={`text-base font-extrabold mt-0.5 ${
                      safetyBand.poisonTone === 'danger'
                        ? 'text-rose-700'
                        : safetyBand.poisonTone === 'warn'
                          ? 'text-amber-800'
                          : 'text-slate-900'
                    }`}
                  >
                    {safetyBand.poisonLabel}
                  </div>
                  <div className="text-xs font-bold text-slate-700">
                    ~{(simulation.overallPoisonRisk * 100).toFixed(0)}%
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">CVaR 区间估算</div>
                </div>
              </div>

              <div className="text-[11px] text-slate-500 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200">
                去伪精确提示：投档线属全体考生博弈结果，上述区间仅表示基于历史波动的<strong>相对把握度</strong>，切勿把小数点后一位当成精确录取率。
              </div>

              {/* 冲稳保预期落点条 */}
              <div className="space-y-1.5 pt-1">
                <div className="text-xs font-medium text-slate-700">预期录取档位分布</div>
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
              全部静态排雷规则通过！未发现选科冲突、梯度倒挂、高危退档、未核验预演数据或软排雷否决项。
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
