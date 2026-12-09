import {
  AgentId,
  AgentProfile,
  GeoNode,
  RoadEdge,
  ScenarioPresetId,
  SimulationState,
  SupplyMeta,
  SupplyType,
  Vehicle,
  WeatherCell,
  WeatherStation,
} from '../types/swarm';

export const SUPPLIES: Record<SupplyType, SupplyMeta> = {
  water_kits: {
    id: 'water_kits',
    label: 'Clean Water Kits',
    unit: 'cases',
    requiresColdChain: false,
    weightPerUnitKg: 12,
    criticalHoursThreshold: 8,
  },
  dry_rations: {
    id: 'dry_rations',
    label: 'Emergency Rations',
    unit: 'packs',
    requiresColdChain: false,
    weightPerUnitKg: 5,
    criticalHoursThreshold: 12,
  },
  insulin_cold: {
    id: 'insulin_cold',
    label: 'Cold-Chain Insulin',
    unit: 'vials',
    requiresColdChain: true,
    weightPerUnitKg: 0.4,
    criticalHoursThreshold: 6,
  },
  trauma_kits: {
    id: 'trauma_kits',
    label: 'Trauma Med Kits',
    unit: 'kits',
    requiresColdChain: false,
    weightPerUnitKg: 4,
    criticalHoursThreshold: 10,
  },
  tarpaulins: {
    id: 'tarpaulins',
    label: 'Shelter Tarpaulins',
    unit: 'rolls',
    requiresColdChain: false,
    weightPerUnitKg: 8,
    criticalHoursThreshold: 18,
  },
};

export const SUPPLY_LIST: SupplyMeta[] = Object.values(SUPPLIES);

