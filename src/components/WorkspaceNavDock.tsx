import React from 'react';
import {
  LayoutGrid,
  Minimize2,
  Maximize2,
  ChevronRight,
} from 'lucide-react';

export interface NavTabItem<K extends string = string> {
  key: K;
  stepNum: string;
  label: string;
  subtitle: string;
  group: 'core' | 'audit';
  icon: React.ReactNode;
  iconBg: string;
  activeGradient: string;
  badge?: string | number;
  badgeTone?: string;
  alertPulse?: boolean;
}

interface WorkspaceNavDockProps<K extends string> {
  tabs: NavTabItem<K>[];
  activeTab: K;
  compact: boolean;
  onSelectTab: (key: K) => void;
  onToggleCompact: () => void;
}

export function WorkspaceNavDock<K extends string>({
  tabs,
  activeTab,
  compact,
  onSelectTab,
  onToggleCompact,
}: WorkspaceNavDockProps<K>) {
  const activeItem = tabs.find((t) => t.key === activeTab) ?? tabs[0];

  return (
    <nav
      aria-label="工作站核心功能导航"
      className={`no-print border-b-2 border-indigo-200/80 bg-white/95 backdrop-blur-md shadow-sm transition-all ${
        compact ? 'sticky top-0 z-30' : 'relative z-20'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 py-3 space-y-2.5">
        {/* 顶行：当前模块焦点提示 + 视图紧凑切换 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-indigo-950 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-lg">
              <LayoutGrid className="w-3.5 h-3.5 text-indigo-600" />
              十大核心功能导航坞
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
              <span className="w-2 h-2 rounded-full bg-indigo-600 shadow-xs shadow-indigo-500/60" />
              当前所在：{activeItem.label}
            </span>
            <span className="hidden sm:inline text-slate-500">
              · {activeItem.subtitle}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleCompact}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300 transition-colors cursor-pointer"
          >
            {compact ? (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                展开全览大卡片
              </>
            ) : (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                收起为吸顶导航条
              </>
            )}
          </button>
        </div>

        {/* 模式 A（默认）：2 行 × 5 列高对比度全览立体卡片（桌面端 10 个入口 100% 一屏直达，零隐藏） */}
        {!compact ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {tabs.map((t) => {
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => onSelectTab(t.key)}
                  className={`group relative text-left rounded-xl px-3 py-2.5 border transition-all duration-150 cursor-pointer flex flex-col justify-between gap-1.5 overflow-hidden ${
                    active
                      ? `${t.activeGradient} text-white border-transparent shadow-lg shadow-indigo-500/25 ring-2 ring-indigo-300/90 -translate-y-0.5`
                      : 'bg-slate-50/80 hover:bg-white text-slate-800 border-slate-200/90 hover:border-indigo-300 hover:shadow-md hover:-translate-y-0.5'
                  }`}
                >
                  {/* 顶部高光激活条 */}
                  {active && (
                    <span className="absolute inset-x-0 top-0 h-1 bg-white/45" />
                  )}

                  {/* 第一排：彩色图标盒 + 序号 + 动态状态角标 */}
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                          active
                            ? 'bg-white/20 text-white shadow-inner'
                            : t.iconBg
                        }`}
                      >
                        {t.icon}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold tracking-wider tabular-nums px-1.5 py-0.5 rounded ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-200/80 text-slate-600'
                        }`}
                      >
                        {t.stepNum}
                      </span>
                    </div>

                    {t.badge !== undefined && (
                      <span
                        className={`relative inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white text-indigo-700 shadow-2xs'
                            : t.badgeTone ?? 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {t.alertPulse && (
                          <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-600" />
                          </span>
                        )}
                        {t.badge}
                      </span>
                    )}
                  </div>

                  {/* 第二排：加粗主标题 + 一句话功能定位 */}
                  <div className="space-y-0.5 pt-0.5">
                    <div
                      className={`text-[13px] font-extrabold leading-tight tracking-tight truncate ${
                        active
                          ? 'text-white'
                          : 'text-slate-900 group-hover:text-indigo-700'
                      }`}
                    >
                      {t.label}
                    </div>
                    <div
                      className={`text-[11px] leading-snug truncate ${
                        active ? 'text-indigo-100' : 'text-slate-500'
                      }`}
                    >
                      {t.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          /* 模式 B：紧凑吸顶高亮胶囊换行排布（依然零横向隐藏，省垂直空间） */
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((t) => {
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => onSelectTab(t.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? `${t.activeGradient} text-white border-transparent shadow-md shadow-indigo-500/20 ring-2 ring-indigo-300/70`
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white hover:border-indigo-300 hover:text-indigo-700'
                  }`}
                >
                  <span className={active ? 'text-white' : 'text-indigo-600'}>
                    {t.icon}
                  </span>
                  <span>{t.label}</span>
                  {t.badge !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        active
                          ? 'bg-white text-indigo-700'
                          : t.badgeTone ?? 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </nav>
  );
}
