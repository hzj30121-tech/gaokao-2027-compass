import React, { useMemo, useState } from 'react';
import {
  Building2,
  Search,
  PlusCircle,
  CheckCircle2,
  FileSearch,
  GitCompareArrows,
  ExternalLink,
  Plus,
  X,
} from 'lucide-react';
import { PROVENANCE_META, resolveGroupProvenance } from '@shared/dataProvenance';
import {
  listUniversitiesInProvince,
  queryUniversityProfiles,
} from '@shared/universityLookup';
import type {
  BatchType,
  CandidateProfile,
  GroupEvaluation,
  MajorGroup,
  RankBandEntry,
  SubjectRequirement,
} from '@shared/types';
import type { ProvinceRuleConfig } from '@shared/provinceRules';
import { api } from '../api';

interface UniversityLookupTabProps {
  candidate: CandidateProfile;
  rule: ProvinceRuleConfig;
  majorGroups: MajorGroup[];
  rankBands: RankBandEntry[];
  selectedGroupIds: Map<string, number>;
  onAddToPortfolio: (ev: GroupEvaluation) => void;
  onInspectBrochure: (ev: GroupEvaluation) => void;
  onInspectDiff: (groupId: string) => void;
  onDataChanged: () => void;
}

export const UniversityLookupTab: React.FC<UniversityLookupTabProps> = ({
  candidate,
  rule,
  majorGroups,
  rankBands,
  selectedGroupIds,
  onAddToPortfolio,
  onInspectBrochure,
  onInspectDiff,
  onDataChanged,
}) => {
  const [query, setQuery] = useState(
    candidate.province === 'SN' ? '西安交通大学' : '中南大学',
  );
  const [tierFilter, setTierFilter] = useState<
    '全部' | '实录校准' | '本省高校' | '985' | '异地校区' | '211' | '双一流' | '省属强校'
  >('全部');
  const [dirLimit, setDirLimit] = useState(36);
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  // 30 秒单校极速补录表单状态
  const [formUniName, setFormUniName] = useState('');
  const [formUniCode, setFormUniCode] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formTiers, setFormTiers] = useState('211,双一流');
  const [formBatch, setFormBatch] = useState<BatchType>('本科普通批');
  const [formGroupCode, setFormGroupCode] = useState('101组');
  const [formGroupName, setFormGroupName] = useState('');
  const [formSubjectReq, setFormSubjectReq] = useState<SubjectRequirement>('物理+化学');
  const [formPlan27, setFormPlan27] = useState(40);
  const [formScore26, setFormScore26] = useState('630');
  const [formRank26, setFormRank26] = useState('');
  const [formScore25, setFormScore25] = useState('');
  const [formTuition, setFormTuition] = useState(5500);
  const [formMajors, setFormMajors] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState<string | null>(null);

  const directory = useMemo(
    () => listUniversitiesInProvince(candidate.province, majorGroups, rankBands),
    [candidate.province, majorGroups, rankBands],
  );

  const localProvinceName = candidate.province === 'SN' ? '陕西' : '湖南';

  const tierCounts = useMemo(() => {
    const c985 = directory.filter((u) => u.universityTiers.includes('985')).length;
    const c211 = directory.filter((u) => u.universityTiers.includes('211')).length;
    const cDfc = directory.filter((u) => u.universityTiers.includes('双一流')).length;
    const cBranch = directory.filter(
      (u) => u.universityTiers.includes('985异地校区') || u.universityTiers.includes('211异地校区'),
    ).length;
    const cLocal = directory.filter((u) => u.provinceLocation === localProvinceName).length;
    const cRealUnis = directory.filter((u) => u.realCalibratedCount > 0).length;
    const cRealGroups = directory.reduce((s, u) => s + u.realCalibratedCount, 0);
    const cTotalGroups = directory.reduce((s, u) => s + u.groupCount, 0);
    const cOther = directory.filter(
      (u) =>
        !u.universityTiers.includes('双一流') &&
        !u.universityTiers.includes('985异地校区') &&
        !u.universityTiers.includes('211异地校区'),
    ).length;
    return { c985, c211, cDfc, cBranch, cLocal, cRealUnis, cRealGroups, cTotalGroups, cOther };
  }, [directory, localProvinceName]);

  const filteredDirectory = useMemo(() => {
    return directory.filter((u) => {
      if (tierFilter === '实录校准') return u.realCalibratedCount > 0;
      if (tierFilter === '本省高校') return u.provinceLocation === localProvinceName;
      if (tierFilter === '985') return u.universityTiers.includes('985');
      if (tierFilter === '异地校区') {
        return u.universityTiers.includes('985异地校区') || u.universityTiers.includes('211异地校区');
      }
      if (tierFilter === '211') return u.universityTiers.includes('211');
      if (tierFilter === '双一流') return u.universityTiers.includes('双一流');
      if (tierFilter === '省属强校') {
        return (
          !u.universityTiers.includes('双一流') &&
          !u.universityTiers.includes('985异地校区') &&
          !u.universityTiers.includes('211异地校区')
        );
      }
      return true;
    });
  }, [directory, tierFilter, localProvinceName]);

  const profiles = useMemo(
    () =>
      queryUniversityProfiles({
        query,
        province: candidate.province,
        groups: majorGroups,
        rankBands,
        candidate,
      }),
    [query, candidate, majorGroups, rankBands],
  );

  const hotQueries =
    candidate.province === 'SN'
      ? [
          '西安交通大学',
          '西北工业大学',
          '西安电子科技大学',
          '华北电力大学',
          '西北大学',
          '西北农林科技大学',
          '陕西师范大学',
          '长安大学',
        ]
      : [
          '中南大学',
          '国防科技大学',
          '湖南大学',
          '电子科技大学',
          '西安电子科技大学',
          '华北电力大学',
          '重庆大学',
        ];

  const openQuickAddWithQuery = () => {
    setFormUniName(query.trim() || '');
    setFormMsg(null);
    setShowQuickAdd(true);
  };

  const handleQuickAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormMsg(null);
    try {
      await api.quickAddMajorGroup({
        province: candidate.province,
        batchType: formBatch,
        universityName: formUniName.trim(),
        universityCode: formUniCode.trim() || undefined,
        universityTiers: formTiers
          .split(/[,，|/]/)
          .map((s) => s.trim())
          .filter(Boolean),
        city: formCity.trim() || '待补充',
        groupCode: formGroupCode.trim(),
        groupName: formGroupName.trim() || undefined,
        subjectReq: formSubjectReq,
        planCount2027: Number(formPlan27) || 20,
        minScore2026: formScore26.trim() ? Number(formScore26) : undefined,
        minRank2026: formRank26.trim() ? Number(formRank26) : undefined,
        minScore2025: formScore25.trim() ? Number(formScore25) : undefined,
        tuition: Number(formTuition) || 5500,
        majorsText: formMajors,
      });
      setQuery(formUniName.trim());
      setFormMsg('已成功补录并自动对齐双年一分一段表，现已全链路生效！');
      setShowQuickAdd(false);
      onDataChanged();
    } catch (err: unknown) {
      setFormMsg(
        typeof err === 'object' && err && 'error' in err
          ? String((err as { error: string }).error)
          : '补录失败，请检查必填项。',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. 顶部院校搜索框与快捷热搜 */}
      <div className="bg-white rounded-xl border border-indigo-200 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-indigo-600" />
              目标院校在{rule.name} 2025/2026 招生全景档案（按学校 / 简称 / 校区一键查全组）
            </h2>
            <p className="text-xs text-slate-600">
              输入高校全称、简称或院校代码（如：<strong>华北电力大学 / 华电 / 10054 / 西电 / 中南</strong>），一眼查看该校在{rule.name}的全部校区、全部专业组、2026 与 2025 投档线/位次、组内专业明细，以及与考生三档模考分的匹配度。
            </p>
          </div>

          <button
            type="button"
            onClick={openQuickAddWithQuery}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            30 秒补录库外高校专业组
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="输入高校名称、简称或代码（如：华北电力大学、华电、西交、武大、中南）..."
              className="w-full pl-9 pr-8 py-2 text-sm border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-emerald-700 font-bold">✓ 已实录校准重点校直达：</span>
          {hotQueries.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setQuery(name)}
              className={`px-2.5 py-1 rounded-full border font-medium cursor-pointer ${
                query === name
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-emerald-50/70 text-emerald-900 border-emerald-200 hover:border-indigo-300'
              }`}
            >
              {name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTierFilter('全部');
              setDirLimit(36);
            }}
            className={`px-2.5 py-1 rounded-full border font-medium cursor-pointer ${
              query === ''
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            浏览全部 {directory.length} 校（实录 {tierCounts.cRealUnis} 校 {tierCounts.cRealGroups} 组 · 总计 {tierCounts.cTotalGroups} 组）
          </button>
        </div>

        {/* 数据完整性与真实度透明状态条 */}
        <div className="rounded-xl bg-slate-50 border border-slate-200/90 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <strong>院校覆盖：</strong>全部 <strong>{tierCounts.c985}</strong> 所 985 · <strong>{tierCounts.c211}</strong> 所 211 · <strong>{tierCounts.cDfc}</strong> 双一流 · <strong>{tierCounts.cBranch}</strong> 所异地校区
            </span>
            <span className="text-emerald-700 font-bold">
              ✓ 25/26 实录投档校准：{tierCounts.cRealUnis} 所核心高校 / {tierCounts.cRealGroups} 个专业组
            </span>
          </div>
          <span className="text-slate-500">
            其余 {tierCounts.cTotalGroups - tierCounts.cRealGroups} 组为全名录预演参考线（支持 30 秒单校补录或 CSV 替换为官方终版）
          </span>
        </div>

        {formMsg && (
          <div className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg px-3 py-2">
            {formMsg}
          </div>
        )}
      </div>

      {/* 2. 30 秒单校快速补录面板 */}
      {showQuickAdd && (
        <form
          onSubmit={handleQuickAddSubmit}
          className="bg-white rounded-xl border-2 border-indigo-300 p-4 space-y-3 shadow-sm text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold text-indigo-900">
              30 秒极速补录任意高校在{rule.name}的 25/26 招生专业组（自动对齐一分一段表）
            </h3>
            <button
              type="button"
              onClick={() => setShowQuickAdd(false)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-slate-600 mb-1 font-medium">高校名称 *</label>
              <input
                required
                value={formUniName}
                onChange={(e) => setFormUniName(e.target.value)}
                placeholder="如：华北电力大学（北京）"
                className="w-full border border-slate-300 rounded px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">专业组代号 *</label>
              <input
                required
                value={formGroupCode}
                onChange={(e) => setFormGroupCode(e.target.value)}
                placeholder="如：101组 / 电气信息组"
                className="w-full border border-slate-300 rounded px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">选科要求 *</label>
              <select
                value={formSubjectReq}
                onChange={(e) => setFormSubjectReq(e.target.value as SubjectRequirement)}
                className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white"
              >
                <option value="物理+化学">物理+化学</option>
                <option value="物理不限">物理不限</option>
                <option value="物理+化学+生物">物理+化学+生物</option>
                <option value="物理+生物">物理+生物</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">录取批次</label>
              <select
                value={formBatch}
                onChange={(e) => setFormBatch(e.target.value as BatchType)}
                className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white"
              >
                <option value="本科普通批">本科普通批</option>
                <option value="本科提前批">本科提前批</option>
                <option value="中外合作">中外合作</option>
                <option value="国家专项">国家专项</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 mb-1 font-medium">2026 最低投档分</label>
              <input
                type="number"
                value={formScore26}
                onChange={(e) => setFormScore26(e.target.value)}
                placeholder="填分数可自动算26位次"
                className="w-full border border-slate-300 rounded px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">2026 最低位次（选填）</label>
              <input
                type="number"
                value={formRank26}
                onChange={(e) => setFormRank26(e.target.value)}
                placeholder="留空则按26分自动换算"
                className="w-full border border-slate-300 rounded px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">2025 最低分（选填）</label>
              <input
                type="number"
                value={formScore25}
                onChange={(e) => setFormScore25(e.target.value)}
                placeholder="不填则留空绝不伪造"
                className="w-full border border-slate-300 rounded px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">所在城市 / 层次</label>
              <div className="flex gap-1.5">
                <input
                  value={formCity}
                  onChange={(e) => setFormCity(e.target.value)}
                  placeholder="城市"
                  className="w-1/2 border border-slate-300 rounded px-2 py-1.5"
                />
                <input
                  value={formTiers}
                  onChange={(e) => setFormTiers(e.target.value)}
                  placeholder="985,211"
                  className="w-1/2 border border-slate-300 rounded px-2 py-1.5"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-600 mb-1 font-medium">院校代码（选填）</label>
              <input
                value={formUniCode}
                onChange={(e) => setFormUniCode(e.target.value)}
                placeholder="如 10054"
                className="w-full border border-slate-300 rounded px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">专业组名称（选填）</label>
              <input
                value={formGroupName}
                onChange={(e) => setFormGroupName(e.target.value)}
                placeholder="如 电气信息数智组"
                className="w-full border border-slate-300 rounded px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">招生计划数 / 学费</label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  value={formPlan27}
                  onChange={(e) => setFormPlan27(Number(e.target.value))}
                  className="w-1/2 border border-slate-300 rounded px-2 py-1.5"
                />
                <input
                  type="number"
                  value={formTuition}
                  onChange={(e) => setFormTuition(Number(e.target.value))}
                  className="w-1/2 border border-slate-300 rounded px-2 py-1.5"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-slate-600 mb-1 font-medium">
              组内具体专业列表 *（用顿号、逗号或 | 分隔）
            </label>
            <input
              required
              value={formMajors}
              onChange={(e) => setFormMajors(e.target.value)}
              placeholder="例如：电气工程及其自动化、智能电网信息工程、自动化、计算机科学与技术"
              className="w-full border border-slate-300 rounded px-2.5 py-1.5"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? '正在保存...' : '保存到本地工作站并立即展示'}
            </button>
            <button
              type="button"
              onClick={() => setShowQuickAdd(false)}
              className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              取消
            </button>
          </div>
        </form>
      )}

      {/* 3. 查询为空时：不出现死胡同，直接给出权威官方查询入口 + 30 秒补录按钮 */}
      {query.trim() && profiles.length === 0 && (
        <div className="bg-white rounded-xl border border-amber-200 p-6 space-y-4 shadow-xs">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              本地预演库暂未收录「{query}」在{rule.name}的专业组数据
            </h3>
            <p className="text-xs text-slate-600">
              你可以直接通过下方权威官方渠道核查该校 2025/2026 在{rule.name}的真实投档线与招生计划，然后点击按钮 30 秒补录进本系统（永久保存在本地，自动参与 45×6 沙盘与蒙特卡洛模拟）：
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={openQuickAddWithQuery}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              立即补录「{query}」专业组数据
            </button>

            <a
              href={`https://gaokao.chsi.com.cn/sch/search--ss-on,searchType-1,option-qg,yxmc-${encodeURIComponent(query)}.dhtml`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              阳光高考网查「{query}」章程与数据
            </a>

            <a
              href={
                candidate.province === 'SN'
                  ? 'https://www.sneac.com/'
                  : 'http://jyt.hunan.gov.cn/jyt/sjyt/hnsjyksy/'
              }
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              打开{rule.name}教育考试院官网
            </a>
          </div>
        </div>
      )}

      {/* 4. 当搜索框为空时：展示本省已收录全部高校索引（含 985 / 211 / 双一流 层次筛选） */}
      {!query.trim() && (
        <div className="space-y-3">
          <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center gap-2 text-xs shadow-xs">
            <span className="font-semibold text-slate-600">按层次筛选全国名校库：</span>
            {(
              [
                ['全部', `全部 (${directory.length})`],
                ['实录校准', `✓ 25/26 实录校准 (${tierCounts.cRealUnis}校·${tierCounts.cRealGroups}组)`],
                ['本省高校', `${localProvinceName}本省高校 (${tierCounts.cLocal})`],
                ['985', `985工程 (${tierCounts.c985}/39)`],
                ['异地校区', `名校异地校区 (${tierCounts.cBranch})`],
                ['211', `211工程 (${tierCounts.c211})`],
                ['双一流', `第二轮双一流 (${tierCounts.cDfc})`],
                ['省属强校', `省属/行业强校 (${tierCounts.cOther})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setTierFilter(k);
                  setDirLimit(36);
                }}
                className={`px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                  tierFilter === k
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredDirectory.slice(0, dirLimit).map((uni) => (
              <div
                key={uni.universityName}
                onClick={() => setQuery(uni.universityName)}
                className="bg-white rounded-xl border border-slate-200 p-3.5 hover:border-indigo-400 cursor-pointer transition-all shadow-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 min-w-0">
                    <span className="truncate">{uni.universityName}</span>
                    {uni.realCalibratedCount > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                        ✓ {uni.realCalibratedCount}组实录
                      </span>
                    )}
                  </h3>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                    {uni.groupCount} 组
                  </span>
                </div>
                <div className="text-xs text-slate-600">
                  {uni.city} · {uni.universityTiers.slice(0, 3).join('/')} · 保研 {uni.postgradRate}%
                </div>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                  <span className="text-slate-500">
                    26参考：
                    <strong className="text-slate-900">
                      {uni.minScore2026 !== null
                        ? uni.minScore2026 === uni.maxScore2026
                          ? `${uni.minScore2026}分`
                          : `${uni.minScore2026}–${uni.maxScore2026}分`
                        : '-'}
                    </strong>
                  </span>
                  <span className="text-indigo-700 font-semibold">
                    {uni.minRank2026 !== null
                      ? uni.minRank2026 === uni.maxRank2026
                        ? `${uni.minRank2026.toLocaleString()}名`
                        : `${uni.minRank2026.toLocaleString()}–${uni.maxRank2026?.toLocaleString()}名`
                      : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {filteredDirectory.length > dirLimit && (
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setDirLimit((n) => n + 36)}
                className="px-4 py-2 rounded-lg border border-indigo-300 bg-white text-indigo-700 text-xs font-semibold hover:bg-indigo-50 cursor-pointer"
              >
                展开更多高校（已显示 {dirLimit} / {filteredDirectory.length} 所）
              </button>
              <button
                type="button"
                onClick={() => setDirLimit(filteredDirectory.length)}
                className="px-3 py-2 rounded-lg text-xs text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                全部展开
              </button>
            </div>
          )}
        </div>
      )}

      {/* 5. 命中目标高校（含同一高校多校区如 北京校部 + 保定校区）：完整全景档案 */}
      {query.trim() && profiles.length > 0 && (
        <div className="space-y-5">
          {profiles.map((prof) => (
            <div
              key={prof.universityName}
              className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-xs"
            >
              {/* 院校全景抬头 */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-extrabold text-slate-900">
                      {prof.universityName}
                    </h3>
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      院校代码 {prof.universityCode}
                    </span>
                    {prof.universityTiers.map((t) => (
                      <span
                        key={t}
                        className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="text-xs text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
                    <span>所在地：{prof.city}</span>
                    <span>·</span>
                    <span>保研率约 {prof.postgradRate}%</span>
                    <span>·</span>
                    <span>在{rule.name}批次：{prof.batches.join(' / ')}</span>
                    <span>·</span>
                    <span>选科覆盖：{prof.subjectReqs.join(' / ')}</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center text-xs shrink-0">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
                    <div className="text-slate-500">在{rule.name}专业组</div>
                    <div className="text-base font-extrabold text-slate-900">
                      {prof.groupCount} 组
                    </div>
                  </div>
                  <div className="rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-2">
                    <div className="text-indigo-700">2026 投档分区间</div>
                    <div className="text-base font-extrabold text-indigo-900">
                      {prof.scoreSpan2026
                        ? prof.scoreSpan2026[0] === prof.scoreSpan2026[1]
                          ? `${prof.scoreSpan2026[0]} 分`
                          : `${prof.scoreSpan2026[0]}–${prof.scoreSpan2026[1]} 分`
                        : '-'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2">
                    <div className="text-emerald-700">2027 计划总计</div>
                    <div className="text-base font-extrabold text-emerald-900">
                      {prof.totalPlan2027} 人
                    </div>
                  </div>
                </div>
              </div>

              {/* 逐个专业组详情 */}
              <div className="space-y-4">
                {prof.groups.map((detail) => {
                  const { group, evaluation } = detail;
                  const existingOrder = selectedGroupIds.get(group.id);
                  return (
                    <div
                      key={group.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-indigo-800 bg-indigo-100 px-2.5 py-0.5 rounded">
                              {group.groupCode}
                            </span>
                            <span className="text-sm font-bold text-slate-900">
                              {group.groupName}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-700 font-medium">
                              {group.subjectReq}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-medium">
                              纯净度 {evaluation.purityPct}%
                            </span>
                            {(() => {
                              const prov = resolveGroupProvenance(group);
                              return (
                                <span
                                  title={prov.note}
                                  className={`text-[11px] px-2 py-0.5 rounded font-semibold border ${PROVENANCE_META[prov.level].badgeClass}`}
                                >
                                  {prov.level === 'official_exact'
                                    ? '✓ 官方实录'
                                    : prov.level === 'proxy_equated'
                                      ? '⚠ 等位估算(待核表)'
                                      : '预演参考线'}
                                </span>
                              );
                            })()}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                            <span>
                              <strong>2026 投档线：</strong>
                              {detail.minScore2026 ?? '-'} 分 /{' '}
                              <strong className="text-indigo-700">
                                {detail.minRank2026?.toLocaleString() ?? '-'} 名
                              </strong>{' '}
                              （26计划 {detail.plan2026 ?? '-'} 人）
                            </span>
                            <span>
                              <strong>2025 投档线：</strong>
                              {detail.minScore2025 !== null
                                ? `${detail.minScore2025} 分 / ${detail.minRank2025?.toLocaleString()} 名（25计划 ${detail.plan2025} 人）`
                                : '无 25 数据'}
                            </span>
                            <span>
                              <strong>2027 计划：</strong>
                              {group.currentPlanCount} 人
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {existingOrder ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              已在第 {existingOrder} 志愿
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onAddToPortfolio(evaluation)}
                              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              加入志愿表
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onInspectDiff(group.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <GitCompareArrows className="w-3.5 h-3.5" />
                            Diff
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspectBrochure(evaluation)}
                            className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <FileSearch className="w-3.5 h-3.5" />
                            章程
                          </button>
                        </div>
                      </div>

                      {/* 考生三档模考分匹配矩阵 */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                        {detail.scenarioFits.map((fit) => {
                          const style =
                            fit.status === '稳录'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : fit.status === '可冲/压线'
                                ? 'bg-amber-50 border-amber-200 text-amber-900'
                                : 'bg-white border-slate-200 text-slate-600';
                          return (
                            <div
                              key={fit.scenario}
                              className={`rounded-lg border px-2.5 py-1.5 flex items-center justify-between ${style}`}
                            >
                              <span>
                                {fit.label.split('（')[0]} ({fit.candidateScore}分)
                              </span>
                              <span className="font-bold">
                                {fit.status}
                                {fit.margin2026Rank !== null && (
                                  <span className="font-normal ml-1">
                                    ({fit.margin2026Rank >= 0 ? '+' : ''}
                                    {fit.margin2026Rank}名)
                                  </span>
                                )}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {/* 组内全部专业明细表 */}
                      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                        <table className="w-full text-xs text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                              <th className="py-2 px-3">具体专业名称（学科门类）</th>
                              <th className="py-2 px-3">计划 / 学制 / 学费</th>
                              <th className="py-2 px-3">2026 参考线</th>
                              <th className="py-2 px-3">2025 参考线</th>
                              <th className="py-2 px-3">体检 / 单科提示</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {detail.majorsWithDiscipline.map((m) => (
                              <tr key={m.majorCode} className="hover:bg-slate-50/70">
                                <td className="py-2 px-3 font-semibold text-slate-900">
                                  <span>{m.name}</span>
                                  <span className="ml-1.5 text-[10px] font-normal px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                    {m.discipline}
                                  </span>
                                  {m.isPreferred && (
                                    <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                      ★偏好
                                    </span>
                                  )}
                                  {m.isBlacklisted && (
                                    <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                                      ⚠黑名单
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-3 text-slate-600">
                                  {m.planCount}人 · {m.studyYears}年 · ¥{m.tuition.toLocaleString()}/年
                                </td>
                                <td className="py-2 px-3 font-medium text-slate-800">
                                  {m.score2026 !== null
                                    ? `${m.score2026}分 (${m.rank2026?.toLocaleString()}名)`
                                    : '-'}
                                </td>
                                <td className="py-2 px-3 text-slate-700">
                                  {m.score2025 !== null
                                    ? `${m.score2025}分 (${m.rank2025?.toLocaleString()}名)`
                                    : '无 25 数据'}
                                </td>
                                <td className="py-2 px-3 text-slate-500">
                                  {m.medicalRestrictions?.length
                                    ? `限：${m.medicalRestrictions.join('/')}`
                                    : m.singleSubjectMinText
                                      ? m.singleSubjectMinText
                                      : '常规'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
