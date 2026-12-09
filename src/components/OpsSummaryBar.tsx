import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Package,
  Route,
  Truck,
} from 'lucide-react';
import { SimulationState } from '../types/swarm';

interface OpsSummaryBarProps {
  state: SimulationState;
}

export const OpsSummaryBar: React.FC<OpsSummaryBarProps> = ({ state }) => {
  const activeOrders = state.orders.filter(
    (o) => o.status === 'dispatched' || o.status === 'rerouting'
  );
  const deliveredOrders = state.orders.filter((o) => o.status === 'delivered');
  const escalatedOrders = state.orders.filter((o) => o.status === 'escalated');

  const totalSupplierUnits = state.nodes
    .filter((n) => n.kind === 'supplier' && n.inventory)
    .reduce((sum, n) => {
      const inv = n.inventory!;
      return (
        sum +
        inv.water_kits +
        inv.dry_rations +
        inv.insulin_cold +
        inv.trauma_kits +
        inv.tarpaulins
      );
    }, 0);

  const idleVehicles = state.vehicles.filter((v) => v.status === 'idle').length;
  const blockedEdges = state.edges.filter(
    (e) => e.manualBlocked || e.hazardScore >= 82
  ).length;

  const cards = [
    {
      label: 'Active Convoys',
      value: `${activeOrders.length}`,
      sub: `${deliveredOrders.length} delivered · ${escalatedOrders.length} escalated`,
      icon: <Truck className="w-4 h-4 text-indigo-600" />,
      bg: 'bg-indigo-50',
      accent: escalatedOrders.length > 0 ? 'text-red-600' : 'text-slate-600',
    },
    {
      label: 'Regional Reserves',
      value: totalSupplierUnits.toLocaleString(),
      sub: 'Across 4 depots (3 cold-chain)',
      icon: <Package className="w-4 h-4 text-teal-700" />,
      bg: 'bg-teal-50',
      accent: 'text-slate-600',
    },
    {
      label: 'Fleet Ready',
      value: `${idleVehicles} / ${state.vehicles.length}`,
      sub: '4x4, Reefers, Heavy & Amphibious',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
      bg: 'bg-emerald-50',
      accent: 'text-slate-600',
    },
    {
      label: 'Disrupted Corridors',
      value: `${blockedEdges} / ${state.edges.length}`,
      sub: blockedEdges > 0 ? 'Auto-rerouting active' : 'All primary corridors open',
      icon:
        blockedEdges > 0 ? (
          <AlertCircle className="w-4 h-4 text-amber-600" />
        ) : (
          <Route className="w-4 h-4 text-emerald-600" />
        ),
      bg: blockedEdges > 0 ? 'bg-amber-50' : 'bg-emerald-50',
      accent: blockedEdges > 0 ? 'text-amber-700' : 'text-slate-600',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((c) => (
        <div
          key={c.label}
          className="bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-xs flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">{c.label}</p>
            <p className="font-display font-bold text-xl text-slate-900 tabular-nums mt-0.5">
              {c.value}
            </p>
            <p className={`text-[11px] truncate mt-0.5 ${c.accent}`}>{c.sub}</p>
          </div>
          <div className={`w-9 h-9 rounded-xl ${c.bg} flex items-center justify-center shrink-0`}>
            {c.icon}
          </div>
        </div>
      ))}
    </div>
  );
};
