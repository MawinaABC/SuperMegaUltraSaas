import { describe, it, expect } from "vitest";
import {
  isValidCron,
  describeCron,
  getNextCronRuns,
  generateWorkflowFromNaturalLanguage,
} from "@/lib/cron-parser";

describe("Cron Parser & Natural-Language-to-DAG Synthesizer", () => {
  it("validates and describes standard 5-field cron schedules cleanly", () => {
    expect(isValidCron("30 8 * * 1-5")).toBe(true);
    expect(isValidCron("*/15 * * * *")).toBe(true);
    expect(isValidCron("invalid cron")).toBe(false);

    expect(describeCron("30 8 * * 1-5")).toBe("Weekdays at 08:30 UTC");
    expect(describeCron("*/15 * * * *")).toBe("Every 15 minutes");
  });

  it("computes the exact next 5 chronologically ordered cron run timestamps", () => {
    const runs = getNextCronRuns("*/15 * * * *", 5, new Date("2026-12-04T10:00:00Z"));
    expect(runs).toHaveLength(5);
    expect(runs[0]).toBe("2026-12-04T10:15:00.000Z");
    expect(runs[4]).toBe("2026-12-04T11:15:00.000Z");
  });

  it("synthesizes tailored multi-node React Flow DAGs from plain English", () => {
    const wf = generateWorkflowFromNaturalLanguage(
      "When a Stripe payment fails, score churn risk and notify #billing on Slack"
    );
    const nodes = JSON.parse(wf.nodesJson);
    const edges = JSON.parse(wf.edgesJson);
    expect(nodes.length).toBeGreaterThanOrEqual(4);
    expect(edges.length).toBeGreaterThanOrEqual(3);
    expect(nodes[0].data.label).toContain("Stripe");
    expect(nodes[1].data.nodeType).toBe("ai_scorer");
    expect(nodes[3].data.label).toContain("#billing");
  });
});
