import {
  topologicalSortNodes,
  evaluateNode,
  type GraphNode,
  type GraphEdge,
} from "./workflow-engine";

export interface LatencyHistogramBucket {
  bucket: string;
  minMs: number;
  maxMs: number;
  count: number;
}

export interface LatencyPercentiles {
  count: number;
  minMs: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  maxMs: number;
  avgMs: number;
  throughputOpsPerSec: number;
  histogram: LatencyHistogramBucket[];
}

export interface StressBenchmarkReport {
  iterations: number;
  succeeded: number;
  failed: number;
  slaPct: number;
  totalTokens: number;
  percentiles: LatencyPercentiles;
  bottleneckNode: {
    nodeId: string;
    nodeLabel: string;
    avgDurationMs: number;
    sharePct: number;
  } | null;
  sampleFailures: Array<{
    iteration: number;
    failedNode: string;
    error: string;
  }>;
}

function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function percentileFromSorted(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)
  );
  return sorted[idx];
}

export function computeLatencyPercentiles(durationsMs: number[]): LatencyPercentiles {
  if (durationsMs.length === 0) {
    return {
      count: 0,
      minMs: 0,
      p50Ms: 0,
      p95Ms: 0,
      p99Ms: 0,
      maxMs: 0,
      avgMs: 0,
      throughputOpsPerSec: 0,
      histogram: [],
    };
  }

  const sorted = [...durationsMs].sort((a, b) => a - b);
  const count = sorted.length;
  const minMs = sorted[0];
  const maxMs = sorted[count - 1];
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const avgMs = Math.round(sum / count);
  const p50Ms = percentileFromSorted(sorted, 50);
  const p95Ms = percentileFromSorted(sorted, 95);
  const p99Ms = percentileFromSorted(sorted, 99);
  const throughputOpsPerSec =
    avgMs > 0 ? Number(((1000 / avgMs) * Math.min(8, Math.max(1, count / 5))).toFixed(1)) : 0;

  const bucketCount = 5;
  const span = Math.max(5, maxMs - minMs);
  const step = Math.max(1, Math.ceil(span / bucketCount));

  const histogram: LatencyHistogramBucket[] = [];
  for (let i = 0; i < bucketCount; i++) {
    const bMin = minMs + i * step;
    const bMax = i === bucketCount - 1 ? Math.max(maxMs, bMin + step) : bMin + step - 1;
    histogram.push({
      bucket: `${bMin}-${bMax}ms`,
      minMs: bMin,
      maxMs: bMax,
      count: 0,
    });
  }

  for (const val of sorted) {
    const idx = Math.min(bucketCount - 1, Math.floor((val - minMs) / step));
    histogram[Math.max(0, idx)].count += 1;
  }

  return {
    count,
    minMs,
    p50Ms,
    p95Ms,
    p99Ms,
    maxMs,
    avgMs,
    throughputOpsPerSec,
    histogram,
  };
}

export function runSyntheticStressBatch(
  nodes: GraphNode[],
  edges: GraphEdge[],
  options: { iterations: number; chaosFaultRate: number; seed?: number }
): StressBenchmarkReport {
  const iterations = Math.min(50, Math.max(5, Math.round(options.iterations || 25)));
  const chaosFaultRate = Math.min(0.3, Math.max(0, options.chaosFaultRate || 0));
  const rand = createPrng(options.seed ?? 42071);

  const orderedNodes = topologicalSortNodes(nodes, edges);
  const runDurations: number[] = [];
  const nodeDurationTotals = new Map<string, { label: string; totalMs: number; count: number }>();
  const sampleFailures: Array<{ iteration: number; failedNode: string; error: string }> = [];

  let succeeded = 0;
  let failed = 0;
  let totalTokens = 0;

  const faultMessages = [
    "Upstream HTTP 429 rate-limit exceeded (synthetic chaos fault)",
    "Downstream LLM inference timeout >1500ms (synthetic chaos fault)",
    "Transient TLS handshake reset on webhook target (synthetic chaos fault)",
  ];

  for (let i = 0; i < iterations; i++) {
    let iterDurationMs = 0;
    let iterFailed = false;
    let context: Record<string, unknown> = {
      iteration: i + 1,
      seats: 25 + Math.round(rand() * 200),
      event: "stress.synthetic",
    };

    const failThisRun = chaosFaultRate > 0 && rand() < chaosFaultRate;
    const failAtNodeIdx = failThisRun
      ? Math.min(orderedNodes.length - 1, Math.max(0, Math.floor(rand() * orderedNodes.length)))
      : -1;

    for (let idx = 0; idx < orderedNodes.length; idx++) {
      const node = orderedNodes[idx];
      const result = evaluateNode(node, context, idx);
      // Apply realistic +/-25% jitter plus occasional tail spike
      const tailMultiplier = rand() > 0.9 ? 1.55 : 0.75 + rand() * 0.5;
      const stepMs = Math.max(12, Math.round(result.durationMs * tailMultiplier));
      iterDurationMs += stepMs;
      totalTokens += result.tokensUsed;

      const prev = nodeDurationTotals.get(node.id) ?? {
        label: node.data.label,
        totalMs: 0,
        count: 0,
      };
      prev.totalMs += stepMs;
      prev.count += 1;
      nodeDurationTotals.set(node.id, prev);

      if (idx === failAtNodeIdx) {
        iterFailed = true;
        if (sampleFailures.length < 6) {
          sampleFailures.push({
            iteration: i + 1,
            failedNode: node.data.label,
            error: faultMessages[(i + idx) % faultMessages.length],
          });
        }
        break;
      }

      context = { ...context, ...result.output };
    }

    runDurations.push(iterDurationMs);
    if (iterFailed) failed += 1;
    else succeeded += 1;
  }

  const percentiles = computeLatencyPercentiles(runDurations);

  let bottleneckNode: StressBenchmarkReport["bottleneckNode"] = null;
  let totalAvgSum = 0;
  const nodeAvgs: Array<{ nodeId: string; nodeLabel: string; avgDurationMs: number }> = [];

  for (const [nodeId, stat] of nodeDurationTotals.entries()) {
    const avg = Math.round(stat.totalMs / Math.max(1, stat.count));
    totalAvgSum += avg;
    nodeAvgs.push({ nodeId, nodeLabel: stat.label, avgDurationMs: avg });
  }

  nodeAvgs.sort((a, b) => b.avgDurationMs - a.avgDurationMs);
  if (nodeAvgs.length > 0) {
    const top = nodeAvgs[0];
    bottleneckNode = {
      nodeId: top.nodeId,
      nodeLabel: top.nodeLabel,
      avgDurationMs: top.avgDurationMs,
      sharePct: totalAvgSum > 0 ? Number(((top.avgDurationMs / totalAvgSum) * 100).toFixed(1)) : 0,
    };
  }

  const slaPct = Number(((succeeded / Math.max(1, iterations)) * 100).toFixed(1));

  return {
    iterations,
    succeeded,
    failed,
    slaPct,
    totalTokens,
    percentiles,
    bottleneckNode,
    sampleFailures,
  };
}
