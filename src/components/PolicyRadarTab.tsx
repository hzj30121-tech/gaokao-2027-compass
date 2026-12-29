import React, { useMemo, useRef, useState } from 'react';
import {
  Radar,
  RefreshCw,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ExternalLink,
  ShieldAlert,
  Plus,
  FileDiff,
  Clock,
  SlidersHorizontal,
  BookOpen,
  Layers,
  CloudDownload,
  Sparkles,
  Upload,
  Newspaper,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { parseSmartPolicyAnnouncement } from '@shared/policyDiff';
import { POLICY_FEED_ACTIONS_URL } from '@shared/policyFeed';
import type { ProvinceRuleConfig } from '@shared/provinceRules';
import type {
  MajorGroup,
  PendingPolicyUpdate,
  PolicyCheckStatus,
  PolicySourceConfig,
  PolicySyncSummary,
  ProvinceCode,
  SubjectRequirement,
} from '@shared/types';
import { api, isStaticShareMode } from '../api';

interface PolicyRadarTabProps {
  province: ProvinceCode;
  provinceRules: Record<ProvinceCode, ProvinceRuleConfig>;
  policySources: PolicySourceConfig[];
  pendingUpdates: PendingPolicyUpdate[];
  majorGroups: MajorGroup[];
  lastPolicyFeedSyncedAt?: string;
  lastPolicyFeedGenerator?: string;
  onDataChanged: () => Promise<void>;
}

const SOURCE_STATUS_BADGE: Record<PolicyCheckStatus, { label: string; cls: string }> = {
  idle: { label: '待首次同步', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  unchanged: { label: '已直连同步', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  changed: { label: '发现新变更', cls: 'bg-amber-100 text-amber-800 border-amber-300' },
  manual_required: { label: '官网反爬/需直达', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  error: { label: '连接异常', cls: 'bg-rose-100 text-rose-700 border-rose-200' },
};

const UPDATE_WAVES = [
  { wave: '第 1 波', window: '2027.01 – 03', title: '选科指引与报考资格', note: '新政出台 1–2 天入库' },
  { wave: '第 2 波', window: '2027.03下 – 04中', title: '强基/综评/专项简章', note: '当日更新至时间轴与排雷库' },
  { wave: '第 3 波', window: '2027.04下 – 05下', title: '高校 2027 本科招生章程', note: '5/25 前完成目标校条款 Diff' },
  { wave: '第 4 波', window: '2027.06.15 – 22', title: '分省专业组与招生计划', note: '公布 24–48h 内跑完拆并预警' },
  { wave: '第 5 波', window: '2027.06.24 – 26', title: '出分与 2027 一分一段表', note: '出分 2 小时内终版锁死' },
];

export const PolicyRadarTab: React.FC<PolicyRadarTabProps> = ({
  province,
  provinceRules,
  policySources,
  pendingUpdates,
  majorGroups,
  lastPolicyFeedSyncedAt,
  lastPolicyFeedGenerator,
  onDataChanged,
}) => {
  const staticMode = isStaticShareMode();
  const [checkingAll, setCheckingAll] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [sourceFilter, setSourceFilter] = useState<'ALL_VIEW' | 'SN' | 'HN' | 'ALL'>('ALL_VIEW');
  const [expandedNoticeSources, setExpandedNoticeSources] = useState<Record<string, boolean>>({});
  const feedFileInputRef = useRef<HTMLInputElement | null>(null);

  // 新增自定义监控源
  const [showAddSource, setShowAddSource] = useState(false);
  const [newSrcName, setNewSrcName] = useState('');
  const [newSrcUrl, setNewSrcUrl] = useState('');
  const [newSrcProv, setNewSrcProv] = useState<ProvinceCode | 'ALL'>(province);
  const [newSrcKind, setNewSrcKind] = useState<PolicySourceConfig['kind']>('brochure_2027');

  // 送审至 Staging 暂存区（4 模式：默认智能粘贴）
  const [stageMode, setStageMode] = useState<'smart' | 'rule' | 'brochure' | 'group'>('smart');
  const activeRule = provinceRules[province];

  // 模式 0：⚡ 智能粘贴 2027 公告一键解析
  const [smartText, setSmartText] = useState('');
  const [smartUrl, setSmartUrl] = useState('');
  const [smartNote, setSmartNote] = useState('');
  const smartPreview = useMemo(() => {
    if (smartText.trim().length < 12) return null;
    return parseSmartPolicyAnnouncement(smartText, province);
  }, [smartText, province]);

  // 模式 1：省规则热更新送审
  const [ruleProv, setRuleProv] = useState<ProvinceCode>(province);
  const [ruleParallel, setRuleParallel] = useState<number>(activeRule.maxParallelGroups);
  const [ruleMajors, setRuleMajors] = useState<number>(activeRule.maxMajorsPerGroup);
  const [ruleRatio, setRuleRatio] = useState<number>(activeRule.filingRatioPct);
  const [ruleNote, setRuleNote] = useState('');
  const [ruleUrl, setRuleUrl] = useState('');

  // 模式 2：2027 高校新章程送审
  const provGroups = useMemo(
    () => majorGroups.filter((g) => g.province === province),
    [majorGroups, province],
  );
  const [brochureGroupId, setBrochureGroupId] = useState<string>(provGroups[0]?.id ?? '');
  const [brochureText, setBrochureText] = useState('');
  const [brochureNote, setBrochureNote] = useState('');

  // 模式 3：2027 专业组拆并/计划变动送审
  const [patchGroupId, setPatchGroupId] = useState<string>(provGroups[0]?.id ?? '');
  const [patchPlanCount, setPatchPlanCount] = useState<string>('');
  const [patchSubjectReq, setPatchSubjectReq] = useState<SubjectRequirement | ''>('');
  const [patchAdded, setPatchAdded] = useState('');
  const [patchRemoved, setPatchRemoved] = useState('');
  const [patchNote, setPatchNote] = useState('');

  const pendingList = useMemo(
    () => pendingUpdates.filter((u) => u.status === 'pending'),
    [pendingUpdates],
  );
  const historyList = useMemo(
    () => pendingUpdates.filter((u) => u.status !== 'pending'),
    [pendingUpdates],
  );

  const filteredSources = useMemo(() => {
    if (sourceFilter === 'ALL_VIEW') return policySources;
    return policySources.filter((s) => s.province === sourceFilter);
  }, [policySources, sourceFilter]);

  const totalNoticesCount = useMemo(
    () => policySources.reduce((acc, s) => acc + (s.recentNotices?.length ?? 0), 0),
    [policySources],
  );
  const syncedReachableCount = useMemo(
    () => policySources.filter((s) => s.lastStatus === 'unchanged' || s.lastStatus === 'changed').length,
    [policySources],
  );

  const formatSyncBanner = (res: PolicySyncSummary) => {
    const channelLabel =
      res.mode === 'local-live'
        ? '本机服务端实时直连官网'
        : res.mode === 'imported-json'
          ? '离线 JSON 政策包导入'
          : `云端政策雷达（${res.feedUrlUsed || '自动择优通道'}）`;
    const timeLabel = res.feedGeneratedAt
      ? ` · 快照时间 ${new Date(res.feedGeneratedAt).toLocaleString('zh-CN')}`
      : '';
    return `一键更新完成【${channelLabel}${timeLabel}】：检测 ${res.checkedCount} 个官网信源，${res.reachableCount} 个直连成功并拉取 ${res.noticesDiscoveredCount} 条最新官方公告，新写入 ${res.stagedNewCount} 项变更至下方 Staging 暂存区（${res.manualRequiredCount} 个站点受反爬/网络限制可点直达官网）。`;
  };

  const handlePrimaryUpdate = async (sourceId?: string) => {
    setBanner(null);
    if (sourceId) setCheckingId(sourceId);
    else setCheckingAll(true);
    try {
      const res = await api.checkPolicySources(sourceId);
      await onDataChanged();
      setBanner({ type: 'ok', text: formatSyncBanner(res) });
    } catch (e: unknown) {
      const err = e as { error?: string };
      setBanner({ type: 'err', text: err?.error || '更新失败，请检查网络或重试。' });
    } finally {
      setCheckingAll(false);
      setCheckingId(null);
    }
  };

  const handleSyncCloudFeed = async () => {
    setBanner(null);
    setSyncingCloud(true);
    try {
      const res = await api.syncPolicyFeed();
      await onDataChanged();
      setBanner({ type: 'ok', text: formatSyncBanner(res) });
    } catch (e: unknown) {
      const err = e as { error?: string };
      setBanner({ type: 'err', text: err?.error || '同步云端政策快照失败。' });
    } finally {
      setSyncingCloud(false);
    }
  };

  const handleImportFeedFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBanner(null);
    try {
      const text = await file.text();
      const res = await api.importPolicyFeedJson(text);
      await onDataChanged();
      setBanner({ type: 'ok', text: formatSyncBanner(res) });
    } catch (err: unknown) {
      const obj = err as { error?: string };
      setBanner({ type: 'err', text: obj?.error || '导入政策包 JSON 失败' });
    }
  };

  const handleAddSource = async () => {
    setBanner(null);
    try {
      await api.addPolicySource({
        name: newSrcName,
        province: newSrcProv,
        kind: newSrcKind,
        url: newSrcUrl,
      });
      setNewSrcName('');
      setNewSrcUrl('');
      setShowAddSource(false);
      await onDataChanged();
      setBanner({ type: 'ok', text: '已新增官方监控信源至白名单。' });
    } catch (e: unknown) {
      const err = e as { error?: string };
      setBanner({ type: 'err', text: err?.error || '新增信源失败' });
    }
  };

  const handleStageSmart = async () => {
    setBanner(null);
    try {
      await api.stageSmartAnnouncement({
        rawText: smartText,
        defaultProvince: province,
        sourceUrl: smartUrl,
        sourceNote: smartNote,
      });
      setSmartText('');
      setSmartUrl('');
      setSmartNote('');
      await onDataChanged();
      setBanner({
        type: 'ok',
        text: '智能解析完成！已生成结构化 Diff 并送入下方 Staging 暂存区，请核对原文后点击「签核通过」。',
      });
    } catch (e: unknown) {
      const err = e as { error?: string };
      setBanner({ type: 'err', text: err?.error || '智能解析公告失败' });
    }
  };

  const handleStageRule = async () => {
    setBanner(null);
    try {
      await api.stageProvinceRule({
        province: ruleProv,
        maxParallelGroups: ruleParallel,
        maxMajorsPerGroup: ruleMajors,
        filingRatioPct: ruleRatio,
        sourceNote: ruleNote || `2027 ${provinceRules[ruleProv].name} 规则人工送审`,
        sourceUrl: ruleUrl,
      });
      setRuleNote('');
      setRuleUrl('');
      await onDataChanged();
      setBanner({ type: 'ok', text: '已生成 2027 省规则 Diff 并写入下方 Staging 暂存区，请核对后点击「签核合入」。' });
    } catch (e: unknown) {
      const err = e as { error?: string };
      setBanner({ type: 'err', text: err?.error || '提交省规则变更失败' });
    }
  };

  const handleStageBrochure = async () => {
    setBanner(null);
    try {
      await api.stageBrochureUpdate({
        groupId: brochureGroupId || provGroups[0]?.id,
        newBrochureText: brochureText,
        sourceNote: brochureNote,
      });
      setBrochureText('');
      setBrochureNote('');
      await onDataChanged();
      setBanner({ type: 'ok', text: '已自动比对新旧章程关键条款并写入 Staging 暂存区，签核后将自动刷新排雷与 Linter。' });
    } catch (e: unknown) {
      const err = e as { error?: string };
      setBanner({ type: 'err', text: err?.error || '送审 2027 章程失败' });
    }
  };

  const handleStageGroupPatch = async () => {
    setBanner(null);
    try {
      const added = patchAdded
        .split(/[|;；、,\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const removed = patchRemoved
        .split(/[|;；、,\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
      await api.stageMajorGroupPatch({
        groupId: patchGroupId || provGroups[0]?.id,
        currentPlanCount: patchPlanCount ? Number(patchPlanCount) : undefined,
        subjectReq: patchSubjectReq || undefined,
        addedMajors: added.length > 0 ? added : undefined,
        removedMajors: removed.length > 0 ? removed : undefined,
        sourceNote: patchNote,
      });
      setPatchPlanCount('');
      setPatchSubjectReq('');
      setPatchAdded('');
      setPatchRemoved('');
      setPatchNote('');
      await onDataChanged();
      setBanner({ type: 'ok', text: '已生成 2027 专业组计划/拆并 Diff 并写入 Staging 暂存区，等待签核。' });
    } catch (e: unknown) {
      const err = e as { error?: string };
      setBanner({ type: 'err', text: err?.error || '送审专业组变更失败' });
    }
  };

  const handleApprove = async (id: string) => {
    setBanner(null);
    try {
      await api.approvePolicyUpdate(id);
      await onDataChanged();
      setBanner({ type: 'ok', text: '签核通过！已留存审批前快照并原子写入正式库（支持随时一键回滚）。' });
    } catch (e: unknown) {
      const err = e as { error?: string };
      setBanner({ type: 'err', text: err?.error || '签核失败' });
    }
  };

  const handleReject = async (id: string) => {
    setBanner(null);
    try {
      await api.rejectPolicyUpdate(id);
      await onDataChanged();
      setBanner({ type: 'ok', text: '已驳回该条暂存提议，正式库数据零改动。' });
    } catch (e: unknown) {
      const err = e as { error?: string };
      setBanner({ type: 'err', text: err?.error || '驳回失败' });
    }
  };

  const handleRollback = async (id: string) => {
    setBanner(null);
    try {
      await api.rollbackPolicyUpdate(id);
      await onDataChanged();
      setBanner({ type: 'ok', text: '已一键回滚至审批前精确快照，系统规则与数据已恢复。' });
    } catch (e: unknown) {
      const err = e as { error?: string };
      setBanner({ type: 'err', text: err?.error || '回滚失败' });
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. 顶部一键更新总控台与运行通道说明 */}
      <div className="bg-white/95 rounded-2xl border border-indigo-200/80 p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Radar className="w-5 h-5 text-indigo-600" />
              2027 政策雷达 · 一键拉取云端同步 · Staging 隔离签核与回滚台
            </h2>
            <p className="text-xs text-slate-600">
              采用<strong>「云端每日自动巡检 Feed + 本地实时直连双通道 + Staging 字段级 Diff 人工签核 + 快照回滚」</strong>架构：既支持线上分享版<strong>免跨域一键更新最新官方公告</strong>，也严防任何自动解析误伤正式志愿库。
            </p>
            <div className="flex flex-wrap items-center gap-2 text-[11px] pt-0.5">
              <span
                className={`px-2 py-0.5 rounded-full font-semibold border ${
                  staticMode
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                }`}
              >
                {staticMode
                  ? '当前通道：在线分享版 · 一键直拉云端每日政策雷达（免跨域限制）'
                  : '当前通道：本地服务端 · 支持 4 路并发实时直连官网 + 云端快照双通道'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 tabular-nums">
                已直连信源 {syncedReachableCount}/{policySources.length} · 实时公告 {totalNoticesCount} 条
              </span>
              {lastPolicyFeedSyncedAt ? (
                <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200 tabular-nums">
                  上次同步：{new Date(lastPolicyFeedSyncedAt).toLocaleString('zh-CN')}
                  {lastPolicyFeedGenerator ? `（${lastPolicyFeedGenerator}）` : ''}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                  尚未执行首次同步 · 点击右侧按钮一键拉取最新 2027 官方公告
                </span>
              )}
              <a
                href={POLICY_FEED_ACTIONS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-indigo-600 hover:underline font-semibold"
              >
                云端每日定时巡检日志
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={checkingAll || syncingCloud}
              onClick={() => handlePrimaryUpdate()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-xs font-bold hover:from-indigo-700 hover:to-blue-700 disabled:opacity-60 cursor-pointer shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingAll ? 'animate-spin' : ''}`} />
              {checkingAll
                ? staticMode
                  ? '拉取云端最新政策中...'
                  : '并发直连巡检官网中...'
                : '一键更新最新政策'}
            </button>

            {!staticMode && (
              <button
                type="button"
                disabled={checkingAll || syncingCloud}
                onClick={handleSyncCloudFeed}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-semibold hover:bg-indigo-100 disabled:opacity-60 cursor-pointer"
              >
                <CloudDownload className={`w-3.5 h-3.5 ${syncingCloud ? 'animate-bounce' : ''}`} />
                {syncingCloud ? '同步中...' : '同步云端每日快照'}
              </button>
            )}

            <button
              type="button"
              onClick={() => feedFileInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              title="导入离线 policy-feed.json 更新包"
            >
              <Upload className="w-3.5 h-3.5" />
              导入政策包
            </button>
            <input
              ref={feedFileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFeedFile}
              className="hidden"
            />
          </div>
        </div>

        {/* 当前生效的省规则版本状态卡 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {(['SN', 'HN'] as const).map((code) => {
            const r = provinceRules[code];
            const isOverridden = Boolean(r.activeOverrideMeta);
            return (
              <div
                key={code}
                className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
                  isOverridden
                    ? 'bg-emerald-50/70 border-emerald-300'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-900 flex items-center gap-2">
                    <span>{r.name}当前生效规则</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        isOverridden
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {isOverridden
                        ? `已应用 ${r.activeOverrideMeta?.effectiveYear} 热覆盖`
                        : '2026–2027 基线规则'}
                    </span>
                  </div>
                  <div className="text-slate-600 tabular-nums">
                    平行志愿 <strong>{r.maxParallelGroups}</strong> 组 × 每组{' '}
                    <strong>{r.maxMajorsPerGroup}</strong> 专业 · 投档比例上限{' '}
                    <strong>{r.filingRatioPct}%</strong>
                  </div>
                  {r.activeOverrideMeta && (
                    <div className="text-[11px] text-emerald-800">
                      依据：{r.activeOverrideMeta.sourceNote}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* 2027 五波次政策更新完毕倒排时间表 */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
          {UPDATE_WAVES.map((w, i) => (
            <div
              key={w.wave}
              className={`rounded-xl border p-2.5 ${
                i === 4
                  ? 'bg-indigo-50/80 border-indigo-200'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold text-indigo-700">
                <span>{w.wave}</span>
                <span className="tabular-nums text-slate-500 font-medium">{w.window}</span>
              </div>
              <div className="font-bold text-slate-900 mt-1">{w.title}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{w.note}</div>
            </div>
          ))}
        </div>

        {banner && (
          <div
            className={`rounded-lg px-3.5 py-2.5 text-xs border flex items-center gap-2 ${
              banner.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {banner.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
            )}
            <span>{banner.text}</span>
          </div>
        )}
      </div>

      {/* 2. 主操作双栏：左=官方白名单信源雷达与实时公告，右=智能粘贴与人工送审暂存区 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 左侧：官方信源白名单 */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                官方白名单信源与最新 2027 公告（{filteredSources.length}/{policySources.length} 个）
              </h3>
              <p className="text-[11px] text-slate-500">
                自动兼容 GBK/UTF-8 考试院官网并提取最新公告原文链接；遇到反爬/PDF 自动标红并引导直达官网。
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddSource((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              添加目标校官网
            </button>
          </div>

          {/* 省份快速筛选胶囊 */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {(
              [
                { key: 'ALL_VIEW', label: `全部信源 (${policySources.length})` },
                {
                  key: 'SN',
                  label: `陕西 (${policySources.filter((s) => s.province === 'SN').length})`,
                },
                {
                  key: 'HN',
                  label: `湖南 (${policySources.filter((s) => s.province === 'HN').length})`,
                },
                {
                  key: 'ALL',
                  label: `全国/跨省 (${policySources.filter((s) => s.province === 'ALL').length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSourceFilter(tab.key)}
                className={`px-2.5 py-1 rounded-full font-semibold border cursor-pointer transition-colors ${
                  sourceFilter === tab.key
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {showAddSource && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newSrcName}
                  onChange={(e) => setNewSrcName(e.target.value)}
                  placeholder="信源名称（如：电子科技大学本科招生网）"
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                />
                <input
                  type="url"
                  value={newSrcUrl}
                  onChange={(e) => setNewSrcUrl(e.target.value)}
                  placeholder="官方网址 https://..."
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                />
                <select
                  value={newSrcProv}
                  onChange={(e) => setNewSrcProv(e.target.value as ProvinceCode | 'ALL')}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                >
                  <option value="SN">陕西（SN）</option>
                  <option value="HN">湖南（HN）</option>
                  <option value="ALL">全国通用（ALL）</option>
                </select>
                <select
                  value={newSrcKind}
                  onChange={(e) => setNewSrcKind(e.target.value as PolicySourceConfig['kind'])}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                >
                  <option value="brochure_2027">2027 高校招生章程</option>
                  <option value="admission_plan_2027">2027 分省招生计划</option>
                  <option value="province_policy">省级招考政策</option>
                  <option value="rank_band_notice">一分一段与分数线</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSource(false)}
                  className="px-3 py-1 rounded-lg border border-slate-300 text-slate-600 cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleAddSource}
                  className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
                >
                  保存信源
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
            {filteredSources.map((src) => {
              const badge = SOURCE_STATUS_BADGE[src.lastStatus];
              const isBusy = checkingId === src.id;
              const notices = src.recentNotices ?? [];
              const expanded = Boolean(expandedNoticeSources[src.id]);
              const shownNotices = expanded ? notices : notices.slice(0, 3);

              return (
                <div
                  key={src.id}
                  className={`rounded-xl border p-3 text-xs transition-colors ${
                    src.enabled
                      ? 'bg-white border-slate-200 hover:border-indigo-200'
                      : 'bg-slate-50 border-slate-200 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">
                          {src.province === 'ALL' ? '全国' : src.province === 'SN' ? '陕西' : '湖南'}
                        </span>
                        <span className="font-bold text-slate-900">{src.name}</span>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          窗口：{src.expectedWindow}
                        </span>
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 text-indigo-600 hover:underline font-medium"
                        >
                          打开官网
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        {src.lastCheckedAt && (
                          <span className="text-slate-400 tabular-nums">
                            更新于 {new Date(src.lastCheckedAt).toLocaleString('zh-CN')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePrimaryUpdate(src.id)}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? '更新中...' : '单源更新'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.togglePolicySource(src.id);
                          await onDataChanged();
                        }}
                        className="px-2 py-1 rounded-lg text-[11px] text-slate-500 hover:bg-slate-100 cursor-pointer"
                      >
                        {src.enabled ? '暂停' : '启用'}
                      </button>
                    </div>
                  </div>

                  {/* 展示最新抓到的官方公告直达条目 */}
                  {notices.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <Newspaper className="w-3 h-3 text-indigo-500" />
                          最新监测官方动态（{notices.length} 条）
                        </span>
                        {notices.length > 3 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedNoticeSources((prev) => ({
                                ...prev,
                                [src.id]: !prev[src.id],
                              }))
                            }
                            className="inline-flex items-center gap-0.5 text-indigo-600 hover:underline cursor-pointer"
                          >
                            {expanded ? '收起' : `展开全部 ${notices.length} 条`}
                            {expanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        )}
                      </div>
                      <ul className="space-y-1">
                        {shownNotices.map((n, idx) => (
                          <li key={`${src.id}-n-${idx}`} className="flex items-center justify-between gap-2 text-[11px]">
                            <a
                              href={n.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-slate-700 hover:text-indigo-700 hover:underline truncate flex items-center gap-1.5 min-w-0"
                            >
                              {n.has2027 && (
                                <span className="shrink-0 px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-200 text-[9px] font-bold">
                                  2027
                                </span>
                              )}
                              <span className="truncate">{n.title}</span>
                            </a>
                            {n.publishedDate && (
                              <span className="shrink-0 text-[10px] text-slate-400 tabular-nums">
                                {n.publishedDate}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {notices.length === 0 && src.lastHeadline && (
                    <div className="text-[11px] text-slate-600 truncate mt-1.5">
                      最近快照：{src.lastHeadline}（指纹 {src.lastHash}）
                    </div>
                  )}

                  {src.lastError && (
                    <div className="text-[11px] text-rose-700 bg-rose-50/70 rounded px-2 py-1 mt-2">
                      {src.lastError}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 右侧：智能粘贴与人工送审至 Staging 暂存区 */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              2027 新政/新章程/新计划送审入口（进入 Staging Diff）
            </h3>
            <p className="text-[11px] text-slate-500">
              看到官微、考试院或 PDF 公告直接粘贴，系统自动识别规则变动与高危条款，签核后才生效。
            </p>
          </div>

          <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setStageMode('smart')}
              className={`py-1.5 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer ${
                stageMode === 'smart' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              智能粘贴
            </button>
            <button
              type="button"
              onClick={() => setStageMode('rule')}
              className={`py-1.5 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer ${
                stageMode === 'rule' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              省规则
            </button>
            <button
              type="button"
              onClick={() => setStageMode('brochure')}
              className={`py-1.5 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer ${
                stageMode === 'brochure' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <BookOpen className="w-3 h-3" />
              27章程
            </button>
            <button
              type="button"
              onClick={() => setStageMode('group')}
              className={`py-1.5 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer ${
                stageMode === 'group' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <Layers className="w-3 h-3" />
              拆并计划
            </button>
          </div>

          {stageMode === 'smart' && (
            <div className="space-y-2.5 text-xs">
              <textarea
                rows={6}
                value={smartText}
                onChange={(e) => setSmartText(e.target.value)}
                placeholder="直接粘贴 2027 年陕西/湖南招考公告、公众号推文或高校招生简章段落（如：“陕西省2027年普通高校招生本科批次平行志愿设置50个院校专业组，每个专业组可填报6个专业志愿，投档比例不超过105%”）..."
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 leading-relaxed"
              />

              {smartPreview && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-2.5 space-y-1.5 text-[11px]">
                  <div className="font-bold text-indigo-900 flex flex-wrap items-center gap-1.5">
                    <span>实时解析预览：</span>
                    <span className="px-1.5 py-0.5 rounded bg-white text-indigo-800 border border-indigo-200">
                      归属：
                      {smartPreview.detectedProvince === 'SN'
                        ? '陕西'
                        : smartPreview.detectedProvince === 'HN'
                          ? '湖南'
                          : '全国通用'}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white text-emerald-800 border border-emerald-200">
                      类型：
                      {smartPreview.detectedKind === 'province_rule'
                        ? '省投档/志愿规则变更'
                        : '官方政策公告存档'}
                    </span>
                  </div>
                  {Object.keys(smartPreview.detectedRuleHints).length > 0 && (
                    <div className="text-indigo-800 font-semibold">
                      识别到新规则参数：
                      {smartPreview.detectedRuleHints.maxParallelGroups
                        ? ` 平行志愿 ${smartPreview.detectedRuleHints.maxParallelGroups} 组`
                        : ''}
                      {smartPreview.detectedRuleHints.maxMajorsPerGroup
                        ? ` · 每组 ${smartPreview.detectedRuleHints.maxMajorsPerGroup} 专业`
                        : ''}
                      {smartPreview.detectedRuleHints.filingRatioPct
                        ? ` · 投档比例 ${smartPreview.detectedRuleHints.filingRatioPct}%`
                        : ''}
                    </div>
                  )}
                  {smartPreview.highRiskBrochureSnippets.length > 0 && (
                    <div className="text-rose-700">
                      检出高危限制条款：{smartPreview.highRiskBrochureSnippets.join('；')}
                    </div>
                  )}
                  {smartPreview.matchedKeywords.length > 0 && (
                    <div className="text-slate-600">
                      命中关键词：{smartPreview.matchedKeywords.join(' / ')}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={smartNote}
                  onChange={(e) => setSmartNote(e.target.value)}
                  placeholder="来源备注（如：陕西考试院官微 2027-04-10）"
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5"
                />
                <input
                  type="url"
                  value={smartUrl}
                  onChange={(e) => setSmartUrl(e.target.value)}
                  placeholder="原文链接 https://...（可选）"
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5"
                />
              </div>
              <button
                type="button"
                onClick={handleStageSmart}
                className="w-full py-2 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700 cursor-pointer"
              >
                一键智能解析并送入 Staging 暂存区
              </button>
            </div>
          )}

          {stageMode === 'rule' && (
            <div className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-slate-600 font-semibold">目标省份</span>
                  <select
                    value={ruleProv}
                    onChange={(e) => {
                      const p = e.target.value as ProvinceCode;
                      setRuleProv(p);
                      setRuleParallel(provinceRules[p].maxParallelGroups);
                      setRuleMajors(provinceRules[p].maxMajorsPerGroup);
                      setRuleRatio(provinceRules[p].filingRatioPct);
                    }}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                  >
                    <option value="SN">陕西省（SN）</option>
                    <option value="HN">湖南省（HN）</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600 font-semibold">平行志愿专业组上限</span>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={ruleParallel}
                    onChange={(e) => setRuleParallel(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600 font-semibold">每组专业志愿数</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={ruleMajors}
                    onChange={(e) => setRuleMajors(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600 font-semibold">投档比例上限（%）</span>
                  <input
                    type="number"
                    min={100}
                    max={120}
                    value={ruleRatio}
                    onChange={(e) => setRuleRatio(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 tabular-nums"
                  />
                </label>
              </div>
              <input
                type="text"
                value={ruleNote}
                onChange={(e) => setRuleNote(e.target.value)}
                placeholder="官方政策文号/依据（如：陕招办2027第X号文，平行志愿增至50个）"
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5"
              />
              <input
                type="url"
                value={ruleUrl}
                onChange={(e) => setRuleUrl(e.target.value)}
                placeholder="官方公告链接（可选）"
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5"
              />
              <button
                type="button"
                onClick={handleStageRule}
                className="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
              >
                生成省规则 Diff 并送入 Staging 暂存区
              </button>
            </div>
          )}

          {stageMode === 'brochure' && (
            <div className="space-y-2.5 text-xs">
              <label className="block space-y-1">
                <span className="text-slate-600 font-semibold">关联目标专业组（当前省）</span>
                <select
                  value={brochureGroupId}
                  onChange={(e) => setBrochureGroupId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                >
                  {provGroups.slice(0, 120).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.universityName} · {g.groupCode}（{g.groupName.slice(0, 22)}）
                    </option>
                  ))}
                </select>
              </label>
              <textarea
                rows={5}
                value={brochureText}
                onChange={(e) => setBrochureText(e.target.value)}
                placeholder="粘贴阳光高考或高校官网公布的 2027 年最新招生章程关键条文（含体检色觉、英语单科、学费、转专业、校区）..."
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5"
              />
              <input
                type="text"
                value={brochureNote}
                onChange={(e) => setBrochureNote(e.target.value)}
                placeholder="来源备注（如：阳光高考 2027-05-12 公示版）"
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5"
              />
              <button
                type="button"
                onClick={handleStageBrochure}
                className="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
              >
                比对 26 vs 27 章程条款差异并送审
              </button>
            </div>
          )}

          {stageMode === 'group' && (
            <div className="space-y-2.5 text-xs">
              <label className="block space-y-1">
                <span className="text-slate-600 font-semibold">目标专业组（当前省）</span>
                <select
                  value={patchGroupId}
                  onChange={(e) => setPatchGroupId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                >
                  {provGroups.slice(0, 120).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.universityName} · {g.groupCode}（现 {g.currentPlanCount} 人 · {g.subjectReq}）
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  value={patchPlanCount}
                  onChange={(e) => setPatchPlanCount(e.target.value)}
                  placeholder="2027 新计划总数（留空不变）"
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 tabular-nums"
                />
                <select
                  value={patchSubjectReq}
                  onChange={(e) => setPatchSubjectReq(e.target.value as SubjectRequirement | '')}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                >
                  <option value="">选科要求不变</option>
                  <option value="物理不限">物理不限</option>
                  <option value="物理+化学">物理+化学</option>
                  <option value="物理+化学+生物">物理+化学+生物</option>
                  <option value="物理+生物">物理+生物</option>
                </select>
              </div>
              <input
                type="text"
                value={patchAdded}
                onChange={(e) => setPatchAdded(e.target.value)}
                placeholder="2027 新并入专业（顿号或逗号分隔，可选）"
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5"
              />
              <input
                type="text"
                value={patchRemoved}
                onChange={(e) => setPatchRemoved(e.target.value)}
                placeholder="2027 拆出/停招专业（顿号或逗号分隔，可选）"
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5"
              />
              <input
                type="text"
                value={patchNote}
                onChange={(e) => setPatchNote(e.target.value)}
                placeholder="计划依据（如：2027 陕西招生计划汇编第 XX 页）"
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5"
              />
              <button
                type="button"
                onClick={handleStageGroupPatch}
                className="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
              >
                生成 2027 拆并/扩缩招 Diff 并送审
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. Staging 暂存审批区（待人工签核） */}
      <div className="bg-white rounded-2xl border border-amber-200 p-5 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <FileDiff className="w-4 h-4 text-amber-600" />
            Staging 暂存待签核队列（{pendingList.length} 项待审批）
          </h3>
          <span className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full font-semibold">
            隔离区变更在您点击「签核通过」前对志愿沙盘零影响
          </span>
        </div>

        {pendingList.length === 0 ? (
          <div className="rounded-xl bg-slate-50 border border-dashed border-slate-300 py-8 text-center text-xs text-slate-500">
            当前暂无待审批变更。点击顶部「一键更新最新政策」或使用右侧「智能粘贴」送审 2027 公告后，差异清单将在此排队等待签核。
          </div>
        ) : (
          <div className="space-y-3">
            {pendingList.map((upd) => (
              <div
                key={upd.id}
                className="rounded-xl border border-amber-300 bg-amber-50/30 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                        待人工签核
                      </span>
                      <span className="text-sm font-extrabold text-slate-900">{upd.title}</span>
                    </div>
                    <p className="text-xs text-slate-600">{upd.summary}</p>
                    <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
                      <span>
                        来源：{upd.sourceName} · 检出时间：{new Date(upd.detectedAt).toLocaleString('zh-CN')}
                      </span>
                      {upd.sourceUrl && (
                        <a
                          href={upd.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 text-indigo-600 hover:underline font-semibold"
                        >
                          查看官方原文
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleApprove(upd.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      签核通过并合入正式库
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(upd.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      驳回
                    </button>
                  </div>
                </div>

                {/* 字段级 Diff 审计表 */}
                <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-1.5 px-3">变更字段</th>
                        <th className="py-1.5 px-3">当前库内旧值</th>
                        <th className="py-1.5 px-3">2027 提议新值</th>
                        <th className="py-1.5 px-3">风险等级</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {upd.diffFields.map((df, i) => (
                        <tr key={`${upd.id}-${i}`}>
                          <td className="py-2 px-3 font-semibold text-slate-800">{df.label}</td>
                          <td className="py-2 px-3 text-slate-500 line-through">{df.before}</td>
                          <td className="py-2 px-3 font-bold text-indigo-800">{df.after}</td>
                          <td className="py-2 px-3">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                df.riskLevel === 'high'
                                  ? 'bg-rose-100 text-rose-700'
                                  : df.riskLevel === 'medium'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {df.riskLevel === 'high' ? '高敏感' : df.riskLevel === 'medium' ? '中敏感' : '常规'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. 审计历史与一键回滚 */}
      {historyList.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
          <h3 className="text-sm font-extrabold text-slate-900">
            签核审计日志与快照回滚（{historyList.length} 条）
          </h3>
          <div className="space-y-2">
            {historyList.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.status === 'rolled_back'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {item.status === 'approved'
                        ? '已签核生效'
                        : item.status === 'rolled_back'
                          ? '已回滚'
                          : '已驳回'}
                    </span>
                    <span className="font-bold text-slate-900">{item.title}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {item.reviewNote} ·{' '}
                    {item.reviewedAt ? new Date(item.reviewedAt).toLocaleString('zh-CN') : ''}
                  </div>
                </div>

                {item.status === 'approved' && item.kind !== 'policy_notice' && (
                  <button
                    type="button"
                    onClick={() => handleRollback(item.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-300 bg-white text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    一键回滚至审批前快照
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
