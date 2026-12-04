export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  triggerType: "WEBHOOK" | "SCHEDULE" | "LEAD" | "THRESHOLD" | "MANUAL";
  nodesJson: string;
  edgesJson: string;
}

function buildTemplateGraph(
  nodes: Array<{
    id: string;
    x: number;
    y: number;
    label: string;
    nodeType: string;
    category: string;
    config?: Record<string, unknown>;
  }>,
  edges: Array<{ id: string; source: string; target: string; label?: string }>
) {
  return {
    nodesJson: JSON.stringify(
      nodes.map((n) => ({
        id: n.id,
        type: "zifonNode",
        position: { x: n.x, y: n.y },
        data: {
          label: n.label,
          nodeType: n.nodeType,
          category: n.category,
          config: n.config ?? {},
        },
      }))
    ),
    edgesJson: JSON.stringify(
      edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        animated: true,
        style: { stroke: "#6D66F5", strokeWidth: 2 },
      }))
    ),
  };
}

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  {
    id: "tpl-lead-qualifier",
    name: "AI Lead Qualification & Instant Slack Escalation",
    description: "Score new signups with neural ICP grading and alert enterprise sales reps immediately.",
    category: "Sales & CRM",
    triggerType: "LEAD",
    ...buildTemplateGraph(
      [
        { id: "n1", x: 60, y: 150, label: "New Inbound Lead", nodeType: "trigger_lead", category: "trigger", config: { source: "Signup Form" } },
        { id: "n2", x: 330, y: 150, label: "Neural ICP Scorer", nodeType: "ai_scorer", category: "ai", config: { model: "zifon-neural-v4", threshold: 80 } },
        { id: "n3", x: 600, y: 150, label: "Score >= 80?", nodeType: "logic_branch", category: "logic", config: { expression: "score >= 80", threshold: 80 } },
        { id: "n4", x: 870, y: 70, label: "Slack #enterprise-deals", nodeType: "action_slack", category: "action", config: { channel: "#enterprise-deals" } },
        { id: "n5", x: 870, y: 240, label: "AI Nurture Email", nodeType: "action_email", category: "action", config: { template: "warm-nurture" } },
      ],
      [
        { id: "e1", source: "n1", target: "n2" },
        { id: "e2", source: "n2", target: "n3" },
        { id: "e3", source: "n3", target: "n4", label: "Enterprise" },
        { id: "e4", source: "n3", target: "n5", label: "Self-Serve" },
      ]
    ),
  },
  {
    id: "tpl-support-triage",
    name: "Multilingual Support Triage & Draft Reply",
    description: "Classify urgency, analyze sentiment across 40+ languages, and draft empathetic replies.",
    category: "Customer Ops",
    triggerType: "WEBHOOK",
    ...buildTemplateGraph(
      [
        { id: "n1", x: 60, y: 150, label: "Ticket Webhook", nodeType: "trigger_webhook", category: "trigger" },
        { id: "n2", x: 320, y: 150, label: "Sentiment & Urgency AI", nodeType: "ai_sentiment", category: "ai" },
        { id: "n3", x: 580, y: 150, label: "Draft Recommended Reply", nodeType: "ai_summarizer", category: "ai", config: { tone: "empathetic" } },
        { id: "n4", x: 850, y: 150, label: "Sync to Linear / Zendesk", nodeType: "action_crm", category: "action", config: { team: "CX Priority" } },
      ],
      [
        { id: "e1", source: "n1", target: "n2" },
        { id: "e2", source: "n2", target: "n3" },
        { id: "e3", source: "n3", target: "n4" },
      ]
    ),
  },
  {
    id: "tpl-anomaly-remediation",
    name: "Self-Healing Latency & Error Auto-Remediation",
    description: "Detect P95 spikes, diagnose root cause with AI, scale worker replicas, and brief on-call.",
    category: "DevOps & SRE",
    triggerType: "THRESHOLD",
    ...buildTemplateGraph(
      [
        { id: "n1", x: 60, y: 150, label: "Metric Threshold Breach", nodeType: "trigger_threshold", category: "trigger", config: { metric: "avgLatencyMs", value: 400 } },
        { id: "n2", x: 330, y: 150, label: "AI Root-Cause Classifier", nodeType: "ai_classifier", category: "ai" },
        { id: "n3", x: 600, y: 150, label: "Trigger Auto-Scale HTTP", nodeType: "action_http", category: "action", config: { url: "https://api.internal/autoscale" } },
        { id: "n4", x: 870, y: 150, label: "Notify #sre-oncall", nodeType: "action_slack", category: "action", config: { channel: "#sre-oncall" } },
      ],
      [
        { id: "e1", source: "n1", target: "n2" },
        { id: "e2", source: "n2", target: "n3" },
        { id: "e3", source: "n3", target: "n4" },
      ]
    ),
  },
  {
    id: "tpl-exec-digest",
    name: "Daily Executive KPI & Forecast Digest",
    description: "Compile 24h metrics, workflow ROI, and anomalies every morning into Slack & email.",
    category: "Analytics",
    triggerType: "SCHEDULE",
    ...buildTemplateGraph(
      [
        { id: "n1", x: 60, y: 150, label: "Weekday 08:30 Cron", nodeType: "trigger_schedule", category: "trigger", config: { cron: "30 8 * * 1-5" } },
        { id: "n2", x: 350, y: 150, label: "AI Executive Summarizer", nodeType: "ai_summarizer", category: "ai" },
        { id: "n3", x: 640, y: 80, label: "Email Founders", nodeType: "action_email", category: "action", config: { recipients: "founders@zifon.ai" } },
        { id: "n4", x: 640, y: 230, label: "Post #daily-kpis", nodeType: "action_slack", category: "action", config: { channel: "#daily-kpis" } },
      ],
      [
        { id: "e1", source: "n1", target: "n2" },
        { id: "e2", source: "n2", target: "n3" },
        { id: "e3", source: "n2", target: "n4" },
      ]
    ),
  },
  {
    id: "tpl-churn-guard",
    name: "Predictive Churn Risk Playbook",
    description: "Spot usage drops early, calculate churn risk score, and launch proactive CSM playbooks.",
    category: "Retention",
    triggerType: "THRESHOLD",
    ...buildTemplateGraph(
      [
        { id: "n1", x: 60, y: 150, label: "7d Usage Drop > 25%", nodeType: "trigger_threshold", category: "trigger" },
        { id: "n2", x: 350, y: 150, label: "Churn Probability Scorer", nodeType: "ai_scorer", category: "ai" },
        { id: "n3", x: 640, y: 150, label: "Assign CSM Playbook", nodeType: "action_crm", category: "action" },
      ],
      [
        { id: "e1", source: "n1", target: "n2" },
        { id: "e2", source: "n2", target: "n3" },
      ]
    ),
  },
  {
    id: "tpl-stripe-enricher",
    name: "Stripe Checkout -> CRM Deal Enricher",
    description: "Normalize billing webhook events and sync MRR expansions straight into HubSpot.",
    category: "Billing Ops",
    triggerType: "WEBHOOK",
    ...buildTemplateGraph(
      [
        { id: "n1", x: 60, y: 150, label: "Stripe Event Webhook", nodeType: "trigger_webhook", category: "trigger" },
        { id: "n2", x: 340, y: 150, label: "Transform Billing JSON", nodeType: "logic_transform", category: "logic" },
        { id: "n3", x: 620, y: 150, label: "Mark CRM Deal Won", nodeType: "action_crm", category: "action", config: { stage: "WON" } },
      ],
      [
        { id: "e1", source: "n1", target: "n2" },
        { id: "e2", source: "n2", target: "n3" },
      ]
    ),
  },
];
