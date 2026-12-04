import { describe, it, expect } from "vitest";
import {
  isValidCron,
  describeCron,
  getNextCronRuns,
} from "../src/lib/cron-parser";

describe("Scheduled Cron Jobs & Next-Runs Monitor", () => {
  it("computes 5 strictly increasing ISO timestamps 15 minutes apart for */15", () => {
    const base = new Date("2026-12-04T12:00:00Z");
    const runs = getNextCronRuns("*/15 * * * *", 5, base);
    expect(runs.length).toBe(5);
    expect(runs[0]).toBe("2026-12-04T12:15:00.000Z");
    expect(runs[1]).toBe("2026-12-04T12:30:00.000Z");
    expect(runs[4]).toBe("2026-12-04T13:15:00.000Z");
  });

  it("schedules weekday morning cron skipping Saturday and Sunday", () => {
    // Dec 4 2026 is Friday -> next weekday after 08:30 is Monday Dec 7 2026
    const base = new Date("2026-12-04T09:00:00Z");
    const runs = getNextCronRuns("30 8 * * 1-5", 3, base);
    expect(runs.length).toBe(3);
    expect(runs[0]).toBe("2026-12-07T08:30:00.000Z");
    expect(runs[1]).toBe("2026-12-08T08:30:00.000Z");
  });

  it("rejects out-of-range or malformed cron strings cleanly", () => {
    expect(isValidCron("99 * * * *")).toBe(false);
    expect(isValidCron("0 8 * *")).toBe(false);
    expect(getNextCronRuns("99 * * * *", 5)).toEqual([]);
  });

  it("produces human-readable cron descriptions", () => {
    expect(describeCron("*/15 * * * *")).toBe("Every 15 minutes");
    expect(describeCron("30 8 * * 1-5")).toBe("Weekdays at 08:30 UTC");
    expect(describeCron("0 */4 * * *")).toBe("Every 4 hours");
  });
});
