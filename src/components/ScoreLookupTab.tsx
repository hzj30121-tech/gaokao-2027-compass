import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Table2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  FileSearch,
  ArrowRightLeft,
  Building2,
  GraduationCap,
} from 'lucide-react';
import { getDualYearComparisonTable } from '@shared/rankConverter';
import { lookupHistoricalAdmissionsByScore } from '@shared/scoreLookup';
import type {
  BenchmarkYear,
  CandidateProfile,
  DisciplineBucket,
  GroupEvaluation,
  GroupHistoryVerdict,
  MajorGroup,
  MajorHistoryVerdict,
  RankBandEntry,
  SubjectRequirement,
} from '@shared/types';
import type { ProvinceRuleConfig } from '@shared/provinceRules';

interface ScoreLookupTabProps {
  candidate: CandidateProfile;
  rule: ProvinceRuleConfig;
  majorGroups: MajorGroup[];
  rankBands: RankBandEntry[];
  selectedGroupIds: Map<string, number>;
  onAddToPortfolio: (ev: GroupEvaluation) => void;
  onInspectBrochure: (ev: GroupEvaluation) => void;
}

const GROUP_VERDICT_BADGE: Record<GroupHistoryVerdict, string> = {
  '25+26两年历史稳录': 'bg-emerald-100 text-emerald-800 border-emerald-300',
  '25+26两年历史可录（含压线）': 'bg-indigo-100 text-indigo-800 border-indigo-300',
  '单年历史可录·可冲刺': 'bg-amber-100 text-amber-900 border-amber-300',
  '历史线偏高（需超常发挥）': 'bg-slate-100 text-slate-600 border-slate-300',
};

const MAJOR_VERDICT_BADGE: Record<MajorHistoryVerdict, string> = {
  两年稳录该专业: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  '单年/压线可录该专业': 'bg-amber-50 text-amber-800 border-amber-200',
  '过组线·该热门专业易被调剂': 'bg-rose-50 text-rose-800 border-rose-200',
  两年均未达线: 'bg-slate-100 text-slate-500 border-slate-200',
};

