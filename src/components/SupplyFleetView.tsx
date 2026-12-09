import React from 'react';
import {
  Fuel,
  Minus,
  Package,
  Plus,
  Send,
  Snowflake,
  Truck,
  Users,
  Warehouse,
} from 'lucide-react';
import { SUPPLIES, SUPPLY_LIST } from '../data/initialScenario';
import { SimulationState, SupplyType } from '../types/swarm';

interface SupplyFleetViewProps {
  state: SimulationState;
  onAdjustHubStock: (hubId: string, supply: SupplyType, delta: number) => void;
  onQuickDispatchCamp: (campId: string) => void;
}

export const SupplyFleetView: React.FC<SupplyFleetViewProps> = ({
  state,
  onAdjustHubStock,
  onQuickDispatchCamp,
}) => {
  const suppliers = state.nodes.filter((n) => n.kind === 'supplier');
  const camps = state.nodes.filter((n) => n.kind === 'camp');

  return (
    <div className="space-y-6">
      {/* Regional Suppliers Inventory Grid */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <Warehouse className="w-5 h-5 text-blue-600" />
              Regional Supplier Hubs &amp; Live Inventory
            </h2>
            <p className="text-xs text-slate-500">
              Adjust stock levels to simulate regional shortages or emergency restocks.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {suppliers.map((hub) => (
            <div
              key={hub.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-sm text-slate-900">{hub.name}</h3>
                  <p className="text-[11px] text-slate-500">
                    {hub.region} · Reliability {Math.round((hub.reliability ?? 0.9) * 100)}%
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    hub.coldStorage
                      ? 'bg-sky-50 text-sky-700 border border-sky-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Snowflake className="w-3 h-3" />
                  {hub.coldStorage ? '2–8°C' : 'Ambient'}
                </span>
              </div>

              <div className="space-y-2 pt-1">
                {SUPPLY_LIST.map((sup) => {
                  const qty = hub.inventory?.[sup.id] ?? 0;
                  const disabled = sup.requiresColdChain && !hub.coldStorage;
                  return (
                    <div
                      key={sup.id}
                      className="flex items-center justify-between gap-2 bg-slate-50 rounded-xl px-2.5 py-1.5 border border-slate-100"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-slate-800 truncate">
                          {sup.label}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {disabled ? 'Not cold-chain certified' : `${qty} ${sup.unit}`}
                        </p>
                      </div>
                      {!disabled && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => onAdjustHubStock(hub.id, sup.id, -50)}
                            className="w-6 h-6 rounded-md bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
                            title="Remove 50"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => onAdjustHubStock(hub.id, sup.id, 50)}
                            className="w-6 h-6 rounded-md bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
                            title="Restock +50"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Relief Camps Demand & Burn Rate */}
      <section className="space-y-3">
        <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-emerald-600" />
          Affected Relief Camps &amp; Supply Runway
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {camps.map((camp) => {
            const statusBadge =
              camp.campStatus === 'critical'
                ? 'bg-red-50 text-red-700 border-red-200'
                : camp.campStatus === 'watch'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200';

            return (
              <div
                key={camp.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-900">{camp.name}</h3>
                    <p className="text-[11px] text-slate-500">
                      {camp.region} · Pop {camp.population?.toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${statusBadge}`}
                  >
                    {camp.campStatus}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {SUPPLY_LIST.map((sup) => {
                    const qty = camp.campStock?.[sup.id] ?? 0;
                    const burn = camp.dailyBurnRate?.[sup.id] ?? 1;
                    const hoursLeft = qty / Math.max(0.1, burn);
                    const pct = Math.min(100, Math.round((hoursLeft / 18) * 100));
                    const barColor =
                      hoursLeft < sup.criticalHoursThreshold * 0.6
                        ? 'bg-red-500'
                        : hoursLeft < sup.criticalHoursThreshold
                        ? 'bg-amber-500'
                        : 'bg-emerald-500';

                    return (
                      <div key={sup.id} className="text-[11px]">
                        <div className="flex items-center justify-between text-slate-700 mb-0.5">
                          <span>{sup.label}</span>
                          <span className="tabular-nums font-semibold">
                            {Math.round(qty)} {sup.unit} ({hoursLeft.toFixed(1)}h left)
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${barColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={() => onQuickDispatchCamp(camp.id)}
                  className="w-full py-1.5 px-3 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Create Relief Order for {camp.shortName}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Fleet Status Cards (Zero Horizontal Clipping) */}
      <section className="space-y-3">
        <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
          <Truck className="w-5 h-5 text-indigo-600" />
          Active Relief Fleet ({state.vehicles.length} Units)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {state.vehicles.map((veh) => {
            const statusStyle =
              veh.status === 'en_route'
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                : veh.status === 'returning'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200';

            return (
              <div
                key={veh.id}
                className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-sm text-slate-900">
                    {veh.callsign}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${statusStyle}`}
                  >
                    {veh.status.replace('_', ' ')}
                  </span>
                </div>

                <p className="text-xs text-slate-600 capitalize">
                  {veh.kind.replace('_', ' ')} · Driver: <strong>{veh.driverName}</strong>
                </p>

                <div className="flex flex-wrap gap-1 text-[10px]">
                  {veh.coldChainCapable && (
                    <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 font-semibold">
                      Cold-Chain 2–8°C
                    </span>
                  )}
                  {veh.offRoadCapable && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                      All-Terrain
                    </span>
                  )}
                  {veh.amphibiousCapable && (
                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
                      Amphibious
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600 tabular-nums">
                  <span className="flex items-center gap-1">
                    <Fuel className="w-3.5 h-3.5 text-slate-400" />
                    Fuel {veh.fuelPct}%
                  </span>
                  <span className="flex items-center gap-1">
                    <Package className="w-3.5 h-3.5 text-slate-400" />
                    Cap {veh.maxCapacityUnits}
                  </span>
                </div>

                {veh.cargo && (
                  <div className="text-[11px] bg-indigo-50/70 text-indigo-900 rounded-lg px-2.5 py-1.5 border border-indigo-100">
                    Carrying <strong>{veh.cargo.quantity}</strong>{' '}
                    {SUPPLIES[veh.cargo.supply].unit} ({SUPPLIES[veh.cargo.supply].label}) · ETA{' '}
                    <strong>{veh.etaMinutes}m</strong>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
