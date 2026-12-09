import { GeoNode, RoadEdge, Vehicle, WeatherCell } from '../types/swarm';

export interface RouteResult {
  reachable: boolean;
  nodeIds: string[];
  edgeIds: string[];
  totalDistanceKm: number;
  etaMinutes: number;
  avgHazard: number;
  maxHazard: number;
  shortestUnfilteredKm?: number;
  shortestBlockedEdgeLabel?: string;
}

/**
 * Computes live hazard score (0..100) for a road edge based on intersecting weather cells,
 * edge flood vulnerability, and global rain multiplier.
 */
export function computeEdgeHazard(
  edge: RoadEdge,
  nodeMap: Record<string, GeoNode>,
  weatherCells: WeatherCell[],
  rainMultiplier: number
): number {
  if (edge.manualBlocked) {
    return 100;
  }

  const fromNode = nodeMap[edge.from];
  const toNode = nodeMap[edge.to];
  if (!fromNode || !toNode) return edge.hazardScore;

  // Sample 3 points along the segment (start, mid, end) against active weather cells
  const samples = [
    { x: fromNode.x, y: fromNode.y },
    { x: (fromNode.x + toNode.x) / 2, y: (fromNode.y + toNode.y) / 2 },
    { x: toNode.x, y: toNode.y },
  ];

  let weatherImpact = 0;
  for (const cell of weatherCells) {
    if (!cell.active) continue;
    let maxProximity = 0;
    for (const pt of samples) {
      const dist = Math.hypot(pt.x - cell.x, pt.y - cell.y);
      if (dist < cell.radius * 1.15) {
        const intensity = Math.max(0, 1 - dist / (cell.radius * 1.15));
        if (intensity > maxProximity) maxProximity = intensity;
      }
    }
    if (maxProximity > 0) {
      const severityBase =
        cell.severity === 'flood_surge' ? 62 : cell.severity === 'storm' ? 46 : 26;
      weatherImpact += maxProximity * severityBase;
    }
  }

  const terrainBaseline =
    edge.terrain === 'river_bridge'
      ? 18
      : edge.terrain === 'lowland_road'
      ? 14
      : edge.terrain === 'mountain_pass'
      ? 11
      : 6;

  const computed = terrainBaseline + weatherImpact * edge.floodRiskFactor * rainMultiplier;
  return Math.max(4, Math.min(98, Math.round(computed)));
}

/**
 * Determines whether a vehicle can safely traverse an edge given its hazard and terrain.
 */
export function isEdgePassableForVehicle(
  edge: RoadEdge,
  vehicle?: Pick<Vehicle, 'offRoadCapable' | 'amphibiousCapable'>
): boolean {
  if (edge.manualBlocked) {
    // Manual washout / bridge collapse blocks all road vehicles; amphibious craft can only bypass shallow lowland floods, not collapsed bridges
    if (vehicle?.amphibiousCapable && edge.terrain === 'lowland_road') {
      return true;
    }
    return false;
  }

  // Hazard threshold depends on vehicle capability
  const maxAllowed = vehicle?.amphibiousCapable
    ? 92
    : vehicle?.offRoadCapable
    ? 82
    : 72;

  return edge.hazardScore < maxAllowed;
}

/**
 * Dijkstra shortest-safe-path finder.
 * Minimizes hazard-weighted travel time so convoys actively avoid flooded corridors when safe bypasses exist.
 */
