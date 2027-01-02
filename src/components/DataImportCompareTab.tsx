import React, { useMemo, useState } from 'react';
import {
  Download,
  Upload,
  Printer,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  RotateCcw,
  Scale,
  FileSpreadsheet,
  Sparkles,
  ShieldCheck,
  BarChart3,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  formatPortfolioSafetyBand,
  formatRelativeConfidence,
  runBacktest2025To2026,
} from '@shared/backtest2026';
import { auditPlanProvenance, resolveGroupProvenance } from '@shared/dataProvenance';
import { lintPortfolio } from '@shared/portfolioLinter';
import { runPortfolioMonteCarlo } from '@shared/monteCarlo';
import { summarizeSoftDiligence } from '@shared/softDueDiligence';
import { parseXlsxToRecords } from '@shared/xlsxCodec';
import type { ProvincialCutoffCalibrationReport } from '@shared/officialCutoffCalibrator';
import type {
  BrochureAuditReport,
  CandidateProfile,
  GroupEvaluation,
  ImportValidationIssue,
  MajorGroup,
  PortfolioPlan,
  ProvinceCode,
  SoftDueDiligenceRecord,
} from '@shared/types';
import { recordsToTsv } from '../../server/csvImporter';
import { api, isStaticShareMode } from '../api';

interface DataImportCompareTabProps {
  candidate: CandidateProfile;
  plans: PortfolioPlan[];
  majorGroups: MajorGroup[];
  evaluationMap: Map<string, GroupEvaluation>;
  brochureReports: Record<string, BrochureAuditReport>;
  softDiligence: Record<string, SoftDueDiligenceRecord>;
  onDataChanged: () => void;
}

