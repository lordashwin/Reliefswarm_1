import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CloudRain,
  Compass,
  PackageSearch,
  Radio,
  ShieldAlert,
  Sparkles,
  Truck,
  Zap,
} from 'lucide-react';
import { AgentId, AutomationRules, SimulationState } from '../types/swarm';

interface SwarmViewProps {
  state: SimulationState;
  onToggleRule: (rule: keyof AutomationRules) => void;
  onRunStressTest: (kind: 'washout_bridge' | 'multi_camp_triage' | 'split_stock_test') => void;
}

const AGENT_ICONS: Record<AgentId, React.ReactNode> = {
  weather_watch: <CloudRain className="w-5 h-5 text-sky-600" />,
  supply_scout: <PackageSearch className="w-5 h-5 text-blue-600" />,
  path_finder: <Compass className="w-5 h-5 text-amber-600" />,
  fleet_lead: <Truck className="w-5 h-5 text-indigo-600" />,
  ops_advisor: <Sparkles className="w-5 h-5 text-emerald-600" />,
};

const AGENT_BG: Record<AgentId, string> = {
  weather_watch: 'bg-sky-50 border-sky-200',
  supply_scout: 'bg-blue-50 border-blue-200',
  path_finder: 'bg-amber-50 border-amber-200',
  fleet_lead: 'bg-indigo-50 border-indigo-200',
  ops_advisor: 'bg-emerald-50 border-emerald-200',
};

