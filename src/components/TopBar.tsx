import React from 'react';
import {
  Activity,
  Bot,
  Clock,
  FileText,
  Layers,
  Palette,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { ScenarioPresetId, SimulationState } from '../types/swarm';

export type WorkspaceTab = 'operations' | 'swarm' | 'supply' | 'ledger';
export type ColorThemeId = 'rescue_teal' | 'field_olive' | 'royal_plum';

interface TopBarProps {
  state: SimulationState;
  activeTab: WorkspaceTab;
  colorTheme: ColorThemeId;
  onColorThemeChange: (theme: ColorThemeId) => void;
  onTabChange: (tab: WorkspaceTab) => void;
  onTogglePlay: () => void;
  onStepTick: () => void;
  onSpeedChange: (speed: 1 | 2 | 5) => void;
  onScenarioChange: (scenario: ScenarioPresetId) => void;
  onReset: () => void;
  simTimeLabel: string;
}

const THEME_LABELS: Record<ColorThemeId, string> = {
  rescue_teal: 'Teal & Terracotta',
  field_olive: 'Forest Olive & Amber',
  royal_plum: 'Royal Plum & Rose',
};

const SCENARIO_LABELS: Record<ScenarioPresetId, string> = {
  monsoon_baseline: 'Monsoon Valley Operations',
  bridge_washout_crisis: 'Bridge Washout Crisis',
  cold_chain_shortage: 'Cold-Chain Insulin Shortage',
  cyclone_surge: 'Coastal Cyclone Surge',
};

export const TopBar: React.FC<TopBarProps> = ({
  state,
  activeTab,
  colorTheme,
  onColorThemeChange,
  onTabChange,
  onTogglePlay,
  onStepTick,
  onSpeedChange,
  onScenarioChange,
  onReset,
  simTimeLabel,
}) => {
  const criticalCamps = state.nodes.filter(
    (n) => n.kind === 'camp' && n.campStatus === 'critical'
  ).length;
  const blockedRoads = state.edges.filter((e) => e.manualBlocked || e.hazardScore >= 82).length;
  const activeConvoys = state.vehicles.filter(
    (v) => v.status === 'en_route' || v.status === 'returning'
  ).length;

  const navItems: Array<{ id: WorkspaceTab; label: string; icon: React.ReactNode; badge?: number }> = [
    {
      id: 'operations',
      label: 'Live Operations',
      icon: <Layers className="w-4 h-4" />,
      badge: activeConvoys > 0 ? activeConvoys : undefined,
    },
    {
      id: 'swarm',
      label: 'Agent Swarm',
      icon: <Bot className="w-4 h-4" />,
    },
    {
      id: 'supply',
      label: 'Supply & Fleet',
      icon: <Truck className="w-4 h-4" />,
    },
    {
      id: 'ledger',
      label: 'Decision Ledger',
      icon: <FileText className="w-4 h-4" />,
      badge: state.ledger.length,
    },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-app shadow-xs">
      <div className="max-w-[1600px] mx-auto px-4 lg:px-6 h-14 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center shadow-xs shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div className="leading-tight hidden sm:block">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-slate-900 text-base tracking-tight">
                ResQMesh
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-brand-soft">
                Autonomous EOC
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Multi-Agent Relief &amp; Supply Chain Swarm
            </p>
          </div>
        </div>

        {/* Primary View Tabs */}
        <nav className="flex items-center gap-1 bg-app-muted p-1 rounded-xl border border-app">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-brand shadow-xs border border-app'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                {item.icon}
                <span className="hidden md:inline">{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums ${
                      active ? 'bg-brand-soft' : 'bg-black/8 text-slate-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Theme + Scenario + Simulation Transport Controls */}
        <div className="flex items-center gap-2">
          {/* Palette Switcher */}
          <div className="hidden md:flex items-center gap-1 bg-app-muted border border-app rounded-lg px-2 py-1">
            <Palette className="w-3.5 h-3.5 text-brand" />
            <select
              aria-label="Color Theme"
              value={colorTheme}
              onChange={(e) => onColorThemeChange(e.target.value as ColorThemeId)}
              className="text-[11px] font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
            >
              {(Object.keys(THEME_LABELS) as ColorThemeId[]).map((tid) => (
                <option key={tid} value={tid}>
                  {THEME_LABELS[tid]}
                </option>
              ))}
            </select>
          </div>

          {/* Status alert pill */}
          <div
            className={`hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border ${
              criticalCamps > 0 || blockedRoads > 0
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span className="tabular-nums">
              {criticalCamps} Critical Zones · {blockedRoads} Blocked Roads
            </span>
          </div>

          <select
            aria-label="Disaster Scenario"
            value={state.scenarioId}
            onChange={(e) => onScenarioChange(e.target.value as ScenarioPresetId)}
            className="hidden lg:block text-xs font-medium bg-app-muted border border-app rounded-lg px-2.5 py-1.5 text-slate-700 hover:border-slate-300 focus:outline-none cursor-pointer"
          >
            {(Object.keys(SCENARIO_LABELS) as ScenarioPresetId[]).map((id) => (
              <option key={id} value={id}>
                {SCENARIO_LABELS[id]}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-app-muted border border-app rounded-xl px-2 py-1">
            <Clock className="w-3.5 h-3.5 text-slate-400 mr-0.5 hidden sm:block" />
            <span className="text-xs font-semibold text-slate-800 tabular-nums mr-1.5">
              {simTimeLabel}
            </span>

            <button
              onClick={onTogglePlay}
              title={state.running ? 'Pause Simulation' : 'Resume Simulation'}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                state.running
                  ? 'bg-brand text-white'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {state.running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            {!state.running && (
              <button
                onClick={onStepTick}
                title="Advance 1 Tick"
                className="px-2 py-0.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
              >
                +Step
              </button>
            )}

            <div className="flex items-center border-l border-slate-200 pl-1 ml-0.5 gap-0.5">
              {([1, 2, 5] as const).map((spd) => (
                <button
                  key={spd}
                  onClick={() => onSpeedChange(spd)}
                  className={`px-1.5 py-0.5 rounded text-[11px] font-semibold tabular-nums cursor-pointer ${
                    state.speed === spd
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <button
              onClick={onReset}
              title="Reset Scenario"
              className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-md ml-0.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
