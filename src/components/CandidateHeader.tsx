import React, { useEffect, useState } from 'react';
import {
  SlidersHorizontal,
  UserPlus,
  Info,
  ChevronDown,
  ChevronUp,
  X,
  Plus,
  Sparkles,
  TrendingUp,
  Target,
  ShieldCheck,
} from 'lucide-react';
import type { CandidateProfile, ProvinceCode, ScenarioKey } from '@shared/types';
import type { ProvinceRuleConfig } from '@shared/provinceRules';

interface CandidateHeaderProps {
  candidates: CandidateProfile[];
  activeCandidate: CandidateProfile;
  rule: ProvinceRuleConfig;
  dataNotice: string;
  onSelectCandidate: (id: string) => void;
  onUpdateCandidate: (patch: Partial<CandidateProfile>) => void;
  onCreateCandidate: (name: string, province: ProvinceCode, score: number) => void;
}

const SCENARIO_ORDER: ScenarioKey[] = ['optimistic', 'normal', 'conservative'];
const MEDICAL_OPTIONS = ['色盲', '色弱', '单色识别不全'];

const SCENARIO_META: Record<
  ScenarioKey,
  { badge: string; icon: React.ReactNode; activeRing: string; accentText: string }
> = {
  optimistic: {
    badge: '向上冲刺',
    icon: <TrendingUp className="w-3.5 h-3.5 text-rose-500" />,
    activeRing: 'border-rose-400 bg-rose-50/60 ring-2 ring-rose-500/20',
    accentText: 'text-rose-700',
  },
  normal: {
    badge: '核心主力',
    icon: <Target className="w-3.5 h-3.5 text-indigo-600" />,
    activeRing: 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20',
    accentText: 'text-indigo-700',
  },
  conservative: {
    badge: '底线兜底',
    icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />,
    activeRing: 'border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-500/20',
    accentText: 'text-emerald-700',
  },
};

