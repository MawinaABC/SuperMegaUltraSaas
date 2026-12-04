export interface TokenBucketState {
  tokens: number;
  lastRefillMs: number;
  capacity: number;
  refillPerSec: number;
}

export interface TokenBucketCheck {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
  nextState: TokenBucketState;
}

export function consumeTokenBucket(
  state: TokenBucketState,
  nowMs: number,
  cost = 1
): TokenBucketCheck {
  const elapsedSec = Math.max(0, (nowMs - state.lastRefillMs) / 1000);
  const refilled = Math.min(state.capacity, state.tokens + elapsedSec * state.refillPerSec);

  if (refilled >= cost) {
    const remainingTokens = refilled - cost;
    return {
      allowed: true,
      remaining: Math.floor(remainingTokens),
      retryAfterSec: 0,
      nextState: {
        ...state,
        tokens: remainingTokens,
        lastRefillMs: nowMs,
      },
    };
  }

  const deficit = cost - refilled;
  const retryAfterSec =
    state.refillPerSec > 0 ? Math.max(1, Math.ceil(deficit / state.refillPerSec)) : 60;

  return {
    allowed: false,
    remaining: 0,
    retryAfterSec,
    nextState: {
      ...state,
      tokens: refilled,
      lastRefillMs: nowMs,
    },
  };
}

const globalForRateLimits = globalThis as unknown as {
  __zifonRateLimitBuckets?: Map<string, TokenBucketState>;
};

const bucketStore =
  globalForRateLimits.__zifonRateLimitBuckets ?? new Map<string, TokenBucketState>();
if (!globalForRateLimits.__zifonRateLimitBuckets) {
  globalForRateLimits.__zifonRateLimitBuckets = bucketStore;
}

export function resetRateLimitStore() {
  bucketStore.clear();
}

export function checkWorkspaceRateLimit(
  key: string,
  requestsPerMinute: number,
  burstCapacity: number,
  nowMs = Date.now()
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const capacity = Math.max(1, Math.round(burstCapacity));
  const refillPerSec = Math.max(0.05, requestsPerMinute / 60);

  const existing = bucketStore.get(key) ?? {
    tokens: capacity,
    lastRefillMs: nowMs,
    capacity,
    refillPerSec,
  };

  // Sync policy updates dynamically if capacity/rate changed
  const synced: TokenBucketState = {
    ...existing,
    capacity,
    refillPerSec,
    tokens: Math.min(capacity, existing.tokens),
  };

  const result = consumeTokenBucket(synced, nowMs, 1);
  bucketStore.set(key, result.nextState);

  return {
    allowed: result.allowed,
    remaining: result.remaining,
    retryAfterSec: result.retryAfterSec,
  };
}

export interface BurstSimulationResult {
  totalRequests: number;
  allowed: number;
  throttled429: number;
  retryAfterSec: number;
  timeline: Array<{ reqNum: number; status: 200 | 429; remaining: number }>;
}

export function simulateBurstTraffic(
  requestsCount: number,
  requestsPerMinute: number,
  burstCapacity: number
): BurstSimulationResult {
  const totalRequests = Math.min(120, Math.max(5, Math.round(requestsCount)));
  const capacity = Math.max(1, Math.round(burstCapacity));
  const refillPerSec = Math.max(0.05, requestsPerMinute / 60);

  let state: TokenBucketState = {
    tokens: capacity,
    lastRefillMs: 0,
    capacity,
    refillPerSec,
  };

  let allowed = 0;
  let throttled429 = 0;
  let maxRetryAfter = 0;
  const timeline: Array<{ reqNum: number; status: 200 | 429; remaining: number }> = [];

  for (let i = 0; i < totalRequests; i++) {
    // Rapid burst: 15ms spacing between consecutive API requests
    const nowMs = i * 15;
    const res = consumeTokenBucket(state, nowMs, 1);
    state = res.nextState;

    if (res.allowed) {
      allowed += 1;
      timeline.push({ reqNum: i + 1, status: 200, remaining: res.remaining });
    } else {
      throttled429 += 1;
      maxRetryAfter = Math.max(maxRetryAfter, res.retryAfterSec);
      timeline.push({ reqNum: i + 1, status: 429, remaining: 0 });
    }
  }

  return {
    totalRequests,
    allowed,
    throttled429,
    retryAfterSec: maxRetryAfter,
    timeline,
  };
}
