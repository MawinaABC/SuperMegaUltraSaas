export interface FlagTargetingRule {
  attribute: "email" | "plan" | "region" | "role";
  operator: "equals" | "contains" | "endsWith";
  value: string;
}

export interface FeatureFlagInput {
  key: string;
  enabled: boolean;
  rolloutPct: number;
  rules: FlagTargetingRule[];
}

export interface EvaluationContext {
  userId: string;
  email?: string;
  plan?: string;
  region?: string;
  role?: string;
}

export interface FlagEvaluationResult {
  key: string;
  enabled: boolean;
  bucket: number;
  reason: string;
}

/**
 * Deterministic 32-bit FNV-1a hash mapping (flagKey + userId) -> bucket [0..99].
 */
export function hashToBucket(flagKey: string, userId: string): number {
  const input = `${flagKey}:${userId}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) % 100;
}

function matchesRule(rule: FlagTargetingRule, ctx: EvaluationContext): boolean {
  const raw = String(ctx[rule.attribute] ?? "").toLowerCase().trim();
  const target = rule.value.toLowerCase().trim();
  if (!raw || !target) return false;
  if (rule.operator === "equals") return raw === target;
  if (rule.operator === "contains") return raw.includes(target);
  if (rule.operator === "endsWith") return raw.endsWith(target);
  return false;
}

export function evaluateFeatureFlag(
  flag: FeatureFlagInput,
  ctx: EvaluationContext
): FlagEvaluationResult {
  const bucket = hashToBucket(flag.key, ctx.userId || "anonymous");

  if (!flag.enabled) {
    return {
      key: flag.key,
      enabled: false,
      bucket,
      reason: "Kill switch is OFF",
    };
  }

  for (const rule of flag.rules) {
    if (matchesRule(rule, ctx)) {
      return {
        key: flag.key,
        enabled: true,
        bucket,
        reason: `Matched targeting rule (${rule.attribute} ${rule.operator} "${rule.value}")`,
      };
    }
  }

  if (flag.rolloutPct >= 100) {
    return { key: flag.key, enabled: true, bucket, reason: "100% global rollout" };
  }
  if (flag.rolloutPct <= 0) {
    return {
      key: flag.key,
      enabled: false,
      bucket,
      reason: "0% rollout (no targeting rule matched)",
    };
  }

  const inRollout = bucket < flag.rolloutPct;
  return {
    key: flag.key,
    enabled: inRollout,
    bucket,
    reason: inRollout
      ? `Bucket ${bucket} < ${flag.rolloutPct}% rollout threshold`
      : `Bucket ${bucket} >= ${flag.rolloutPct}% rollout threshold`,
  };
}
