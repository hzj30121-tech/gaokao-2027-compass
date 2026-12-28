import React, { useEffect, useState } from 'react';
import {
  FileSearch,
  ShieldCheck,
  AlertTriangle,
  Settings2,
  Sparkles,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type {
  BrochureAuditReport,
  BrochureFinding,
  LlmSettings,
  MajorGroup,
} from '@shared/types';
import { api } from '../api';

interface BrochureAgentTabProps {
  majorGroups: MajorGroup[];
  initialGroup: MajorGroup | null;
  llmSettings: LlmSettings & { hasApiKey?: boolean };
  onLlmSettingsUpdated: (next: LlmSettings & { hasApiKey?: boolean }) => void;
  onReportAudited?: (cacheKey: string, report: BrochureAuditReport) => void;
}

export const BrochureAgentTab: React.FC<BrochureAgentTabProps> = ({
  majorGroups,
  initialGroup,
  llmSettings,
  onLlmSettingsUpdated,
  onReportAudited,
}) => {
  const groupsWithBrochure = majorGroups.filter((g) => g.brochureText);
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    initialGroup?.id || groupsWithBrochure[0]?.id || '',
  );
  const [universityName, setUniversityName] = useState<string>(
    initialGroup?.universityName || groupsWithBrochure[0]?.universityName || '',
  );
  const [rawText, setRawText] = useState<string>(
    initialGroup?.brochureText || groupsWithBrochure[0]?.brochureText || '',
  );
  const [report, setReport] = useState<BrochureAuditReport | null>(null);
  const [activeFinding, setActiveFinding] = useState<BrochureFinding | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // LLM 配置折叠面板
  const [showLlmConfig, setShowLlmConfig] = useState(false);
  const [llmDraft, setLlmDraft] = useState<LlmSettings>({
    enabled: llmSettings.enabled,
    baseUrl: llmSettings.baseUrl,
    apiKey: '',
    model: llmSettings.model,
  });
  const [configSavedTip, setConfigSavedTip] = useState('');

  useEffect(() => {
    if (initialGroup) {
      setSelectedGroupId(initialGroup.id);
      setUniversityName(initialGroup.universityName);
      setRawText(
        initialGroup.brochureText ||
          `请从阳光高考网复制【${initialGroup.universityName}】2027年官方招生章程全文粘贴至此处，系统将自动提取单科限分、体检受限、学费、转专业及校区暗坑，并强制逐字溯源验真。`,
      );
      setReport(null);
      setActiveFinding(null);
    }
  }, [initialGroup]);

  const handleLoadGroupBrochure = (gid: string) => {
    setSelectedGroupId(gid);
    const g = majorGroups.find((x) => x.id === gid);
    if (g) {
      setUniversityName(g.universityName);
      setRawText(g.brochureText || '');
      setReport(null);
      setActiveFinding(null);
    }
  };

  const handleRunAudit = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.auditBrochure({
        universityName,
        rawText,
        groupId: selectedGroupId || undefined,
      });
      setReport(res);
      setActiveFinding(res.findings[0] ?? null);
      if (onReportAudited) {
        onReportAudited(selectedGroupId || `custom-${res.universityName}`, res);
      }
    } catch (err: unknown) {
      setErrorMsg(
        typeof err === 'object' && err && 'error' in err
          ? String((err as { error: string }).error)
          : '章程解析失败，请检查文本内容。',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveLlmSettings = async () => {
    const saved = await api.updateLlmSettings(llmDraft);
    onLlmSettingsUpdated(saved);
    setConfigSavedTip('配置已保存！');
    setTimeout(() => setConfigSavedTip(''), 2500);
  };

  // 原文高亮渲染器
  const renderHighlightedSource = () => {
    if (
      !activeFinding ||
      !activeFinding.quoteVerified ||
      activeFinding.startIndex < 0 ||
      activeFinding.endIndex <= activeFinding.startIndex
    ) {
      return <p className="whitespace-pre-wrap leading-7 text-slate-700">{rawText}</p>;
    }
    const before = rawText.slice(0, activeFinding.startIndex);
    const hit = rawText.slice(activeFinding.startIndex, activeFinding.endIndex);
    const after = rawText.slice(activeFinding.endIndex);
    return (
      <p className="whitespace-pre-wrap leading-7 text-slate-700">
        {before}
        <mark className="bg-amber-200 text-slate-950 font-semibold px-1 py-0.5 rounded ring-2 ring-amber-400">
          {hit}
        </mark>
        {after}
      </p>
    );
  };

  return (
    <div className="space-y-4">
      {/* 防幻觉双轨铁律声明 + 控制栏 */}
      <div className="bg-white rounded-xl border border-indigo-200 p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileSearch className="w-4 h-4 text-indigo-600" />
              方案 C · AI 招生章程深度尽调室（严格防幻觉双轨隔离）
            </h2>
            <p className="text-xs text-slate-600">
              <strong>铁律：</strong>AI 严禁参与任何分数线与位次计算，仅负责排查招生章程中的文字暗坑（单科门槛 / 体检色弱 / 中外合作高学费 / 大类分流与转专业 / 偏远校区），且每条结论均强制通过本地确定性原文验真。
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowLlmConfig((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5" />
            尽调引擎：{llmSettings.enabled && llmSettings.hasApiKey ? `LLM (${llmSettings.model})` : '本地确定性高精度模式'}
          </button>
        </div>

        {/* 可选 LLM 配置区 */}
        {showLlmConfig && (
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={llmDraft.enabled}
                  onChange={(e) => setLlmDraft({ ...llmDraft, enabled: e.target.checked })}
                  className="accent-indigo-600"
                />
                启用外部 LLM 语义尽调（支持任意 OpenAI 兼容接口：DeepSeek / 通义千问 / OpenAI / Gemini）
              </label>
              <span className="text-slate-500">未配置 Key 时自动使用本地确定性条款解析引擎</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-slate-600 mb-1">API Base URL</label>
                <input
                  type="text"
                  value={llmDraft.baseUrl}
                  onChange={(e) => setLlmDraft({ ...llmDraft, baseUrl: e.target.value })}
                  placeholder="https://api.deepseek.com/v1"
                  className="w-full border border-slate-300 rounded px-2 py-1.5 bg-white"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">模型名称 (Model)</label>
                <input
                  type="text"
                  value={llmDraft.model}
                  onChange={(e) => setLlmDraft({ ...llmDraft, model: e.target.value })}
                  placeholder="deepseek-chat / qwen-plus / gpt-4o-mini"
                  className="w-full border border-slate-300 rounded px-2 py-1.5 bg-white"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">
                  API Key（{llmSettings.hasApiKey ? '已保存，留空不修改' : '仅保存在本地 data 目录'}）
                </label>
                <input
                  type="password"
                  value={llmDraft.apiKey}
                  onChange={(e) => setLlmDraft({ ...llmDraft, apiKey: e.target.value })}
                  placeholder="sk-..."
                  className="w-full border border-slate-300 rounded px-2 py-1.5 bg-white"
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSaveLlmSettings}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 cursor-pointer"
              >
                保存引擎配置
              </button>
              {configSavedTip && <span className="text-emerald-700 font-medium">{configSavedTip}</span>}
            </div>
          </div>
        )}

        {/* 快速加载示例章程 + 输入框 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs text-slate-600 mb-1">快速加载预置高校章程示例</label>
            <select
              value={selectedGroupId}
              onChange={(e) => handleLoadGroupBrochure(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
            >
              <option value="">-- 自定义粘贴任意高校章程 --</option>
              {groupsWithBrochure.map((g) => (
                <option key={g.id} value={g.id}>
                  [{g.province === 'SN' ? '陕' : '湘'}] {g.universityName} {g.groupCode}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-600 mb-1">高校名称</label>
            <input
              type="text"
              value={universityName}
              onChange={(e) => setUniversityName(e.target.value)}
              placeholder="输入高校名称"
              className="w-full text-sm border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
            />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleRunAudit}
            className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? '正在尽调并逐字验真...' : '开始深度尽调排雷'}
          </button>
        </div>

        <textarea
          rows={5}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="在此粘贴高校《2027年普通本科招生章程》全文或关键章节..."
          className="w-full text-xs leading-relaxed border border-slate-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        {errorMsg && (
          <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {errorMsg}
          </div>
        )}
      </div>

      {/* 尽调结果双栏：左暗坑卡片 + 右原文高亮溯源 */}
      {report && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                尽调排雷清单（共检出 {report.findings.length} 项条款）
              </h3>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium">
                {report.engineMode === 'llm-verified'
                  ? `LLM + 确定性验真 (${report.modelUsed})`
                  : '本地确定性高精度解析'}
              </span>
            </div>

            {report.unverifiedCount > 0 && (
              <div className="text-xs bg-rose-50 border border-rose-200 text-rose-800 rounded-lg p-2.5 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                警告：检测到 {report.unverifiedCount} 条引文未在原文中逐字匹配（疑似模型幻觉），已标红隔离！
              </div>
            )}

            {report.findings.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-lg">
                当前文本中未检出常见硬限制暗坑，仍建议人工通读《招生章程》原文确认。
              </div>
            ) : (
              <div className="space-y-2.5">
                {report.findings.map((f) => {
                  const isSelected = activeFinding?.id === f.id;
                  const sevStyle =
                    f.severity === 'high'
                      ? 'bg-rose-100 text-rose-800'
                      : f.severity === 'medium'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-700';

                  return (
                    <div
                      key={f.id}
                      onClick={() => setActiveFinding(f)}
                      className={`rounded-lg border p-3 text-xs space-y-1.5 cursor-pointer transition-all ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-300'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded font-semibold ${sevStyle}`}>
                            {f.category}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {f.severity === 'high' ? '高风险' : f.severity === 'medium' ? '中风险' : '信息提示'}
                          </span>
                        </div>
                        {f.quoteVerified ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            原文逐字已核验
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-rose-700 font-bold">
                            <XCircle className="w-3.5 h-3.5" />
                            引文未核验（慎信）
                          </span>
                        )}
                      </div>

                      <div className="font-semibold text-slate-900">{f.summary}</div>
                      <blockquote className="pl-2.5 border-l-2 border-amber-400 text-slate-600 italic">
                        “{f.quote}”
                      </blockquote>
                      <div className="text-indigo-800 font-medium">建议：{f.actionAdvice}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 右栏：原文高亮溯源阅读器 */}
          <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                {report.universityName} · 章程原文溯源高亮
              </h3>
              <span className="text-[11px] text-slate-500">点击左侧任意条款自动定位高亮</span>
            </div>

            <div className="text-xs bg-slate-50 rounded-lg border border-slate-200 p-4 max-h-[480px] overflow-y-auto">
              {renderHighlightedSource()}
            </div>

            <div className="text-[11px] text-slate-500 bg-amber-50/60 border border-amber-200 rounded p-2.5">
              {report.disclaimer}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
