import React, { useMemo } from 'react';
import {
  Target,
  Sparkles,
  AlertTriangle,
  Compass,
  Wand2,
  Award,
  Cpu,
  Stethoscope,
  Scale,
} from 'lucide-react';
import {
  CAREER_GOAL_META,
  HIGH_RANK_COUNTER_CONSENSUS,
} from '@shared/careerPlaybook';
import {
  analyzeEliteRankStrategy,
  generateEliteStrategySlots,
} from '@shared/rankBandStrategy';
import type {
  CandidateProfile,
  CareerGoal,
  EliteStrategyPreset,
  GroupEvaluation,
} from '@shared/types';
import type { ProvinceRuleConfig } from '@shared/provinceRules';

interface EliteStrategyTabProps {
  candidate: CandidateProfile;
  rule: ProvinceRuleConfig;
  evaluations: GroupEvaluation[];
  onApplyEliteStrategy: (preset: EliteStrategyPreset) => void;
  onUpdateCareerGoal: (goal: CareerGoal) => void;
}

const STRATEGY_CARDS: Array<{
  preset: EliteStrategyPreset;
  subtitle: string;
  targetAudience: string;
  icon: React.ReactNode;
  accent: string;
}> = [
  {
    preset: '均衡攻守流',
    subtitle: '前冲高质名校 · 中稳纯净211 · 尾部绝对零滑档兜底',
    targetAudience: '适合希望在院校牌子、核心专业就业与防调剂风险间取得帕累托最优的家庭',
    icon: <Scale className="w-4 h-4 text-indigo-600" />,
    accent: 'border-indigo-200 hover:border-indigo-400',
  },
  {
    preset: '985保研名校流',
    subtitle: '最大化 985 头衔与 25%~46% 高保研率平台',
    targetAudience: '适合明确规划读研/选调/体制内路线、愿意承受一定大类分流或跨考成本的考生',
    icon: <Award className="w-4 h-4 text-amber-600" />,
    accent: 'border-amber-200 hover:border-amber-400',
  },
  {
    preset: '核心工科就业流',
    subtitle: '严控毒丸 <35%，死磕计算机/电气/电子/通信/微电子',
    targetAudience: '适合追求毕业直接高薪就业、坚决拒绝为 985 虚名进生化环材农林土木的务实家庭',
    icon: <Cpu className="w-4 h-4 text-emerald-600" />,
    accent: 'border-emerald-200 hover:border-emerald-400',
  },
  {
    preset: '医学体制稳健流',
    subtitle: '发挥物化生全科优势：临床口腔 5+3 + 电网/提前批军校公师',
    targetAudience: '适合看重长期职业稳定性、医疗/电力/军工/公费师范定向发展的考生',
    icon: <Stethoscope className="w-4 h-4 text-rose-600" />,
    accent: 'border-rose-200 hover:border-rose-400',
  },
];

