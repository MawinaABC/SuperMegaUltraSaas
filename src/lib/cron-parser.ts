function parseCronField(field: string, min: number, max: number): Set<number> | null {
  const values = new Set<number>();
  const parts = field.split(",");
  for (const part of parts) {
    if (part === "*") {
      for (let i = min; i <= max; i++) values.add(i);
    } else if (part.startsWith("*/")) {
      const step = Number(part.slice(2));
      if (!Number.isInteger(step) || step <= 0) return null;
      for (let i = min; i <= max; i += step) values.add(i);
    } else if (part.includes("-")) {
      const [s, e] = part.split("-").map(Number);
      if (!Number.isInteger(s) || !Number.isInteger(e) || s < min || e > max || s > e) {
        return null;
      }
      for (let i = s; i <= e; i++) values.add(i);
    } else {
      const n = Number(part);
      if (!Number.isInteger(n) || n < min || n > max) return null;
      values.add(n);
    }
  }
  return values.size > 0 ? values : null;
}

export function isValidCron(expr: string): boolean {
  const fields = expr.trim().split(/\s+/);
  if (fields.length !== 5) return false;
  return Boolean(
    parseCronField(fields[0], 0, 59) &&
      parseCronField(fields[1], 0, 23) &&
      parseCronField(fields[2], 1, 31) &&
      parseCronField(fields[3], 1, 12) &&
      parseCronField(fields[4], 0, 6)
  );
}

export function describeCron(expr: string): string {
  const trimmed = expr.trim();
  if (!isValidCron(trimmed)) return "Custom schedule";
  const [min, hour, dom, mon, dow] = trimmed.split(/\s+/);

  if (min.startsWith("*/") && hour === "*" && dom === "*" && mon === "*" && dow === "*") {
    return `Every ${min.slice(2)} minutes`;
  }
  if (min === "0" && hour.startsWith("*/") && dom === "*" && dow === "*") {
    return `Every ${hour.slice(2)} hours`;
  }
  const hh = hour.padStart(2, "0");
  const mm = min.padStart(2, "0");
  if (dom === "*" && mon === "*" && dow === "1-5") {
    return `Weekdays at ${hh}:${mm} UTC`;
  }
  if (dom === "*" && mon === "*" && dow === "*") {
    return `Daily at ${hh}:${mm} UTC`;
  }
  if (dom === "1" && mon === "*" && dow === "*") {
    return `Monthly on day 1 at ${hh}:${mm} UTC`;
  }
  return `Cron ${trimmed}`;
}

export function getNextCronRuns(
  expr: string,
  count = 5,
  fromDate = new Date()
): string[] {
  const fields = expr.trim().split(/\s+/);
  if (fields.length !== 5) return [];
  const mins = parseCronField(fields[0], 0, 59);
  const hours = parseCronField(fields[1], 0, 23);
  const doms = parseCronField(fields[2], 1, 31);
  const mons = parseCronField(fields[3], 1, 12);
  const dows = parseCronField(fields[4], 0, 6);
  if (!mins || !hours || !doms || !mons || !dows) return [];

  const results: string[] = [];
  const cursor = new Date(fromDate.getTime());
  cursor.setUTCSeconds(0, 0);
  cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);

  // Scan up to 45 days in 1-minute increments (fast upper bound)
  const maxSteps = 45 * 24 * 60;
  for (let i = 0; i < maxSteps && results.length < count; i++) {
    if (
      mons.has(cursor.getUTCMonth() + 1) &&
      doms.has(cursor.getUTCDate()) &&
      dows.has(cursor.getUTCDay()) &&
      hours.has(cursor.getUTCHours()) &&
      mins.has(cursor.getUTCMinutes())
    ) {
      results.push(cursor.toISOString());
    }
    cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);
  }
  return results;
}

