import { describe, expect, it } from 'vitest';
import { createScenarioState } from '../data/initialScenario';
import { findSafeRoute } from './routing';
import { authorizeAirlift, dispatchReliefOrder, tickSimulation, toggleRoadBlock } from './swarmEngine';

describe('ResQMesh Routing & Multi-Agent Swarm Engine', () => {
  it('computes a safe route avoiding manually blocked bridges', () => {
    const state = createScenarioState('monsoon_baseline');
    // Block Central River Bridge (E-08) and Old Iron Bridge (E-13)
    const blockedEdges = state.edges.map((e) =>
      e.id === 'E-08' || e.id === 'E-13' ? { ...e, manualBlocked: true, hazardScore: 100 } : e
    );

    const route = findSafeRoute('HUB-NORTH', 'CAMP-4', state.nodes, blockedEdges);
    expect(route.reachable).toBe(true);
    expect(route.edgeIds).not.toContain('E-08');
    expect(route.edgeIds).not.toContain('E-13');
    expect(route.nodeIds[0]).toBe('HUB-NORTH');
    expect(route.nodeIds[route.nodeIds.length - 1]).toBe('CAMP-4');
  });

  it('matches cold-chain insulin only to 2-8C hubs and reefer vans', () => {
    const state = createScenarioState('monsoon_baseline');
    const next = dispatchReliefOrder(state, {
      campId: 'CAMP-4',
      supply: 'insulin_cold',
      quantity: 30,
      priority: 'critical',
    });

    expect(next.orders.length).toBe(1);
    const order = next.orders[0];
    expect(order.status).toBe('dispatched');
    expect(order.assignedHubId).not.toBe('HUB-EAST'); // HUB-EAST lacks cold storage
    const assignedVehicle = next.vehicles.find((v) => v.id === order.assignedVehicleId);
    expect(assignedVehicle?.coldChainCapable).toBe(true);
  });

  it('automatically reroutes an active convoy when a road ahead washes out', () => {
    let state = createScenarioState('monsoon_baseline');
    state = dispatchReliefOrder(state, {
      campId: 'CAMP-4',
      supply: 'water_kits',
      quantity: 40,
      priority: 'high',
    });

    const order = state.orders[0];
    expect(order.status).toBe('dispatched');
    expect(order.routeEdgeIds.length).toBeGreaterThan(0);

    // Block the last edge of the convoy's planned route
    const targetEdgeToBlock = order.routeEdgeIds[order.routeEdgeIds.length - 1];
    const reroutedState = toggleRoadBlock(state, targetEdgeToBlock, 'Test flash flood washout');

    const updatedOrder = reroutedState.orders.find((o) => o.id === order.id)!;
    // Either rerouted onto a different path or escalated if that was the sole entry
    expect(['rerouting', 'escalated']).toContain(updatedOrder.status);
    if (updatedOrder.status === 'rerouting') {
      expect(updatedOrder.routeEdgeIds).not.toContain(targetEdgeToBlock);
      expect(updatedOrder.explainability?.rerouteCount).toBe(1);
    }
  });

  it('completes delivery across simulation ticks and replenishes camp stock', () => {
    let state = createScenarioState('monsoon_baseline');
    state = { ...state, rules: { ...state.rules, autoReplenishCamps: false }, speed: 5 };
    const initialWater = state.nodes.find((n) => n.id === 'CAMP-2')!.campStock!.water_kits;

    state = dispatchReliefOrder(state, {
      campId: 'CAMP-2',
      supply: 'water_kits',
      quantity: 50,
      priority: 'standard',
    });

    for (let i = 0; i < 45; i += 1) {
      state = tickSimulation(state, 1);
      if (state.orders[0].status === 'delivered') break;
    }

    expect(state.orders[0].status).toBe('delivered');
    const finalWater = state.nodes.find((n) => n.id === 'CAMP-2')!.campStock!.water_kits;
    expect(finalWater).toBeGreaterThan(initialWater);
  });

  it('launches emergency VTOL airlift when an isolated order is escalated', () => {
    let state = createScenarioState('monsoon_baseline');
    // Isolate CAMP-2 by blocking all connected corridors (E-07, E-11, E-12)
    state = toggleRoadBlock(state, 'E-07');
    state = toggleRoadBlock(state, 'E-11');
    state = toggleRoadBlock(state, 'E-12');

    state = dispatchReliefOrder(state, {
      campId: 'CAMP-2',
      supply: 'insulin_cold',
      quantity: 20,
      priority: 'critical',
    });
    expect(state.orders[0].status).toBe('escalated');

    const airliftOrderId = state.orders[0].id;
    state = authorizeAirlift(state, airliftOrderId);
    const afterAuth = state.orders.find((o) => o.id === airliftOrderId)!;
    expect(afterAuth.status).toBe('dispatched');
    expect(afterAuth.isAirlift).toBe(true);

    for (let i = 0; i < 30; i += 1) {
      state = tickSimulation(state, 1);
      if (state.orders.find((o) => o.id === airliftOrderId)?.status === 'delivered') break;
    }
    expect(state.orders.find((o) => o.id === airliftOrderId)?.status).toBe('delivered');
  });
});
