import React, { useMemo, useState } from 'react';
import {
  Download,
  Upload,
  Printer,
  CheckCircle2,
  AlertOctagon,
  RotateCcw,
  Scale,
} from 'lucide-react';
import { lintPortfolio } from '@shared/portfolioLinter';
import { runPortfolioMonteCarlo } from '@shared/monteCarlo';
import type {
  BrochureAuditReport,
  CandidateProfile,
  GroupEvaluation,
  ImportValidationIssue,
  PortfolioPlan,
} from '@shared/types';
import { api, isStaticShareMode } from '../api';

interface DataImportCompareTabProps {
  candidate: CandidateProfile;
  plans: PortfolioPlan[];
  evaluationMap: Map<string, GroupEvaluation>;
  brochureReports: Record<string, BrochureAuditReport>;
  onDataChanged: () => void;
}

export const DataImportCompareTab: React.FC<DataImportCompareTabProps> = ({
  candidate,
  plans,
  evaluationMap,
  brochureReports,
  onDataChanged,
}) => {
  const [importKind, setImportKind] = useState<'major-details' | 'major-groups' | 'rank-bands'>(
    'major-details',
  );
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [csvText, setCsvText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<ImportValidationIssue[]>([]);
  const [importing, setImporting] = useState(false);

  // 并排对比当前考生的全部志愿方案
  const comparisonRows = useMemo(() => {
    return plans.map((plan) => {
      const sim = runPortfolioMonteCarlo(plan.slots, evaluationMap, candidate, 2500);
      const issues = lintPortfolio(plan.slots, evaluationMap, candidate, sim, brochureReports);
      const evals = plan.slots
        .map((s) => evaluationMap.get(s.groupId))
        .filter((e): e is GroupEvaluation => Boolean(e));
      const avgPurity =
        evals.length > 0
          ? Math.round(evals.reduce((acc, e) => acc + e.purityPct, 0) / evals.length)
          : 0;
      const avgPrestige =
        evals.length > 0
          ? Math.round(
              evals.reduce((acc, e) => acc + e.scoreBreakdown.prestige, 0) / evals.length,
            )
          : 0;

      return {
        plan,
        sim,
        errorCount: issues.filter((i) => i.severity === 'error').length,
        warnCount: issues.filter((i) => i.severity === 'warning').length,
        avgPurity,
        avgPrestige,
      };
    });
  }, [plans, evaluationMap, candidate, brochureReports]);

  const handleFilePick = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleImportSubmit = async () => {
    setImporting(true);
    setStatusMsg(null);
    setValidationErrors([]);
    try {
      if (importKind === 'rank-bands') {
        const res = await api.importRankBands(csvText);
        setStatusMsg(`成功校验并导入 ${res.acceptedRows.length} 条一分一段记录！`);
      } else if (importKind === 'major-details') {
        const res = await api.importMajorDetails(csvText, importMode);
        setStatusMsg(
          `成功校验并聚合导入 ${res.acceptedRows.length} 个专业组（共 ${res.totalRows} 条具体专业 25/26 实录明细）！`,
        );
      } else {
        const res = await api.importMajorGroups(csvText, importMode);
        setStatusMsg(`成功校验并导入 ${res.acceptedRows.length} 条院校专业组数据！`);
      }
      setCsvText('');
      onDataChanged();
    } catch (err: unknown) {
      if (typeof err === 'object' && err && 'issues' in err) {
        const result = err as { issues: ImportValidationIssue[] };
        setValidationErrors(result.issues);
        setStatusMsg(`数据校验未通过（发现 ${result.issues.length} 处错误），已拒绝写入以防脏数据污染。`);
      } else {
        setStatusMsg('导入失败，请检查 CSV 表头和编码格式（推荐使用 UTF-8）。');
      }
    } finally {
      setImporting(false);
    }
  };

  const handleExportMarkdown = (plan: PortfolioPlan) => {
    const activePt = candidate.scenarios[candidate.activeScenario];
    const lines = [
      `# 2027 高考志愿填报核对单 — ${candidate.name}`,
      '',
      `- **报考省份**：${candidate.province === 'SN' ? '陕西省' : '湖南省'}（3+1+2 院校专业组）`,
      `- **选科组合**：${candidate.subjects.join(' + ')}`,
      `- **推演情景**：${activePt.label}（${activePt.score} 分 / 省内约 ${activePt.rank} 名）`,
      `- **方案名称**：${plan.name}`,
      '',
      '| 志愿序号 | 高校名称 | 专业组 | 预测位次 | 档位 | 纯净度 | 服从调剂 | 组内专业排序 |',
      '|---:|---|---|---:|---|---:|---|---|',
    ];
    for (const s of [...plan.slots].sort((a, b) => a.order - b.order)) {
      const ev = evaluationMap.get(s.groupId);
      if (!ev) continue;
      const mMap = new Map(ev.group.majors.map((m) => [m.majorCode, m.name]));
      const mNames = s.majorOrder.map((c, idx) => `${idx + 1}.${mMap.get(c) ?? c}`).join(' / ');
      lines.push(
        `| ${s.order} | ${ev.group.universityName} | ${ev.group.groupCode} | ${ev.projectedMinRank} | ${ev.strategyTag} | ${ev.purityPct}% | ${s.obeyAdjustment ? '是' : '否(高危)'} | ${mNames} |`,
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `2027志愿核对单-${plan.name}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetDemo = async () => {
    await api.resetDemo();
    setStatusMsg('已恢复默认预演演示数据集。');
    onDataChanged();
  };

  return (
    <div className="space-y-5">
      {/* 1. 多方案并排对比矩阵 */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Scale className="w-4 h-4 text-indigo-600" />
            多套志愿方案并排对比（家庭决策共识表）
          </h2>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            打印当前对比页
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3">方案名称</th>
                <th className="py-2.5 px-3">志愿数</th>
                <th className="py-2.5 px-3">安全录取率</th>
                <th className="py-2.5 px-3">滑档/退档率</th>
                <th className="py-2.5 px-3">调剂进坑 CVaR</th>
                <th className="py-2.5 px-3">平均纯净度</th>
                <th className="py-2.5 px-3">平均院校分</th>
                <th className="py-2.5 px-3">Linter 审计</th>
                <th className="py-2.5 px-3 no-print">导出核对单</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparisonRows.map((row) => (
                <tr key={row.plan.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">{row.plan.name}</td>
                  <td className="py-2.5 px-3">{row.plan.slots.length} 组</td>
                  <td className="py-2.5 px-3 font-bold text-emerald-700">
                    {(row.sim.overallAdmitProb * 100).toFixed(1)}%
                  </td>
                  <td
                    className={`py-2.5 px-3 font-bold ${
                      row.sim.slipOutProb > 0.03 ? 'text-rose-600' : 'text-slate-700'
                    }`}
                  >
                    {(row.sim.slipOutProb * 100).toFixed(1)}%
                  </td>
                  <td
                    className={`py-2.5 px-3 font-semibold ${
                      row.sim.overallPoisonRisk > 0.1 ? 'text-amber-700' : 'text-slate-700'
                    }`}
                  >
                    {(row.sim.overallPoisonRisk * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3">{row.avgPurity}%</td>
                  <td className="py-2.5 px-3">{row.avgPrestige}</td>
                  <td className="py-2.5 px-3">
                    <span className="text-rose-700 font-semibold">红 {row.errorCount}</span>
                    <span className="mx-1 text-slate-300">/</span>
                    <span className="text-amber-700 font-semibold">黄 {row.warnCount}</span>
                  </td>
                  <td className="py-2.5 px-3 no-print">
                    <button
                      type="button"
                      onClick={() => handleExportMarkdown(row.plan)}
                      className="inline-flex items-center gap-1 text-indigo-700 hover:underline font-medium cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      导出 .md
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. 窄带数据导入中心（原则 10 强校验） */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4 shadow-xs no-print">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-indigo-600" />
              2027 官方数据窄带导入中心（强 Schema 校验防脏数据）
            </h2>
            <p className="text-xs text-slate-600">
              只需整理考生预估位次上下 ±40% 区间（约 150~300 个专业组）的官方数据并按模板导入，即可在 2027 年 6 月出分后 2 小时内切换为 100% 真实终版决策。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => api.downloadCsvTemplate('rank-band')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              下载一分一段模板
            </button>
            <button
              type="button"
              onClick={() => api.downloadCsvTemplate('major-detail')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              下载物理类逐专业明细模板（推荐）
            </button>
            <button
              type="button"
              onClick={() => api.downloadCsvTemplate('major-group')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              下载专业组模板
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 text-amber-800 hover:bg-amber-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              恢复预演数据
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700">导入类型：</span>
            <button
              type="button"
              onClick={() => setImportKind('major-details')}
              className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                importKind === 'major-details'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              物理类逐专业 25/26 实录明细 CSV（推荐）
            </button>
            <button
              type="button"
              onClick={() => setImportKind('major-groups')}
              className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                importKind === 'major-groups'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              院校专业组汇总 CSV
            </button>
            <button
              type="button"
              onClick={() => setImportKind('rank-bands')}
              className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                importKind === 'rank-bands'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              省一分一段表 CSV
            </button>
          </div>

          {importKind !== 'rank-bands' && (
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">写入模式：</span>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="radio"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                />
                按 ID 增量合并
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="radio"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                />
                替换同省全部预演数据
              </label>
            </div>
          )}

          <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            选择本地 .csv 文件
            <input
              type="file"
              accept=".csv,.tsv,.txt"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0])}
            />
          </label>
        </div>

        <textarea
          rows={6}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder="可直接选择 .csv 文件，或将 Excel 表格内容复制粘贴至此处（支持逗号或制表符分隔）..."
          className="w-full font-mono text-xs border border-slate-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={importing || !csvText.trim()}
            onClick={handleImportSubmit}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
          >
            {importing ? '正在执行 Schema 强校验...' : '校验并导入工作台'}
          </button>
          {statusMsg && (
            <span
              className={`text-xs font-medium inline-flex items-center gap-1 ${
                validationErrors.length > 0 ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {validationErrors.length > 0 ? (
                <AlertOctagon className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              {statusMsg}
            </span>
          )}
        </div>

        {validationErrors.length > 0 && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 space-y-1 text-xs text-rose-900 max-h-48 overflow-y-auto">
            {validationErrors.map((err, i) => (
              <div key={i}>
                第 {err.row} 行 · 字段 <code>{err.field}</code>：{err.message}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. 个人档案隐私隔离说明与 JSON 一键备份/恢复（换设备或防清缓存丢失） */}
      <div className="bg-white rounded-xl border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs no-print">
        <div className="space-y-0.5 text-xs">
          <div className="font-bold text-emerald-950">
            个人档案本地隐私备份（JSON）·{' '}
            {isStaticShareMode()
              ? '当前为纯前端浏览器独立存储模式（每人互不干扰）'
              : '当前为本机工作站服务模式'}
          </div>
          <p className="text-slate-600">
            所有模考分数、志愿方案与自定义导入仅保存在您自己的设备中（导出备份会自动剔除 API Key）。换电脑/手机或清理浏览器缓存前可随时导出存档。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={async () => {
              const json = await api.exportPersonalBackupJson();
              const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `gaokao-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
              setStatusMsg('已导出个人完整档案 JSON 备份（不含任何 API Key）。');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            导出个人备份 (.json)
          </button>
          {isStaticShareMode() && (
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold hover:bg-emerald-100 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              导入恢复备份 (.json)
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = async () => {
                    try {
                      const info = await api.importPersonalBackupJson(String(reader.result || ''));
                      setStatusMsg(
                        `已恢复个人档案备份（${info.candidates} 名考生 · ${info.plans} 套方案 · ${info.majorGroups} 个专业组）。`,
                      );
                      onDataChanged();
                    } catch (err: unknown) {
                      const msg = (err as { error?: string })?.error || '备份文件格式无效';
                      setStatusMsg(msg);
                    }
                  };
                  reader.readAsText(file, 'utf-8');
                }}
              />
            </label>
          )}
        </div>
      </div>
    </div>
  );
};