export const ScoreLookupTab: React.FC<ScoreLookupTabProps> = ({
  candidate,
  rule,
  majorGroups,
  rankBands,
  selectedGroupIds,
  onAddToPortfolio,
  onInspectBrochure,
}) => {
  const activeScenarioScore = candidate.scenarios[candidate.activeScenario].score;
  const [inputScore, setInputScore] = useState<number>(activeScenarioScore);
  const [baseYear, setBaseYear] = useState<BenchmarkYear>(2026);
  const [showRankTable, setShowRankTable] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'byMajor' | 'bySchool'>('byMajor');
  const [selectedDiscipline, setSelectedDiscipline] = useState<DisciplineBucket | '全部'>('全部');
  const [subjectReqFilter, setSubjectReqFilter] = useState<SubjectRequirement | '全部'>('全部');
  const [verdictFilter, setVerdictFilter] = useState<
    '可录与冲刺' | '两年稳录' | '两年可录' | '单年冲刺' | '全部'
  >('可录与冲刺');
  const [keyword, setKeyword] = useState('');
  const [onlySafeNonBlacklist, setOnlySafeNonBlacklist] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(24);

  useEffect(() => {
    setInputScore(activeScenarioScore);
  }, [activeScenarioScore, candidate.id]);

  // 筛选条件变化时重置分页，保证导入数千条官方全专业大表时依然丝滑流畅
  useEffect(() => {
    setVisibleLimit(24);
  }, [viewMode, selectedDiscipline, subjectReqFilter, verdictFilter, keyword, onlySafeNonBlacklist, inputScore, baseYear]);

  const result = useMemo(
    () =>
      lookupHistoricalAdmissionsByScore({
        inputScore: Math.max(450, Math.min(720, inputScore || 600)),
        baseYear,
        candidate,
        groups: majorGroups,
        rankBands,
      }),
    [inputScore, baseYear, candidate, majorGroups, rankBands],
  );

  const dualTableRows = useMemo(
    () => getDualYearComparisonTable(candidate.province, rankBands),
    [candidate.province, rankBands],
  );

  // 视图 A：按院校专业组筛选
  const filteredSchoolMatches = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return result.matches.filter((m) => {
      if (subjectReqFilter !== '全部' && m.group.subjectReq !== subjectReqFilter) return false;
      if (
        selectedDiscipline !== '全部' &&
        !m.majorMatches.some((mm) => mm.discipline === selectedDiscipline)
      ) {
        return false;
      }
      if (verdictFilter === '可录与冲刺' && m.verdict === '历史线偏高（需超常发挥）') {
        return false;
      }
      if (verdictFilter === '两年稳录' && m.verdict !== '25+26两年历史稳录') {
        return false;
      }
      if (
        verdictFilter === '两年可录' &&
        m.verdict !== '25+26两年历史稳录' &&
        m.verdict !== '25+26两年历史可录（含压线）'
      ) {
        return false;
      }
      if (verdictFilter === '单年冲刺' && m.verdict !== '单年历史可录·可冲刺') {
        return false;
      }
      if (onlySafeNonBlacklist && m.safeNonBlacklistMajorsCount === 0) {
        return false;
      }
      if (q) {
        const hay = [
          m.group.universityName,
          m.group.city,
          m.group.groupCode,
          m.group.groupName,
          ...m.group.majors.map((x) => `${x.name} ${x.category}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    result.matches,
    subjectReqFilter,
    selectedDiscipline,
    verdictFilter,
    onlySafeNonBlacklist,
    keyword,
  ]);

  // 视图 B：按「物理类全专业」横向查可录高校
  const filteredMajorIndex = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return result.byMajorIndex
      .map((entry) => {
        if (selectedDiscipline !== '全部' && entry.discipline !== selectedDiscipline) {
          return null;
        }
        const options = entry.options.filter((opt) => {
          if (subjectReqFilter !== '全部' && opt.subjectReq !== subjectReqFilter) return false;
          const v = opt.majorMatch.verdict;
          if (verdictFilter === '可录与冲刺' && v === '两年均未达线') return false;
          if (verdictFilter === '两年稳录' && v !== '两年稳录该专业') return false;
          if (
            verdictFilter === '两年可录' &&
            v !== '两年稳录该专业' &&
            v !== '单年/压线可录该专业'
          ) {
            return false;
          }
          if (
            verdictFilter === '单年冲刺' &&
            v !== '单年/压线可录该专业' &&
            v !== '过组线·该热门专业易被调剂'
          ) {
            return false;
          }
          if (
            onlySafeNonBlacklist &&
            (opt.majorMatch.isBlacklisted ||
              opt.majorMatch.hasMedicalConflict ||
              opt.majorMatch.hasSingleSubjectConflict)
          ) {
            return false;
          }
          if (q) {
            const hay = `${entry.normalizedMajorName} ${entry.discipline} ${opt.universityName} ${opt.city} ${opt.majorMatch.major.name}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        if (options.length === 0) return null;
        return {
          ...entry,
          options,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [
    result.byMajorIndex,
    selectedDiscipline,
    subjectReqFilter,
    verdictFilter,
    onlySafeNonBlacklist,
    keyword,
  ]);

  const { mapping, summary, disciplineStats } = result;
  const quickScores =
    candidate.province === 'SN'
      ? [650, 646, 640, 633, 625, 616, 600]
      : [652, 648, 640, 637, 628, 623, 605];

  return (
    <div className="space-y-5">
      {/* 1. 顶部 25/26 一分一段双年等位分精准换算台 */}
      <div className="bg-white/95 rounded-2xl border border-indigo-200/80 p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-indigo-600" />
              2025 / 2026 双年一分一段等位分换算 · 物理类全专业历史可录院校精确查询
            </h2>
            <p className="text-xs text-slate-600">
              覆盖{rule.name}物理类全部{' '}
              <strong>{summary.coveredDisciplinesCount} 大学科门类</strong>、
              <strong>{summary.uniqueMajorNamesCount} 类具体专业</strong>
              （含工学/医学/理学/经济学/管理学/法学/教育师范/农学/文学外语新闻，涵盖物理不限、物+化、物+化+生），输入任意分数立即消除跨年位次漂移并回测历史可录明细。
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowRankTable((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
          >
            <Table2 className="w-4 h-4" />
            {showRankTable ? '收起' : '展开'} 25 vs 26 一分一段对照表
            {showRankTable ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* 分数输入 + 口径切换 + 快捷分数胶囊 */}
        <div className="flex flex-wrap items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-700">查询分数：</label>
            <input
              type="number"
              min={480}
              max={700}
              value={inputScore}
              onChange={(e) => setInputScore(Number(e.target.value))}
              className="w-24 text-lg font-extrabold text-indigo-700 bg-white border border-indigo-300 rounded-lg px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <span className="text-xs text-slate-600 font-medium">分</span>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-600 font-medium">一分一段口径：</span>
            {([2026, 2025] as const).map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setBaseYear(yr)}
                className={`px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                  baseYear === yr
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {yr}年口径{yr === 2026 ? '（最新）' : ''}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs ml-auto">
            <span className="text-slate-500">快捷试算：</span>
            {quickScores.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setInputScore(s)}
                className={`px-2 py-1 rounded border cursor-pointer ${
                  inputScore === s
                    ? 'bg-slate-900 text-white border-slate-900 font-bold'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {s}分
              </button>
            ))}
          </div>
        </div>

        {/* 4 块核心等位分与全专业覆盖 KPI */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-gradient-to-br from-indigo-50 to-sky-50/70 border border-indigo-200 p-3.5 shadow-2xs">
            <div className="text-indigo-800 font-semibold">
              目标省内位次（按 {mapping.baseYear} 表）
            </div>
            <div className="text-2xl font-extrabold text-indigo-950 mt-1 tabular-nums">
              {mapping.targetRank.toLocaleString()}{' '}
              <span className="text-xs font-semibold text-indigo-700">名</span>
            </div>
            <div className="text-[11px] text-indigo-700 mt-0.5 tabular-nums">
              该分段同分密度约 {mapping.sameScoreCount} 人/分
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-3.5 shadow-2xs">
            <div className="text-slate-600 font-semibold">换算 2026 年等位分</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {mapping.equivScore2026} <span className="text-xs font-semibold text-slate-500">分</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              2026 直接考 {mapping.inputScore} 分 = {mapping.sameScoreRank2026.toLocaleString()} 名
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-3.5 shadow-2xs">
            <div className="text-slate-600 font-semibold">换算 2025 年等位分</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {mapping.equivScore2025} <span className="text-xs font-semibold text-slate-500">分</span>
            </div>
            <div className="text-[11px] text-amber-700 font-semibold mt-0.5 tabular-nums">
              同分漂移：{mapping.sameScoreRankDrift >= 0 ? '+' : ''}
              {mapping.sameScoreRankDrift.toLocaleString()} 名（等位差{' '}
              {mapping.equivScoreDelta >= 0 ? '+' : ''}
              {mapping.equivScoreDelta} 分）
            </div>
          </div>

          <div className="rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50/70 border border-emerald-200 p-3.5 shadow-2xs">
            <div className="text-emerald-800 font-semibold">物理类全专业历史可录总览</div>
            <div className="text-2xl font-extrabold text-emerald-950 mt-1 tabular-nums">
              {summary.totalAdmissibleMajors}{' '}
              <span className="text-xs font-semibold text-emerald-700">个专业项可录</span>
            </div>
            <div className="text-[11px] text-emerald-800 mt-0.5 tabular-nums">
              覆盖 {summary.coveredDisciplinesCount}/12 学科门类 · 两年可录{' '}
              <strong>{summary.bothYearsAdmitCount}</strong> 个专业组
            </div>
          </div>
        </div>

        {/* 展开：2025 vs 2026 一分一段对照表 */}
        {showRankTable && (
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-100 px-3 py-2 text-xs font-bold text-slate-800 flex items-center justify-between">
              <span>{rule.name}物理类 2025 vs 2026 一分一段关键分段对照表</span>
              <span className="text-[11px] font-normal text-slate-600">
                点击任意分数行即刻试算该分数可录院校与全专业
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2 px-3">分数</th>
                    <th className="py-2 px-3">2025 累计位次</th>
                    <th className="py-2 px-3">2025 本段人数</th>
                    <th className="py-2 px-3">2026 累计位次</th>
                    <th className="py-2 px-3">2026 本段人数</th>
                    <th className="py-2 px-3">26 较 25 同分位次漂移</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dualTableRows.map((r) => {
                    const isNear = Math.abs(r.score - inputScore) <= 4;
                    return (
                      <tr
                        key={r.score}
                        onClick={() => setInputScore(r.score)}
                        className={`cursor-pointer ${
                          isNear ? 'bg-indigo-50 font-semibold' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2 px-3 font-bold text-slate-900">{r.score} 分</td>
                        <td className="py-2 px-3">{r.rank2025.toLocaleString()} 名</td>
                        <td className="py-2 px-3 text-slate-500">{r.count2025} 人</td>
                        <td className="py-2 px-3 text-indigo-700 font-semibold">
                          {r.rank2026.toLocaleString()} 名
                        </td>
                        <td className="py-2 px-3 text-slate-500">{r.count2026} 人</td>
                        <td
                          className={`py-2 px-3 font-semibold ${
                            r.rankDrift > 0 ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {r.rankDrift >= 0
                            ? `+${r.rankDrift.toLocaleString()}`
                            : r.rankDrift.toLocaleString()}{' '}
                          名
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 2. 物理类全部 12 大学科门类全景导航 */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-800">
            物理类全学科门类筛选（括号内为当前分数【历史可录专业项 / 门类总项】）
          </div>

          {/* 双视图切换器 */}
          <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('byMajor')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                viewMode === 'byMajor'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              按物理类全专业查校（推荐）
            </button>
            <button
              type="button"
              onClick={() => setViewMode('bySchool')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                viewMode === 'bySchool'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              按院校专业组查专业
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setSelectedDiscipline('全部')}
            className={`px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
              selectedDiscipline === '全部'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            全部 12 学科门类 ({summary.totalAdmissibleMajors})
          </button>
          {disciplineStats.map((d) => {
            const active = selectedDiscipline === d.discipline;
            return (
              <button
                key={d.discipline}
                type="button"
                onClick={() => setSelectedDiscipline(d.discipline)}
                className={`px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                    : d.admissibleMajors > 0
                      ? 'bg-slate-50 text-slate-800 border-slate-200 hover:border-indigo-300'
                      : 'bg-white text-slate-400 border-slate-200'
                }`}
              >
                {d.discipline}{' '}
                <span className={active ? 'text-indigo-100' : 'text-emerald-700 font-semibold'}>
                  ({d.admissibleMajors}/{d.totalMajors})
                </span>
              </button>
            );
          })}
        </div>

        {/* 细粒度筛选：可录档次 + 选科要求 + 搜索 */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['可录与冲刺', '全部可录与冲刺'],
                ['两年稳录', '✅ 两年稳录'],
                ['两年可录', '🟢 两年可录'],
                ['单年冲刺', '🟡 单年/压线冲刺'],
                ['全部', '含历史偏高'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setVerdictFilter(key)}
                className={`px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                  verdictFilter === key
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}

            <select
              value={subjectReqFilter}
              onChange={(e) => setSubjectReqFilter(e.target.value as SubjectRequirement | '全部')}
              className="border border-slate-300 rounded-lg px-2 py-1 bg-white text-slate-700"
            >
              <option value="全部">全部物理选科要求</option>
              <option value="物理不限">物理不限（经管/法学/文传）</option>
              <option value="物理+化学">物理+化学（理工主力）</option>
              <option value="物理+化学+生物">物理+化学+生物（医学/农学）</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={onlySafeNonBlacklist}
                onChange={(e) => setOnlySafeNonBlacklist(e.target.checked)}
                className="accent-indigo-600"
              />
              过滤黑名单与体检/单科冲突
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜具体专业或院校（如：金融/法学/临床/电气）..."
                className="pl-8 pr-2.5 py-1.5 text-xs border border-slate-300 rounded-lg w-60 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3A. 视图一：按「物理类全专业」横向查可录高校 */}
      {viewMode === 'byMajor' && (
        <div className="space-y-3">
          {filteredMajorIndex.length === 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              当前筛选条件下暂无匹配专业，可切换至“全部 12 学科门类”或调整查询分数。
            </div>
          )}

          {filteredMajorIndex.slice(0, visibleLimit).map((entry) => (
            <div
              key={`${entry.discipline}-${entry.normalizedMajorName}`}
              className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {entry.discipline}
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {entry.normalizedMajorName}
                  </h3>
                  <span className="text-xs text-slate-500">
                    匹配 {entry.options.length} 所高校（其中{' '}
                    <strong className="text-emerald-700">{entry.bothYearsSafeSchools}</strong>{' '}
                    所 25+26 两年稳录该专业）
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2 px-3">院校与专业组</th>
                      <th className="py-2 px-3">层次 / 城市 / 选科</th>
                      <th className="py-2 px-3">2026 该专业参考线</th>
                      <th className="py-2 px-3">2025 该专业参考线</th>
                      <th className="py-2 px-3">历史可录判定</th>
                      <th className="py-2 px-3">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {entry.options.map((opt) => {
                      const mm = opt.majorMatch;
                      const existingOrder = selectedGroupIds.get(opt.groupId);
                      return (
                        <tr
                          key={`${opt.groupId}-${mm.major.majorCode}`}
                          className={mm.isBlacklisted ? 'bg-rose-50/40' : 'hover:bg-slate-50/70'}
                        >
                          <td className="py-2 px-3">
                            <div className="font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
                              <span>{opt.universityName}</span>
                              <span className="text-indigo-700 font-semibold">{opt.groupCode}</span>
                              {!opt.evaluation.group.isDemoData && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  ✓ 实录校准
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 flex flex-wrap gap-1 mt-0.5">
                              <span>{mm.major.name}</span>
                              <span>· 计划 {mm.major.planCount}人</span>
                              <span>· ¥{mm.major.tuition.toLocaleString()}/年</span>
                              {opt.batchType !== '本科普通批' && (
                                <span className="text-purple-700 font-semibold">
                                  [{opt.batchType}]
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2 px-3 text-slate-600">
                            <div>
                              {opt.universityTiers.slice(0, 2).join('/')} · {opt.city}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {opt.subjectReq} · 保研 {opt.postgradRate}%
                            </div>
                          </td>
                          <td className="py-2 px-3">
                            {mm.rank2026 !== null ? (
                              <>
                                <span className="font-semibold text-slate-900">
                                  {mm.score2026 ?? '-'}分
                                </span>
                                <span className="text-slate-500 ml-1">
                                  ({mm.rank2026.toLocaleString()}名)
                                </span>
                                <span
                                  className={`ml-1 font-bold ${
                                    mm.admitted2026 ? 'text-emerald-700' : 'text-rose-600'
                                  }`}
                                >
                                  {mm.admitted2026 ? '✓' : '✗'}
                                </span>
                              </>
                            ) : (
                              <span className="text-slate-400">无 26 数据</span>
                            )}
                          </td>
                          <td className="py-2 px-3">
                            {mm.rank2025 !== null ? (
                              <>
                                <span className="font-semibold text-slate-900">
                                  {mm.score2025 ?? '-'}分
                                </span>
                                <span className="text-slate-500 ml-1">
                                  ({mm.rank2025.toLocaleString()}名)
                                </span>
                                <span
                                  className={`ml-1 font-bold ${
                                    mm.admitted2025 ? 'text-emerald-700' : 'text-rose-600'
                                  }`}
                                >
                                  {mm.admitted2025 ? '✓' : '✗'}
                                </span>
                              </>
                            ) : (
                              <span className="text-slate-400">无 25 数据</span>
                            )}
                          </td>
                          <td className="py-2 px-3">
                            <div className="flex flex-wrap items-center gap-1">
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${MAJOR_VERDICT_BADGE[mm.verdict]}`}
                              >
                                {mm.verdict}
                              </span>
                              {mm.isBlacklisted && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                                  黑名单
                                </span>
                              )}
                              {(mm.hasMedicalConflict || mm.hasSingleSubjectConflict) && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-600 text-white">
                                  硬冲突
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2 px-3">
                            {existingOrder ? (
                              <span className="text-[11px] font-semibold text-emerald-700">
                                第{existingOrder}志愿
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onAddToPortfolio(opt.evaluation)}
                                className="text-[11px] font-semibold text-indigo-700 hover:underline cursor-pointer"
                              >
                                + 加入志愿表
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
          {filteredMajorIndex.length > visibleLimit && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((v) => v + 24)}
                className="px-4 py-2 rounded-lg border border-indigo-300 bg-white text-indigo-700 text-xs font-semibold hover:bg-indigo-50 cursor-pointer"
              >
                展开更多专业（已显示 {visibleLimit} / {filteredMajorIndex.length} 类）
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(filteredMajorIndex.length)}
                className="px-3 py-2 rounded-lg text-xs text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                显示全部
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3B. 视图二：按院校专业组查组内全部具体专业 */}
      {viewMode === 'bySchool' && (
        <div className="space-y-4">
          {filteredSchoolMatches.length === 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              当前分数与筛选条件下暂无匹配的院校专业组，可放宽学科门类或切换至“含历史偏高”查看。
            </div>
          )}

          {filteredSchoolMatches.slice(0, visibleLimit).map((item) => {
            const { group, evaluation } = item;
            const existingOrder = selectedGroupIds.get(group.id);

            return (
              <div
                key={group.id}
                className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs hover:border-indigo-300 transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${GROUP_VERDICT_BADGE[item.verdict]}`}
                      >
                        {item.verdict}
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {group.universityName}
                      </h3>
                      <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        {group.groupCode} · {group.groupName}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                        {group.subjectReq}
                      </span>
                      {group.batchType !== '本科普通批' && (
                        <span className="text-xs px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-medium">
                          {group.batchType}
                        </span>
                      )}
                      {!group.isDemoData ? (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          ✓ 25/26 实录投档校准
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
                          预演参考线
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      <span>{group.city}</span>
                      <span>·</span>
                      <span>{group.universityTiers.join(' / ')}</span>
                      <span>·</span>
                      <span>保研率 {group.postgradRate}%</span>
                      <span>·</span>
                      <span>纯净度 {evaluation.purityPct}%</span>
                      <span>·</span>
                      <span className="text-emerald-700 font-semibold">
                        组内可录具体专业：{item.admissibleMajorsCount} / {item.majorMatches.length} 个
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
                      onClick={() => onInspectBrochure(evaluation)}
                      className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <FileSearch className="w-3.5 h-3.5" />
                      章程排雷
                    </button>
                  </div>
                </div>

                {/* 2026 & 2025 专业组最低线对比 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  <div
                    className={`rounded-lg border px-3 py-2 flex items-center justify-between ${
                      item.admittedGroup2026
                        ? 'bg-emerald-50/60 border-emerald-200'
                        : 'bg-rose-50/50 border-rose-200'
                    }`}
                  >
                    <div>
                      <span className="font-bold text-slate-800">2026 专业组最低线：</span>
                      <span className="font-semibold text-slate-900">
                        {item.groupMinScore2026 ?? '-'} 分 /{' '}
                        {item.groupMinRank2026?.toLocaleString() ?? '-'} 名
                      </span>
                    </div>
                    <span
                      className={`font-bold ${
                        item.admittedGroup2026 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {item.rankMargin2026 !== null
                        ? item.admittedGroup2026
                          ? `过线 +${item.rankMargin2026.toLocaleString()}名 (${(item.scoreMargin2026 ?? 0) >= 0 ? '+' : ''}${item.scoreMargin2026}分)`
                          : `差 ${Math.abs(item.rankMargin2026).toLocaleString()}名 (${item.scoreMargin2026}分)`
                        : '无 26 数据'}
                    </span>
                  </div>

                  <div
                    className={`rounded-lg border px-3 py-2 flex items-center justify-between ${
                      item.admittedGroup2025
                        ? 'bg-emerald-50/60 border-emerald-200'
                        : 'bg-rose-50/50 border-rose-200'
                    }`}
                  >
                    <div>
                      <span className="font-bold text-slate-800">2025 专业组最低线：</span>
                      <span className="font-semibold text-slate-900">
                        {item.groupMinScore2025 ?? '-'} 分 /{' '}
                        {item.groupMinRank2025?.toLocaleString() ?? '-'} 名
                      </span>
                    </div>
                    <span
                      className={`font-bold ${
                        item.admittedGroup2025 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {item.rankMargin2025 !== null
                        ? item.admittedGroup2025
                          ? `过线 +${item.rankMargin2025.toLocaleString()}名 (${(item.scoreMargin2025 ?? 0) >= 0 ? '+' : ''}${item.scoreMargin2025}分)`
                          : `差 ${Math.abs(item.rankMargin2025).toLocaleString()}名 (${item.scoreMargin2025}分)`
                        : '无 25 数据'}
                    </span>
                  </div>
                </div>

                {/* 组内逐专业明细 */}
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2 px-3">具体专业名称（所属门类）</th>
                        <th className="py-2 px-3">2027计划 / 学费</th>
                        <th className="py-2 px-3">2026 专业参考线</th>
                        <th className="py-2 px-3">2025 专业参考线</th>
                        <th className="py-2 px-3">该分数历史可录判定</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {item.majorMatches.map((mm) => (
                        <tr
                          key={mm.major.majorCode}
                          className={mm.isBlacklisted ? 'bg-rose-50/40' : 'hover:bg-slate-50/70'}
                        >
                          <td className="py-2 px-3 font-semibold text-slate-900">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>{mm.major.name}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-normal">
                                {mm.discipline}
                              </span>
                              {mm.isPreferred && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                  ★ 偏好
                                </span>
                              )}
                              {mm.isBlacklisted && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                                  ⚠ 黑名单
                                </span>
                              )}
                              {(mm.hasMedicalConflict || mm.hasSingleSubjectConflict) && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-rose-600 text-white">
                                  <AlertTriangle className="w-3 h-3" />
                                  硬条件冲突
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2 px-3 text-slate-600">
                            {mm.major.planCount}人 · ¥{mm.major.tuition.toLocaleString()}/年
                          </td>
                          <td className="py-2 px-3">
                            {mm.rank2026 !== null ? (
                              <>
                                <span className="font-medium text-slate-800">
                                  {mm.score2026 ?? '-'}分
                                </span>
                                <span className="text-slate-500 ml-1">
                                  ({mm.rank2026.toLocaleString()}名)
                                </span>
                                <span
                                  className={`ml-1.5 text-[11px] font-semibold ${
                                    mm.admitted2026 ? 'text-emerald-700' : 'text-rose-600'
                                  }`}
                                >
                                  {mm.admitted2026 ? '✓' : '✗'}
                                </span>
                              </>
                            ) : (
                              <span className="text-slate-400">无 26 数据</span>
                            )}
                          </td>
                          <td className="py-2 px-3">
                            {mm.rank2025 !== null ? (
                              <>
                                <span className="font-medium text-slate-800">
                                  {mm.score2025 ?? '-'}分
                                </span>
                                <span className="text-slate-500 ml-1">
                                  ({mm.rank2025.toLocaleString()}名)
                                </span>
                                <span
                                  className={`ml-1.5 text-[11px] font-semibold ${
                                    mm.admitted2025 ? 'text-emerald-700' : 'text-rose-600'
                                  }`}
                                >
                                  {mm.admitted2025 ? '✓' : '✗'}
                                </span>
                              </>
                            ) : (
                              <span className="text-slate-400">无 25 数据</span>
                            )}
                          </td>
                          <td className="py-2 px-3">
                            <span
                              className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded border ${MAJOR_VERDICT_BADGE[mm.verdict]}`}
                            >
                              {mm.verdict}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
          {filteredSchoolMatches.length > visibleLimit && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((v) => v + 24)}
                className="px-4 py-2 rounded-lg border border-indigo-300 bg-white text-indigo-700 text-xs font-semibold hover:bg-indigo-50 cursor-pointer"
              >
                展开更多院校专业组（已显示 {visibleLimit} / {filteredSchoolMatches.length} 组）
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(filteredSchoolMatches.length)}
                className="px-3 py-2 rounded-lg text-xs text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                显示全部
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
