import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import type { MetricSnapshot } from "@/lib/alert-rules";

const VALID_OPS = new Set(["GT", "GTE", "LT", "LTE"]);
const VALID_CHANNELS = new Set(["SLACK", "PAGERDUTY", "EMAIL", "WEBHOOK"]);

async function computeLiveMetrics(workspaceId: string): Promise<MetricSnapshot> {
  const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [tokenAgg, dlqCount, wfMax, guardrailCount, evalMin, openAnomalies] = await Promise.all([
    prisma.tokenUsageRecord.aggregate({
      where: { workspaceId, createdAt: { gte: since30d } },
      _sum: { costUsd: true },
    }),
    prisma.outboundWebhookDelivery.count({
      where: { workspaceId, status: "FAILED_DLQ" },
    }),
    prisma.workflow.aggregate({
      where: { workspaceId, status: "ACTIVE" },
      _max: { avgDurationMs: true },
    }),
    prisma.guardrailIncident.count({
      where: { workspaceId },
    }),
    prisma.evalDataset.aggregate({
      where: { workspaceId },
      _min: { lastPassRatePct: true },
    }),
    prisma.anomaly.count({
      where: { workspaceId, status: "OPEN" },
    }),
  ]);

  return {
    finops_spend_usd: Number((tokenAgg._sum.costUsd ?? 0).toFixed(2)),
    dlq_failed_count: dlqCount,
    workflow_p95_ms: wfMax._max.avgDurationMs ?? 0,
    guardrail_blocks_24h: guardrailCount,
    eval_pass_rate_pct: Number((evalMin._min.lastPassRatePct ?? 100).toFixed(1)),
    open_anomalies_count: openAnomalies,
  };
}

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [rules, events, liveMetrics] = await Promise.all([
    prisma.alertRule.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.alertEvent.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "desc" },
      take: 25,
      include: { rule: { select: { name: true, metricKey: true } } },
    }),
    computeLiveMetrics(ctx.workspace.id),
  ]);

  return NextResponse.json({ rules, events, liveMetrics });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const metricKey =
    typeof body.metricKey === "string" && body.metricKey.trim()
      ? body.metricKey.trim()
      : "finops_spend_usd";
  const operator =
    typeof body.operator === "string" && VALID_OPS.has(body.operator) ? body.operator : "GT";
  const threshold = typeof body.threshold === "number" ? body.threshold : 100;
  const channel =
    typeof body.channel === "string" && VALID_CHANNELS.has(body.channel)
      ? body.channel
      : "SLACK";
  const target =
    typeof body.target === "string" && body.target.trim() ? body.target.trim() : "#ops-alerts";
  const cooldownMinutes =
    typeof body.cooldownMinutes === "number"
      ? Math.min(1440, Math.max(1, Math.round(body.cooldownMinutes)))
      : 30;

  if (!name) {
    return NextResponse.json({ error: "Alert rule name is required." }, { status: 400 });
  }

  const rule = await prisma.alertRule.create({
    data: {
      workspaceId: ctx.workspace.id,
      name,
      metricKey,
      operator,
      threshold,
      channel,
      target,
      cooldownMinutes,
      enabled: true,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "alerts.rule_created",
    resourceType: "AlertRule",
    resourceId: rule.id,
    metadata: { name, metricKey, operator, threshold, channel, target },
  });

  return NextResponse.json({ rule }, { status: 201 });
}
