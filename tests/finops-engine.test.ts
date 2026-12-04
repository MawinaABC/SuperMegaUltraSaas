import { describe, it, expect } from "vitest";
import {
  calculateTokenCost,
  buildFinOpsSummary,
  estimateTierSavings,
  type TokenUsageInput,
} from "../src/lib/finops-engine";

describe("AI FinOps & Token Cost Engine", () => {
  it("computes exact token cost and semantic cache savings", () => {
    // zifon-ultra-4: input $2.50/1M, output $10.00/1M, cached $0.40/1M
    const res = calculateTokenCost("zifon-ultra-4", 1_000_000, 500_000, 500_000);
    // fresh input: 0.5M * 2.50 = 1.25; cached: 0.5M * 0.40 = 0.20; output: 0.5M * 10 = 5.00 -> total 6.45
    // uncached: 1M * 2.50 + 0.5M * 10 = 7.50 -> savings 1.05
    expect(res.costUsd).toBe(6.45);
    expect(res.uncachedCostUsd).toBe(7.5);
    expect(res.cacheSavingsUsd).toBe(1.05);
  });

  it("aggregates spend, triggers budget alert threshold, and ranks models", () => {
    const records: TokenUsageInput[] = [
      {
        sourceType: "AGENT",
        sourceName: "RevOps Qualifier",
        model: "claude-3.7-sonnet",
        inputTokens: 4_000_000,
        outputTokens: 1_000_000,
        cachedTokens: 1_000_000,
        costUsd: 24.3,
        latencyMs: 320,
        createdAt: "2026-12-01T10:00:00Z",
      },
      {
        sourceType: "WORKFLOW",
        sourceName: "Webhook Normalizer",
        model: "zifon-ops-fast",
        inputTokens: 2_000_000,
        outputTokens: 500_000,
        cachedTokens: 800_000,
        costUsd: 1.08,
        latencyMs: 140,
        createdAt: "2026-12-02T10:00:00Z",
      },
    ];

    const summary = buildFinOpsSummary(records, {
      monthlyLimitUsd: 30,
      alertThresholdPct: 80,
      semanticCacheEnabled: true,
      activeModelTier: "BALANCED",
    });

    expect(summary.totalSpendUsd).toBe(25.38);
    expect(summary.budgetUtilizationPct).toBeCloseTo(84.6, 1);
    expect(summary.alertTriggered).toBe(true);
    expect(summary.byModel[0].model).toBe("claude-3.7-sonnet");
    expect(summary.dailySeries.length).toBe(2);
    expect(summary.recommendations.length).toBeGreaterThan(0);
  });

  it("estimates significant savings for ECO_TURBO over MAX_QUALITY", () => {
    const records: TokenUsageInput[] = [
      {
        sourceType: "WORKFLOW",
        sourceName: "Lead Scoring",
        model: "zifon-ultra-4",
        inputTokens: 5_000_000,
        outputTokens: 2_000_000,
        cachedTokens: 500_000,
        costUsd: 31.45,
        latencyMs: 280,
        createdAt: "2026-12-03T12:00:00Z",
      },
      {
        sourceType: "PROMPT",
        sourceName: "Triage Classifier",
        model: "gpt-4.1",
        inputTokens: 4_000_000,
        outputTokens: 1_000_000,
        cachedTokens: 0,
        costUsd: 16.0,
        latencyMs: 210,
        createdAt: "2026-12-04T12:00:00Z",
      },
    ];

    const eco = estimateTierSavings(records, "ECO_TURBO", true);
    const maxQ = estimateTierSavings(records, "MAX_QUALITY", false);

    expect(eco.projectedMonthlySpendUsd).toBeLessThan(maxQ.projectedMonthlySpendUsd);
    expect(eco.deltaUsd).toBeGreaterThan(20);
    expect(eco.savingsPct).toBeGreaterThan(40);
  });

  it("handles unknown models and capped cached tokens gracefully", () => {
    const res = calculateTokenCost("custom-model-v1", 500_000, 100_000, 999_999);
    // cached tokens clamped to inputTokens (500k), falls back to default pricing
    expect(res.costUsd).toBeGreaterThan(0);
    expect(res.cacheSavingsUsd).toBeGreaterThan(0);
  });
});
