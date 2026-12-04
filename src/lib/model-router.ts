import { MODEL_PRICING, calculateTokenCost } from "./finops-engine";

export type RoutingStrategy = "WEIGHTED" | "LATENCY_FIRST" | "COST_FIRST" | "FAILOVER";

export interface RouteTarget {
  model: string;
  weightPct: number;
  maxLatencyMs: number;
  circuitOpen: boolean;
}

export const MODEL_LATENCY_MS: Record<string, number> = {
  "zifon-ops-fast": 115,
  "llama-3.3-70b": 185,
  "zifon-ultra-4": 225,
  "gpt-4.1": 280,
  "claude-3.7-sonnet": 310,
};

export interface RouteSelectionResult {
  selectedModel: string;
  failoverTriggered: boolean;
  reason: string;
}

export function selectModelTarget(
  targets: RouteTarget[],
  strategy: RoutingStrategy | string,
  fallbackModel: string,
  requestSeed = 42
): RouteSelectionResult {
  const healthy = targets.filter((t) => !t.circuitOpen);

  if (healthy.length === 0) {
    return {
      selectedModel: fallbackModel,
      failoverTriggered: true,
      reason: `All primary circuits open — automatic failover routed to ${fallbackModel}`,
    };
  }

  if (strategy === "LATENCY_FIRST") {
    const sorted = [...healthy].sort(
      (a, b) => (MODEL_LATENCY_MS[a.model] ?? 260) - (MODEL_LATENCY_MS[b.model] ?? 260)
    );
    return {
      selectedModel: sorted[0].model,
      failoverTriggered: healthy.length < targets.length,
      reason: `Latency-first selected fastest healthy model (${MODEL_LATENCY_MS[sorted[0].model] ?? 260}ms nominal)`,
    };
  }

  if (strategy === "COST_FIRST") {
    const costScore = (model: string) => {
      const p = MODEL_PRICING[model];
      return p ? p.inputPer1M + p.outputPer1M : 10;
    };
    const sorted = [...healthy].sort((a, b) => costScore(a.model) - costScore(b.model));
    return {
      selectedModel: sorted[0].model,
      failoverTriggered: healthy.length < targets.length,
      reason: `Cost-first selected lowest blended $/1M healthy model (${sorted[0].model})`,
    };
  }

  if (strategy === "FAILOVER") {
    const trippedCount = targets.length - healthy.length;
    return {
      selectedModel: healthy[0].model,
      failoverTriggered: trippedCount > 0,
      reason:
        trippedCount > 0
          ? `Primary target tripped — failed over to priority #${trippedCount + 1} (${healthy[0].model})`
          : `Primary priority target healthy (${healthy[0].model})`,
    };
  }

  // Default: WEIGHTED
  const totalWeight = healthy.reduce((s, t) => s + Math.max(1, t.weightPct), 0);
  const bucket = Math.abs(Math.round(requestSeed)) % Math.max(1, totalWeight);
  let cursor = 0;
  for (const t of healthy) {
    cursor += Math.max(1, t.weightPct);
    if (bucket < cursor) {
      return {
        selectedModel: t.model,
        failoverTriggered: healthy.length < targets.length,
        reason: `Weighted split selected ${t.model} (${t.weightPct}% target weight, bucket ${bucket}/${totalWeight})`,
      };
    }
  }

  return {
    selectedModel: healthy[0].model,
    failoverTriggered: healthy.length < targets.length,
    reason: `Weighted fallback selected ${healthy[0].model}`,
  };
}

export interface GatewaySimulationResult {
  selectedModel: string;
  failoverTriggered: boolean;
  circuitStatus: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  routeReason: string;
  responsePreview: string;
}

export function simulateGatewayRequest(
  route: {
    name: string;
    strategy: string;
    targets: RouteTarget[];
    fallbackModel: string;
  },
  prompt: string,
  options: { simulatePrimaryOutage?: boolean; seed?: number } = {}
): GatewaySimulationResult {
  const effectiveTargets: RouteTarget[] = route.targets.map((t, idx) => ({
    ...t,
    circuitOpen: options.simulatePrimaryOutage
      ? idx === 0 || route.targets.length === 1
        ? true
        : t.circuitOpen
      : t.circuitOpen,
  }));

  const selection = selectModelTarget(
    effectiveTargets,
    route.strategy,
    route.fallbackModel,
    options.seed ?? prompt.length * 13 + 7
  );

  const baseLatency = MODEL_LATENCY_MS[selection.selectedModel] ?? 220;
  const failoverOverhead = selection.failoverTriggered ? 42 : 0;
  const latencyMs = baseLatency + failoverOverhead + ((prompt.length * 7) % 35);

  const inputTokens = Math.max(120, Math.round(prompt.length * 2.4) + 320);
  const outputTokens = Math.max(85, Math.round(inputTokens * 0.45));
  const cost = calculateTokenCost(selection.selectedModel, inputTokens, outputTokens, Math.round(inputTokens * 0.3));

  const circuitStatus = selection.failoverTriggered
    ? "FAILOVER_ENGAGED"
    : "PRIMARY_HEALTHY";

  const responsePreview = `[Gateway: ${route.name} -> ${selection.selectedModel}] Completed in ${latencyMs}ms (${circuitStatus}). Synthesized grounded operational response for: "${prompt.slice(0, 96)}${prompt.length > 96 ? "..." : ""}"`;

  return {
    selectedModel: selection.selectedModel,
    failoverTriggered: selection.failoverTriggered,
    circuitStatus,
    latencyMs,
    inputTokens,
    outputTokens,
    estimatedCostUsd: cost.costUsd,
    routeReason: selection.reason,
    responsePreview,
  };
}
