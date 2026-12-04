import { describe, it, expect } from "vitest";
import {
  generateForecast,
  computeCohortMatrix,
  computeFunnel,
} from "@/lib/forecasting";

describe("Predictive Analytics Forecasting Engine", () => {
  it("produces high R² fit and valid 95% confidence bounds for upward linear series", () => {
    const historical = Array.from({ length: 30 }, (_, i) => ({
      date: new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10),
      label: `Day ${i + 1}`,
      value: 1000 + i * 50,
    }));

    const result = generateForecast(historical, 14);
    expect(result.points).toHaveLength(44);
    expect(result.rSquared).toBeGreaterThan(0.99);
    expect(result.slope).toBeCloseTo(50, 1);
    expect(result.projectedGrowthPct).toBeGreaterThan(0);
    expect(result.horizonTotal).toBeGreaterThan(30000);

    for (const pt of result.points) {
      expect(pt.lower).toBeLessThanOrEqual(pt.predicted);
      expect(pt.upper).toBeGreaterThanOrEqual(pt.predicted);
    }
  });

  it("handles edge cases with fewer than 2 data points cleanly", () => {
    const single = generateForecast(
      [{ date: "2026-11-01", label: "Nov 1", value: 500 }],
      10
    );
    expect(single.points).toHaveLength(1);
    expect(single.slope).toBe(0);
    expect(single.rSquared).toBe(1);
  });

  it("computes cohort retention matrix and lead funnel conversion correctly", () => {
    const cohorts = computeCohortMatrix();
    expect(cohorts.length).toBeGreaterThanOrEqual(4);
    expect(cohorts[0].weeks[0]).toBe(100);

    const funnel = computeFunnel([
      { stage: "NEW", value: 10000 },
      { stage: "QUALIFIED", value: 20000 },
      { stage: "PROPOSAL", value: 30000 },
      { stage: "WON", value: 40000 },
    ]);
    expect(funnel).toHaveLength(4);
    expect(funnel[0].conversionPct).toBe(100);
    expect(funnel[3].conversionPct).toBe(25);
    expect(funnel[3].value).toBe(40000);
  });
});