export function findSafeRoute(
  startNodeId: string,
  targetNodeId: string,
  nodes: GeoNode[],
  edges: RoadEdge[],
  vehicle?: Pick<Vehicle, 'offRoadCapable' | 'amphibiousCapable' | 'speedMultiplier'>
): RouteResult {
  if (startNodeId === targetNodeId) {
    return {
      reachable: true,
      nodeIds: [startNodeId],
      edgeIds: [],
      totalDistanceKm: 0,
      etaMinutes: 0,
      avgHazard: 0,
      maxHazard: 0,
    };
  }

  const adj: Record<string, Array<{ neighbor: string; edge: RoadEdge }>> = {};
  for (const n of nodes) adj[n.id] = [];
  for (const e of edges) {
    adj[e.from]?.push({ neighbor: e.to, edge: e });
    adj[e.to]?.push({ neighbor: e.from, edge: e });
  }

  const runDijkstra = (ignoreSafety: boolean) => {
    const dist: Record<string, number> = {};
    const prevNode: Record<string, string | null> = {};
    const prevEdge: Record<string, RoadEdge | null> = {};
    const visited = new Set<string>();

    for (const n of nodes) {
      dist[n.id] = Infinity;
      prevNode[n.id] = null;
      prevEdge[n.id] = null;
    }
    dist[startNodeId] = 0;

    while (visited.size < nodes.length) {
      let u: string | null = null;
      let best = Infinity;
      for (const n of nodes) {
        if (!visited.has(n.id) && dist[n.id] < best) {
          best = dist[n.id];
          u = n.id;
        }
      }
      if (u === null || best === Infinity) break;
      if (u === targetNodeId) break;
      visited.add(u);

      for (const { neighbor, edge } of adj[u] || []) {
        if (visited.has(neighbor)) continue;
        if (!ignoreSafety && !isEdgePassableForVehicle(edge, vehicle)) continue;

        const speedMult = vehicle?.speedMultiplier ?? 1;
        // Hazard slows vehicles and adds a risk-aversion penalty to prefer safer highways
        const hazardSlowdown = 1 + (edge.hazardScore / 100) * (vehicle?.offRoadCapable ? 0.35 : 0.7);
        const effectiveSpeed = Math.max(15, edge.baseSpeedKmh * speedMult / hazardSlowdown);
        const travelMinutes = (edge.distanceKm / effectiveSpeed) * 60;
        const safetyPenalty = ignoreSafety ? 0 : (edge.hazardScore / 100) * 14;
        const weight = ignoreSafety ? edge.distanceKm : travelMinutes + safetyPenalty;

        const alt = dist[u] + weight;
        if (alt < dist[neighbor]) {
          dist[neighbor] = alt;
          prevNode[neighbor] = u;
          prevEdge[neighbor] = edge;
        }
      }
    }

    if (dist[targetNodeId] === Infinity) {
      return null;
    }

    const nodeIds: string[] = [];
    const edgeIds: string[] = [];
    const chosenEdges: RoadEdge[] = [];
    let cur: string | null = targetNodeId;
    while (cur) {
      nodeIds.unshift(cur);
      const pe = prevEdge[cur];
      if (pe) {
        edgeIds.unshift(pe.id);
        chosenEdges.unshift(pe);
      }
      cur = prevNode[cur];
    }

    const totalDistanceKm = chosenEdges.reduce((acc, e) => acc + e.distanceKm, 0);
    const speedMult = vehicle?.speedMultiplier ?? 1;
    const etaMinutes = Math.round(
      chosenEdges.reduce((acc, e) => {
        const slowdown = 1 + (e.hazardScore / 100) * (vehicle?.offRoadCapable ? 0.35 : 0.65);
        const effSpeed = Math.max(15, (e.baseSpeedKmh * speedMult) / slowdown);
        return acc + (e.distanceKm / effSpeed) * 60;
      }, 0)
    );
    const avgHazard =
      chosenEdges.length > 0
        ? Math.round(chosenEdges.reduce((acc, e) => acc + e.hazardScore, 0) / chosenEdges.length)
        : 0;
    const maxHazard =
      chosenEdges.length > 0 ? Math.max(...chosenEdges.map((e) => e.hazardScore)) : 0;

    return { nodeIds, edgeIds, chosenEdges, totalDistanceKm, etaMinutes, avgHazard, maxHazard };
  };

  const safe = runDijkstra(false);
  if (!safe) {
    return {
      reachable: false,
      nodeIds: [],
      edgeIds: [],
      totalDistanceKm: 0,
      etaMinutes: 0,
      avgHazard: 100,
      maxHazard: 100,
    };
  }

  // Compare against raw shortest physical distance path to explain detours
  const rawShortest = runDijkstra(true);
  let shortestUnfilteredKm: number | undefined;
  let shortestBlockedEdgeLabel: string | undefined;

  if (rawShortest && rawShortest.totalDistanceKm < safe.totalDistanceKm) {
    const hazardousEdge = rawShortest.chosenEdges.find(
      (e) => !isEdgePassableForVehicle(e, vehicle) || e.hazardScore >= 55
    );
    if (hazardousEdge) {
      shortestUnfilteredKm = rawShortest.totalDistanceKm;
      shortestBlockedEdgeLabel = `${hazardousEdge.label} (${
        hazardousEdge.manualBlocked ? 'Blocked' : `Hazard ${hazardousEdge.hazardScore}%`
      })`;
    }
  }

  return {
    reachable: true,
    nodeIds: safe.nodeIds,
    edgeIds: safe.edgeIds,
    totalDistanceKm: safe.totalDistanceKm,
    etaMinutes: Math.max(4, safe.etaMinutes),
    avgHazard: safe.avgHazard,
    maxHazard: safe.maxHazard,
    shortestUnfilteredKm,
    shortestBlockedEdgeLabel,
  };
}
