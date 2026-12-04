export type ModelTier = "MAX_QUALITY" | "BALANCED" | "ECO_TURBO";

export interface ModelPriceEntry {
  model: string;
  inputPer1M: number;
  outputPer1M: number;
  cachedInputPer1M: number;
  tier: ModelTier;
}

export const MODEL_PRICING: Record<string, ModelPriceEntry> = {
  "zifon-ultra-4": {
    model: "zifon-ultra-4",
    inputPer1M: 2.5,
    outputPer1M: 10.0,
    cachedInputPer1M: 0.4,
    tier: "MAX_QUALITY",
  },
  "claude-3.7-sonnet": {
    model: "claude-3.7-sonnet",
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    cachedInputPer1M: 0.3,
    tier: "MAX_QUALITY",
  },
  "gpt-4.1": {
    model: "gpt-4.1",
    inputPer1M: 2.0,
    outputPer1M: 8.0,
    cachedInputPer1M: 0.5,
    tier: "BALANCED",
  },
  "zifon-ops-fast": {
    model: "zifon-ops-fast",
    inputPer1M: 0.35,
    outputPer1M: 1.2,
    cachedInputPer1M: 0.08,
    tier: "ECO_TURBO",
  },
  "llama-3.3-70b": {
    model: "llama-3.3-70b",
    inputPer1M: 0.45,
    outputPer1M: 1.4,
    cachedInputPer1M: 0.1,
    tier: "ECO_TURBO",
  },
};

const DEFAULT_PRICING = MODEL_PRICING["gpt-4.1"];

export interface TokenCostBreakdown {
  costUsd: number;
  uncachedCostUsd: number;
  cacheSavingsUsd: number;
}

export function calculateTokenCost(
  model: string,
  inputTokens: number,
  outputTokens: number,
  cachedTokens = 0
): TokenCostBreakdown {
  const pricing = MODEL_PRICING[model] ?? DEFAULT_PRICING;
  const safeInput = Math.max(0, inputTokens);
  const safeOutput = Math.max(0, outputTokens);
  const safeCached = Math.min(safeInput, Math.max(0, cachedTokens));
  const freshInput = safeInput - safeCached;

  const costUsd =
    (freshInput / 1_000_000) * pricing.inputPer1M +
    (safeCached / 1_000_000) * pricing.cachedInputPer1M +
    (safeOutput / 1_000_000) * pricing.outputPer1M;

  const uncachedCostUsd =
    (safeInput / 1_000_000) * pricing.inputPer1M +
    (safeOutput / 1_000_000) * pricing.outputPer1M;

  const cacheSavingsUsd = Math.max(0, uncachedCostUsd - costUsd);

  return {
    costUsd: Number(costUsd.toFixed(4)),
    uncachedCostUsd: Number(uncachedCostUsd.toFixed(4)),
    cacheSavingsUsd: Number(cacheSavingsUsd.toFixed(4)),
  };
}

export interface TokenUsageInput {
  sourceType: string;
  sourceName: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
  costUsd: number;
  latencyMs: number;
  createdAt: Date | string;
}

export interface FinOpsBudgetInput {
  monthlyLimitUsd: number;
  alertThresholdPct: number;
  semanticCacheEnabled: boolean;
  activeModelTier: string;
}

export interface FinOpsRecommendation {
  id: string;
  title: string;
  impactUsdPerMonth: number;
  targetTier: "ECO_TURBO" | "BALANCED";
  description: string;
}

export interface FinOpsSummary {
  totalSpendUsd: number;
  totalCacheSavingsUsd: number;
  totalTokens: number;
  cacheHitRatePct: number;
  avgCostPer1kOpsUsd: number;
  projectedMonthlySpendUsd: number;
  budgetUtilizationPct: number;
  alertTriggered: boolean;
  dailySeries: Array<{
    date: string;
    spendUsd: number;
    cacheSavingsUsd: number;
    tokens: number;
  }>;
  byModel: Array<{
    model: string;
    spendUsd: number;
    tokens: number;
    sharePct: number;
  }>;
  bySource: Array<{
    sourceType: string;
    spendUsd: number;
    count: number;
  }>;
  recommendations: FinOpsRecommendation[];
}

export function estimateTierSavings(
  records: TokenUsageInput[],
  targetTier: ModelTier,
  semanticCacheEnabled: boolean
): { projectedMonthlySpendUsd: number; deltaUsd: number; savingsPct: number } {
  let currentTotal = 0;
  let simulatedTotal = 0;

  for (const r of records) {
    currentTotal += r.costUsd;

    let targetModel = r.model;
    if (targetTier === "ECO_TURBO") {
      if (r.sourceType === "WORKFLOW" || r.sourceType === "PROMPT" || r.model === "gpt-4.1") {
        targetModel = "zifon-ops-fast";
      } else if (r.model === "claude-3.7-sonnet") {
        targetModel = "gpt-4.1";
      }
    } else if (targetTier === "BALANCED") {
      if (r.model === "claude-3.7-sonnet" && r.sourceType !== "AGENT") {
        targetModel = "gpt-4.1";
      } else if (r.model === "zifon-ultra-4" && r.sourceType === "PROMPT") {
        targetModel = "zifon-ops-fast";
      }
    } else if (targetTier === "MAX_QUALITY") {
      if (r.model === "zifon-ops-fast" || r.model === "llama-3.3-70b") {
        targetModel = "zifon-ultra-4";
      }
    }

    const simulatedCached = semanticCacheEnabled
      ? Math.max(r.cachedTokens, Math.round(r.inputTokens * 0.42))
      : 0;

    const sim = calculateTokenCost(targetModel, r.inputTokens, r.outputTokens, simulatedCached);
    simulatedTotal += sim.costUsd;
  }

  const deltaUsd = Number((currentTotal - simulatedTotal).toFixed(2));
  const savingsPct =
    currentTotal > 0 ? Number(((deltaUsd / currentTotal) * 100).toFixed(1)) : 0;

  return {
    projectedMonthlySpendUsd: Number(simulatedTotal.toFixed(2)),
    deltaUsd,
    savingsPct,
  };
}

