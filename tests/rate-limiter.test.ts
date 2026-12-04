import { describe, it, expect, beforeEach } from "vitest";
import {
  consumeTokenBucket,
  checkWorkspaceRateLimit,
  resetRateLimitStore,
  simulateBurstTraffic,
} from "../src/lib/rate-limiter";

describe("Token-Bucket API Rate Limiter Engine", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("allows requests up to burst capacity and throttles with retryAfterSec >= 1", () => {
    let state = { tokens: 2, lastRefillMs: 1000, capacity: 2, refillPerSec: 1 };
    const r1 = consumeTokenBucket(state, 1000);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(1);
    state = r1.nextState;

    const r2 = consumeTokenBucket(state, 1000);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);
    state = r2.nextState;

    const r3 = consumeTokenBucket(state, 1000);
    expect(r3.allowed).toBe(false);
    expect(r3.retryAfterSec).toBeGreaterThanOrEqual(1);
  });

  it("refills tokens smoothly over elapsed time without exceeding capacity", () => {
    const depleted = { tokens: 0, lastRefillMs: 0, capacity: 5, refillPerSec: 2 };
    // After 10s, 20 tokens generated -> capped at capacity 5, minus 1 consumed = 4 remaining
    const res = consumeTokenBucket(depleted, 10_000);
    expect(res.allowed).toBe(true);
    expect(res.remaining).toBe(4);
  });

  it("isolates token buckets across independent workspace API keys", () => {
    const now = 50_000;
    expect(checkWorkspaceRateLimit("ws1:keyA", 60, 1, now).allowed).toBe(true);
    expect(checkWorkspaceRateLimit("ws1:keyA", 60, 1, now).allowed).toBe(false);
    // Separate key has fresh full bucket
    expect(checkWorkspaceRateLimit("ws1:keyB", 60, 1, now).allowed).toBe(true);
  });

  it("accurately splits 200 OK vs 429 Throttled when burst exceeds capacity", () => {
    const sim = simulateBurstTraffic(50, 60, 15);
    expect(sim.totalRequests).toBe(50);
    expect(sim.allowed + sim.throttled429).toBe(50);
    expect(sim.allowed).toBeGreaterThanOrEqual(15);
    expect(sim.throttled429).toBeGreaterThan(20);
    expect(sim.retryAfterSec).toBeGreaterThanOrEqual(1);
  });

  it("allows 100% of requests when burst fits within bucket capacity", () => {
    const sim = simulateBurstTraffic(10, 120, 20);
    expect(sim.allowed).toBe(10);
    expect(sim.throttled429).toBe(0);
  });
});
