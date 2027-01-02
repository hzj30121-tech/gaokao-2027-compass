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
  Filter,
  RotateCcw,
  ChevronsUpDown,
  Sparkles,
} from 'lucide-react';
import { PROVENANCE_META, resolveGroupProvenance } from '@shared/dataProvenance';
import { ALL_DISCIPLINE_BUCKETS } from '@shared/disciplineCatalog';
import { getDualYearComparisonTable } from '@shared/rankConverter';
import { lookupHistoricalAdmissionsByScore } from '@shared/scoreLookup';
import type {
  BenchmarkYear,
  CandidateProfile,
  DisciplineBucket,
  GroupEvaluation,
  GroupHistoricalMatch,
  GroupHistoryVerdict,
  MajorCrossSchoolSummary,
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

type TierFilterKey = '全部' | '985' | '985异地校区' | '211' | '双一流' | '仅实录校准';

const GROUP_VERDICT_META: Record<
  GroupHistoryVerdict,
  {
    title: string;
    subtitle: string;
    badgeCls: string;
    sectionBorder: string;
    sectionHeaderBg: string;
    dotCls: string;
  }
> = {
  '25+26两年历史稳录': {
    title: '一、25+26 两年历史稳录区（高把握 / 稳保主力）',
    subtitle: '你的等位位次在 2025 与 2026 两年均明显超过该专业组最低线，录取安全边际充足',
    badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    sectionBorder: 'border-emerald-200',
    sectionHeaderBg: 'bg-emerald-50/80',
    dotCls: 'bg-emerald-500',
  },
  '25+26两年历史可录（含压线）': {
    title: '二、25+26 两年历史可录区（精准匹配 / 含压线）',
    subtitle: '两年历史均过线但部分年份余量较薄，填报时须重点核查组内是否含调剂黑名单专业',
    badgeCls: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    sectionBorder: 'border-indigo-200',
    sectionHeaderBg: 'bg-indigo-50/80',
    dotCls: 'bg-indigo-500',
  },
  '单年历史可录·可冲刺': {
    title: '三、单年历史可录 · 冲刺博弈区（冲一冲）',
    subtitle: '仅 2025 或 2026 其中一年过线，适合作为平行志愿前段“冲刺位”，切勿放在保底区',
    badgeCls: 'bg-amber-100 text-amber-900 border-amber-300',
    sectionBorder: 'border-amber-200',
    sectionHeaderBg: 'bg-amber-50/80',
    dotCls: 'bg-amber-500',
  },
  '历史线偏高（需超常发挥）': {
    title: '四、历史线偏高区（参考对照 / 需超常发挥）',
    subtitle: '2025 与 2026 两年线均高于当前分数，仅作目标标杆对照',
    badgeCls: 'bg-slate-100 text-slate-600 border-slate-300',
    sectionBorder: 'border-slate-200',
    sectionHeaderBg: 'bg-slate-100/80',
    dotCls: 'bg-slate-400',
  },
};

const MAJOR_VERDICT_BADGE: Record<MajorHistoryVerdict, string> = {
  两年稳录该专业: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  '单年/压线可录该专业': 'bg-amber-50 text-amber-800 border-amber-200',
  '过组线·该热门专业易被调剂': 'bg-rose-50 text-rose-800 border-rose-200',
  两年均未达线: 'bg-slate-100 text-slate-500 border-slate-200',
};

const VERDICT_ORDER: GroupHistoryVerdict[] = [
  '25+26两年历史稳录',
  '25+26两年历史可录（含压线）',
  '单年历史可录·可冲刺',
  '历史线偏高（需超常发挥）',
];

function matchesTierFilter(group: MajorGroup, tier: TierFilterKey): boolean {
  if (tier === '全部') return true;
  if (tier === '仅实录校准') return !group.isDemoData;
  return group.universityTiers.includes(tier);
}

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

  // 主视图切换：默认「按稳冲档次查院校专业组」或「按12学科分类查具体专业」
  const [viewMode, setViewMode] = useState<'bySchool' | 'byMajor'>('bySchool');
  const [selectedDiscipline, setSelectedDiscipline] = useState<DisciplineBucket | '全部'>('全部');
  const [tierFilter, setTierFilter] = useState<TierFilterKey>('全部');
  const [subjectReqFilter, setSubjectReqFilter] = useState<SubjectRequirement | '全部'>('全部');
  const [verdictFilter, setVerdictFilter] = useState<
    '可录与冲刺' | '两年稳录' | '两年可录' | '单年冲刺' | '全部'
  >('可录与冲刺');
  const [keyword, setKeyword] = useState('');
  const [onlySafeNonBlacklist, setOnlySafeNonBlacklist] = useState(false);

  // 折叠控制：默认清爽摘要视图，按需点击展开逐专业/跨校明细，告别万字大表刷屏
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  const [sectionLimits, setSectionLimits] = useState<Record<string, number>>({});

  useEffect(() => {
    setInputScore(activeScenarioScore);
  }, [activeScenarioScore, candidate.id]);

  // 切换筛选条件时重置展开集合与分页上限
  useEffect(() => {
    setExpandedKeys(new Set());
    setSectionLimits({});
  }, [
    viewMode,
    selectedDiscipline,
    tierFilter,
    subjectReqFilter,
    verdictFilter,
    keyword,
    onlySafeNonBlacklist,
    inputScore,
    baseYear,
  ]);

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

  const groupMap = useMemo(
    () => new Map(majorGroups.map((g) => [g.id, g])),
    [majorGroups],
  );

  // ==================== 视图一数据：按「稳/准/冲/偏高」4 档分组整理院校专业组 ====================
  const groupedSchools = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const filtered = result.matches.filter((m) => {
      if (!matchesTierFilter(m.group, tierFilter)) return false;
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
      if (verdictFilter === '两年稳录' && m.verdict !== '25+26两年历史稳录') return false;
      if (
        verdictFilter === '两年可录' &&
        m.verdict !== '25+26两年历史稳录' &&
        m.verdict !== '25+26两年历史可录（含压线）'
      ) {
        return false;
      }
      if (verdictFilter === '单年冲刺' && m.verdict !== '单年历史可录·可冲刺') return false;
      if (onlySafeNonBlacklist && m.safeNonBlacklistMajorsCount === 0) return false;
      if (q) {
        const hay = [
          m.group.universityName,
          m.group.city,
          m.group.groupCode,
          m.group.groupName,
          m.group.universityTiers.join(' '),
          ...m.group.majors.map((x) => `${x.name} ${x.category}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const buckets = new Map<GroupHistoryVerdict, GroupHistoricalMatch[]>();
    for (const v of VERDICT_ORDER) buckets.set(v, []);
    for (const item of filtered) {
      buckets.get(item.verdict)?.push(item);
    }

    return VERDICT_ORDER.map((verdict) => ({
      verdict,
      items: buckets.get(verdict) ?? [],
    })).filter((b) => b.items.length > 0);
  }, [
    result.matches,
    tierFilter,
    subjectReqFilter,
    selectedDiscipline,
    verdictFilter,
    onlySafeNonBlacklist,
    keyword,
  ]);

  const totalFilteredSchools = useMemo(
    () => groupedSchools.reduce((sum, sec) => sum + sec.items.length, 0),
    [groupedSchools],
  );

  // ==================== 视图二数据：严格按「12 大学科门类」归类整理具体专业 ====================
  const groupedMajorsByDiscipline = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const byDisc = new Map<DisciplineBucket, MajorCrossSchoolSummary[]>();

    for (const entry of result.byMajorIndex) {
      if (selectedDiscipline !== '全部' && entry.discipline !== selectedDiscipline) continue;
      const options = entry.options.filter((opt) => {
        const grp = groupMap.get(opt.groupId);
        if (grp && !matchesTierFilter(grp, tierFilter)) return false;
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

      if (options.length === 0) continue;
      const bothSafe = options.filter((o) => o.majorMatch.verdict === '两年稳录该专业').length;
      const list = byDisc.get(entry.discipline) ?? [];
      list.push({
        ...entry,
        options,
        totalSchools: options.length,
        bothYearsSafeSchools: bothSafe,
      });
      byDisc.set(entry.discipline, list);
    }

    return ALL_DISCIPLINE_BUCKETS.map((discipline) => {
      const majors = (byDisc.get(discipline) ?? []).sort(
        (a, b) =>
          b.bothYearsSafeSchools - a.bothYearsSafeSchools || b.options.length - a.options.length,
      );
      const totalOptions = majors.reduce((s, m) => s + m.options.length, 0);
      return { discipline, majors, totalOptions };
    }).filter((d) => d.majors.length > 0);
  }, [
    result.byMajorIndex,
    groupMap,
    selectedDiscipline,
    tierFilter,
    subjectReqFilter,
    verdictFilter,
    onlySafeNonBlacklist,
    keyword,
  ]);

  const totalFilteredMajorCategories = useMemo(
    () => groupedMajorsByDiscipline.reduce((sum, d) => sum + d.majors.length, 0),
    [groupedMajorsByDiscipline],
  );

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleToggleExpandAll = () => {
    if (expandedKeys.size > 0) {
      setExpandedKeys(new Set());
      return;
    }
    const keys = new Set<string>();
    if (viewMode === 'bySchool') {
      groupedSchools.forEach((sec) => {
        const limit = sectionLimits[sec.verdict] ?? 10;
        sec.items.slice(0, limit).forEach((m) => keys.add(`school:${m.group.id}`));
      });
    } else {
      groupedMajorsByDiscipline.forEach((d) => {
        const limit = sectionLimits[d.discipline] ?? 8;
        d.majors.slice(0, limit).forEach((m) => keys.add(`major:${d.discipline}:${m.normalizedMajorName}`));
      });
    }
    setExpandedKeys(keys);
  };

  const resetFilters = () => {
    setSelectedDiscipline('全部');
    setTierFilter('全部');
    setSubjectReqFilter('全部');
    setVerdictFilter('可录与冲刺');
    setKeyword('');
    setOnlySafeNonBlacklist(false);
  };

  const hasActiveFilters =
    selectedDiscipline !== '全部' ||
    tierFilter !== '全部' ||
    subjectReqFilter !== '全部' ||
    verdictFilter !== '可录与冲刺' ||
    keyword.trim().length > 0 ||
    onlySafeNonBlacklist;

  const { mapping, summary, disciplineStats } = result;
  const quickScores =
    candidate.province === 'SN'
      ? [650, 646, 640, 633, 625, 616, 600]
      : [652, 648, 640, 637, 628, 623, 605];

  return (
    <div className="space-y-4">
      {/* 1. 顶部：双年一分一段等位分换算台（清爽聚焦版） */}
      <div className="bg-white/95 rounded-2xl border border-indigo-200/80 p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-indigo-600" />
              25/26 双年等位分换算 · 分档分类查可录院校与具体专业
            </h2>
            <p className="text-xs text-slate-600">
              覆盖{rule.name}物理类 <strong>12 大学科门类</strong>、
              <strong>{summary.uniqueMajorNamesCount} 类具体专业</strong>；结果已按「
              <strong>稳录 / 精准可录 / 单年冲刺</strong>」与「<strong>12 学科目录</strong>
              」自动分组折叠，点开即可查看逐专业 25/26 明细。
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowRankTable((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
          >
            <Table2 className="w-4 h-4" />
            {showRankTable ? '收起' : '展开'} 25 vs 26 一分一段表
            {showRankTable ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* 分数输入条 */}
        <div className="flex flex-wrap items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-700">查询分数：</label>
            <input
              type="number"
              min={480}
              max={700}
              value={inputScore}
              onChange={(e) => setInputScore(Number(e.target.value))}
              className="w-24 text-lg font-extrabold text-indigo-700 bg-white border border-indigo-300 rounded-lg px-2.5 py-1 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <span className="text-xs text-slate-600 font-medium">分</span>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-600 font-medium">口径：</span>
            {([2026, 2025] as const).map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setBaseYear(yr)}
                className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                  baseYear === yr
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {yr}年{yr === 2026 ? '（最新）' : ''}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 text-xs ml-auto">
            <span className="text-slate-500 mr-1">快捷试算：</span>
            {quickScores.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setInputScore(s)}
                className={`px-2 py-1 rounded-md border tabular-nums cursor-pointer ${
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

        {/* 4 块精炼 KPI */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-gradient-to-br from-indigo-50 to-sky-50/70 border border-indigo-200 p-3">
            <div className="text-indigo-800 font-semibold">目标省内位次（{mapping.baseYear} 表）</div>
            <div className="text-2xl font-extrabold text-indigo-950 mt-0.5 tabular-nums">
              {mapping.targetRank.toLocaleString()} <span className="text-xs font-semibold text-indigo-700">名</span>
            </div>
            <div className="text-[11px] text-indigo-700 tabular-nums">
              同分密度约 {mapping.sameScoreCount} 人/分
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-3">
            <div className="text-slate-600 font-semibold">2026 等位分</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-0.5 tabular-nums">
              {mapping.equivScore2026} <span className="text-xs font-semibold text-slate-500">分</span>
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              26 考 {mapping.inputScore} 分 = {mapping.sameScoreRank2026.toLocaleString()} 名
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-3">
            <div className="text-slate-600 font-semibold">2025 等位分</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-0.5 tabular-nums">
              {mapping.equivScore2025} <span className="text-xs font-semibold text-slate-500">分</span>
            </div>
            <div className="text-[11px] text-amber-700 font-semibold tabular-nums">
              同分漂移 {mapping.sameScoreRankDrift >= 0 ? '+' : ''}
              {mapping.sameScoreRankDrift.toLocaleString()} 名
            </div>
          </div>

          <div className="rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50/70 border border-emerald-200 p-3">
            <div className="text-emerald-800 font-semibold">当前分数历史可录总览</div>
            <div className="text-2xl font-extrabold text-emerald-950 mt-0.5 tabular-nums">
              {summary.bothYearsAdmitCount} <span className="text-xs font-semibold text-emerald-700">组两年可录</span>
            </div>
            <div className="text-[11px] text-emerald-800 tabular-nums">
              含 {summary.bothYearsSafeCount} 组稳录 · {summary.singleYearRushCount} 组单年可冲
            </div>
          </div>
        </div>

        {/* 可折叠 25 vs 26 一分一段表 */}
        {showRankTable && (
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-100 px-3 py-2 text-xs font-bold text-slate-800 flex items-center justify-between">
              <span>{rule.name}物理类 2025 vs 2026 一分一段对照表（点击行立即试算）</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2 px-3">分数</th>
                    <th className="py-2 px-3">2025 位次</th>
                    <th className="py-2 px-3">2025 同分人数</th>
                    <th className="py-2 px-3">2026 位次</th>
                    <th className="py-2 px-3">2026 同分人数</th>
                    <th className="py-2 px-3">26 较 25 漂移</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {dualTableRows.map((r) => (
                    <tr
                      key={r.score}
                      onClick={() => setInputScore(r.score)}
                      className={`cursor-pointer ${
                        Math.abs(r.score - inputScore) <= 4 ? 'bg-indigo-50 font-semibold' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-1.5 px-3 font-bold text-slate-900">{r.score} 分</td>
                      <td className="py-1.5 px-3">{r.rank2025.toLocaleString()} 名</td>
                      <td className="py-1.5 px-3 text-slate-500">{r.count2025} 人</td>
                      <td className="py-1.5 px-3 text-indigo-700 font-semibold">{r.rank2026.toLocaleString()} 名</td>
                      <td className="py-1.5 px-3 text-slate-500">{r.count2026} 人</td>
                      <td className={`py-1.5 px-3 font-semibold ${r.rankDrift > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                        {r.rankDrift >= 0 ? `+${r.rankDrift.toLocaleString()}` : r.rankDrift.toLocaleString()} 名
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 2. 整洁的双排结构化分类工具栏（消除原先杂乱按钮堆叠） */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
        {/* 第一排：核心视图大切换 + 搜索 + 展开/收起全部 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-indigo-200 bg-indigo-50/60 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode('bySchool')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg cursor-pointer transition-all ${
                viewMode === 'bySchool'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 hover:text-indigo-700'
              }`}
            >
              <Building2 className="w-4 h-4" />
              按「稳/准/冲」分档查院校（{totalFilteredSchools} 组）
            </button>
            <button
              type="button"
              onClick={() => setViewMode('byMajor')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg cursor-pointer transition-all ${
                viewMode === 'byMajor'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 hover:text-indigo-700'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              按「12 学科门类」归类查专业（{totalFilteredMajorCategories} 类）
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜院校/专业/城市（如：电气、临床、中南）"
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg w-60 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="button"
              onClick={handleToggleExpandAll}
              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronsUpDown className="w-3.5 h-3.5" />
              {expandedKeys.size > 0 ? '全部收起明细' : '展开当前页明细'}
            </button>
          </div>
        </div>

        {/* 第二排：结构化下拉精筛（学科 + 院校层次 + 可录档次 + 选科 + 排雷开关） */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2.5 border-t border-slate-100 text-xs">
          <span className="inline-flex items-center gap-1 font-bold text-slate-500">
            <Filter className="w-3.5 h-3.5" />
            精细分类：
          </span>

          <select
            value={selectedDiscipline}
            onChange={(e) => setSelectedDiscipline(e.target.value as DisciplineBucket | '全部')}
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold text-slate-800"
          >
            <option value="全部">全部 12 学科门类（{summary.totalAdmissibleMajors} 项可录）</option>
            {disciplineStats.map((d) => (
              <option key={d.discipline} value={d.discipline}>
                {d.discipline}（可录 {d.admissibleMajors} / {d.totalMajors}）
              </option>
            ))}
          </select>

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value as TierFilterKey)}
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold text-slate-800"
          >
            <option value="全部">全部院校层次</option>
            <option value="仅实录校准">★ 仅看 25/26 实录投档校准</option>
            <option value="985">985 工程高校</option>
            <option value="985异地校区">985 异地校区（同源套利）</option>
            <option value="211">211 工程高校</option>
            <option value="双一流">双一流高校</option>
          </select>

          <select
            value={verdictFilter}
            onChange={(e) =>
              setVerdictFilter(
                e.target.value as '可录与冲刺' | '两年稳录' | '两年可录' | '单年冲刺' | '全部',
              )
            }
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold text-slate-800"
          >
            <option value="可录与冲刺">全部可录与冲刺（推荐）</option>
            <option value="两年稳录">只看 25+26 两年稳录</option>
            <option value="两年可录">只看两年均过线</option>
            <option value="单年冲刺">只看单年可冲刺</option>
            <option value="全部">显示全部（含历史偏高）</option>
          </select>

          <select
            value={subjectReqFilter}
            onChange={(e) => setSubjectReqFilter(e.target.value as SubjectRequirement | '全部')}
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-700"
          >
            <option value="全部">全部物理选科</option>
            <option value="物理+化学">物理+化学（理工主力）</option>
            <option value="物理不限">物理不限（经管法文）</option>
            <option value="物理+化学+生物">物理+化学+生物（医农）</option>
          </select>

          <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer ml-1">
            <input
              type="checkbox"
              checked={onlySafeNonBlacklist}
              onChange={(e) => setOnlySafeNonBlacklist(e.target.checked)}
              className="accent-indigo-600"
            />
            剔除黑名单与体检冲突
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-rose-700 hover:bg-rose-50 px-2 py-1 rounded-lg font-semibold ml-auto cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              重置筛选
            </button>
          )}
        </div>
      </div>

      {/* ==================== 3A. 视图一：按「稳/准/冲/偏高」分档分组的院校专业组 ==================== */}
      {viewMode === 'bySchool' && (
        <div className="space-y-4">
          {groupedSchools.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              当前条件下暂无匹配院校专业组，可点击上方「重置筛选」或调整查询分数。
            </div>
          ) : (
            groupedSchools.map((section) => {
              const meta = GROUP_VERDICT_META[section.verdict];
              const limit = sectionLimits[section.verdict] ?? 10;
              const visibleItems = section.items.slice(0, limit);

              return (
                <section
                  key={section.verdict}
                  className={`bg-white rounded-2xl border ${meta.sectionBorder} overflow-hidden shadow-xs`}
                >
                  {/* 档次分组头 */}
                  <div
                    className={`${meta.sectionHeaderBg} px-4 py-3 border-b ${meta.sectionBorder} flex flex-wrap items-center justify-between gap-2`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${meta.dotCls}`} />
                        <h3 className="text-sm font-extrabold text-slate-900">{meta.title}</h3>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/90 text-slate-800 border border-slate-200 tabular-nums">
                          共 {section.items.length} 个专业组
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 pl-4.5">{meta.subtitle}</p>
                    </div>
                  </div>

                  {/* 紧凑一览列表（点击行展开逐专业明细） */}
                  <div className="divide-y divide-slate-100">
                    {visibleItems.map((item) => {
                      const { group, evaluation } = item;
                      const expandKey = `school:${group.id}`;
                      const isExpanded = expandedKeys.has(expandKey);
                      const existingOrder = selectedGroupIds.get(group.id);

                      return (
                        <div key={group.id} className="transition-colors hover:bg-slate-50/60">
                          {/* 主摘要行 */}
                          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                            <div
                              onClick={() => toggleExpand(expandKey)}
                              className="flex-1 min-w-[280px] cursor-pointer space-y-1.5"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-extrabold text-slate-900">
                                  {group.universityName}
                                </span>
                                <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                                  {group.groupCode}
                                </span>
                                <span className="text-xs text-slate-600 truncate max-w-[300px]">
                                  {group.groupName}
                                </span>
                                {(() => {
                                  const prov = resolveGroupProvenance(group);
                                  return (
                                    <span
                                      title={prov.note}
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${PROVENANCE_META[prov.level].badgeClass}`}
                                    >
                                      {prov.level === 'official_exact'
                                        ? '✓ 官方实录'
                                        : prov.level === 'proxy_equated'
                                          ? '⚠ 等位估算'
                                          : '预演参考'}
                                    </span>
                                  );
                                })()}
                                {group.batchType !== '本科普通批' && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                                    {group.batchType}
                                  </span>
                                )}
                              </div>

                              {/* 核心指标一行读完 */}
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
                                <span className="font-semibold text-slate-700">
                                  {group.universityTiers.slice(0, 2).join('/')} · {group.city}
                                </span>
                                <span>{group.subjectReq}</span>
                                <span>
                                  26线：
                                  <strong className="text-slate-900">
                                    {item.groupMinScore2026 ?? '-'}分/{item.groupMinRank2026?.toLocaleString() ?? '-'}名
                                  </strong>
                                  {item.rankMargin2026 !== null && (
                                    <span
                                      className={`ml-1 font-bold ${
                                        item.admittedGroup2026 ? 'text-emerald-700' : 'text-rose-600'
                                      }`}
                                    >
                                      ({item.admittedGroup2026 ? `+${item.rankMargin2026.toLocaleString()}名` : `差${Math.abs(item.rankMargin2026).toLocaleString()}名`})
                                    </span>
                                  )}
                                </span>
                                <span>
                                  25线：
                                  <strong className="text-slate-800">
                                    {item.groupMinScore2025 ?? '-'}分/{item.groupMinRank2025?.toLocaleString() ?? '-'}名
                                  </strong>
                                </span>
                                <span className="text-emerald-700 font-semibold">
                                  可录 {item.admissibleMajorsCount}/{item.majorMatches.length} 专业
                                </span>
                                <span>纯净度 {evaluation.purityPct}%</span>
                              </div>

                              {/* 组内专业紧凑胶囊预览 */}
                              {!isExpanded && (
                                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                  {item.majorMatches.slice(0, 5).map((mm) => (
                                    <span
                                      key={mm.major.majorCode}
                                      className={`text-[11px] px-2 py-0.5 rounded border ${
                                        mm.isBlacklisted
                                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                                          : mm.verdict === '两年稳录该专业'
                                            ? 'bg-emerald-50/80 text-emerald-800 border-emerald-200'
                                            : 'bg-slate-50 text-slate-700 border-slate-200'
                                      }`}
                                    >
                                      {mm.major.name}
                                    </span>
                                  ))}
                                  {item.majorMatches.length > 5 && (
                                    <span className="text-[11px] text-slate-400">
                                      +{item.majorMatches.length - 5} 个专业...
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* 右侧动作区 */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => toggleExpand(expandKey)}
                                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300 cursor-pointer"
                              >
                                {isExpanded ? '收起专业' : `看 ${item.majorMatches.length} 专业明细`}
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                              {existingOrder ? (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  第{existingOrder}志愿
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onAddToPortfolio(evaluation)}
                                  className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                                >
                                  <PlusCircle className="w-3.5 h-3.5" />
                                  加入
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onInspectBrochure(evaluation)}
                                title="进入章程排雷"
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                              >
                                <FileSearch className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* 展开后的组内逐专业明细表 */}
                          {isExpanded && (
                            <div className="px-4 pb-3.5">
                              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                                <table className="w-full text-xs text-left border-collapse">
                                  <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                                      <th className="py-2 px-3">具体专业（学科门类）</th>
                                      <th className="py-2 px-3">27计划 / 学费</th>
                                      <th className="py-2 px-3">2026 专业线</th>
                                      <th className="py-2 px-3">2025 专业线</th>
                                      <th className="py-2 px-3">可录判定</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 tabular-nums">
                                    {item.majorMatches.map((mm) => (
                                      <tr
                                        key={mm.major.majorCode}
                                        className={mm.isBlacklisted ? 'bg-rose-50/40' : ''}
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
                                                硬冲突
                                              </span>
                                            )}
                                          </div>
                                        </td>
                                        <td className="py-2 px-3 text-slate-600">
                                          {mm.major.planCount}人 · ¥{mm.major.tuition.toLocaleString()}
                                        </td>
                                        <td className="py-2 px-3">
                                          {mm.rank2026 !== null ? (
                                            <>
                                              <span className="font-semibold text-slate-900">{mm.score2026 ?? '-'}分</span>
                                              <span className="text-slate-500 ml-1">({mm.rank2026.toLocaleString()}名)</span>
                                              <span className={`ml-1 font-bold ${mm.admitted2026 ? 'text-emerald-700' : 'text-rose-600'}`}>
                                                {mm.admitted2026 ? '✓' : '✗'}
                                              </span>
                                            </>
                                          ) : (
                                            <span className="text-slate-400">无</span>
                                          )}
                                        </td>
                                        <td className="py-2 px-3">
                                          {mm.rank2025 !== null ? (
                                            <>
                                              <span className="font-semibold text-slate-900">{mm.score2025 ?? '-'}分</span>
                                              <span className="text-slate-500 ml-1">({mm.rank2025.toLocaleString()}名)</span>
                                              <span className={`ml-1 font-bold ${mm.admitted2025 ? 'text-emerald-700' : 'text-rose-600'}`}>
                                                {mm.admitted2025 ? '✓' : '✗'}
                                              </span>
                                            </>
                                          ) : (
                                            <span className="text-slate-400">无</span>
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
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* 本档位展开更多 */}
                  {section.items.length > limit && (
                    <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setSectionLimits((prev) => ({
                            ...prev,
                            [section.verdict]: (prev[section.verdict] ?? 10) + 15,
                          }))
                        }
                        className="font-semibold text-indigo-700 hover:underline cursor-pointer"
                      >
                        展开更多本档院校（已显示 {limit} / {section.items.length} 组）
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSectionLimits((prev) => ({
                            ...prev,
                            [section.verdict]: section.items.length,
                          }))
                        }
                        className="text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        显示全部
                      </button>
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      )}

      {/* ==================== 3B. 视图二：严格按「12 大学科门类」归类查具体专业 ==================== */}
      {viewMode === 'byMajor' && (
        <div className="space-y-4">
          {groupedMajorsByDiscipline.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              当前筛选条件下暂无匹配专业，可点击「重置筛选」或放宽可录档次。
            </div>
          ) : (
            groupedMajorsByDiscipline.map((discSection) => {
              const limit = sectionLimits[discSection.discipline] ?? 8;
              const visibleMajors = discSection.majors.slice(0, limit);

              return (
                <section
                  key={discSection.discipline}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs"
                >
                  {/* 学科门类分组头 */}
                  <div className="bg-gradient-to-r from-slate-50 to-indigo-50/50 px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {discSection.discipline}
                      </h3>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 tabular-nums">
                        {discSection.majors.length} 类专业 · {discSection.totalOptions} 个可录高校项
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      点击任意专业行展开全部可录院校横向对比表
                    </span>
                  </div>

                  {/* 该学科门类下的具体专业折叠行 */}
                  <div className="divide-y divide-slate-100">
                    {visibleMajors.map((entry) => {
                      const expandKey = `major:${discSection.discipline}:${entry.normalizedMajorName}`;
                      const isExpanded = expandedKeys.has(expandKey);
                      const topSampleSchools = entry.options.slice(0, 4);

                      return (
                        <div key={expandKey} className="transition-colors hover:bg-slate-50/60">
                          <div
                            onClick={() => toggleExpand(expandKey)}
                            className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                          >
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="text-sm font-extrabold text-slate-900">
                                {entry.normalizedMajorName}
                              </span>
                              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
                                两年稳录 {entry.bothYearsSafeSchools} 所
                              </span>
                              <span className="text-xs text-slate-500 tabular-nums">
                                匹配共 {entry.options.length} 校
                              </span>
                              {!isExpanded && (
                                <div className="hidden md:flex items-center gap-1 ml-1">
                                  {topSampleSchools.map((s) => (
                                    <span
                                      key={`${s.groupId}-${s.majorMatch.major.majorCode}`}
                                      className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700"
                                    >
                                      {s.universityName}
                                    </span>
                                  ))}
                                  {entry.options.length > 4 && (
                                    <span className="text-[11px] text-slate-400">
                                      +{entry.options.length - 4}...
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
                              {isExpanded ? '收起院校表' : `对比 ${entry.options.length} 所高校`}
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </span>
                          </div>

                          {isExpanded && (
                            <div className="px-4 pb-3.5">
                              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                                <table className="w-full text-xs text-left border-collapse">
                                  <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                                      <th className="py-2 px-3">院校与专业组</th>
                                      <th className="py-2 px-3">层次 / 城市 / 选科</th>
                                      <th className="py-2 px-3">2026 专业线</th>
                                      <th className="py-2 px-3">2025 专业线</th>
                                      <th className="py-2 px-3">历史可录判定</th>
                                      <th className="py-2 px-3">操作</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 tabular-nums">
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
                                                  ✓ 实录
                                                </span>
                                              )}
                                            </div>
                                            <div className="text-[11px] text-slate-500">
                                              {mm.major.name} · {mm.major.planCount}人 · ¥{mm.major.tuition.toLocaleString()}/年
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
                                                <span className="font-semibold text-slate-900">{mm.score2026 ?? '-'}分</span>
                                                <span className="text-slate-500 ml-1">({mm.rank2026.toLocaleString()}名)</span>
                                                <span className={`ml-1 font-bold ${mm.admitted2026 ? 'text-emerald-700' : 'text-rose-600'}`}>
                                                  {mm.admitted2026 ? '✓' : '✗'}
                                                </span>
                                              </>
                                            ) : (
                                              <span className="text-slate-400">无</span>
                                            )}
                                          </td>
                                          <td className="py-2 px-3">
                                            {mm.rank2025 !== null ? (
                                              <>
                                                <span className="font-semibold text-slate-900">{mm.score2025 ?? '-'}分</span>
                                                <span className="text-slate-500 ml-1">({mm.rank2025.toLocaleString()}名)</span>
                                                <span className={`ml-1 font-bold ${mm.admitted2025 ? 'text-emerald-700' : 'text-rose-600'}`}>
                                                  {mm.admitted2025 ? '✓' : '✗'}
                                                </span>
                                              </>
                                            ) : (
                                              <span className="text-slate-400">无</span>
                                            )}
                                          </td>
                                          <td className="py-2 px-3">
                                            <span
                                              className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${MAJOR_VERDICT_BADGE[mm.verdict]}`}
                                            >
                                              {mm.verdict}
                                            </span>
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
                                                + 加入志愿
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
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {discSection.majors.length > limit && (
                    <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setSectionLimits((prev) => ({
                            ...prev,
                            [discSection.discipline]: (prev[discSection.discipline] ?? 8) + 12,
                          }))
                        }
                        className="font-semibold text-indigo-700 hover:underline cursor-pointer"
                      >
                        展开更多「{discSection.discipline}」专业（已显示 {limit} / {discSection.majors.length} 类）
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSectionLimits((prev) => ({
                            ...prev,
                            [discSection.discipline]: discSection.majors.length,
                          }))
                        }
                        className="text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        显示全部
                      </button>
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