export const EliteStrategyTab: React.FC<EliteStrategyTabProps> = ({
  candidate,
  rule,
  evaluations,
  onApplyEliteStrategy,
  onUpdateCareerGoal,
}) => {
  const activeCareerGoal: CareerGoal = candidate.careerGoal ?? 'direct_employment';
  const activePoint = candidate.scenarios[candidate.activeScenario];
  const profile = useMemo(
    () => analyzeEliteRankStrategy(candidate.province, activePoint.rank),
    [candidate.province, activePoint.rank],
  );

  const evalMap = useMemo(
    () => new Map(evaluations.map((e) => [e.group.id, e])),
    [evaluations],
  );

  // 实时预览 4 套优选策略生成的候选代表高校
  const strategyPreviews = useMemo(() => {
    return STRATEGY_CARDS.map((card) => {
      const slots = generateEliteStrategySlots(evaluations, card.preset, candidate, 12);
      const evs = slots
        .map((s) => evalMap.get(s.groupId))
        .filter((e): e is GroupEvaluation => Boolean(e));
      const count985 = evs.filter((e) => e.group.universityTiers.includes('985')).length;
      const avgPurity =
        evs.length > 0
          ? Math.round(evs.reduce((s, e) => s + e.purityPct, 0) / evs.length)
          : 0;
      const avgPostgrad =
        evs.length > 0
          ? (evs.reduce((s, e) => s + e.group.postgradRate, 0) / evs.length).toFixed(1)
          : '0.0';
      return {
        ...card,
        slots,
        evs,
        count985,
        avgPurity,
        avgPostgrad,
      };
    });
  }, [evaluations, candidate, evalMap]);

  const g = profile.recommendedGradient;

  return (
    <div className="space-y-5">
      {/* 0. 峰学实战第一前提：先定毕业出口路径，再反推专业组与院校 */}
      <div className="bg-white/95 rounded-2xl border border-indigo-200/80 p-5 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              第一步：锁定毕业出口与家庭规划路径（实时联动筛选池 & 沙盘 Linter 错配预警）
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              结合峰学蔚来实战原则：不同出口的志愿逻辑完全相反，先定“本科直接就业 / 985保研 / 考公选调 / 医学长周期”，再选学校与专业组。
            </p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
            当前路径：{CAREER_GOAL_META[activeCareerGoal].shortLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          {(Object.keys(CAREER_GOAL_META) as CareerGoal[]).map((key) => {
            const meta = CAREER_GOAL_META[key];
            const active = activeCareerGoal === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onUpdateCareerGoal(key)}
                className={`text-left rounded-xl border p-3 transition-all cursor-pointer space-y-1.5 ${
                  active
                    ? 'bg-indigo-50/90 border-indigo-500 ring-2 ring-indigo-200 shadow-2xs'
                    : 'bg-slate-50/60 border-slate-200 hover:border-indigo-300 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-extrabold text-slate-900">{meta.shortLabel}</span>
                  {active && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-600 text-white">
                      生效中
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-semibold text-indigo-700">
                  {meta.corePriority}
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{meta.goldenRule}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. 位次子带核心诊断卡片 */}
      <div className="bg-white rounded-xl border border-indigo-200 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-white">
                {rule.name} · 物化生 3,000–10,000 优选策略系统
              </span>
              <span className="text-xs font-semibold text-indigo-800 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                {profile.rankRangeText}
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 pt-1">
              <Target className="w-5 h-5 text-indigo-600" />
              {profile.label}
            </h2>
          </div>

          <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
            提示：切换顶栏「超常 / 正常 / 失常」三档模考分数，下方子带诊断与 45 志愿位次射程会自动实时切换！
          </div>
        </div>

        <div className="rounded-lg bg-indigo-50/60 border border-indigo-100 p-3.5 text-xs text-slate-800 leading-relaxed">
          {profile.coreDilemma}
        </div>

        {/* 45 志愿精准梯度位次射程蓝图 */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-indigo-600" />
            45 个平行志愿黄金梯度配比与位次射程窗口（基于当前 {activePoint.rank.toLocaleString()} 名自动测算）
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-3">
              <div className="flex justify-between font-bold text-rose-800">
                <span>一、冲刺段（冲）</span>
                <span>建议 {g.rushCount} 组</span>
              </div>
              <div className="mt-1 text-sm font-extrabold text-rose-900">
                {g.rushRankRange[0].toLocaleString()} – {g.rushRankRange[1].toLocaleString()} 名
              </div>
              <p className="text-[11px] text-rose-800/80 mt-1">
                高赔率向上博弈；严禁在此段塞入“绝不能接受的毒丸专业组”。
              </p>
            </div>

            <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-3">
              <div className="flex justify-between font-bold text-indigo-800">
                <span>二、主力段（稳）</span>
                <span>建议 {g.stableCount} 组</span>
              </div>
              <div className="mt-1 text-sm font-extrabold text-indigo-900">
                {g.stableRankRange[0].toLocaleString()} – {g.stableRankRange[1].toLocaleString()} 名
              </div>
              <p className="text-[11px] text-indigo-800/80 mt-1">
                最大概率实际录中区；优先挑选纯净度 ≥85% 的心仪专业组。
              </p>
            </div>

            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
              <div className="flex justify-between font-bold text-emerald-800">
                <span>三、稳妥段（保）</span>
                <span>建议 {g.safeCount} 组</span>
              </div>
              <div className="mt-1 text-sm font-extrabold text-emerald-900">
                {g.safeRankRange[0].toLocaleString()} – {g.safeRankRange[1].toLocaleString()} 名
              </div>
              <p className="text-[11px] text-emerald-800/80 mt-1">
                防大年收紧缓冲带；严禁拿“低置信度拆组”充当保底！
              </p>
            </div>

            <div className="rounded-lg border border-slate-300 bg-slate-100/80 p-3">
              <div className="flex justify-between font-bold text-slate-800">
                <span>四、绝对兜底段</span>
                <span>建议 {g.floorCount} 组</span>
              </div>
              <div className="mt-1 text-sm font-extrabold text-slate-900">
                {g.floorRankRange[0].toLocaleString()} – {g.floorRankRange[1].toLocaleString()} 名
              </div>
              <p className="text-[11px] text-slate-700 mt-1">
                将全表滑档率压死在 ≤2%，务必选 100% 零毒丸且服从调剂的组。
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. 四套 3000-10000 专属优选策略方案（可直接一键装入沙盘） */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            四套 3,000–10,000 位次优选报考流派（一键生成并进入 45×6 沙盘精调）
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {strategyPreviews.map((sp) => (
            <div
              key={sp.preset}
              className={`bg-white rounded-xl border p-4 flex flex-col justify-between gap-3 shadow-xs transition-all ${sp.accent}`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      {sp.icon}
                      {sp.preset}
                    </h4>
                    <p className="text-xs text-slate-600 mt-0.5">{sp.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onApplyEliteStrategy(sp.preset)}
                    className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shrink-0 cursor-pointer"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    生成并演练
                  </button>
                </div>

                <p className="text-[11px] text-slate-500">{sp.targetAudience}</p>

                <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-50 rounded-lg p-2 border border-slate-100">
                  <div>
                    <div className="text-[10px] text-slate-500">985 专业组数</div>
                    <div className="font-bold text-slate-900">{sp.count985} / {sp.evs.length}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">平均纯净度</div>
                    <div className="font-bold text-emerald-700">{sp.avgPurity}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">平均保研率</div>
                    <div className="font-bold text-indigo-700">{sp.avgPostgrad}%</div>
                  </div>
                </div>

                {/* 代表志愿预览 */}
                <div className="flex flex-wrap gap-1.5">
                  {sp.evs.slice(0, 6).map((e) => (
                    <span
                      key={e.group.id}
                      className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200"
                    >
                      [{e.strategyTag}] {e.group.universityName} {e.group.groupCode}
                    </span>
                  ))}
                  {sp.evs.length > 6 && (
                    <span className="text-[11px] text-slate-400 px-1 py-0.5">
                      +{sp.evs.length - 6} 组...
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. 多赛道升维套利雷达 + 本分段三大暗坑 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">
            多赛道升维套利评估（在普通批 45 志愿之外额外抢出 2000~4000 位次优势）
          </h3>
          <div className="space-y-2.5">
            {profile.pathwayAdvice.map((p) => (
              <div
                key={p.track}
                className="rounded-lg border border-slate-200 p-3 text-xs space-y-1 bg-slate-50/50"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{p.track}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      p.fitLevel === '强推荐'
                        ? 'bg-emerald-100 text-emerald-800'
                        : p.fitLevel === '可尝试'
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {p.fitLevel}
                  </span>
                </div>
                <p className="text-slate-600 leading-relaxed">{p.summary}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-rose-200 p-4 space-y-3 shadow-xs">
          <h3 className="text-sm font-bold text-rose-900 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            本位次段最高发 3 大致命踩坑（务必规避）
          </h3>
          <div className="space-y-2.5">
            {profile.topTraps.map((trap, i) => (
              <div
                key={i}
                className="rounded-lg bg-rose-50/70 border border-rose-200/80 p-3 text-xs text-rose-950 leading-relaxed flex gap-2"
              >
                <span className="w-5 h-5 rounded-full bg-rose-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <span>{trap}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. 峰学实战方法论校准：3,000–10,000 高分段 3 大反共识纠偏 */}
      <div className="bg-white rounded-2xl border border-amber-200 p-5 space-y-3 shadow-xs">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900">
            高分段反共识纠偏（防止把“520–580分大众直播金句”误套到 3,000–10,000 位次）
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            吸纳实战就业导向的同时，严格标出高分段的适用边界与反例，避免误伤 985 高保研率与定向选调资格。
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {HIGH_RANK_COUNTER_CONSENSUS.map((item, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-3.5 space-y-1.5"
            >
              <div className="font-extrabold text-amber-950">{item.myth}</div>
              <p className="text-slate-700 leading-relaxed">{item.correction}</p>
              <div className="text-[11px] text-indigo-800 bg-white/80 rounded-lg px-2 py-1 border border-amber-200/60">
                <strong>适用边界：</strong>
                {item.applicableBoundary}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