export function formatSimTime(simTimeMinutes: number): string {
  const totalMins = Math.floor(simTimeMinutes) % (24 * 60);
  const hh = Math.floor(totalMins / 60)
    .toString()
    .padStart(2, '0');
  const mm = (totalMins % 60).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

function createInitialNodes(): GeoNode[] {
  return [
    // Suppliers
    {
      id: 'HUB-NORTH',
      name: 'Northridge Depot',
      shortName: 'Northridge',
      kind: 'supplier',
      x: 170,
      y: 105,
      elevationM: 480,
      region: 'Highland Corridor',
      coldStorage: true,
      reliability: 0.96,
      inventory: {
        water_kits: 620,
        dry_rations: 950,
        insulin_cold: 240,
        trauma_kits: 180,
        tarpaulins: 310,
      },
    },
    {
      id: 'HUB-WEST',
      name: 'Westport Central',
      shortName: 'Westport',
      kind: 'supplier',
      x: 115,
      y: 390,
      elevationM: 95,
      region: 'Western Basin',
      coldStorage: true,
      reliability: 0.92,
      inventory: {
        water_kits: 840,
        dry_rations: 1120,
        insulin_cold: 160,
        trauma_kits: 220,
        tarpaulins: 420,
      },
    },
    {
      id: 'HUB-EAST',
      name: 'Eastgate Logistics',
      shortName: 'Eastgate',
      kind: 'supplier',
      x: 845,
      y: 135,
      elevationM: 310,
      region: 'Eastern Foothills',
      coldStorage: false,
      reliability: 0.89,
      inventory: {
        water_kits: 540,
        dry_rations: 780,
        insulin_cold: 0,
        trauma_kits: 140,
        tarpaulins: 510,
      },
    },
    {
      id: 'HUB-SOUTH',
      name: 'Southbay MedPark',
      shortName: 'Southbay',
      kind: 'supplier',
      x: 785,
      y: 525,
      elevationM: 65,
      region: 'Coastal Sector',
      coldStorage: true,
      reliability: 0.95,
      inventory: {
        water_kits: 460,
        dry_rations: 640,
        insulin_cold: 320,
        trauma_kits: 290,
        tarpaulins: 210,
      },
    },

    // Staging Junctions
    {
      id: 'JCT-ALPHA',
      name: 'Highland Cross',
      shortName: 'Highland Jct',
      kind: 'junction',
      x: 415,
      y: 165,
      elevationM: 340,
      region: 'Upper Ridge',
    },
    {
      id: 'JCT-BRAVO',
      name: 'Riverbend Relay',
      shortName: 'Riverbend Jct',
      kind: 'junction',
      x: 510,
      y: 340,
      elevationM: 42,
      region: 'Central Floodplain',
    },

    // Relief Camps
    {
      id: 'CAMP-1',
      name: 'Kaveri Nagar Camp',
      shortName: 'Kaveri Camp',
      kind: 'camp',
      x: 295,
      y: 265,
      elevationM: 72,
      region: 'Mid-Valley',
      population: 2400,
      dailyBurnRate: {
        water_kits: 16,
        dry_rations: 24,
        insulin_cold: 6,
        trauma_kits: 4,
        tarpaulins: 5,
      },
      campStock: {
        water_kits: 150,
        dry_rations: 240,
        insulin_cold: 42,
        trauma_kits: 48,
        tarpaulins: 90,
      },
      campStatus: 'stable',
    },
    {
      id: 'CAMP-2',
      name: 'Misty Ridge Shelter',
      shortName: 'Misty Ridge',
      kind: 'camp',
      x: 625,
      y: 115,
      elevationM: 520,
      region: 'North Escarpment',
      population: 1350,
      dailyBurnRate: {
        water_kits: 10,
        dry_rations: 15,
        insulin_cold: 4,
        trauma_kits: 3,
        tarpaulins: 4,
      },
      campStock: {
        water_kits: 120,
        dry_rations: 190,
        insulin_cold: 30,
        trauma_kits: 34,
        tarpaulins: 64,
      },
      campStatus: 'stable',
    },
    {
      id: 'CAMP-3',
      name: 'Delta Basin Ward',
      shortName: 'Delta Basin',
      kind: 'camp',
      x: 340,
      y: 485,
      elevationM: 28,
      region: 'Lower Delta',
      population: 3100,
      dailyBurnRate: {
        water_kits: 22,
        dry_rations: 30,
        insulin_cold: 7,
        trauma_kits: 6,
        tarpaulins: 7,
      },
      campStock: {
        water_kits: 110, // ~5h left -> watch!
        dry_rations: 280,
        insulin_cold: 45,
        trauma_kits: 50,
        tarpaulins: 105,
      },
      campStatus: 'watch',
    },
    {
      id: 'CAMP-4',
      name: 'Old Bridge Sector',
      shortName: 'Old Bridge',
      kind: 'camp',
      x: 650,
      y: 265,
      elevationM: 54,
      region: 'East Bank',
      population: 1850,
      dailyBurnRate: {
        water_kits: 14,
        dry_rations: 20,
        insulin_cold: 5,
        trauma_kits: 4,
        tarpaulins: 4,
      },
      campStock: {
        water_kits: 130,
        dry_rations: 210,
        insulin_cold: 24, // <5h left -> critical!
        trauma_kits: 40,
        tarpaulins: 78,
      },
      campStatus: 'critical',
    },
    {
      id: 'CAMP-5',
      name: 'Lowland East Camp',
      shortName: 'Lowland East',
      kind: 'camp',
      x: 875,
      y: 345,
      elevationM: 34,
      region: 'Eastern Marsh',
      population: 2650,
      dailyBurnRate: {
        water_kits: 19,
        dry_rations: 26,
        insulin_cold: 6,
        trauma_kits: 5,
        tarpaulins: 6,
      },
      campStock: {
        water_kits: 175,
        dry_rations: 260,
        insulin_cold: 52,
        trauma_kits: 54,
        tarpaulins: 88,
      },
      campStatus: 'stable',
    },
    {
      id: 'CAMP-6',
      name: 'Estuary Point',
      shortName: 'Estuary Pt',
      kind: 'camp',
      x: 565,
      y: 525,
      elevationM: 19,
      region: 'Tidal Flats',
      population: 1500,
      dailyBurnRate: {
        water_kits: 12,
        dry_rations: 16,
        insulin_cold: 4,
        trauma_kits: 3,
        tarpaulins: 4,
      },
      campStock: {
        water_kits: 115,
        dry_rations: 180,
        insulin_cold: 36,
        trauma_kits: 38,
        tarpaulins: 68,
      },
      campStatus: 'stable',
    },
  ];
}

function createInitialEdges(): RoadEdge[] {
  return [
    {
      id: 'E-01',
      from: 'HUB-NORTH',
      to: 'JCT-ALPHA',
      label: 'NH-44 Highland Hwy',
      distanceKm: 18,
      terrain: 'highway',
      baseSpeedKmh: 62,
      floodRiskFactor: 0.25,
      hazardScore: 14,
      manualBlocked: false,
    },
    {
      id: 'E-02',
      from: 'HUB-NORTH',
      to: 'CAMP-1',
      label: 'North Foothill Spur',
      distanceKm: 16,
      terrain: 'mountain_pass',
      baseSpeedKmh: 45,
      floodRiskFactor: 0.55,
      hazardScore: 22,
      manualBlocked: false,
    },
    {
      id: 'E-03',
      from: 'HUB-NORTH',
      to: 'HUB-WEST',
      label: 'West Ridge Bypass',
      distanceKm: 28,
      terrain: 'highway',
      baseSpeedKmh: 58,
      floodRiskFactor: 0.3,
      hazardScore: 18,
      manualBlocked: false,
    },
    {
      id: 'E-04',
      from: 'HUB-WEST',
      to: 'CAMP-1',
      label: 'Westport Valley Rd',
      distanceKm: 17,
      terrain: 'lowland_road',
      baseSpeedKmh: 48,
      floodRiskFactor: 0.9,
      hazardScore: 34,
      manualBlocked: false,
    },
    {
      id: 'E-05',
      from: 'HUB-WEST',
      to: 'CAMP-3',
      label: 'Delta Coastal Causeway',
      distanceKm: 21,
      terrain: 'lowland_road',
      baseSpeedKmh: 44,
      floodRiskFactor: 1.05,
      hazardScore: 38,
      manualBlocked: false,
    },
    {
      id: 'E-06',
      from: 'JCT-ALPHA',
      to: 'CAMP-1',
      label: 'Kaveri Descent Rd',
      distanceKm: 13,
      terrain: 'mountain_pass',
      baseSpeedKmh: 42,
      floodRiskFactor: 0.5,
      hazardScore: 25,
      manualBlocked: false,
    },
    {
      id: 'E-07',
      from: 'JCT-ALPHA',
      to: 'CAMP-2',
      label: 'Ridge Crest Hwy',
      distanceKm: 19,
      terrain: 'highway',
      baseSpeedKmh: 60,
      floodRiskFactor: 0.2,
      hazardScore: 12,
      manualBlocked: false,
    },
    {
      id: 'E-08',
      from: 'JCT-ALPHA',
      to: 'JCT-BRAVO',
      label: 'Central River Bridge',
      distanceKm: 17,
      terrain: 'river_bridge',
      baseSpeedKmh: 52,
      floodRiskFactor: 1.25,
      hazardScore: 44,
      manualBlocked: false,
    },
    {
      id: 'E-09',
      from: 'CAMP-1',
      to: 'JCT-BRAVO',
      label: 'Kaveri–Riverbend Link',
      distanceKm: 19,
      terrain: 'lowland_road',
      baseSpeedKmh: 45,
      floodRiskFactor: 1.15,
      hazardScore: 42,
      manualBlocked: false,
    },
    {
      id: 'E-10',
      from: 'CAMP-1',
      to: 'CAMP-3',
      label: 'Basin Trunk Rd',
      distanceKm: 20,
      terrain: 'lowland_road',
      baseSpeedKmh: 46,
      floodRiskFactor: 0.95,
      hazardScore: 36,
      manualBlocked: false,
    },
    {
      id: 'E-11',
      from: 'CAMP-2',
      to: 'HUB-EAST',
      label: 'Foothill Express',
      distanceKm: 20,
      terrain: 'highway',
      baseSpeedKmh: 64,
      floodRiskFactor: 0.25,
      hazardScore: 15,
      manualBlocked: false,
    },
    {
      id: 'E-12',
      from: 'CAMP-2',
      to: 'CAMP-4',
      label: 'Upper Escarpment Rd',
      distanceKm: 15,
      terrain: 'mountain_pass',
      baseSpeedKmh: 44,
      floodRiskFactor: 0.5,
      hazardScore: 24,
      manualBlocked: false,
    },
    {
      id: 'E-13',
      from: 'JCT-BRAVO',
      to: 'CAMP-4',
      label: 'Old Iron Bridge',
      distanceKm: 14,
      terrain: 'river_bridge',
      baseSpeedKmh: 48,
      floodRiskFactor: 1.3,
      hazardScore: 48,
      manualBlocked: false,
    },
    {
      id: 'E-14',
      from: 'JCT-BRAVO',
      to: 'CAMP-3',
      label: 'South Levee Rd',
      distanceKm: 18,
      terrain: 'lowland_road',
      baseSpeedKmh: 44,
      floodRiskFactor: 1.1,
      hazardScore: 40,
      manualBlocked: false,
    },
    {
      id: 'E-15',
      from: 'JCT-BRAVO',
      to: 'CAMP-6',
      label: 'Estuary Causeway',
      distanceKm: 19,
      terrain: 'river_bridge',
      baseSpeedKmh: 46,
      floodRiskFactor: 1.2,
      hazardScore: 46,
      manualBlocked: false,
    },
    {
      id: 'E-16',
      from: 'CAMP-3',
      to: 'CAMP-6',
      label: 'Southern Tidal Rd',
      distanceKm: 21,
      terrain: 'lowland_road',
      baseSpeedKmh: 45,
      floodRiskFactor: 0.9,
      hazardScore: 34,
      manualBlocked: false,
    },
    {
      id: 'E-17',
      from: 'CAMP-4',
      to: 'HUB-EAST',
      label: 'Eastgate Arterial',
      distanceKm: 22,
      terrain: 'highway',
      baseSpeedKmh: 58,
      floodRiskFactor: 0.45,
      hazardScore: 20,
      manualBlocked: false,
    },
    {
      id: 'E-18',
      from: 'CAMP-4',
      to: 'CAMP-5',
      label: 'Eastern Marsh Link',
      distanceKm: 21,
      terrain: 'lowland_road',
      baseSpeedKmh: 44,
      floodRiskFactor: 1.0,
      hazardScore: 37,
      manualBlocked: false,
    },
    {
      id: 'E-19',
      from: 'HUB-EAST',
      to: 'CAMP-5',
      label: 'East Perimeter Hwy',
      distanceKm: 20,
      terrain: 'highway',
      baseSpeedKmh: 56,
      floodRiskFactor: 0.4,
      hazardScore: 19,
      manualBlocked: false,
    },
    {
      id: 'E-20',
      from: 'CAMP-5',
      to: 'HUB-SOUTH',
      label: 'Coastal Medway',
      distanceKm: 19,
      terrain: 'highway',
      baseSpeedKmh: 58,
      floodRiskFactor: 0.5,
      hazardScore: 22,
      manualBlocked: false,
    },
    {
      id: 'E-21',
      from: 'CAMP-6',
      to: 'HUB-SOUTH',
      label: 'Southbay Harbor Blvd',
      distanceKm: 20,
      terrain: 'highway',
      baseSpeedKmh: 58,
      floodRiskFactor: 0.55,
      hazardScore: 24,
      manualBlocked: false,
    },
    {
      id: 'E-22',
      from: 'CAMP-4',
      to: 'CAMP-6',
      label: 'Mid-Channel Crossing',
      distanceKm: 24,
      terrain: 'river_bridge',
      baseSpeedKmh: 46,
      floodRiskFactor: 1.25,
      hazardScore: 45,
      manualBlocked: false,
    },
  ];
}

function createInitialWeatherCells(preset: ScenarioPresetId): WeatherCell[] {
  if (preset === 'cyclone_surge') {
    return [
      {
        id: 'WX-1',
        name: 'Cyclone Outer Band',
        severity: 'storm',
        x: 470,
        y: 350,
        radius: 155,
        vx: 4,
        vy: -2,
        rainfallMmHr: 92,
        windKmh: 78,
        active: true,
      },
      {
        id: 'WX-2',
        name: 'Coastal Storm Surge',
        severity: 'flood_surge',
        x: 690,
        y: 440,
        radius: 135,
        vx: -3,
        vy: -2,
        rainfallMmHr: 108,
        windKmh: 84,
        active: true,
      },
    ];
  }

  if (preset === 'bridge_washout_crisis') {
    return [
      {
        id: 'WX-1',
        name: 'River Basin Cloudburst',
        severity: 'flood_surge',
        x: 495,
        y: 315,
        radius: 145,
        vx: 2.5,
        vy: 1,
        rainfallMmHr: 98,
        windKmh: 54,
        active: true,
      },
      {
        id: 'WX-2',
        name: 'West Valley Rain Cell',
        severity: 'rain',
        x: 240,
        y: 320,
        radius: 105,
        vx: 3,
        vy: -1.5,
        rainfallMmHr: 42,
        windKmh: 36,
        active: true,
      },
    ];
  }

  return [
    {
      id: 'WX-1',
      name: 'Central Monsoon Cell',
      severity: 'storm',
      x: 490,
      y: 325,
      radius: 125,
      vx: 3.2,
      vy: 1.2,
      rainfallMmHr: 68,
      windKmh: 48,
      active: true,
    },
    {
      id: 'WX-2',
      name: 'Lower Delta Squall',
      severity: 'rain',
      x: 345,
      y: 455,
      radius: 95,
      vx: 2.5,
      vy: -1.5,
      rainfallMmHr: 38,
      windKmh: 32,
      active: true,
    },
  ];
}

function createInitialStations(): WeatherStation[] {
  return [
    {
      id: 'WS-1',
      name: 'Highland Gauge',
      nodeId: 'JCT-ALPHA',
      x: 415,
      y: 165,
      rainfallMmHr: 28,
      riverLevelM: 4.1,
      floodStageM: 6.5,
      windKmh: 31,
      status: 'online',
    },
    {
      id: 'WS-2',
      name: 'Riverbend Weir',
      nodeId: 'JCT-BRAVO',
      x: 510,
      y: 340,
      rainfallMmHr: 64,
      riverLevelM: 7.4,
      floodStageM: 7.8,
      windKmh: 46,
      status: 'online',
    },
    {
      id: 'WS-3',
      name: 'Delta Tidal Sensor',
      nodeId: 'CAMP-3',
      x: 340,
      y: 485,
      rainfallMmHr: 41,
      riverLevelM: 5.8,
      floodStageM: 6.2,
      windKmh: 38,
      status: 'anomaly_filtered',
      lastRawReading: -42,
      anomalyNote: 'Rejected -42 mm/hr telemetry glitch; using interpolated cell reading.',
    },
    {
      id: 'WS-4',
      name: 'East Marsh Beacon',
      nodeId: 'CAMP-5',
      x: 875,
      y: 345,
      rainfallMmHr: 22,
      riverLevelM: 3.9,
      floodStageM: 6.0,
      windKmh: 26,
      status: 'online',
    },
  ];
}

function createInitialVehicles(nodes: GeoNode[]): Vehicle[] {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const makeVehicle = (
    id: string,
    callsign: string,
    kind: Vehicle['kind'],
    driverName: string,
    homeHubId: string
  ): Vehicle => {
    const hub = byId[homeHubId];
    return {
      id,
      callsign,
      kind,
      driverName,
      homeHubId,
      currentNodeId: homeHubId,
      status: 'idle',
      coldChainCapable: kind === 'reefer_van',
      offRoadCapable: kind === '4x4_utility' || kind === 'amphibious',
      amphibiousCapable: kind === 'amphibious',
      maxCapacityUnits:
        kind === 'heavy_truck' ? 240 : kind === 'reefer_van' ? 110 : kind === '4x4_utility' ? 120 : 90,
      fuelPct: 92,
      speedMultiplier: kind === '4x4_utility' ? 1.05 : kind === 'heavy_truck' ? 0.88 : kind === 'amphibious' ? 0.82 : 1.0,
      routeNodeIds: [],
      routeEdgeIds: [],
      routeSegmentIndex: 0,
      segmentProgress: 0,
      x: hub.x,
      y: hub.y,
      etaMinutes: 0,
    };
  };

  return [
    makeVehicle('VEH-01', 'RQM-4X4-01', '4x4_utility', 'Arjun Menon', 'HUB-NORTH'),
    makeVehicle('VEH-02', 'RQM-REF-02', 'reefer_van', 'Priya Nair', 'HUB-NORTH'),
    makeVehicle('VEH-03', 'RQM-HVY-03', 'heavy_truck', 'Karthik Rao', 'HUB-WEST'),
    makeVehicle('VEH-04', 'RQM-AMP-04', 'amphibious', 'Meera Das', 'HUB-WEST'),
    makeVehicle('VEH-05', 'RQM-4X4-05', '4x4_utility', 'Vikram Sen', 'HUB-EAST'),
    makeVehicle('VEH-06', 'RQM-HVY-06', 'heavy_truck', 'Neha Verma', 'HUB-EAST'),
    makeVehicle('VEH-07', 'RQM-REF-07', 'reefer_van', 'Rohan Pillai', 'HUB-SOUTH'),
    makeVehicle('VEH-08', 'RQM-4X4-08', '4x4_utility', 'Ananya Roy', 'HUB-SOUTH'),
    {
      ...makeVehicle('VEH-09', 'RQM-AIR-09', 'air_drone', 'Autonomous VTOL', 'HUB-NORTH'),
      coldChainCapable: true,
      offRoadCapable: true,
      amphibiousCapable: true,
      maxCapacityUnits: 50,
      speedMultiplier: 1.65,
    },
  ];
}

function createInitialAgents(): Record<AgentId, AgentProfile> {
  return {
    weather_watch: {
      id: 'weather_watch',
      name: 'WeatherWatch',
      role: 'Meteorology & Telemetry Agent',
      status: 'monitoring',
      lastAction: 'Tracking 2 active rain/storm cells across Central River Basin.',
      decisionsCount: 4,
    },
    supply_scout: {
      id: 'supply_scout',
      name: 'SupplyScout',
      role: 'Regional Inventory & Sourcing Agent',
      status: 'monitoring',
      lastAction: 'Indexed 4 regional hubs; cold-chain active at 3 facilities.',
      decisionsCount: 3,
    },
    path_finder: {
      id: 'path_finder',
      name: 'PathFinder',
      role: 'Dynamic Route Safety Agent',
      status: 'monitoring',
      lastAction: 'Evaluated 22 road corridors; flagging river bridge flood risks.',
      decisionsCount: 5,
    },
    fleet_lead: {
      id: 'fleet_lead',
      name: 'FleetLead',
      role: 'Autonomous Dispatch & Convoy Agent',
      status: 'monitoring',
      lastAction: '8 relief vehicles staged across 4 regional depots.',
      decisionsCount: 2,
    },
    ops_advisor: {
      id: 'ops_advisor',
      name: 'OpsAdvisor',
      role: 'Coordination & Escalation Synthesizer',
      status: 'monitoring',
      lastAction: 'Old Bridge Sector insulin reserve flagged below 6h threshold.',
      decisionsCount: 3,
    },
  };
}

export function createScenarioState(preset: ScenarioPresetId = 'monsoon_baseline'): SimulationState {
  const nodes = createInitialNodes();
  const edges = createInitialEdges();
  const weatherCells = createInitialWeatherCells(preset);
  const weatherStations = createInitialStations();

  // Apply scenario-specific tweaks
  if (preset === 'bridge_washout_crisis') {
    const oldBridge = edges.find((e) => e.id === 'E-13');
    if (oldBridge) {
      oldBridge.manualBlocked = true;
      oldBridge.hazardScore = 96;
      oldBridge.blockReason = 'Bridge deck submerged — washout reported';
    }
  } else if (preset === 'cold_chain_shortage') {
    const northHub = nodes.find((n) => n.id === 'HUB-NORTH');
    const westHub = nodes.find((n) => n.id === 'HUB-WEST');
    if (northHub?.inventory) northHub.inventory.insulin_cold = 25;
    if (westHub?.inventory) westHub.inventory.insulin_cold = 20;
    const camp4 = nodes.find((n) => n.id === 'CAMP-4');
    if (camp4?.campStock) {
      camp4.campStock.insulin_cold = 14;
      camp4.campStatus = 'critical';
    }
    const camp1 = nodes.find((n) => n.id === 'CAMP-1');
    if (camp1?.campStock) {
      camp1.campStock.insulin_cold = 18;
      camp1.campStatus = 'critical';
    }
  } else if (preset === 'cyclone_surge') {
    const causeway = edges.find((e) => e.id === 'E-15');
    if (causeway) {
      causeway.manualBlocked = true;
      causeway.hazardScore = 94;
      causeway.blockReason = 'Tidal surge overtopping estuary causeway';
    }
  }

  const vehicles = createInitialVehicles(nodes);
  const agents = createInitialAgents();

  const initialBriefing =
    preset === 'bridge_washout_crisis'
      ? 'Old Iron Bridge (E-13) is washed out. Swarm is routing relief around Riverbend via Highland & Upper Escarpment.'
      : preset === 'cold_chain_shortage'
      ? 'Regional insulin stocks tight at Northridge & Westport. Cold-chain reefer units prioritized from Southbay MedPark.'
      : preset === 'cyclone_surge'
      ? 'Coastal surge hitting lower estuary corridors. Amphibious units & northern bypasses active.'
      : 'Central monsoon cell increasing flood risk along river bridges. Old Bridge Sector insulin below 5h — ready for autonomous dispatch.';

  return {
    tick: 0,
    simTimeMinutes: 6 * 60, // 06:00
    running: true,
    speed: 1,
    rainMultiplier: preset === 'cyclone_surge' ? 1.5 : 1.0,
    scenarioId: preset,
    rules: {
      autoReplenishCamps: true,
      autoRerouteConvoys: true,
      autoSplitScarceStock: true,
      weatherDriftEnabled: true,
    },
    nodes,
    edges,
    weatherCells,
    weatherStations,
    vehicles,
    orders: [],
    agents,
    messages: [
      {
        id: 'MSG-INIT-1',
        tick: 0,
        timeLabel: '06:00',
        fromAgent: 'weather_watch',
        toAgent: 'broadcast',
        topic: 'hazard',
        summary: 'Monsoon telemetry synced; 1 faulty rain gauge filtered at Delta Tidal Sensor.',
        detail:
          'Rejected -42 mm/hr spike at WS-3. Central Riverbend weir at 7.4m (flood stage 7.8m).',
        severity: 'warning',
      },
      {
        id: 'MSG-INIT-2',
        tick: 0,
        timeLabel: '06:00',
        fromAgent: 'ops_advisor',
        toAgent: 'fleet_lead',
        topic: 'briefing',
        summary: initialBriefing,
        detail:
          'Autonomous replenishment is active. Click any road to simulate washouts or dispatch a custom relief order.',
        severity: 'info',
      },
    ],
    ledger: [
      {
        id: 'LED-INIT-1',
        tick: 0,
        timeLabel: '06:00',
        agent: 'weather_watch',
        eventType: 'SENSOR_ANOMALY_REJECTED',
        actor: 'WeatherWatch',
        summary: 'Filtered corrupted reading (-42 mm/hr) from WS-3 Delta Tidal Sensor',
        rationale:
          'Negative precipitation violates physical bounds; fell back to radar cell interpolation.',
        impactMetric: 'Prevented false route lock',
      },
    ],
    nextOrderSeq: 101,
    latestBriefing: initialBriefing,
  };
}
