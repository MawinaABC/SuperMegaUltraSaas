import { describe, it, expect } from "vitest";
import {
  evaluateComparator,
  evaluateAlertRule,
  type AlertRuleInput,
} from "../src/lib/alert-rules";

describe("Custom SLA & Alert Routing Rules Engine", () => {
  const baseRule: AlertRuleInput = {
    id: "r1",
    name: "FinOps Burn Guard",
    metricKey: "finops_spend_usd",
    operator: "GT",
    threshold: 1500,
    channel: "SLACK",
    target: "#finops-alerts",
    cooldownMinutes: 30,
    enabled: true,
    lastTriggeredAt: null,
  };

  it("evaluates GT, GTE, LT, and LTE comparators accurately", () => {
    expect(evaluateComparator(100, "GT", 100)).toBe(false);
    expect(evaluateComparator(101, "GT", 100)).toBe(true);
    expect(evaluateComparator(100, "GTE", 100)).toBe(true);
    expect(evaluateComparator(79, "LT", 80)).toBe(true);
    expect(evaluateComparator(80, "LTE", 80)).toBe(true);
  });

  it("does not trigger when rule is disabled", () => {
    const res = evaluateAlertRule(
      { ...baseRule, enabled: false },
      { finops_spend_usd: 9999 }
    );
    expect(res.triggered).toBe(false);
    expect(res.reason).toContain("disabled");
  });

  it("fires alert immediately when active threshold is breached", () => {
    const res = evaluateAlertRule(baseRule, { finops_spend_usd: 1840 });
    expect(res.breached).toBe(true);
    expect(res.triggered).toBe(true);
    expect(res.suppressedByCooldown).toBe(false);
    expect(res.reason).toContain("#finops-alerts");
  });

  it("suppresses duplicate alert during cooldown window", () => {
    const now = 1_760_000_000_000;
    const tenMinAgo = new Date(now - 10 * 60_000);
    const res = evaluateAlertRule(
      { ...baseRule, lastTriggeredAt: tenMinAgo },
      { finops_spend_usd: 2100 },
      now
    );
    expect(res.breached).toBe(true);
    expect(res.triggered).toBe(false);
    expect(res.suppressedByCooldown).toBe(true);
  });

  it("re-fires alert once cooldown window has elapsed", () => {
    const now = 1_760_000_000_000;
    const fortyMinAgo = new Date(now - 40 * 60_000);
    const res = evaluateAlertRule(
      { ...baseRule, lastTriggeredAt: fortyMinAgo },
      { finops_spend_usd: 2100 },
      now
    );
    expect(res.triggered).toBe(true);
    expect(res.suppressedByCooldown).toBe(false);
  });
});