export const SwarmView: React.FC<SwarmViewProps> = ({
  state,
  onToggleRule,
  onRunStressTest,
}) => {
  const agentList = Object.values(state.agents);

  const ruleControls: Array<{
    key: keyof AutomationRules;
    title: string;
    desc: string;
  }> = [
    {
      key: 'autoReplenishCamps',
      title: 'Autonomous Camp Replenishment',
      desc: 'Swarm automatically raises and dispatches relief orders when any camp reserve drops below safe hours threshold.',
    },
    {
      key: 'autoRerouteConvoys',
      title: 'Real-Time Mid-Route Rerouting',
      desc: 'PathFinder immediately recalculates safe detours whenever a road ahead washes out or exceeds hazard limits.',
    },
    {
      key: 'autoSplitScarceStock',
      title: 'Multi-Hub Split Fulfillment',
      desc: 'When no single regional supplier can fill an entire request, SupplyScout splits the order across 2 hubs.',
    },
    {
      key: 'weatherDriftEnabled',
      title: 'Dynamic Storm Cell Drift',
      desc: 'Monsoon and cyclone cells drift across the river valley, continuously changing road flood hazards.',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Multi-Agent Architecture Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <Bot className="w-5 h-5 text-blue-600" />
              Collaborative Multi-Agent Relief Swarm
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Five specialized autonomous agents negotiate weather risks, supplier stock, safe
              routing, and fleet dispatch continuously.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" /> Swarm Mesh Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {agentList.map((agent) => (
            <div
              key={agent.id}
              className={`rounded-xl border p-3.5 flex flex-col justify-between ${AGENT_BG[agent.id]}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="w-9 h-9 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center shadow-2xs">
                    {AGENT_ICONS[agent.id]}
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
                    {agent.status}
                  </span>
                </div>
                <h3 className="font-display font-bold text-sm text-slate-900">{agent.name}</h3>
                <p className="text-[11px] font-medium text-slate-600">{agent.role}</p>
                <p className="text-xs text-slate-800 mt-2.5 bg-white/80 rounded-lg p-2 border border-white leading-snug">
                  {agent.lastAction}
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-600">
                <span>Decisions logged</span>
                <strong className="tabular-nums text-slate-900">{agent.decisionsCount}</strong>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Autonomous Rules + Stress Tests + Weather Stations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Automation Rules */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="font-display font-bold text-sm text-slate-900">
            Autonomous Swarm Policies
          </h3>
          <div className="space-y-2.5">
            {ruleControls.map((r) => {
              const enabled = state.rules[r.key];
              return (
                <div
                  key={r.key}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{r.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{r.desc}</p>
                  </div>
                  <button
                    onClick={() => onToggleRule(r.key)}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                      enabled
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                    }`}
                  >
                    {enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive Crisis Stress Tests */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-amber-600" />
            Live Crisis Stress Tests
          </h3>
          <p className="text-xs text-slate-500">
            Trigger realistic emergencies to verify how the swarm negotiates routes, splits
            scarce stock, and reroutes moving convoys.
          </p>

          <div className="space-y-2.5 pt-1">
            <button
              onClick={() => onRunStressTest('washout_bridge')}
              className="w-full text-left p-3 rounded-xl border border-amber-200 bg-amber-50/60 hover:bg-amber-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                <span>1. Bridge Washout Mid-Convoy</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
              <p className="text-[11px] text-amber-800/80 mt-1">
                Dispatches water to Old Bridge Sector, then collapses Old Iron Bridge (E-13) so
                PathFinder reroutes via Highland Ridge.
              </p>
            </button>

            <button
              onClick={() => onRunStressTest('multi_camp_triage')}
              className="w-full text-left p-3 rounded-xl border border-red-200 bg-red-50/50 hover:bg-red-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-bold text-red-900">
                <span>2. Simultaneous 3-Camp Surge</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
              <p className="text-[11px] text-red-800/80 mt-1">
                Fires critical Insulin, Water, and Trauma requests simultaneously across 3 camps
                to test multi-hub &amp; fleet allocation.
              </p>
            </button>

            <button
              onClick={() => onRunStressTest('split_stock_test')}
              className="w-full text-left p-3 rounded-xl border border-blue-200 bg-blue-50/60 hover:bg-blue-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-bold text-blue-900">
                <span>3. Large Bulk Split-Order Test</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
              <p className="text-[11px] text-blue-800/80 mt-1">
                Requests 320 units of Clean Water Kits for Delta Basin — exceeding single-truck
                capacity so SupplyScout splits across 2 convoys.
              </p>
            </button>
          </div>
        </div>

        {/* Live Telemetry & Sensor Sanity Shield */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <Radio className="w-4 h-4 text-sky-600" />
            Weather Stations &amp; Anomaly Shield
          </h3>
          <div className="space-y-2.5">
            {state.weatherStations.map((ws) => (
              <div
                key={ws.id}
                className={`p-3 rounded-xl border text-xs ${
                  ws.status === 'anomaly_filtered'
                    ? 'bg-amber-50/70 border-amber-200'
                    : 'bg-slate-50 border-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">
                    {ws.id} · {ws.name}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      ws.status === 'anomaly_filtered'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {ws.status === 'anomaly_filtered' ? 'ANOMALY FILTERED' : 'ONLINE'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-2 text-[11px] text-slate-700 tabular-nums">
                  <div>
                    Rain: <strong>{ws.rainfallMmHr} mm/h</strong>
                  </div>
                  <div>
                    River:{' '}
                    <strong
                      className={
                        ws.riverLevelM >= ws.floodStageM * 0.9 ? 'text-red-600' : ''
                      }
                    >
                      {ws.riverLevelM}m
                    </strong>
                    /{ws.floodStageM}m
                  </div>
                  <div>
                    Wind: <strong>{ws.windKmh} km/h</strong>
                  </div>
                </div>
                {ws.anomalyNote && (
                  <p className="mt-1.5 text-[11px] text-amber-900 flex items-start gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{ws.anomalyNote}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Inter-Agent Comms Stream */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h3 className="font-display font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-indigo-600" />
          Full Inter-Agent Negotiation Log
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
          {state.messages.map((msg) => (
            <div
              key={msg.id}
              className="rounded-xl border border-slate-200 p-3 text-xs bg-slate-50/50"
            >
              <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                <span className="font-bold text-slate-800">
                  {state.agents[msg.fromAgent]?.name} →{' '}
                  {msg.toAgent === 'broadcast'
                    ? 'All Agents'
                    : state.agents[msg.toAgent]?.name}
                </span>
                <span className="tabular-nums">{msg.timeLabel}</span>
              </div>
              <p className="font-semibold text-slate-900">{msg.summary}</p>
              <p className="text-[11px] text-slate-600 mt-0.5">{msg.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
