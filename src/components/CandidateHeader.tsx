import React, { useEffect, useState } from 'react';
import {
  SlidersHorizontal,
  UserPlus,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  X,
  Plus,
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
    <div className="bg-white border-b border-slate-200 shadow-xs no-print">
      <div className="max-w-7xl mx-auto px-4 py-3 space-y-3">
        {/* Top Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
              27
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900">
                  2027 高考志愿决策工作站
                </h1>
                <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {rule.name} · {rule.modeName}
                </span>
                <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  选科：{activeCandidate.subjects.join(' + ')}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                确定性位次/组合沙盘 + 志愿 Linter 排雷 + 专业组 Diff 审计 + 方案C章程原文验真尽调
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              className="text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
              className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              新增考生
            </button>

            <button
              type="button"
              onClick={() => setShowPrefs((v) => !v)}
              className={`inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg border cursor-pointer ${
                showPrefs
                  ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              偏好权重与排雷红线
              {showPrefs ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Data honesty banner */}
        <div className="flex items-start gap-2 text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-3 py-2">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{dataNotice}</span>
        </div>

        {/* 模考三档情景推演栏 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {SCENARIO_ORDER.map((key) => {
            const pt = activeCandidate.scenarios[key];
            const isActive = activeCandidate.activeScenario === key;
            return (
              <div
                key={key}
                onClick={() => onUpdateCandidate({ activeScenario: key })}
                className={`rounded-lg border p-2.5 cursor-pointer transition-all ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500'
                    : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    {pt.label}
                  </span>
                  {isActive && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-600 text-white">
                      当前推演档
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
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
                      className="w-16 text-sm font-bold text-slate-900 bg-white border border-slate-300 rounded px-1.5 py-0.5"
                    />
                    <span className="text-xs text-slate-500">分</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-500">省内等价位次 </span>
                    <span className="text-sm font-bold text-indigo-700">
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
          <div className="p-3 rounded-lg border border-indigo-200 bg-indigo-50/40 flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs text-slate-600 mb-1">考生称呼</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="例如：表弟（陕西物化生）"
                className="text-sm border border-slate-300 rounded px-2.5 py-1 bg-white w-48"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">报考省份</label>
              <select
                value={newProv}
                onChange={(e) => setNewProv(e.target.value as ProvinceCode)}
                className="text-sm border border-slate-300 rounded px-2.5 py-1 bg-white"
              >
                <option value="SN">陕西省（3+1+2）</option>
                <option value="HN">湖南省（3+1+2）</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">正常模考预估分</label>
              <input
                type="number"
                value={newScore}
                onChange={(e) => setNewScore(Number(e.target.value))}
                className="text-sm border border-slate-300 rounded px-2.5 py-1 bg-white w-24"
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
              className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 cursor-pointer"
            >
              创建档案并生成初始方案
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
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
            {/* 1. 权重配置 */}
            <div className="space-y-2">
              <div className="font-semibold text-slate-800">多目标决策权重（实时重算推荐分）</div>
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
                  <span className="w-7 text-right font-semibold text-slate-800">
                    {activeCandidate.weights[k]}
                  </span>
                </div>
              ))}
            </div>

            {/* 2. 黑名单与偏好专业 */}
            <div className="space-y-3">
              <div>
                <div className="font-semibold text-rose-700 mb-1">
                  绝对黑名单专业（触及即计入“调剂毒丸指数”）
                </div>
                <div className="flex flex-wrap gap-1.5 mb-1.5">
                  {activeCandidate.blacklistMajors.map((kw) => (
                    <span
                      key={kw}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200"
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
                    className="flex-1 border border-slate-300 rounded px-2 py-1 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      addTag('blacklistMajors', newBlacklist);
                      setNewBlacklist('');
                    }}
                    className="px-2 py-1 rounded bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <div className="font-semibold text-emerald-700 mb-1">重点偏好专业关键词</div>
                <div className="flex flex-wrap gap-1.5 mb-1.5">
                  {activeCandidate.preferredMajors.map((kw) => (
                    <span
                      key={kw}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200"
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
                    className="flex-1 border border-slate-300 rounded px-2 py-1 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      addTag('preferredMajors', newPreferred);
                      setNewPreferred('');
                    }}
                    className="px-2 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* 3. 硬约束（体检、单科、学费预算） */}
            <div className="space-y-3">
              <div>
                <div className="font-semibold text-slate-800 mb-1">
                  体检异常标记（勾选后自动在 Linter 标红受限专业组）
                </div>
                <div className="flex flex-wrap gap-2">
                  {MEDICAL_OPTIONS.map((flag) => {
                    const active = activeCandidate.medicalFlags.includes(flag);
                    return (
                      <button
                        key={flag}
                        type="button"
                        onClick={() => toggleMedical(flag)}
                        className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                          active
                            ? 'bg-rose-600 text-white border-rose-600 font-medium'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {flag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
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
                    className="w-full border border-slate-300 rounded px-2 py-1 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">年度学费预算上限 (元)</label>
                  <input
                    type="number"
                    step={1000}
                    value={activeCandidate.maxTuition}
                    onChange={(e) => onUpdateCandidate({ maxTuition: Number(e.target.value) })}
                    className="w-full border border-slate-300 rounded px-2 py-1 bg-white"
                  />
                </div>
              </div>

              <div className="text-[11px] text-slate-500 bg-white border border-slate-200 rounded p-2">
                当前推演基准：<strong>{activePoint.score} 分</strong>（省内约{' '}
                <strong>{activePoint.rank.toLocaleString()} 名</strong>），投档比例{' '}
                <strong>{rule.filingRatioPct}%</strong>，最多{' '}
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
  );
};
