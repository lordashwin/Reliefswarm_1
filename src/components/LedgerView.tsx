import React, { useMemo, useState } from 'react';
import { Download, FileText, Search } from 'lucide-react';
import { LedgerEntry, SimulationState } from '../types/swarm';

interface LedgerViewProps {
  state: SimulationState;
}

const EVENT_BADGE: Record<LedgerEntry['eventType'], string> = {
  ORDER_CREATED: 'bg-slate-100 text-slate-700',
  SUPPLIER_MATCHED: 'bg-blue-50 text-blue-700 border border-blue-200',
  SPLIT_FULFILLMENT: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  ROUTE_COMPUTED: 'bg-sky-50 text-sky-700 border border-sky-200',
  CONVOY_DISPATCHED: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  DYNAMIC_REROUTE: 'bg-amber-50 text-amber-800 border border-amber-200',
  DELIVERY_COMPLETE: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  WEATHER_ALERT: 'bg-amber-50 text-amber-800 border border-amber-200',
  SENSOR_ANOMALY_REJECTED: 'bg-amber-50 text-amber-800 border border-amber-200',
  ROAD_BLOCKED: 'bg-red-50 text-red-700 border border-red-200',
  ROAD_CLEARED: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  ESCALATION: 'bg-red-50 text-red-700 border border-red-200',
};

export const LedgerView: React.FC<LedgerViewProps> = ({ state }) => {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.ledger.filter((entry) => {
      if (typeFilter !== 'all' && entry.eventType !== typeFilter) return false;
      if (!q) return true;
      return (
        entry.summary.toLowerCase().includes(q) ||
        entry.rationale.toLowerCase().includes(q) ||
        entry.actor.toLowerCase().includes(q) ||
        (entry.orderId && entry.orderId.toLowerCase().includes(q))
      );
    });
  }, [state.ledger, query, typeFilter]);

  const handleExportCsv = () => {
    const headers = ['ID', 'Time', 'Actor', 'EventType', 'OrderID', 'Summary', 'Rationale', 'Impact'];
    const rows = filtered.map((e) =>
      [
        e.id,
        e.timeLabel,
        e.actor,
        e.eventType,
        e.orderId || '',
        `"${e.summary.replace(/"/g, '""')}"`,
        `"${e.rationale.replace(/"/g, '""')}"`,
        `"${(e.impactMetric || '').replace(/"/g, '""')}"`,
      ].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resqmesh-decision-ledger-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resqmesh-decision-ledger-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
        <div>
          <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            Autonomous Decision &amp; Audit Ledger
          </h2>
          <p className="text-xs text-slate-500">
            Every supplier allocation, route detour, anomaly rejection, and delivery is logged
            with plain-English rationale.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search order, camp, agent..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 w-52"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="all">All Event Types</option>
            <option value="CONVOY_DISPATCHED">Convoy Dispatched</option>
            <option value="DYNAMIC_REROUTE">Dynamic Reroute</option>
            <option value="DELIVERY_COMPLETE">Delivery Complete</option>
            <option value="SUPPLIER_MATCHED">Supplier Matched</option>
            <option value="SPLIT_FULFILLMENT">Split Fulfillment</option>
            <option value="ROAD_BLOCKED">Road Blocked</option>
            <option value="ESCALATION">Escalation</option>
          </select>

          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>

          <button
            onClick={handleExportJson}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            JSON
          </button>
        </div>
      </div>

      {/* Responsive Clean Cards/Rows without horizontal clipping */}
      <div className="divide-y divide-slate-100 max-h-[620px] overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No matching decision records found.
          </div>
        ) : (
          filtered.map((entry) => (
            <div
              key={entry.id}
              className="px-4 py-3 hover:bg-slate-50/80 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-2"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                    {entry.timeLabel}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      EVENT_BADGE[entry.eventType]
                    }`}
                  >
                    {entry.eventType.replace(/_/g, ' ')}
                  </span>
                  <span className="text-xs font-bold text-slate-800">{entry.actor}</span>
                  {entry.orderId && (
                    <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                      {entry.orderId}
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-slate-900">{entry.summary}</p>
                <p className="text-[11px] text-slate-600">{entry.rationale}</p>
              </div>

              {entry.impactMetric && (
                <div className="shrink-0">
                  <span className="inline-block text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 tabular-nums">
                    {entry.impactMetric}
                  </span>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
