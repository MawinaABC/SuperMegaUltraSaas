import { describe, it, expect } from "vitest";
import { hashToBucket, evaluateFeatureFlag } from "@/lib/feature-flags";

describe("Feature Flags & Deterministic FNV-1a Rollout Engine", () => {
  it("computes deterministic hash buckets in [0..99] across repeated calls", () => {
    const b1 = hashToBucket("neural-v4-routing", "usr_42");
    const b2 = hashToBucket("neural-v4-routing", "usr_42");
    expect(b1).toBe(b2);
    expect(b1).toBeGreaterThanOrEqual(0);
    expect(b1).toBeLessThan(100);
  });

  it("respects kill switch, 0%/100% rollout bounds, and targeting rules", () => {
    const killed = evaluateFeatureFlag(
      { key: "test-flag", enabled: false, rolloutPct: 100, rules: [] },
      { userId: "u1" }
    );
    expect(killed.enabled).toBe(false);
    expect(killed.reason).toContain("Kill switch");

    const targeted = evaluateFeatureFlag(
      {
        key: "eu-failover",
        enabled: true,
        rolloutPct: 0,
        rules: [{ attribute: "plan", operator: "equals", value: "BUSINESS" }],
      },
      { userId: "u2", plan: "BUSINESS", region: "EU-West" }
    );
    expect(targeted.enabled).toBe(true);
    expect(targeted.reason).toContain("Matched targeting rule");

    const nonTargeted = evaluateFeatureFlag(
      {
        key: "eu-failover",
        enabled: true,
        rolloutPct: 0,
        rules: [{ attribute: "plan", operator: "equals", value: "BUSINESS" }],
      },
      { userId: "u3", plan: "STARTER" }
    );
    expect(nonTargeted.enabled).toBe(false);
  });
});