export function buildFinOpsSummary(
  records: TokenUsageInput[],
  budget: FinOpsBudgetInput
): FinOpsSummary {
  let totalSpendUsd = 0;
  let totalCacheSavingsUsd = 0;
  let totalInputTokens = 0;
  let totalCachedTokens = 0;
  let totalTokens = 0;

  const dailyMap = new Map<
    string,
    { spendUsd: number; cacheSavingsUsd: number; tokens: number }
  >();
  const modelMap = new Map<string, { spendUsd: number; tokens: number }>();
  const sourceMap = new Map<string, { spendUsd: number; count: number }>();

  for (const r of records) {
    const calc = calculateTokenCost(r.model, r.inputTokens, r.outputTokens, r.cachedTokens);
    const spend = r.costUsd > 0 ? r.costUsd : calc.costUsd;
    const rowTokens = r.inputTokens + r.outputTokens;

    totalSpendUsd += spend;
    totalCacheSavingsUsd += calc.cacheSavingsUsd;
    totalInputTokens += r.inputTokens;
    totalCachedTokens += r.cachedTokens;
    totalTokens += rowTokens;

    const dt = typeof r.createdAt === "string" ? new Date(r.createdAt) : r.createdAt;
    const dateKey = dt.toISOString().slice(0, 10);
    const dEntry = dailyMap.get(dateKey) ?? { spendUsd: 0, cacheSavingsUsd: 0, tokens: 0 };
    dEntry.spendUsd += spend;
    dEntry.cacheSavingsUsd += calc.cacheSavingsUsd;
    dEntry.tokens += rowTokens;
    dailyMap.set(dateKey, dEntry);

    const mEntry = modelMap.get(r.model) ?? { spendUsd: 0, tokens: 0 };
    mEntry.spendUsd += spend;
    mEntry.tokens += rowTokens;
    modelMap.set(r.model, mEntry);

    const sEntry = sourceMap.get(r.sourceType) ?? { spendUsd: 0, count: 0 };
    sEntry.spendUsd += spend;
    sEntry.count += 1;
    sourceMap.set(r.sourceType, sEntry);
  }

  const dailySeries = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => ({
      date: date.slice(5), // MM-DD
      spendUsd: Number(val.spendUsd.toFixed(2)),
      cacheSavingsUsd: Number(val.cacheSavingsUsd.toFixed(2)),
      tokens: val.tokens,
    }));

  const byModel = Array.from(modelMap.entries())
    .map(([model, val]) => ({
      model,
      spendUsd: Number(val.spendUsd.toFixed(2)),
      tokens: val.tokens,
      sharePct:
        totalSpendUsd > 0 ? Number(((val.spendUsd / totalSpendUsd) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.spendUsd - a.spendUsd);

  const bySource = Array.from(sourceMap.entries())
    .map(([sourceType, val]) => ({
      sourceType,
      spendUsd: Number(val.spendUsd.toFixed(2)),
      count: val.count,
    }))
    .sort((a, b) => b.spendUsd - a.spendUsd);

  const daysCovered = Math.max(1, dailySeries.length);
  const projectedMonthlySpendUsd = Number(((totalSpendUsd / daysCovered) * 30).toFixed(2));
  const budgetUtilizationPct =
    budget.monthlyLimitUsd > 0
      ? Number(((totalSpendUsd / budget.monthlyLimitUsd) * 100).toFixed(1))
      : 0;
  const alertTriggered = budgetUtilizationPct >= budget.alertThresholdPct;

  const cacheHitRatePct =
    totalInputTokens > 0
      ? Number(((totalCachedTokens / totalInputTokens) * 100).toFixed(1))
      : 0;
  const avgCostPer1kOpsUsd =
    records.length > 0 ? Number(((totalSpendUsd / records.length) * 10).toFixed(2)) : 0;

  const ecoSim = estimateTierSavings(records, "ECO_TURBO", true);
  const balancedSim = estimateTierSavings(records, "BALANCED", true);

  const recommendations: FinOpsRecommendation[] = [
    {
      id: "rec-eco-turbo",
      title: "Route high-volume Workflow & Prompt nodes to zifon-ops-fast",
      impactUsdPerMonth: Math.max(42, Math.round(ecoSim.deltaUsd)),
      targetTier: "ECO_TURBO",
      description:
        "Offloads classification, schema normalization, and routing nodes from frontier models to zifon-ops-fast with semantic caching enabled.",
    },
    {
      id: "rec-balanced-cache",
      title: "Enforce Balanced Model Tier + 42% Semantic Prompt Caching",
      impactUsdPerMonth: Math.max(24, Math.round(balancedSim.deltaUsd)),
      targetTier: "BALANCED",
      description:
        "Keeps frontier models for autonomous agents while deduplicating repeated RAG context prefixes across workflows and copilot.",
    },
  ];

  return {
    totalSpendUsd: Number(totalSpendUsd.toFixed(2)),
    totalCacheSavingsUsd: Number(totalCacheSavingsUsd.toFixed(2)),
    totalTokens,
    cacheHitRatePct,
    avgCostPer1kOpsUsd,
    projectedMonthlySpendUsd,
    budgetUtilizationPct,
    alertTriggered,
    dailySeries,
    byModel,
    bySource,
    recommendations,
  };
}
