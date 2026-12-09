import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  CloudRain,
  Compass,
  Eye,
  LocateFixed,
  Map as MapIcon,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  Truck,
  Warehouse,
  XCircle,
} from 'lucide-react';
import { MAP_BOUNDS, MAP_CENTER, svgRadiusToMeters, xyToLatLng } from '../data/geoCoords';
import { GeoNode, RoadEdge, SimulationState } from '../types/swarm';

interface OperationsMapProps {
  state: SimulationState;
  highlightedOrderId: string | null;
  onToggleRoadBlock: (edgeId: string) => void;
  onSelectCampForOrder: (campId: string) => void;
  onRainMultiplierChange: (val: number) => void;
  onTriggerSurge: () => void;
}

type MapSelection =
  | { kind: 'edge'; id: string }
  | { kind: 'node'; id: string }
  | { kind: 'vehicle'; id: string }
  | null;

type BasemapStyle = 'positron' | 'osm' | 'topo';

const TILE_LAYERS: Record<
  BasemapStyle,
  { label: string; url: string; attribution: string; className?: string }
> = {
  positron: {
    label: 'Clean Daylight',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    className: 'resq-daylight-tiles',
  },
  osm: {
    label: 'Street Map',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  topo: {
    label: 'Terrain Topo',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap &copy; OpenTopoMap',
  },
};

export const OperationsMap: React.FC<OperationsMapProps> = ({
  state,
  highlightedOrderId,
  onToggleRoadBlock,
  onSelectCampForOrder,
  onRainMultiplierChange,
  onTriggerSurge,
}) => {
  const [showWeather, setShowWeather] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [basemap, setBasemap] = useState<BasemapStyle>('positron');
  const [selection, setSelection] = useState<MapSelection>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const weatherLayerRef = useRef<L.LayerGroup | null>(null);
  const edgesLayerRef = useRef<L.LayerGroup | null>(null);
  const nodesLayerRef = useRef<L.LayerGroup | null>(null);
  const vehiclesLayerRef = useRef<L.LayerGroup | null>(null);

  const nodeMap = useMemo(
    () => Object.fromEntries(state.nodes.map((n) => [n.id, n])),
    [state.nodes]
  );

  const activeRouteEdges = useMemo(() => {
    const set = new Set<string>();
    const targetOrders = highlightedOrderId
      ? state.orders.filter((o) => o.id === highlightedOrderId)
      : state.orders.filter((o) => o.status === 'dispatched' || o.status === 'rerouting');
    for (const ord of targetOrders) {
      for (const eid of ord.routeEdgeIds) set.add(eid);
    }
    return set;
  }, [state.orders, highlightedOrderId]);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: MAP_CENTER,
      zoom: 11,
      minZoom: 10,
      maxZoom: 15,
      zoomControl: true,
      attributionControl: true,
    });

    map.fitBounds(MAP_BOUNDS, { padding: [24, 24] });

    const tile = L.tileLayer(TILE_LAYERS.positron.url, {
      attribution: TILE_LAYERS.positron.attribution,
      className: TILE_LAYERS.positron.className,
      maxZoom: 18,
    }).addTo(map);

    const weatherGroup = L.layerGroup().addTo(map);
    const edgesGroup = L.layerGroup().addTo(map);
    const nodesGroup = L.layerGroup().addTo(map);
    const vehiclesGroup = L.layerGroup().addTo(map);

    map.on('click', () => setSelection(null));

    mapRef.current = map;
    tileLayerRef.current = tile;
    weatherLayerRef.current = weatherGroup;
    edgesLayerRef.current = edgesGroup;
    nodesLayerRef.current = nodesGroup;
    vehiclesLayerRef.current = vehiclesGroup;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch Basemap Tile Layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_LAYERS[basemap];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      className: cfg.className,
      maxZoom: 18,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [basemap]);

  // Sync Weather Radar Layer
  useEffect(() => {
    const group = weatherLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showWeather) return;

    state.weatherCells.forEach((cell) => {
      if (!cell.active) return;
      const center = xyToLatLng(cell.x, cell.y);
      const radiusM = svgRadiusToMeters(cell.radius);
      const strokeColor =
        cell.severity === 'flood_surge'
          ? '#DC2626'
          : cell.severity === 'storm'
          ? '#D97706'
          : '#2563EB';
      const fillColor =
        cell.severity === 'flood_surge'
          ? '#EF4444'
          : cell.severity === 'storm'
          ? '#F59E0B'
          : '#3B82F6';

      L.circle(center, {
        radius: radiusM,
        color: strokeColor,
        weight: 1.5,
        dashArray: '6 5',
        fillColor,
        fillOpacity: 0.16,
        interactive: false,
      }).addTo(group);

      L.circle(center, {
        radius: radiusM * 0.55,
        color: strokeColor,
        weight: 0,
        fillColor,
        fillOpacity: 0.18,
        interactive: false,
      }).addTo(group);

      const labelPos = xyToLatLng(cell.x, cell.y - cell.radius * 0.52);
      const labelIcon = L.divIcon({
        className: 'resq-weather-label',
        html: `<div style="transform:translate(-50%,-50%);white-space:nowrap;background:rgba(255,255,255,0.92);border:1px solid ${strokeColor};border-radius:6px;padding:2px 7px;font-size:10px;font-weight:700;color:#0F172A;box-shadow:0 1px 3px rgba(0,0,0,0.08);">${cell.name} · ${cell.rainfallMmHr}mm/h</div>`,
        iconSize: [0, 0],
      });
      L.marker(labelPos, { icon: labelIcon, interactive: false }).addTo(group);
    });
  }, [state.weatherCells, showWeather]);

  // Sync Road Corridors Layer
  useEffect(() => {
    const group = edgesLayerRef.current;
    if (!group) return;
    group.clearLayers();

    state.edges.forEach((edge) => {
      const from = nodeMap[edge.from];
      const to = nodeMap[edge.to];
      if (!from || !to) return;

      const p1 = xyToLatLng(from.x, from.y);
      const p2 = xyToLatLng(to.x, to.y);
      const isSelected = selection?.kind === 'edge' && selection.id === edge.id;
      const isActiveRoute = showRoutes && activeRouteEdges.has(edge.id);

      const color = edge.manualBlocked
        ? '#DC2626'
        : edge.hazardScore >= 75
        ? '#EF4444'
        : edge.hazardScore >= 45
        ? '#D97706'
        : '#10B981';

      // Selection halo
      if (isSelected) {
        L.polyline([p1, p2], {
          color: '#1D4ED8',
          weight: 12,
          opacity: 0.25,
          interactive: false,
        }).addTo(group);
      }

      // White road casing for crisp legibility over real street tiles
      L.polyline([p1, p2], {
        color: '#FFFFFF',
        weight: 6.5,
        opacity: 0.9,
        interactive: false,
      }).addTo(group);

      // Hazard line
      const line = L.polyline([p1, p2], {
        color,
        weight: edge.manualBlocked ? 4 : 3.5,
        opacity: 0.92,
        dashArray: edge.manualBlocked ? '7 6' : undefined,
      }).addTo(group);

      line.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        setSelection({ kind: 'edge', id: edge.id });
      });

      // Active convoy route overlay
      if (isActiveRoute && !edge.manualBlocked) {
        L.polyline([p1, p2], {
          color: '#EA580C',
          weight: 5,
          opacity: 0.95,
          dashArray: '9 7',
          interactive: false,
        }).addTo(group);
      }

      // Blocked or high-hazard midpoint badge
      const mid: [number, number] = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
      if (edge.manualBlocked) {
        const blockIcon = L.divIcon({
          className: 'resq-block-badge',
          html: `<div style="transform:translate(-50%,-50%);width:20px;height:20px;border-radius:9999px;background:#DC2626;border:2px solid #fff;color:#fff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 5px rgba(0,0,0,0.25);cursor:pointer;">✕</div>`,
          iconSize: [0, 0],
        });
        const m = L.marker(mid, { icon: blockIcon }).addTo(group);
        m.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          setSelection({ kind: 'edge', id: edge.id });
        });
      } else if (edge.hazardScore >= 52 || isSelected) {
        const hazIcon = L.divIcon({
          className: 'resq-hazard-badge',
          html: `<div style="transform:translate(-50%,-50%);background:#fff;border:1.5px solid ${color};border-radius:5px;padding:1px 5px;font-size:9.5px;font-weight:700;color:${color};box-shadow:0 1px 3px rgba(0,0,0,0.12);cursor:pointer;">${edge.hazardScore}%</div>`,
          iconSize: [0, 0],
        });
        const m = L.marker(mid, { icon: hazIcon }).addTo(group);
        m.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          setSelection({ kind: 'edge', id: edge.id });
        });
      }
    });
  }, [state.edges, nodeMap, selection, showRoutes, activeRouteEdges]);

  // Sync Nodes (Hubs, Camps, Junctions)
  useEffect(() => {
    const group = nodesLayerRef.current;
    if (!group) return;
    group.clearLayers();

    state.nodes.forEach((node) => {
      const pos = xyToLatLng(node.x, node.y);
      const isSelected = selection?.kind === 'node' && selection.id === node.id;

      let html = '';
      if (node.kind === 'junction') {
        html = `
          <div style="transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;cursor:pointer;">
            <div style="width:13px;height:13px;border-radius:9999px;background:#fff;border:3px solid ${
              isSelected ? '#1D4ED8' : '#64748B'
            };box-shadow:0 1px 3px rgba(0,0,0,0.2);"></div>
            <span style="margin-top:2px;background:rgba(255,255,255,0.88);padding:0 4px;border-radius:4px;font-size:9.5px;font-weight:700;color:#334155;white-space:nowrap;">${
              node.shortName
            }</span>
          </div>`;
      } else if (node.kind === 'supplier') {
        html = `
          <div style="transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;cursor:pointer;">
            <div style="position:relative;width:28px;height:28px;border-radius:8px;background:#0F766E;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(15,118,110,0.42);display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:800;${
              isSelected ? 'outline:3px solid rgba(15,118,110,0.35);' : ''
            }">
              H
              ${
                node.coldStorage
                  ? '<span style="position:absolute;top:-5px;right:-5px;width:11px;height:11px;border-radius:9999px;background:#0EA5E9;border:2px solid #fff;"></span>'
                  : ''
              }
            </div>
            <span style="margin-top:3px;background:rgba(255,255,255,0.95);border:1px solid #CBD5E1;padding:1px 6px;border-radius:5px;font-size:10px;font-weight:700;color:#0F172A;white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,0.08);">${
              node.shortName
            }</span>
          </div>`;
      } else {
        const campColor =
          node.campStatus === 'critical'
            ? '#DC2626'
            : node.campStatus === 'watch'
            ? '#D97706'
            : '#059669';
        html = `
          <div style="transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;cursor:pointer;">
            <div style="width:26px;height:26px;border-radius:9999px;background:${campColor};border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;color:#fff;font-size:14px;font-weight:800;${
              isSelected ? `outline:4px solid ${campColor}44;` : ''
            }">+</div>
            <span style="margin-top:3px;background:rgba(255,255,255,0.95);border:1px solid ${campColor};padding:1px 6px;border-radius:5px;font-size:10px;font-weight:700;color:#0F172A;white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,0.08);">${
              node.shortName
            }</span>
          </div>`;
      }

      const icon = L.divIcon({
        className: 'resq-node-marker',
        html,
        iconSize: [0, 0],
      });
      const marker = L.marker(pos, { icon }).addTo(group);
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        setSelection({ kind: 'node', id: node.id });
      });
    });
  }, [state.nodes, selection]);

  // Sync Active Vehicles Layer
  useEffect(() => {
    const group = vehiclesLayerRef.current;
    if (!group) return;
    group.clearLayers();

    state.vehicles
      .filter((v) => v.status === 'en_route' || v.status === 'returning')
      .forEach((veh) => {
        if (veh.kind === 'air_drone' && veh.routeNodeIds.length === 2) {
          const n1 = nodeMap[veh.routeNodeIds[0]];
          const n2 = nodeMap[veh.routeNodeIds[1]];
          if (n1 && n2) {
            L.polyline([xyToLatLng(n1.x, n1.y), xyToLatLng(n2.x, n2.y)], {
              color: '#0EA5E9',
              weight: 3,
              opacity: 0.9,
              dashArray: '5 6',
              interactive: false,
            }).addTo(group);
          }
        }

        const pos = xyToLatLng(veh.x, veh.y);
        const isDelivering = veh.status === 'en_route';
        const color =
          veh.kind === 'air_drone' ? '#0284C7' : isDelivering ? '#4F46E5' : '#64748B';

        const icon = L.divIcon({
          className: 'resq-vehicle-marker',
          html: `
            <div style="transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;cursor:pointer;">
              <div style="background:#0F172A;color:#fff;font-size:9px;font-weight:700;padding:1px 5px;border-radius:4px;white-space:nowrap;margin-bottom:2px;box-shadow:0 1px 3px rgba(0,0,0,0.25);">
                ${veh.callsign.replace('RQM-', '')} · ${veh.etaMinutes}m
              </div>
              <div style="width:18px;height:18px;border-radius:9999px;background:${color};border:2.5px solid #fff;box-shadow:0 2px 6px rgba(79,70,229,0.45);display:flex;align-items:center;justify-content:center;">
                <span style="width:6px;height:6px;border-radius:9999px;background:#fff;"></span>
              </div>
            </div>`,
          iconSize: [0, 0],
        });

        const marker = L.marker(pos, { icon, zIndexOffset: 500 }).addTo(group);
        marker.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          setSelection({ kind: 'vehicle', id: veh.id });
        });
      });
  }, [state.vehicles, nodeMap]);

  const selectedEdge: RoadEdge | undefined =
    selection?.kind === 'edge' ? state.edges.find((e) => e.id === selection.id) : undefined;
  const selectedNode: GeoNode | undefined =
    selection?.kind === 'node' ? state.nodes.find((n) => n.id === selection.id) : undefined;
  const selectedVehicle =
    selection?.kind === 'vehicle'
      ? state.vehicles.find((v) => v.id === selection.id)
      : undefined;

  const handleRecenter = () => {
    mapRef.current?.fitBounds(MAP_BOUNDS, { padding: [24, 24] });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
      {/* Map Header Controls */}
      <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-blue-600" />
          <h2 className="font-display font-bold text-sm text-slate-900">
            Live Geographic Operations Map
          </h2>
          <span className="text-[11px] text-slate-500 hidden xl:inline">
            Click roads to trigger washouts · Click camps to dispatch relief
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Basemap switcher */}
          <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2 py-1">
            <MapIcon className="w-3.5 h-3.5 text-slate-500" />
            <select
              aria-label="Map style"
              value={basemap}
              onChange={(e) => setBasemap(e.target.value as BasemapStyle)}
              className="text-[11px] font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
            >
              {(Object.keys(TILE_LAYERS) as BasemapStyle[]).map((key) => (
                <option key={key} value={key}>
                  {TILE_LAYERS[key].label}
                </option>
              ))}
            </select>
          </div>

          {/* Rain Intensity Slider */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2 py-1">
            <CloudRain className="w-3.5 h-3.5 text-blue-600" />
            <span className="text-[11px] font-medium text-slate-600">Rain</span>
            <input
              type="range"
              min={0.5}
              max={2.2}
              step={0.1}
              value={state.rainMultiplier}
              onChange={(e) => onRainMultiplierChange(parseFloat(e.target.value))}
              className="w-14 accent-blue-600 cursor-pointer"
            />
            <span className="text-[11px] font-semibold text-slate-800 tabular-nums w-7">
              {state.rainMultiplier.toFixed(1)}x
            </span>
          </div>

          <button
            onClick={onTriggerSurge}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Flash Flood
          </button>

          <button
            onClick={() => setShowWeather((s) => !s)}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
              showWeather
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Radar
          </button>

          <button
            onClick={() => setShowRoutes((s) => !s)}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
              showRoutes
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Routes
          </button>

          <button
            onClick={handleRecenter}
            title="Fit Theater Bounds"
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Real Leaflet Map Container */}
      <div className="relative w-full h-[460px] lg:h-[510px] bg-slate-100">
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Floating Selection Inspector Drawer */}
        {selectedEdge && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-4 left-4 z-[500] w-80 bg-white/95 backdrop-blur-xs rounded-xl border border-slate-200 shadow-lg p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                    {selectedEdge.id}
                  </span>
                  <h4 className="font-display font-bold text-sm text-slate-900">
                    {selectedEdge.label}
                  </h4>
                </div>
                <p className="text-xs text-slate-500 mt-0.5 capitalize">
                  {selectedEdge.terrain.replace('_', ' ')} · {selectedEdge.distanceKm} km ·{' '}
                  {selectedEdge.baseSpeedKmh} km/h max
                </p>
              </div>
              <button
                onClick={() => setSelection(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
              <span className="text-xs text-slate-600 font-medium">Live Corridor Hazard</span>
              <span
                className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-full ${
                  selectedEdge.manualBlocked || selectedEdge.hazardScore >= 75
                    ? 'bg-red-100 text-red-700'
                    : selectedEdge.hazardScore >= 45
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {selectedEdge.manualBlocked ? 'BLOCKED (100%)' : `${selectedEdge.hazardScore}%`}
              </span>
            </div>

            <button
              onClick={() => onToggleRoadBlock(selectedEdge.id)}
              className={`mt-3 w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                selectedEdge.manualBlocked
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
            >
              {selectedEdge.manualBlocked ? (
                <>
                  <ShieldCheck className="w-4 h-4" /> Clear Debris &amp; Reopen Corridor
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4" /> Simulate Washout / Block Road
                </>
              )}
            </button>
          </div>
        )}

        {selectedNode && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-4 left-4 z-[500] w-84 bg-white/95 backdrop-blur-xs rounded-xl border border-slate-200 shadow-lg p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {selectedNode.kind === 'supplier' ? (
                  <Warehouse className="w-4 h-4 text-blue-600" />
                ) : (
                  <Truck className="w-4 h-4 text-emerald-600" />
                )}
                <div>
                  <h4 className="font-display font-bold text-sm text-slate-900">
                    {selectedNode.name}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {selectedNode.region} · Elev {selectedNode.elevationM}m
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelection(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>

            {selectedNode.kind === 'supplier' && selectedNode.inventory && (
              <div className="mt-2.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-[11px] text-slate-500 pb-1 border-b border-slate-100">
                  <span className="flex items-center gap-1">
                    <Snowflake className="w-3.5 h-3.5 text-sky-500" />
                    Cold Storage: {selectedNode.coldStorage ? '2–8°C Active' : 'Ambient Only'}
                  </span>
                  <span>Reliability {Math.round((selectedNode.reliability ?? 0.9) * 100)}%</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="bg-slate-50 px-2 py-1 rounded">
                    Water: <strong className="tabular-nums">{selectedNode.inventory.water_kits}</strong>
                  </div>
                  <div className="bg-slate-50 px-2 py-1 rounded">
                    Rations: <strong className="tabular-nums">{selectedNode.inventory.dry_rations}</strong>
                  </div>
                  <div className="bg-slate-50 px-2 py-1 rounded">
                    Insulin: <strong className="tabular-nums">{selectedNode.inventory.insulin_cold}</strong>
                  </div>
                  <div className="bg-slate-50 px-2 py-1 rounded">
                    Trauma: <strong className="tabular-nums">{selectedNode.inventory.trauma_kits}</strong>
                  </div>
                </div>
              </div>
            )}

            {selectedNode.kind === 'camp' && selectedNode.campStock && (
              <div className="mt-2.5 space-y-2 text-xs">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-600">
                    Population: <strong>{selectedNode.population?.toLocaleString()}</strong>
                  </span>
                  <span
                    className={`font-bold uppercase px-2 py-0.5 rounded-full ${
                      selectedNode.campStatus === 'critical'
                        ? 'bg-red-100 text-red-700'
                        : selectedNode.campStatus === 'watch'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {selectedNode.campStatus}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="bg-slate-50 px-2 py-1 rounded">
                    Water: <strong className="tabular-nums">{Math.round(selectedNode.campStock.water_kits)}</strong>
                  </div>
                  <div className="bg-slate-50 px-2 py-1 rounded">
                    Insulin: <strong className="tabular-nums">{Math.round(selectedNode.campStock.insulin_cold)}</strong>
                  </div>
                  <div className="bg-slate-50 px-2 py-1 rounded">
                    Rations: <strong className="tabular-nums">{Math.round(selectedNode.campStock.dry_rations)}</strong>
                  </div>
                  <div className="bg-slate-50 px-2 py-1 rounded">
                    Tarps: <strong className="tabular-nums">{Math.round(selectedNode.campStock.tarpaulins)}</strong>
                  </div>
                </div>
                <button
                  onClick={() => {
                    onSelectCampForOrder(selectedNode.id);
                    setSelection(null);
                  }}
                  className="w-full py-1.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs cursor-pointer"
                >
                  Dispatch Relief to {selectedNode.shortName}
                </button>
              </div>
            )}
          </div>
        )}

        {selectedVehicle && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-4 left-4 z-[500] w-80 bg-white/95 backdrop-blur-xs rounded-xl border border-slate-200 shadow-lg p-3.5 text-xs"
          >
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-display font-bold text-sm text-slate-900">
                  {selectedVehicle.callsign}
                </h4>
                <p className="text-slate-500">
                  Driver: {selectedVehicle.driverName} · Fuel {selectedVehicle.fuelPct}%
                </p>
              </div>
              <button
                onClick={() => setSelection(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-2 bg-slate-50 rounded-lg p-2 border border-slate-100 space-y-1">
              <div>
                Status:{' '}
                <strong className="uppercase">{selectedVehicle.status.replace('_', ' ')}</strong>
              </div>
              {selectedVehicle.cargo && (
                <div>
                  Cargo: <strong>{selectedVehicle.cargo.quantity} units</strong> (
                  {selectedVehicle.cargo.supply})
                </div>
              )}
              <div>
                Route:{' '}
                <span className="text-slate-700">{selectedVehicle.routeNodeIds.join(' → ')}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Map Legend Bar */}
      <div className="px-4 py-2 bg-white border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-teal-700 inline-block" /> Regional Hub
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block" /> Cold-Chain 2–8°C
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block" /> Camp Stable
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" /> Camp Watch
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-600 inline-block" /> Camp Critical
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-indigo-600 inline-block" /> Active Convoy
          </span>
        </div>
        <span className="text-slate-400 hidden md:inline">
          Western Ghats / Kabini Theater · Safe-path Dijkstra routing active
        </span>
      </div>
    </div>
  );
};
