export type AlertOperator = "GT" | "GTE" | "LT" | "LTE";

export interface AlertRuleInput {
  id: string;
  name: string;
  metricKey: string;
  operator: AlertOperator | string;
  threshold: number;
  channel: string;
  target: string;
  cooldownMinutes: number;
  enabled: boolean;
  lastTriggeredAt?: Date | string | null;
}

export type MetricSnapshot = Record<string, number>;

export interface AlertEvaluationResult {
  ruleId: string;
  ruleName: string;
  metricKey: string;
  channel: string;
  target: string;
  observedValue: number;
  threshold: number;
  breached: boolean;
  triggered: boolean;
  suppressedByCooldown: boolean;
  reason: string;
}

export const METRIC_LABELS: Record<string, { label: string; unit: string }> = {
  finops_spend_usd: { label: "30d AI FinOps Spend", unit: "USD" },
  dlq_failed_count: { label: "Outbound DLQ Failed Deliveries", unit: "events" },
  workflow_p95_ms: { label: "Max Workflow Avg Latency", unit: "ms" },
  guardrail_blocks_24h: { label: "Firewall Interceptions", unit: "blocks" },
  eval_pass_rate_pct: { label: "Min Eval Dataset Pass Rate", unit: "%" },
  open_anomalies_count: { label: "Open Telemetry Anomalies", unit: "alerts" },
};

export function evaluateComparator(
  observed: number,
  operator: AlertOperator | string,
  threshold: number
): boolean {
  switch (operator) {
    case "GT":
      return observed > threshold;
    case "GTE":
      return observed >= threshold;
    case "LT":
      return observed < threshold;
    case "LTE":
      return observed <= threshold;
    default:
      return observed > threshold;
  }
}

export function evaluateAlertRule(
  rule: AlertRuleInput,
  metrics: MetricSnapshot,
  nowMs = Date.now()
): AlertEvaluationResult {
  const observedValue = Number((metrics[rule.metricKey] ?? 0).toFixed(2));

  if (!rule.enabled) {
    return {
      ruleId: rule.id,
      ruleName: rule.name,
      metricKey: rule.metricKey,
      channel: rule.channel,
      target: rule.target,
      observedValue,
      threshold: rule.threshold,
      breached: false,
      triggered: false,
      suppressedByCooldown: false,
      reason: "Rule disabled",
    };
  }

  const breached = evaluateComparator(observedValue, rule.operator, rule.threshold);
  if (!breached) {
    return {
      ruleId: rule.id,
      ruleName: rule.name,
      metricKey: rule.metricKey,
      channel: rule.channel,
      target: rule.target,
      observedValue,
      threshold: rule.threshold,
      breached: false,
      triggered: false,
      suppressedByCooldown: false,
      reason: `Nominal (${observedValue} vs ${rule.operator} ${rule.threshold})`,
    };
  }

  if (rule.lastTriggeredAt) {
    const lastMs =
      typeof rule.lastTriggeredAt === "string"
        ? new Date(rule.lastTriggeredAt).getTime()
        : rule.lastTriggeredAt.getTime();
    const cooldownMs = Math.max(0, rule.cooldownMinutes) * 60_000;
    if (Number.isFinite(lastMs) && nowMs - lastMs < cooldownMs) {
      const remainingMin = Math.ceil((cooldownMs - (nowMs - lastMs)) / 60_000);
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        metricKey: rule.metricKey,
        channel: rule.channel,
        target: rule.target,
        observedValue,
        threshold: rule.threshold,
        breached: true,
        triggered: false,
        suppressedByCooldown: true,
        reason: `Suppressed by ${rule.cooldownMinutes}m cooldown (${remainingMin}m remaining)`,
      };
    }
  }

  return {
    ruleId: rule.id,
    ruleName: rule.name,
    metricKey: rule.metricKey,
    channel: rule.channel,
    target: rule.target,
    observedValue,
    threshold: rule.threshold,
    breached: true,
    triggered: true,
    suppressedByCooldown: false,
    reason: `SLA threshold breached: ${observedValue} ${rule.operator} ${rule.threshold} -> routed to ${rule.channel} (${rule.target})`,
  };
}

export function evaluateAllAlertRules(
  rules: AlertRuleInput[],
  metrics: MetricSnapshot,
  nowMs = Date.now()
): AlertEvaluationResult[] {
  return rules.map((r) => evaluateAlertRule(r, metrics, nowMs));
}