export function generateWorkflowFromNaturalLanguage(prompt: string) {
  const clean = prompt.trim();
  const lower = clean.toLowerCase();

  // Select Trigger
  let triggerType: "WEBHOOK" | "SCHEDULE" | "LEAD" | "THRESHOLD" | "MANUAL" = "WEBHOOK";
  let triggerNode = { label: "Webhook Event Trigger", nodeType: "trigger_webhook", config: { source: "api" } };
  let scheduleCron: string | null = null;

  if (lower.includes("stripe") || lower.includes("payment") || lower.includes("checkout")) {
    triggerType = "WEBHOOK";
    triggerNode = { label: "Stripe Event Webhook", nodeType: "trigger_webhook", config: { source: "stripe" } };
  } else if (lower.includes("daily") || lower.includes("every") || lower.includes("morning") || lower.includes("cron")) {
    triggerType = "SCHEDULE";
    scheduleCron = "30 8 * * 1-5";
    triggerNode = { label: "Scheduled Cron Trigger", nodeType: "trigger_schedule", config: { cron: scheduleCron } as never };
  } else if (lower.includes("lead") || lower.includes("signup") || lower.includes("prospect")) {
    triggerType = "LEAD";
    triggerNode = { label: "New Inbound Lead", nodeType: "trigger_lead", config: { source: "crm" } };
  } else if (lower.includes("latency") || lower.includes("spike") || lower.includes("churn") || lower.includes("drop")) {
    triggerType = "THRESHOLD";
    triggerNode = { label: "Metric Threshold Breach", nodeType: "trigger_threshold", config: { metric: "avgLatencyMs" } as never };
  }

  // Select AI Node
  let aiNode = { label: "AI Intent Classifier", nodeType: "ai_classifier", config: { model: "zifon-neural-v4" } };
  if (lower.includes("score") || lower.includes("churn") || lower.includes("qualif")) {
    aiNode = { label: "Neural Risk & ICP Scorer", nodeType: "ai_scorer", config: { model: "zifon-neural-v4" } };
  } else if (lower.includes("sentiment") || lower.includes("ticket") || lower.includes("support")) {
    aiNode = { label: "Sentiment & Urgency AI", nodeType: "ai_sentiment", config: { model: "zifon-neural-v4" } };
  } else if (lower.includes("policy") || lower.includes("soc") || lower.includes("doc") || lower.includes("rag")) {
    aiNode = { label: "RAG Knowledge Lookup", nodeType: "ai_rag_lookup", config: { model: "zifon-tfidf-cosine-v2" } };
  } else if (lower.includes("summary") || lower.includes("digest") || lower.includes("report")) {
    aiNode = { label: "AI Executive Summarizer", nodeType: "ai_summarizer", config: { model: "zifon-reasoner-pro" } };
  }

  // Select Action Nodes
  const slackChannelMatch = clean.match(/#[a-zA-Z0-9_-]+/);
  const slackChannel = slackChannelMatch ? slackChannelMatch[0] : "#zifon-alerts";
  const actions: Array<{ label: string; nodeType: string; config: Record<string, unknown> }> = [];
  if (lower.includes("slack") || slackChannelMatch) {
    actions.push({ label: `Slack ${slackChannel}`, nodeType: "action_slack", config: { channel: slackChannel } });
  }
  if (lower.includes("email") || lower.includes("founder") || lower.includes("exec")) {
    actions.push({ label: "Send AI Email Alert", nodeType: "action_email", config: { recipients: "team@zifon.ai" } });
  }
  if (lower.includes("crm") || lower.includes("hubspot") || lower.includes("deal") || lower.includes("linear")) {
    actions.push({ label: "Update CRM Record", nodeType: "action_crm", config: { target: "Pipeline" } });
  }
  if (actions.length === 0) {
    actions.push({ label: `Notify ${slackChannel}`, nodeType: "action_slack", config: { channel: slackChannel } });
  }

  const nodes = [
    {
      id: "n1",
      type: "zifonNode",
      position: { x: 60, y: 150 },
      data: { label: triggerNode.label, nodeType: triggerNode.nodeType, category: "trigger", config: triggerNode.config },
    },
    {
      id: "n2",
      type: "zifonNode",
      position: { x: 330, y: 150 },
      data: { label: aiNode.label, nodeType: aiNode.nodeType, category: "ai", config: aiNode.config },
    },
    {
      id: "n3",
      type: "zifonNode",
      position: { x: 600, y: 150 },
      data: { label: "Confidence Gate >= 75%", nodeType: "logic_branch", category: "logic", config: { threshold: 75 } },
    },
    ...actions.map((act, idx) => ({
      id: `n${4 + idx}`,
      type: "zifonNode",
      position: { x: 870, y: actions.length === 1 ? 150 : 75 + idx * 150 },
      data: { label: act.label, nodeType: act.nodeType, category: "action", config: act.config },
    })),
  ];

  const edges = [
    { id: "e1-2", source: "n1", target: "n2", animated: true, style: { stroke: "#6D66F5", strokeWidth: 2 } },
    { id: "e2-3", source: "n2", target: "n3", animated: true, style: { stroke: "#6D66F5", strokeWidth: 2 } },
    ...actions.map((_, idx) => ({
      id: `e3-${4 + idx}`,
      source: "n3",
      target: `n${4 + idx}`,
      animated: true,
      style: { stroke: "#6D66F5", strokeWidth: 2 },
    })),
  ];

  const name =
    clean.length > 56
      ? `AI: ${clean.slice(0, 52).trim()}...`
      : `AI: ${clean || "Autonomous Pipeline"}`;

  return {
    name,
    description: `Synthesized from natural language prompt: "${clean}"`,
    category: "AI Synthesized",
    triggerType,
    scheduleCron,
    nodesJson: JSON.stringify(nodes),
    edgesJson: JSON.stringify(edges),
  };
}
