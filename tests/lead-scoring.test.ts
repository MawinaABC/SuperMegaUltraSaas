import { describe, it, expect } from "vitest";
import { computeAiLeadScore } from "@/lib/lead-scoring";

describe("AI Lead ICP Scoring Engine", () => {
  it("scores C-level high-ACV enterprise leads >= 90 with executive reasoning", () => {
    const res = computeAiLeadScore({
      role: "CTO",
      value: 85000,
      source: "Enterprise Demo",
      stage: "PROPOSAL",
    });
    expect(res.score).toBeGreaterThanOrEqual(90);
    expect(res.score).toBeLessThanOrEqual(99);
    expect(res.reasoning).toContain("Tier-1 Executive ICP");
  });

  it("scores early-stage low-ACV leads conservatively while clamping within [40, 99]", () => {
    const res = computeAiLeadScore({
      role: "Analyst",
      value: 5000,
      source: "Newsletter",
      stage: "NEW",
    });
    expect(res.score).toBeGreaterThanOrEqual(40);
    expect(res.score).toBeLessThan(78);
  });

  it("boosts closed-won deals to at least 95", () => {
    const res = computeAiLeadScore({
      role: "Manager",
      value: 10000,
      stage: "WON",
    });
    expect(res.score).toBeGreaterThanOrEqual(95);
  });
});
