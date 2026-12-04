import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { evaluateAllAlertRules, type MetricSnapshot } from "@/lib/alert-rules";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";

async function loadWorkspaceMetrics(workspaceId: string): Promise<MetricSnapshot> {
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

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const forceTestFire = Boolean(body.forceTestFire);
  const targetRuleId = typeof body.ruleId === "string" ? body.ruleId : null;

  const [rules, liveMetrics] = await Promise.all([
    prisma.alertRule.findMany({
      where: {
        workspaceId: ctx.workspace.id,
        ...(targetRuleId ? { id: targetRuleId } : {}),
      },
    }),
    loadWorkspaceMetrics(ctx.workspace.id),
  ]);

  if (forceTestFire && rules.length === 1) {
    const rule = rules[0];
    const observedValue = liveMetrics[rule.metricKey] ?? 0;
    const message = `[TEST FIRE] ${rule.name}: observed=${observedValue}, threshold=${rule.operator} ${rule.threshold} -> dispatched to ${rule.channel} (${rule.target})`;

    const event = await prisma.alertEvent.create({
      data: {
        ruleId: rule.id,
        workspaceId: ctx.workspace.id,
        observedValue,
        threshold: rule.threshold,
        status: "FIRED",
        channel: rule.channel,
        message,
      },
    });

    await prisma.alertRule.update({
      where: { id: rule.id },
      data: { lastTriggeredAt: new Date(), triggerCount: { increment: 1 } },
    });

    emitWorkspaceEvent(ctx.workspace.id, {
      kind: "audit",
      title: `Alert Fired: ${rule.name}`,
      detail: `${rule.channel} (${rule.target})`,
      status: "WARNING",
    });

    return NextResponse.json({ firedCount: 1, event, liveMetrics });
  }

  const evaluations = evaluateAllAlertRules(rules, liveMetrics, Date.now());
  let firedCount = 0;

  for (const ev of evaluations) {
    if (ev.triggered || ev.suppressedByCooldown) {
      await prisma.alertEvent.create({
        data: {
          ruleId: ev.ruleId,
          workspaceId: ctx.workspace.id,
          observedValue: ev.observedValue,
          threshold: ev.threshold,
          status: ev.triggered ? "FIRED" : "SUPPRESSED_COOLDOWN",
          channel: ev.channel,
          message: ev.reason,
        },
      });
    }
    if (ev.triggered) {
      firedCount += 1;
      await prisma.alertRule.update({
        where: { id: ev.ruleId },
        data: { lastTriggeredAt: new Date(), triggerCount: { increment: 1 } },
      });
      emitWorkspaceEvent(ctx.workspace.id, {
        kind: "audit",
        title: `SLA Alert Fired: ${ev.ruleName}`,
        detail: `${ev.observedValue} breached ${ev.threshold} (${ev.channel})`,
        status: "WARNING",
      });
    }
  }

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "alerts.rules_evaluated",
    resourceType: "AlertRule",
    metadata: { totalRules: rules.length, firedCount },
  });

  return NextResponse.json({ evaluations, firedCount, liveMetrics });
}