export const DataImportCompareTab: React.FC<DataImportCompareTabProps> = ({
  candidate,
  plans,
  majorGroups,
  evaluationMap,
  brochureReports,
  softDiligence,
  onDataChanged,
}) => {
  const [importKind, setImportKind] = useState<
    'official-cutoffs' | 'major-details' | 'major-groups' | 'rank-bands'
  >('official-cutoffs');
  const [officialProvince, setOfficialProvince] = useState<ProvinceCode>(candidate.province);
  const [officialYear, setOfficialYear] = useState<2025 | 2026 | 2027>(2026);
  const [calibrationReport, setCalibrationReport] =
    useState<ProvincialCutoffCalibrationReport | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [csvText, setCsvText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusIsError, setStatusIsError] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ImportValidationIssue[]>([]);
  const [mappedHeaders, setMappedHeaders] = useState<Record<string, string>>({});
  const [autoFixNotes, setAutoFixNotes] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [showBacktestTable, setShowBacktestTable] = useState(false);

  // 多 Sheet .xlsx 文件暂存状态（支持在界面点击切换工作表）
  const [xlsxBuffer, setXlsxBuffer] = useState<ArrayBuffer | null>(null);
  const [xlsxFileName, setXlsxFileName] = useState<string | null>(null);
  const [xlsxSheets, setXlsxSheets] = useState<string[]>([]);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [xlsxParseInfo, setXlsxParseInfo] = useState<string | null>(null);

  // 2025 -> 2026 严格样本外实录回测（仅采用 official_exact 双年实录组，杜绝数据泄漏）
  const backtestSummary = useMemo(
    () => runBacktest2025To2026(majorGroups, candidate.province),
    [majorGroups, candidate.province],
  );

  // 并排对比当前考生的全部志愿方案（含细粒度数据血缘审计 + 相对把握度区间 + 软排雷联动）
  const comparisonRows = useMemo(() => {
    return plans.map((plan) => {
      const sim = runPortfolioMonteCarlo(plan.slots, evaluationMap, candidate, 2500);
      const issues = lintPortfolio(
        plan.slots,
        evaluationMap,
        candidate,
        sim,
        brochureReports,
        undefined,
        softDiligence,
      );
      const provenance = auditPlanProvenance(plan.slots, evaluationMap);
      const safetyBand = formatPortfolioSafetyBand(
        sim.overallAdmitProb,
        sim.slipOutProb,
        sim.overallPoisonRisk,
      );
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
        safetyBand,
        provenance,
        errorCount: issues.filter((i) => i.severity === 'error').length,
        warnCount: issues.filter((i) => i.severity === 'warning').length,
        avgPurity,
        avgPrestige,
      };
    });
  }, [plans, evaluationMap, candidate, brochureReports, softDiligence]);

  const loadXlsxSheet = async (buf: ArrayBuffer, fileName: string, sheetIdx: number) => {
    const parsed = await parseXlsxToRecords(buf, sheetIdx);
    const tsv = recordsToTsv(parsed.rows);
    setXlsxBuffer(buf);
    setXlsxFileName(fileName);
    setXlsxSheets(parsed.sheetNames);
    setActiveSheetIdx(sheetIdx);
    setCsvText(tsv);
    const skippedMsg = parsed.skippedTitleRow
      ? `（已自动跳过首行标题“${parsed.skippedTitleRow}”）`
      : '';
    setXlsxParseInfo(
      `已解析 Excel 文件「${fileName}」· 工作表【${parsed.sheetName}】· 共 ${parsed.rows.length} 行数据${skippedMsg}。请核对导入类型后点击下方「校验并导入工作台」。`,
    );
    setStatusMsg(null);
    setStatusIsError(false);
    setValidationErrors([]);
  };

  const handleFilePick = async (file: File | undefined) => {
    if (!file) return;
    setValidationErrors([]);
    setMappedHeaders({});
    setAutoFixNotes([]);
    setCalibrationReport(null);
    const lower = file.name.toLowerCase();

    // 根据文件名自动识别省份与年份（用户仍可在下方按钮手动改选）
    if (file.name.includes('陕西')) setOfficialProvince('SN');
    else if (file.name.includes('湖南')) setOfficialProvince('HN');
    if (file.name.includes('2025')) setOfficialYear(2025);
    else if (file.name.includes('2027')) setOfficialYear(2027);
    else if (file.name.includes('2026')) setOfficialYear(2026);
    if (file.name.includes('投档')) setImportKind('official-cutoffs');

    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      try {
        const buf = await file.arrayBuffer();
        await loadXlsxSheet(buf, file.name, 0);
      } catch (err: unknown) {
        setXlsxBuffer(null);
        setXlsxFileName(null);
        setXlsxSheets([]);
        setXlsxParseInfo(null);
        setStatusIsError(true);
        setStatusMsg(err instanceof Error ? err.message : 'Excel 解析失败，请检查文件格式。');
      }
      return;
    }

    setXlsxBuffer(null);
    setXlsxFileName(null);
    setXlsxSheets([]);
    setXlsxParseInfo(null);
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
      setStatusIsError(false);
      setStatusMsg(`已读取文本表格「${file.name}」，支持中文表头自动映射，点击下方按钮执行强校验导入。`);
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleImportSubmit = async () => {
    setImporting(true);
    setStatusMsg(null);
    setStatusIsError(false);
    setValidationErrors([]);
    setMappedHeaders({});
    setAutoFixNotes([]);
    setCalibrationReport(null);
    try {
      if (importKind === 'official-cutoffs') {
        const report = await api.importOfficialCutoffs(
          csvText,
          officialProvince,
          officialYear,
          xlsxFileName ? `${xlsxFileName}（省考试院官方原表）` : undefined,
        );
        setCalibrationReport(report);
        setStatusMsg(
          `校准完成！解析物理类 ${report.physicsRowsParsed} 条官方投档记录，成功校准 ${report.matchedGroupsCount} 个院校专业组（新升级双年「官方实录」${report.upgradedToOfficialCount} 组）。`,
        );
      } else if (importKind === 'rank-bands') {
        const res = await api.importRankBands(csvText);
        setMappedHeaders(res.mappedHeaders ?? {});
        setAutoFixNotes(res.autoFixNotes ?? []);
        setStatusMsg(
          `成功校验并导入 ${res.acceptedRows.length} 条一分一段官方实录记录（血缘已升级为 official_exact）！`,
        );
      } else if (importKind === 'major-details') {
        const res = await api.importMajorDetails(csvText, importMode);
        setMappedHeaders(res.mappedHeaders ?? {});
        setAutoFixNotes(res.autoFixNotes ?? []);
        setStatusMsg(
          `成功校验并聚合导入 ${res.acceptedRows.length} 个专业组（共 ${res.totalRows} 条逐专业 25/26 官方实录明细）！`,
        );
      } else {
        const res = await api.importMajorGroups(csvText, importMode);
        setMappedHeaders(res.mappedHeaders ?? {});
        setAutoFixNotes(res.autoFixNotes ?? []);
        setStatusMsg(
          `成功校验并导入 ${res.acceptedRows.length} 条院校专业组官方实录数据！`,
        );
      }
      setCsvText('');
      setXlsxBuffer(null);
      setXlsxFileName(null);
      setXlsxSheets([]);
      setXlsxParseInfo(null);
      onDataChanged();
    } catch (err: unknown) {
      setStatusIsError(true);
      if (typeof err === 'object' && err && 'issues' in err) {
        const result = err as {
          issues: ImportValidationIssue[];
          mappedHeaders?: Record<string, string>;
          autoFixNotes?: string[];
        };
        setValidationErrors(result.issues);
        setMappedHeaders(result.mappedHeaders ?? {});
        setAutoFixNotes(result.autoFixNotes ?? []);
        setStatusMsg(
          `数据校验未通过（发现 ${result.issues.length} 处错误），已拒绝写入以防脏数据污染。`,
        );
      } else if (typeof err === 'object' && err && 'error' in err) {
        const result = err as { error: string; report?: ProvincialCutoffCalibrationReport };
        if (result.report) setCalibrationReport(result.report);
        setStatusMsg(result.error);
      } else {
        setStatusMsg('导入失败，请检查 Excel/CSV 表头是否完整（支持中文表头或下载上方中文模板）。');
      }
    } finally {
      setImporting(false);
    }
  };

  const handleExportMarkdown = (plan: PortfolioPlan) => {
    const activePt = candidate.scenarios[candidate.activeScenario];
    const provAudit = auditPlanProvenance(plan.slots, evaluationMap);
    const lines = [
      `# 2027 高考志愿填报核对单 — ${candidate.name}${provAudit.readyForFinalSubmit ? '（终版核对单）' : '（预演草稿·非终版）'}`,
      '',
    ];

    if (!provAudit.readyForFinalSubmit) {
      lines.push(
        `> ⚠️ **【非终版拦截警告 · 严禁直接用于正式填报】**`,
        `> 本方案当前包含 **${provAudit.demoSeedCount} 个内置预演参考组**、**${provAudit.proxyEquatedCount} 个等位校准/代理估算组**（官方实录 ${provAudit.officialExactCount}/${provAudit.totalSlots} 组）。`,
        `> 待核验/待替换槽位：${provAudit.unverifiedSlots.map((s) => `#${s.order} ${s.universityName}${s.groupCode}（${s.shortLabel}）`).join('、')}`,
        `> 2027 年 6 月正式填报前，务必在「方案对比与数据中心」导入省教育考试院官方 Excel/CSV 原表替换。`,
        '',
      );
    } else {
      lines.push(
        `> ✅ **数据血缘核验通过**：全表 ${provAudit.officialExactCount}/${provAudit.totalSlots} 个志愿槽位均为「官方实录」口径。`,
        '',
      );
    }

    lines.push(
      `- **报考省份**：${candidate.province === 'SN' ? '陕西省' : '湖南省'}（3+1+2 院校专业组）`,
      `- **选科组合**：${candidate.subjects.join(' + ')}`,
      `- **推演情景**：${activePt.label}（${activePt.score} 分 / 省内约 ${activePt.rank} 名）`,
      `- **方案名称**：${plan.name}`,
      `- **数据血缘汇总**：官方实录 ${provAudit.officialExactCount} 组 / 等位估算 ${provAudit.proxyEquatedCount} 组 / 预演参考 ${provAudit.demoSeedCount} 组`,
      '',
      '| 志愿序号 | 高校名称 | 专业组 | 预测位次 | 相对把握度 | 档位 | 数据血缘 | 软排雷 | 纯净度 | 服从调剂 | 组内专业排序 |',
      '|---:|---|---|---:|---|---|---|---|---:|---|---|',
    );
    for (const s of [...plan.slots].sort((a, b) => a.order - b.order)) {
      const ev = evaluationMap.get(s.groupId);
      if (!ev) continue;
      const prov = resolveGroupProvenance(ev.group);
      const rel = formatRelativeConfidence(ev.standaloneAdmitProb, ev.diffReport.confidence);
      const sdSum = summarizeSoftDiligence(softDiligence[s.groupId]);
      const sdText =
        sdSum.blockerCount > 0
          ? `一票否决(${sdSum.blockerLabels.join('/')})`
          : sdSum.cautionCount > 0
            ? `存疑(${sdSum.cautionLabels.join('/')})`
            : sdSum.checkedCount > 0
              ? `通过 ${sdSum.passCount}/${sdSum.total}`
              : '未核查';
      const mMap = new Map(ev.group.majors.map((m) => [m.majorCode, m.name]));
      const mNames = s.majorOrder.map((c, idx) => `${idx + 1}.${mMap.get(c) ?? c}`).join(' / ');
      lines.push(
        `| ${s.order} | ${ev.group.universityName} | ${ev.group.groupCode} | ${ev.projectedMinRank} | ${rel.bandLabel} ${rel.rangeText} | ${ev.strategyTag} | ${prov.shortLabel} | ${sdText} | ${ev.purityPct}% | ${s.obeyAdjustment ? '是' : '否(高危)'} | ${mNames} |`,
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `2027志愿核对单-${plan.name}${provAudit.readyForFinalSubmit ? '-终版' : '-预演草稿'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetDemo = async () => {
    await api.resetDemo();
    setStatusIsError(false);
    setStatusMsg('已恢复默认预演演示数据集。');
    onDataChanged();
  };

  const mappedHeaderEntries = Object.entries(mappedHeaders);

  return (
    <div className="space-y-5">
      {/* 1. 多方案并排对比矩阵 */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Scale className="w-4 h-4 text-indigo-600" />
            多套志愿方案并排对比（家庭决策共识表 · 相对把握度 + 血缘门禁）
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
                <th className="py-2.5 px-3">相对把握度区间</th>
                <th className="py-2.5 px-3">滑档风险</th>
                <th className="py-2.5 px-3">调剂进坑</th>
                <th className="py-2.5 px-3">数据血缘（终版门禁）</th>
                <th className="py-2.5 px-3">平均纯净度</th>
                <th className="py-2.5 px-3">Linter 审计</th>
                <th className="py-2.5 px-3 no-print">导出核对单</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparisonRows.map((row) => (
                <tr key={row.plan.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">{row.plan.name}</td>
                  <td className="py-2.5 px-3">{row.plan.slots.length} 组</td>
                  <td
                    className="py-2.5 px-3"
                    title={`模拟参考点值 ${(row.sim.overallAdmitProb * 100).toFixed(1)}%`}
                  >
                    <div className="font-bold text-emerald-700">
                      {row.safetyBand.admitLabel} · {row.safetyBand.admitRangeText}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      点值 {(row.sim.overallAdmitProb * 100).toFixed(1)}%
                    </div>
                  </td>
                  <td
                    className={`py-2.5 px-3 font-bold ${
                      row.safetyBand.slipTone === 'danger'
                        ? 'text-rose-600'
                        : row.safetyBand.slipTone === 'warn'
                          ? 'text-amber-700'
                          : 'text-slate-700'
                    }`}
                  >
                    <div>
                      {row.safetyBand.slipLabel} ({row.safetyBand.slipRangeText})
                    </div>
                  </td>
                  <td
                    className={`py-2.5 px-3 font-semibold ${
                      row.safetyBand.poisonTone !== 'safe' ? 'text-amber-700' : 'text-slate-700'
                    }`}
                  >
                    {row.safetyBand.poisonLabel} (~{(row.sim.overallPoisonRisk * 100).toFixed(0)}%)
                  </td>
                  <td className="py-2.5 px-3">
                    {row.provenance.readyForFinalSubmit ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                        <ShieldCheck className="w-3 h-3" />
                        100% 官方实录
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-emerald-700 font-semibold">
                          实录 {row.provenance.officialExactCount}
                        </span>
                        {row.provenance.proxyEquatedCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                            估算 {row.provenance.proxyEquatedCount}
                          </span>
                        )}
                        {row.provenance.demoSeedCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-semibold">
                            预演 {row.provenance.demoSeedCount}
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3">{row.avgPurity}%</td>
                  <td className="py-2.5 px-3">
                    <span className="text-rose-700 font-semibold">红 {row.errorCount}</span>
                    <span className="mx-1 text-slate-300">/</span>
                    <span className="text-amber-700 font-semibold">黄 {row.warnCount}</span>
                  </td>
                  <td className="py-2.5 px-3 no-print">
                    <button
                      type="button"
                      onClick={() => handleExportMarkdown(row.plan)}
                      className={`inline-flex items-center gap-1 hover:underline font-medium cursor-pointer ${
                        row.provenance.readyForFinalSubmit ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                      title={
                        row.provenance.readyForFinalSubmit
                          ? '全表均为官方实录，可导出正式终版核对单'
                          : '含未替换为官方实录的估算/预演组，导出文件将强制附带【非终版警告】'
                      }
                    >
                      <Download className="w-3.5 h-3.5" />
                      {row.provenance.readyForFinalSubmit ? '导出终版 .md' : '导出草稿 .md'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 1.5. 2025 -> 2026 官方实录样本外历史回测校准面板 */}
      <div className="bg-white rounded-xl border border-indigo-200/80 p-4 space-y-3 shadow-xs no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              2025→2026 官方实录样本外回测校准（{backtestSummary.provinceName} · 仅统计双年官方实录）
            </h2>
            <p className="text-xs text-slate-600">
              严格遮蔽 2026 数据，仅用 2025 实录预测 2026 真实投档位次，用于检验蒙特卡洛不确定度系数是否偏紧或偏松（导入更多官方双年实录后自动重算）。
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBacktestTable((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
          >
            {showBacktestTable ? (
              <>
                收起逐组回测明细 <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                展开逐组回测明细（{backtestSummary.sampleCount} 组） <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
            <div className="text-[11px] text-slate-500">双年官方样本</div>
            <div className="text-base font-extrabold text-slate-900">
              {backtestSummary.sampleCount} 组
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
            <div className="text-[11px] text-slate-500">中位绝对误差</div>
            <div className="text-base font-extrabold text-indigo-700">
              {backtestSummary.medianAbsPctError.toFixed(1)}%
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
            <div className="text-[11px] text-slate-500">2026 整体漂移</div>
            <div
              className={`text-base font-extrabold ${
                backtestSummary.meanSignedBiasPct < -3 ? 'text-amber-700' : 'text-slate-900'
              }`}
              title="负数表示 2026 实际位次比 2025 预测更靠前（热门理工收紧更难进）"
            >
              {backtestSummary.meanSignedBiasPct > 0 ? '+' : ''}
              {backtestSummary.meanSignedBiasPct.toFixed(1)}%
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
            <div className="text-[11px] text-slate-500">±1σ / ±2σ 覆盖率</div>
            <div className="text-base font-extrabold text-emerald-700">
              {backtestSummary.within1SigmaRate.toFixed(0)}% / {backtestSummary.within2SigmaRate.toFixed(0)}%
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
            <div className="text-[11px] text-slate-500">当前 / 建议波动系数</div>
            <div className="text-base font-extrabold text-slate-900">
              {backtestSummary.currentUncertaintyFactor.toFixed(2)} →{' '}
              <span className="text-indigo-700">
                {backtestSummary.recommendedUncertaintyFactor.toFixed(2)}
              </span>
            </div>
          </div>
          <div className="rounded-lg bg-indigo-50/70 border border-indigo-200 p-2.5">
            <div className="text-[11px] text-indigo-700">校准结论</div>
            <div className="text-sm font-extrabold text-indigo-950 mt-0.5">
              {backtestSummary.calibrationVerdict}
            </div>
          </div>
        </div>

        {backtestSummary.meanSignedBiasPct < -3 && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
            <strong>趋势提醒：</strong>
            {backtestSummary.provinceName} 2026 实录样本整体较 2025 出现约{' '}
            <strong>{Math.abs(backtestSummary.meanSignedBiasPct).toFixed(1)}%</strong>{' '}
            的位次收紧（头部理工/电力/电子类更难进），编排“稳/保”梯度时切勿盲目按旧年位次紧贴压线。
          </div>
        )}

        {showBacktestTable && backtestSummary.records.length > 0 && (
          <div className="overflow-x-auto max-h-72 overflow-y-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-2.5">高校与专业组</th>
                  <th className="py-2 px-2.5 text-right">2025实录</th>
                  <th className="py-2 px-2.5 text-right">模型预测2026</th>
                  <th className="py-2 px-2.5 text-right">±1σ带宽</th>
                  <th className="py-2 px-2.5 text-right">2026实录</th>
                  <th className="py-2 px-2.5 text-right">相对误差</th>
                  <th className="py-2 px-2.5 text-right">Z值</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {backtestSummary.records.map((rec) => (
                  <tr key={rec.groupId} className="hover:bg-slate-50">
                    <td className="py-1.5 px-2.5 font-medium text-slate-900">
                      {rec.universityName} <span className="text-indigo-700">{rec.groupCode}</span>
                    </td>
                    <td className="py-1.5 px-2.5 text-right">{rec.rank2025.toLocaleString()}</td>
                    <td className="py-1.5 px-2.5 text-right">{rec.predictedRank2026.toLocaleString()}</td>
                    <td className="py-1.5 px-2.5 text-right text-slate-500">±{rec.rankStdDev.toLocaleString()}</td>
                    <td className="py-1.5 px-2.5 text-right font-bold text-slate-900">
                      {rec.actualRank2026.toLocaleString()}
                    </td>
                    <td
                      className={`py-1.5 px-2.5 text-right font-semibold ${
                        rec.absPctError > 20 ? 'text-rose-600' : 'text-slate-700'
                      }`}
                    >
                      {rec.absPctError.toFixed(1)}%
                    </td>
                    <td
                      className={`py-1.5 px-2.5 text-right font-semibold ${
                        Math.abs(rec.zScore) > 2
                          ? 'text-rose-600'
                          : Math.abs(rec.zScore) > 1
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {rec.zScore > 0 ? `+${rec.zScore.toFixed(2)}` : rec.zScore.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 2. 窄带数据导入中心（支持 .xlsx 中文表格直拖 + 智能表头映射 + 强 Schema 校验） */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4 shadow-xs no-print">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
              2027 官方数据窄带导入中心（支持中文 Excel .xlsx 直导 · 自动清洗 · 强校验防脏数据）
            </h2>
            <p className="text-xs text-slate-600">
              直接拖入 Windows Excel / WPS 整理的 <strong>.xlsx</strong> 或 <strong>.csv</strong>
              （支持「院校名称、专业组代号、2026最低分、2026最低位次」等中文表头），系统自动剥离“分/名/元/省”单位并检测分位填反，通过强校验后自动标记为「官方实录」。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => api.downloadXlsxTemplate('major-detail')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              下载中文逐专业模板 (.xlsx 推荐)
            </button>
            <button
              type="button"
              onClick={() => api.downloadXlsxTemplate('major-group')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-medium cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              中文专业组模板 (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => api.downloadXlsxTemplate('rank-band')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              中文一分一段 (.xlsx)
            </button>
            <button
              type="button"
              onClick={() =>
                api.downloadCsvTemplate(
                  importKind === 'rank-bands'
                    ? 'rank-band'
                    : importKind === 'major-groups'
                      ? 'major-group'
                      : 'major-detail',
                )
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
              title="下载当前所选导入类型的英文标准 CSV 模板"
            >
              <Download className="w-3.5 h-3.5" />
              英文 CSV 模板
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
              onClick={() => setImportKind('official-cutoffs')}
              className={`px-2.5 py-1 rounded-lg border cursor-pointer font-semibold ${
                importKind === 'official-cutoffs'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
              }`}
            >
              省考试院官方投档表一键校准（直拖原表 .xlsx）
            </button>
            <button
              type="button"
              onClick={() => setImportKind('major-details')}
              className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                importKind === 'major-details'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              物理类逐专业 25/26 实录明细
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
              院校专业组汇总表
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
              省一分一段表
            </button>
          </div>

          {importKind === 'official-cutoffs' && (
            <div className="flex flex-wrap items-center gap-3 w-full rounded-lg bg-emerald-50/70 border border-emerald-200 px-3 py-2 text-emerald-950">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold">校准省份：</span>
                {(['SN', 'HN'] as ProvinceCode[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setOfficialProvince(p)}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      officialProvince === p
                        ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                        : 'bg-white text-slate-700 border-emerald-300 hover:bg-emerald-100'
                    }`}
                  >
                    {p === 'SN' ? '陕西 (SN)' : '湖南 (HN)'}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold">投档年份：</span>
                {([2026, 2025, 2027] as const).map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setOfficialYear(y)}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      officialYear === y
                        ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                        : 'bg-white text-slate-700 border-emerald-300 hover:bg-emerald-100'
                    }`}
                  >
                    {y} 年
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-emerald-800">
                支持直拖考试院官方《本科批第一次投档分数线》原表（自动跳过顶部合并标题与说明行、自动过滤历史类、自动归一化分校别称；依次导入 2025 与 2026 两张表后，全库匹配院校自动升级为「官方实录」）。
              </span>
            </div>
          )}

          {importKind !== 'rank-bands' && importKind !== 'official-cutoffs' && (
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
        </div>

        {/* 拖拽/点选 .xlsx & .csv 上传区 */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const dropped = e.dataTransfer.files?.[0];
            void handleFilePick(dropped);
          }}
          className={`rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
            dragOver
              ? 'border-indigo-500 bg-indigo-50/70'
              : 'border-slate-300 bg-slate-50/60 hover:border-indigo-300'
          }`}
        >
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer shadow-xs">
              <Upload className="w-3.5 h-3.5" />
              选择本地 .xlsx / .csv 文件
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.tsv,.txt"
                className="hidden"
                onChange={(e) => {
                  void handleFilePick(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            <span className="text-slate-600">
              或直接把 Windows Excel / WPS 表格文件拖拽到此处（纯本机解析，不上传任何云端）
            </span>
          </div>

          {xlsxSheets.length > 1 && xlsxBuffer && xlsxFileName && (
            <div className="mt-3 pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-slate-600 font-medium">检测到多个工作表，点击切换：</span>
              {xlsxSheets.map((sName, idx) => (
                <button
                  key={`${sName}-${idx}`}
                  type="button"
                  onClick={() => void loadXlsxSheet(xlsxBuffer, xlsxFileName, idx)}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                    idx === activeSheetIdx
                      ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {sName}
                </button>
              ))}
            </div>
          )}
        </div>

        {xlsxParseInfo && (
          <div className="rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-xs text-sky-900 flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-sky-600 shrink-0" />
            <span>{xlsxParseInfo}</span>
          </div>
        )}

        <textarea
          rows={6}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder="可直接拖拽/上传省考试院官方投档 .xlsx 或 .csv 原表，也可以从 Excel / WPS 全选复制后直接 Ctrl+V 粘贴至此处（自动识别中文表头与制表符）..."
          className="w-full font-mono text-xs border border-slate-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={importing || !csvText.trim()}
            onClick={handleImportSubmit}
            className={`px-4 py-2 rounded-lg text-white text-xs font-semibold disabled:opacity-40 cursor-pointer ${
              importKind === 'official-cutoffs'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {importing
              ? '正在执行官方投档表解析与校准...'
              : importKind === 'official-cutoffs'
                ? `一键校准${officialProvince === 'SN' ? '陕西' : '湖南'} ${officialYear} 全库官方投档线`
                : '校验并导入工作台'}
          </button>
          {statusMsg && (
            <span
              className={`text-xs font-medium inline-flex items-center gap-1 ${
                statusIsError || validationErrors.length > 0 ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {statusIsError || validationErrors.length > 0 ? (
                <AlertOctagon className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              {statusMsg}
            </span>
          )}
        </div>

        {/* 省考试院官方投档表一键校准结果摘要 */}
        {calibrationReport && (
          <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3 space-y-1.5 text-xs text-emerald-950">
            <div className="font-bold flex items-center gap-1.5 text-emerald-900">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              {calibrationReport.province === 'SN' ? '陕西省' : '湖南省'} {calibrationReport.year}{' '}
              官方投档线校准明细
            </div>
            <div className="flex flex-wrap gap-4 text-emerald-900">
              <span>
                解析物理类投档记录：<strong>{calibrationReport.physicsRowsParsed}</strong> 条
              </span>
              <span>
                命中并校准工作站专业组：<strong>{calibrationReport.matchedGroupsCount}</strong> 组
              </span>
              <span>
                新升级双年官方实录：<strong>{calibrationReport.upgradedToOfficialCount}</strong> 组
              </span>
            </div>
            {calibrationReport.unmatchedSample.length > 0 && (
              <div className="text-[11px] text-emerald-800">
                未在普通批投档表中出现的组（多为艺术类/提前批/综评单招院校，已诚实保持原血缘未篡改）：
                {calibrationReport.unmatchedSample.join('、')}
              </div>
            )}
          </div>
        )}

        {/* 自动映射与脏格式自愈审计透明报告 */}
        {(mappedHeaderEntries.length > 0 || autoFixNotes.length > 0) && (
          <div className="rounded-lg bg-amber-50/70 border border-amber-200 p-3 space-y-2 text-xs text-amber-950">
            <div className="font-bold flex items-center gap-1.5 text-amber-900">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              中文表头映射与自动清洗记录（全程透明可复核）
            </div>
            {mappedHeaderEntries.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {mappedHeaderEntries.map(([rawCol, stdCol]) => (
                  <span
                    key={rawCol}
                    className="px-2 py-0.5 rounded bg-white border border-amber-200 text-[11px]"
                  >
                    {rawCol} → <code>{stdCol}</code>
                  </span>
                ))}
              </div>
            )}
            {autoFixNotes.length > 0 && (
              <ul className="list-disc pl-4 space-y-0.5 text-amber-900">
                {autoFixNotes.slice(0, 8).map((note, idx) => (
                  <li key={idx} className="flex items-start gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{note}</span>
                  </li>
                ))}
                {autoFixNotes.length > 8 && (
                  <li className="text-amber-700">…其余 {autoFixNotes.length - 8} 条清洗记录已自动完成</li>
                )}
              </ul>
            )}
          </div>
        )}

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
              setStatusIsError(false);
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
                      setStatusIsError(false);
                      setStatusMsg(
                        `已恢复个人档案备份（${info.candidates} 名考生 · ${info.plans} 套方案 · ${info.majorGroups} 个专业组）。`,
                      );
                      onDataChanged();
                    } catch (err: unknown) {
                      setStatusIsError(true);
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