export const CandidateHeader: React.FC<CandidateHeaderProps> = ({
  candidates,
  activeCandidate,
  rule,
  dataNotice,
  onSelectCandidate,
  onUpdateCandidate,
  onCreateCandidate,
}) => {
  const [showPrefs, setShowPrefs] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showNotice, setShowNotice] = useState(true);
  const [newName, setNewName] = useState('');
  const [newProv, setNewProv] = useState<ProvinceCode>('SN');
  const [newScore, setNewScore] = useState(633);
  const [newBlacklist, setNewBlacklist] = useState('');
  const [newPreferred, setNewPreferred] = useState('');

  // 本地受控分数草稿：避免每次击键强制截断与网络请求竞态抖动
  const [scoreDrafts, setScoreDrafts] = useState<Record<ScenarioKey, string>>({
    optimistic: String(activeCandidate.scenarios.optimistic.score),
    normal: String(activeCandidate.scenarios.normal.score),
    conservative: String(activeCandidate.scenarios.conservative.score),
  });

  useEffect(() => {
    setScoreDrafts({
      optimistic: String(activeCandidate.scenarios.optimistic.score),
      normal: String(activeCandidate.scenarios.normal.score),
      conservative: String(activeCandidate.scenarios.conservative.score),
    });
  }, [
    activeCandidate.id,
    activeCandidate.scenarios.optimistic.score,
    activeCandidate.scenarios.normal.score,
    activeCandidate.scenarios.conservative.score,
  ]);

  const activePoint = activeCandidate.scenarios[activeCandidate.activeScenario];

  const commitScoreChange = (key: ScenarioKey) => {
    const parsed = Number(scoreDrafts[key]);
    if (!Number.isFinite(parsed)) {
      setScoreDrafts((prev) => ({
        ...prev,
        [key]: String(activeCandidate.scenarios[key].score),
      }));
      return;
    }
    const safeScore = Math.max(350, Math.min(740, Math.round(parsed)));
    setScoreDrafts((prev) => ({ ...prev, [key]: String(safeScore) }));
    if (safeScore === activeCandidate.scenarios[key].score) return;
    onUpdateCandidate({
      scenarios: {
        ...activeCandidate.scenarios,
        [key]: {
          ...activeCandidate.scenarios[key],
          score: safeScore,
          rank: undefined as unknown as number,
        },
      },
    });
  };

  const toggleMedical = (flag: string) => {
    const exists = activeCandidate.medicalFlags.includes(flag);
    const next = exists
      ? activeCandidate.medicalFlags.filter((f) => f !== flag)
      : [...activeCandidate.medicalFlags, flag];
    onUpdateCandidate({ medicalFlags: next });
  };

  const addTag = (field: 'blacklistMajors' | 'preferredMajors', raw: string) => {
    const val = raw.trim();
    if (!val) return;
    const list = activeCandidate[field];
    if (!list.includes(val)) {
      onUpdateCandidate({ [field]: [...list, val] });
    }
  };

  const removeTag = (field: 'blacklistMajors' | 'preferredMajors', val: string) => {
    onUpdateCandidate({ [field]: activeCandidate[field].filter((x) => x !== val) });
  };

  return (
    <header className="no-print shadow-sm">
      {/* 深色渐变指挥顶栏 */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-sky-400 text-white flex items-center justify-center font-extrabold text-sm shadow-md ring-2 ring-white/20">
              27
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                  2027 高考志愿决策工作站
                </h1>
                <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-white/12 text-indigo-100 border border-white/15 backdrop-blur-xs">
                  {rule.name} · {rule.maxParallelGroups}×{rule.maxMajorsPerGroup} 院校专业组
                </span>
                <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
                  {activeCandidate.subjects.join(' + ')}
                </span>
                <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-full bg-sky-400/15 text-sky-200 border border-sky-300/25">
                  <Sparkles className="w-3 h-3" />
                  39所985 · 116所211 · 148双一流全覆盖
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                25/26 双年一分一段等位分换算 · 目标校全景 · 3000–10000 优选策略 · 蒙特卡洛沙盘与方案C章程原文验真
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              className="text-xs sm:text-sm border border-white/20 rounded-lg px-3 py-1.5 bg-white/10 text-white font-medium focus:outline-none focus:ring-2 focus:ring-sky-400 [&>option]:text-slate-900"
              value={activeCandidate.id}
              onChange={(e) => onSelectCandidate(e.target.value)}
            >
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.province === 'SN' ? '陕西' : '湖南'}] {c.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowAddModal((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              新增考生
            </button>

            <button
              type="button"
              onClick={() => setShowPrefs((v) => !v)}
              className={`inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                showPrefs
                  ? 'bg-white text-indigo-950 border-white shadow-xs'
                  : 'border-indigo-400/40 bg-indigo-500/25 text-indigo-100 hover:bg-indigo-500/40'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              偏好与排雷红线
              {showPrefs ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* 浅色控制区：模考三档情景 + 精简数据提示 + 展开抽屉 */}
      <div className="bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 py-3 space-y-3">
          {showNotice && (
            <div className="flex items-start justify-between gap-2 text-xs bg-sky-50/80 border border-sky-200/80 text-slate-700 rounded-xl px-3.5 py-2">
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{dataNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowNotice(false)}
                className="text-slate-400 hover:text-slate-600 shrink-0 cursor-pointer"
                title="收起提示"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 模考三档情景推演卡片 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {SCENARIO_ORDER.map((key) => {
              const pt = activeCandidate.scenarios[key];
              const isActive = activeCandidate.activeScenario === key;
              const meta = SCENARIO_META[key];
              return (
                <div
                  key={key}
                  onClick={() => onUpdateCandidate({ activeScenario: key })}
                  className={`rounded-xl border p-3 cursor-pointer transition-all ${
                    isActive
                      ? meta.activeRing
                      : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      {meta.icon}
                      {pt.label}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-500 border border-slate-200'
                      }`}
                    >
                      {isActive ? '当前激活' : meta.badge}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 tabular-nums">
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="number"
                        min={350}
                        max={740}
                        value={scoreDrafts[key]}
                        onChange={(e) =>
                          setScoreDrafts((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        onBlur={() => commitScoreChange(key)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            commitScoreChange(key);
                            (e.target as HTMLInputElement).blur();
                          }
                        }}
                        className="w-18 text-base font-extrabold text-slate-900 bg-white border border-slate-300 rounded-lg px-2 py-0.5 shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <span className="text-xs text-slate-500 font-medium">分 (26口径)</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] text-slate-500 block leading-none">省内等价位次</span>
                      <span className={`text-base font-extrabold ${meta.accentText}`}>
                        {pt.rank.toLocaleString()} 名
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 新增考生小表单 */}
          {showAddModal && (
            <div className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/50 flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">考生称呼</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="例如：表弟（湖南物化生）"
                  className="text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white w-48"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">报考省份</label>
                <select
                  value={newProv}
                  onChange={(e) => setNewProv(e.target.value as ProvinceCode)}
                  className="text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                >
                  <option value="SN">陕西省（3+1+2）</option>
                  <option value="HN">湖南省（3+1+2）</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">正常模考预估分</label>
                <input
                  type="number"
                  value={newScore}
                  onChange={(e) => setNewScore(Number(e.target.value))}
                  className="text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white w-24"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newName.trim()) return;
                  onCreateCandidate(newName.trim(), newProv, newScore);
                  setNewName('');
                  setShowAddModal(false);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer shadow-xs"
              >
                创建档案并生成 4 套优选方案
              </button>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-2.5 py-1.5 rounded-lg text-xs text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                取消
              </button>
            </div>
          )}

          {/* 偏好权重 & 排雷红线展开区 */}
          {showPrefs && (
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/90 grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
              <div className="space-y-2.5">
                <div className="font-bold text-slate-900">多目标决策权重（实时重算推荐分）</div>
                {(
                  [
                    ['prestige', '院校层级/学科声誉'],
                    ['majorEmployment', '专业就业与薪资景气'],
                    ['postgrad', '保研率与深造友好度'],
                    ['city', '目标城市区位'],
                    ['purity', '专业组纯净度（防调剂）'],
                  ] as const
                ).map(([k, label]) => (
                  <div key={k} className="flex items-center gap-2">
                    <span className="w-32 text-slate-600">{label}</span>
                    <input
                      type="range"
                      min={0}
                      max={50}
                      value={activeCandidate.weights[k]}
                      onChange={(e) =>
                        onUpdateCandidate({
                          weights: { ...activeCandidate.weights, [k]: Number(e.target.value) },
                        })
                      }
                      className="flex-1 accent-indigo-600"
                    />
                    <span className="w-7 text-right font-bold text-slate-800 tabular-nums">
                      {activeCandidate.weights[k]}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div>
                  <div className="font-bold text-rose-700 mb-1.5">
                    绝对黑名单专业（触及即计入“调剂毒丸指数”）
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {activeCandidate.blacklistMajors.map((kw) => (
                      <span
                        key={kw}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 font-medium"
                      >
                        {kw}
                        <button
                          type="button"
                          onClick={() => removeTag('blacklistMajors', kw)}
                          className="hover:text-rose-950 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newBlacklist}
                      onChange={(e) => setNewBlacklist(e.target.value)}
                      placeholder="添加黑名单关键词，如：化工"
                      className="flex-1 border border-slate-300 rounded-lg px-2.5 py-1 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        addTag('blacklistMajors', newBlacklist);
                        setNewBlacklist('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="font-bold text-emerald-700 mb-1.5">重点偏好专业关键词</div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {activeCandidate.preferredMajors.map((kw) => (
                      <span
                        key={kw}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-medium"
                      >
                        {kw}
                        <button
                          type="button"
                          onClick={() => removeTag('preferredMajors', kw)}
                          className="hover:text-emerald-950 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newPreferred}
                      onChange={(e) => setNewPreferred(e.target.value)}
                      placeholder="添加偏好关键词，如：口腔"
                      className="flex-1 border border-slate-300 rounded-lg px-2.5 py-1 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        addTag('preferredMajors', newPreferred);
                        setNewPreferred('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="font-bold text-slate-900 mb-1.5">
                    体检异常标记（勾选后自动在 Linter 标红受限组）
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {MEDICAL_OPTIONS.map((flag) => {
                      const active = activeCandidate.medicalFlags.includes(flag);
                      return (
                        <button
                          key={flag}
                          type="button"
                          onClick={() => toggleMedical(flag)}
                          className={`px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                            active
                              ? 'bg-rose-600 text-white border-rose-600 font-semibold shadow-xs'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {flag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-600 mb-1">英语单科预估分</label>
                    <input
                      type="number"
                      value={activeCandidate.singleSubjectScores.英语 ?? 120}
                      onChange={(e) =>
                        onUpdateCandidate({
                          singleSubjectScores: {
                            ...activeCandidate.singleSubjectScores,
                            英语: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">年度学费预算上限 (元)</label>
                    <input
                      type="number"
                      step={1000}
                      value={activeCandidate.maxTuition}
                      onChange={(e) => onUpdateCandidate({ maxTuition: Number(e.target.value) })}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1 bg-white"
                    />
                  </div>
                </div>

                <div className="text-[11px] text-slate-600 bg-white border border-slate-200 rounded-lg p-2.5 leading-relaxed">
                  当前推演基准：<strong>{activePoint.score} 分</strong>（省内约{' '}
                  <strong>{activePoint.rank.toLocaleString()} 名</strong>），{rule.name}投档比例{' '}
                  <strong>{rule.filingRatioPct}%</strong>，上限{' '}
                  <strong>
                    {rule.maxParallelGroups} 组 × {rule.maxMajorsPerGroup} 专业
                  </strong>
                  。
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
