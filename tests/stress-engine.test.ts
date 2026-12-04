import { describe, it, expect } from "vitest";
import {
  computeLatencyPercentiles,
  runSyntheticStressBatch,
} from "../src/lib/stress-engine";
import type { GraphNode, GraphEdge } from "../src/lib/workflow-engine";

const SAMPLE_NODES: GraphNode[] = [
  {
    id: "n1",
    position: { x: 0, y: 0 },
    data: { label: "Webhook Trigger", nodeType: "trigger_webhook", category: "trigger" },
  },
  {
    id: "n2",
    position: { x: 200, y: 0 },
    data: { label: "Neural ICP Scorer", nodeType: "ai_scorer", category: "ai" },
  },
  {
    id: "n3",
    position: { x: 400, y: 0 },
    data: { label: "Slack Alert", nodeType: "action_slack", category: "action" },
  },
];

const SAMPLE_EDGES: GraphEdge[] = [
  { id: "e1", source: "n1", target: "n2" },
  { id: "e2", source: "n2", target: "n3" },
];

describe("Workflow Chaos & Load Stress Benchmark Engine", () => {
  it("computes accurate P50/P95/P99 latency percentiles and 5-bucket histogram", () => {
    const samples = Array.from({ length: 100 }, (_, i) => (i + 1) * 10); // 10..1000
    const stats = computeLatencyPercentiles(samples);

    expect(stats.count).toBe(100);
    expect(stats.minMs).toBe(10);
    expect(stats.maxMs).toBe(1000);
    expect(stats.p50Ms).toBe(500);
    expect(stats.p95Ms).toBe(950);
    expect(stats.p99Ms).toBe(990);
    expect(stats.histogram.length).toBe(5);
    const totalBucketed = stats.histogram.reduce((s, b) => s + b.count, 0);
    expect(totalBucketed).toBe(100);
  });

  it("achieves 100% SLA with 0% chaos fault injection and identifies bottleneck node", () => {
    const report = runSyntheticStressBatch(SAMPLE_NODES, SAMPLE_EDGES, {
      iterations: 20,
      chaosFaultRate: 0,
      seed: 12345,
    });

    expect(report.iterations).toBe(20);
    expect(report.succeeded).toBe(20);
    expect(report.failed).toBe(0);
    expect(report.slaPct).toBe(100);
    expect(report.percentiles.p95Ms).toBeGreaterThanOrEqual(report.percentiles.p50Ms);
    expect(report.bottleneckNode).not.toBeNull();
    expect(report.bottleneckNode!.sharePct).toBeGreaterThan(0);
  });

  it("captures synthetic faults cleanly under 20% chaos injection", () => {
    const report = runSyntheticStressBatch(SAMPLE_NODES, SAMPLE_EDGES, {
      iterations: 40,
      chaosFaultRate: 0.2,
      seed: 77777,
    });

    expect(report.iterations).toBe(40);
    expect(report.succeeded + report.failed).toBe(40);
    expect(report.failed).toBeGreaterThan(0);
    expect(report.slaPct).toBeLessThan(100);
    expect(report.sampleFailures.length).toBeGreaterThan(0);
  });

  it("produces deterministic results for identical seeds and handles empty samples", () => {
    const empty = computeLatencyPercentiles([]);
    expect(empty.count).toBe(0);
    expect(empty.p95Ms).toBe(0);

    const a = runSyntheticStressBatch(SAMPLE_NODES, SAMPLE_EDGES, {
      iterations: 15,
      chaosFaultRate: 0.1,
      seed: 99001,
    });
    const b = runSyntheticStressBatch(SAMPLE_NODES, SAMPLE_EDGES, {
      iterations: 15,
      chaosFaultRate: 0.1,
      seed: 99001,
    });
    expect(a.percentiles.p95Ms).toBe(b.percentiles.p95Ms);
    expect(a.failed).toBe(b.failed);
  });
});
