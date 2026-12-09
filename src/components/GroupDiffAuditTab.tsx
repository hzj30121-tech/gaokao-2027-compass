import React, { useState } from 'react';
import { GitCompareArrows, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { GroupEvaluation } from '@shared/types';
import type { ProvinceRuleConfig } from '@shared/provinceRules';

interface GroupDiffAuditTabProps {
  rule: ProvinceRuleConfig;
  evaluations: GroupEvaluation[];
  highlightGroupId: string | null;
}

export const GroupDiffAuditTab: React.FC<GroupDiffAuditTabProps> = ({
  rule,
  evaluations,
  highlightGroupId,
}) => {
  const [onlyChanged, setOnlyChanged] = useState(false);

  const list = evaluations
    .filter((e) => !onlyChanged || e.diffReport.hasStructuralShift || e.diffReport.confidence !== '高')
    .sort((a, b) => {
      if (a.group.id === highlightGroupId) return -1;
      if (b.group.id === highlightGroupId) return 1;
      const confScore = { 低: 0, 中: 1, 高: 2 };
      return confScore[a.diffReport.confidence] - confScore[b.diffReport.confidence];
    });

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <GitCompareArrows className="w-4 h-4 text-indigo-600" />
            {rule.name}院校专业组 Git-Diff 变迁审计台
          </h2>
          <p className="text-xs text-slate-600">
            对比 {rule.comparableStartYear}~2026 历史专业组与 2027 计划的专业集合增删、计划数增减与老高考等效位次偏差，防止“拿去年混组低位次误判今年纯热门组”。
          </p>
        </div>

        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyChanged}
            onChange={(e) => setOnlyChanged(e.target.checked)}
            className="accent-indigo-600"
          />
          仅看存在拆并组 / 中低置信度专业组
        </label>
      </div>

      <div className="space-y-3">
        {list.map((ev) => {
          const { group, diffReport } = ev;
          const isHighlighted = group.id === highlightGroupId;
          return (
            <div
              key={group.id}
              className={`bg-white rounded-xl border p-4 space-y-3 shadow-xs ${
                isHighlighted
                  ? 'border-indigo-500 ring-2 ring-indigo-200'
                  : diffReport.hasStructuralShift
                    ? 'border-amber-300'
                    : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-slate-900">
                    {group.universityName} {group.groupCode}
                  </span>
                  <span className="text-xs text-slate-500">{group.groupName}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      diffReport.confidence === '低'
                        ? 'bg-rose-100 text-rose-700'
                        : diffReport.confidence === '中'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    置信度：{diffReport.confidence}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  <span>
                    对比口径：{diffReport.fromYear ?? '无'} → {diffReport.toYear}
                  </span>
                  <span>
                    计划变化：
                    <strong
                      className={
                        diffReport.planChangePct <= -20
                          ? 'text-rose-600'
                          : diffReport.planChangePct >= 20
                            ? 'text-emerald-600'
                            : 'text-slate-800'
                      }
                    >
                      {diffReport.planDelta >= 0 ? '+' : ''}
                      {diffReport.planDelta} 人（{diffReport.planChangePct >= 0 ? '+' : ''}
                      {diffReport.planChangePct}%）
                    </strong>
                  </span>
                  {group.oldGaokaoRefRank && (
                    <span>
                      老高考等效位次参照：<strong>{group.oldGaokaoRefRank.toLocaleString()}</strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Git-Diff 专业增删展示 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs font-mono">
                <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-2.5">
                  <div className="font-sans font-semibold text-emerald-800 mb-1">
                    + 新增专业 ({diffReport.addedMajors.length})
                  </div>
                  {diffReport.addedMajors.length === 0 ? (
                    <span className="text-slate-400 font-sans">无新增</span>
                  ) : (
                    diffReport.addedMajors.map((m) => (
                      <div key={m} className="text-emerald-900">
                        + {m}
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-lg bg-rose-50/70 border border-rose-200 p-2.5">
                  <div className="font-sans font-semibold text-rose-800 mb-1">
                    - 移出/拆出专业 ({diffReport.removedMajors.length})
                  </div>
                  {diffReport.removedMajors.length === 0 ? (
                    <span className="text-slate-400 font-sans">无移出</span>
                  ) : (
                    diffReport.removedMajors.map((m) => (
                      <div key={m} className="text-rose-800 line-through">
                        - {m}
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                  <div className="font-sans font-semibold text-slate-700 mb-1">
                    = 稳定保留专业 ({diffReport.retainedMajors.length})
                  </div>
                  {diffReport.retainedMajors.map((m) => (
                    <div key={m} className="text-slate-700">
                      = {m}
                    </div>
                  ))}
                </div>
              </div>

              {/* 预警结论 */}
              {diffReport.warnings.length > 0 ? (
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 space-y-1 text-xs text-amber-950">
                  {diffReport.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-emerald-700 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  专业组构成与招生规模保持稳定，历史位次可直接作为主力参考。
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
