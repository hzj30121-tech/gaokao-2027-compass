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
} from 'lucide-react';
import { getDualYearComparisonTable } from '@shared/rankConverter';
import { lookupHistoricalAdmissionsByScore } from '@shared/scoreLookup';
import type {
  BenchmarkYear,
  CandidateProfile,
  GroupEvaluation,
  GroupHistoryVerdict,
  MajorGroup,
  MajorHistoryVerdict,
  RankBandEntry,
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
  const [verdictFilter, setVerdictFilter] = useState<
    '可录与冲刺' | '两年稳录' | '两年可录' | '单年冲刺' | '全部'
  >('可录与冲刺');
  const [keyword, setKeyword] = useState('');
  const [onlySafeNonBlacklist, setOnlySafeNonBlacklist] = useState(false);

  // 当切换考生或顶栏三档模考分时自动联动同步查询分数
  useEffect(() => {
    setInputScore(activeScenarioScore);
  }, [activeScenarioScore, candidate.id]);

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

  const filteredMatches = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return result.matches.filter((m) => {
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
          ...m.group.majors.map((x) => x.name),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [result.matches, verdictFilter, onlySafeNonBlacklist, keyword]);

  const { mapping, summary } = result;
  const quickScores =
    candidate.province === 'SN' ? [650, 645, 640, 633, 625, 616, 605] : [652, 646, 640, 635, 628, 620, 610];

  return (
    <div className="space-y-5">
      {/* 1. 顶部 25/26 一分一段双年等位分精准换算台 */}
      <div className="bg-white rounded-xl border border-indigo-200 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-indigo-600" />
              2025 / 2026 双年一分一段等位分换算 · 历史可录院校与具体专业精确查询
            </h2>
            <p className="text-xs text-slate-600">
              基于{rule.name} 2025 & 2026 官方公开物理类一分一段锚点表：输入任意分数，先消除跨年试卷难度与位次漂移，再逐校逐专业核验 25、26 两年历史可录取明细。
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
            <span className="text-slate-600 font-medium">参照一分一段口径：</span>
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

        {/* 4 块核心等位分与跨年漂移 KPI */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-3">
            <div className="text-indigo-800 font-medium">
              目标省内位次（按 {mapping.baseYear} 表）
            </div>
            <div className="text-2xl font-extrabold text-indigo-900 mt-1">
              {mapping.targetRank.toLocaleString()} <span className="text-xs font-semibold">名</span>
            </div>
            <div className="text-[11px] text-indigo-700 mt-0.5">
              该分段同分密度约 {mapping.sameScoreCount} 人/分
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-3">
            <div className="text-slate-600 font-medium">换算 2026 年等位分</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">
              {mapping.equivScore2026} <span className="text-xs font-semibold">分</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              注：2026 直接考 {mapping.inputScore} 分 = {mapping.sameScoreRank2026.toLocaleString()} 名
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-3">
            <div className="text-slate-600 font-medium">换算 2025 年等位分</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">
              {mapping.equivScore2025} <span className="text-xs font-semibold">分</span>
            </div>
            <div className="text-[11px] text-amber-700 font-medium mt-0.5">
              跨年漂移：同分26比25靠后 {mapping.sameScoreRankDrift >= 0 ? '+' : ''}
              {mapping.sameScoreRankDrift.toLocaleString()} 名（等位差 {mapping.equivScoreDelta >= 0 ? '+' : ''}
              {mapping.equivScoreDelta} 分）
            </div>
          </div>

          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3">
            <div className="text-emerald-800 font-medium">历史可录院校与具体专业</div>
            <div className="text-2xl font-extrabold text-emerald-900 mt-1">
              {summary.bothYearsAdmitCount}{' '}
              <span className="text-xs font-semibold">组两年可录</span>
            </div>
            <div className="text-[11px] text-emerald-800 mt-0.5">
              冲刺 {summary.singleYearRushCount} 组 · 匹配具体可录专业{' '}
              <strong>{summary.totalSafeNonBlacklistMajors}</strong> 个（零黑名单）
            </div>
          </div>
        </div>

        {/* 展开：2025 vs 2026 官方锚点一分一段对照表 */}
        {showRankTable && (
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-100 px-3 py-2 text-xs font-bold text-slate-800 flex items-center justify-between">
              <span>{rule.name}物理类 2025 vs 2026 一分一段关键分段对照表</span>
              <span className="text-[11px] font-normal text-slate-600">
                同一分数在两年间位次漂移可达 1000–3000 名，填报必须以“等位次”而非“原始分”为准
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
                          {r.rankDrift >= 0 ? `+${r.rankDrift.toLocaleString()}` : r.rankDrift.toLocaleString()} 名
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

      {/* 2. 筛选控制栏 */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(
            [
              ['可录与冲刺', `全部可录与冲刺 (${summary.bothYearsAdmitCount + summary.singleYearRushCount})`],
              ['两年稳录', `✅ 两年稳录 (${summary.bothYearsSafeCount})`],
              ['两年可录', `🟢 两年均可录 (${summary.bothYearsAdmitCount})`],
              ['单年冲刺', `🟡 单年可录/冲刺 (${summary.singleYearRushCount})`],
              ['全部', `全部 (${summary.totalCheckedGroups})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setVerdictFilter(key)}
              className={`px-2.5 py-1.5 rounded-full border font-semibold cursor-pointer ${
                verdictFilter === key
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={onlySafeNonBlacklist}
              onChange={(e) => setOnlySafeNonBlacklist(e.target.checked)}
              className="accent-indigo-600"
            />
            只看含非黑名单可录专业的组
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜学校 / 具体专业..."
              className="pl-8 pr-2.5 py-1.5 text-xs border border-slate-300 rounded-lg w-48 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* 3. 具体可历史录取院校 + 专业组 + 组内逐专业明细 */}
      <div className="space-y-4">
        {filteredMatches.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            当前分数与筛选条件下暂无匹配的院校专业组，可切换至“全部”或调整查询分数查看。
          </div>
        )}

        {filteredMatches.map((item) => {
          const { group, evaluation } = item;
          const existingOrder = selectedGroupIds.get(group.id);

          return (
            <div
              key={group.id}
              className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs hover:border-indigo-300 transition-colors"
            >
              {/* 院校与专业组头部 */}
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
                    {group.batchType !== '本科普通批' && (
                      <span className="text-xs px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-medium">
                        {group.batchType}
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

              {/* 2026 & 2025 专业组历史投档线双年对比条 */}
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
                      {item.groupMinScore2026 ?? '-'} 分 / {item.groupMinRank2026?.toLocaleString() ?? '-'} 名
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
                      {item.groupMinScore2025 ?? '-'} 分 / {item.groupMinRank2025?.toLocaleString() ?? '-'} 名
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

              {/* 组内具体专业逐项历史录取明细表 */}
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2 px-3">具体专业名称</th>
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
                          <span className="font-medium text-slate-800">{mm.score2026}分</span>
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
                        </td>
                        <td className="py-2 px-3">
                          <span className="font-medium text-slate-800">{mm.score2025}分</span>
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
      </div>
    </div>
  );
};
