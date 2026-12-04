import { describe, it, expect } from "vitest";
import {
  selectModelTarget,
  simulateGatewayRequest,
  type RouteTarget,
} from "../src/lib/model-router";

const TARGETS: RouteTarget[] = [
  { model: "zifon-ultra-4", weightPct: 60, maxLatencyMs: 650, circuitOpen: false },
  { model: "claude-3.7-sonnet", weightPct: 25, maxLatencyMs: 800, circuitOpen: false },
  { model: "zifon-ops-fast", weightPct: 15, maxLatencyMs: 250, circuitOpen: false },
];

describe("AI Model Router & Fallback Circuit-Breaker Engine", () => {
  it("routes deterministically across weighted buckets", () => {
    const first = selectModelTarget(TARGETS, "WEIGHTED", "gpt-4.1", 10);
    const second = selectModelTarget(TARGETS, "WEIGHTED", "gpt-4.1", 70);
    const third = selectModelTarget(TARGETS, "WEIGHTED", "gpt-4.1", 92);
    expect(first.selectedModel).toBe("zifon-ultra-4");
    expect(second.selectedModel).toBe("claude-3.7-sonnet");
    expect(third.selectedModel).toBe("zifon-ops-fast");
  });

  it("selects fastest healthy model in LATENCY_FIRST mode", () => {
    const res = selectModelTarget(TARGETS, "LATENCY_FIRST", "gpt-4.1");
    expect(res.selectedModel).toBe("zifon-ops-fast");
    expect(res.failoverTriggered).toBe(false);
  });

  it("selects cheapest healthy model in COST_FIRST mode", () => {
    const res = selectModelTarget(TARGETS, "COST_FIRST", "gpt-4.1");
    expect(res.selectedModel).toBe("zifon-ops-fast");
  });

  it("skips tripped circuit breakers and flags failover", () => {
    const withTripped = TARGETS.map((t, idx) =>
      idx === 0 ? { ...t, circuitOpen: true } : t
    );
    const res = selectModelTarget(withTripped, "FAILOVER", "gpt-4.1");
    expect(res.selectedModel).toBe("claude-3.7-sonnet");
    expect(res.failoverTriggered).toBe(true);
  });

  it("routes to fallbackModel when every primary circuit breaker is open", () => {
    const allOpen = TARGETS.map((t) => ({ ...t, circuitOpen: true }));
    const res = selectModelTarget(allOpen, "WEIGHTED", "gpt-4.1");
    expect(res.selectedModel).toBe("gpt-4.1");
    expect(res.failoverTriggered).toBe(true);
    expect(res.reason).toContain("All primary circuits open");
  });

  it("simulates primary outage failover end-to-end with realistic cost and latency", () => {
    const sim = simulateGatewayRequest(
      {
        name: "Prod Router",
        strategy: "FAILOVER",
        targets: TARGETS,
        fallbackModel: "gpt-4.1",
      },
      "Analyze enterprise pipeline velocity and top risks",
      { simulatePrimaryOutage: true, seed: 5 }
    );
    expect(sim.failoverTriggered).toBe(true);
    expect(sim.selectedModel).toBe("claude-3.7-sonnet");
    expect(sim.circuitStatus).toBe("FAILOVER_ENGAGED");
    expect(sim.latencyMs).toBeGreaterThan(200);
    expect(sim.estimatedCostUsd).toBeGreaterThan(0);
  });
});
