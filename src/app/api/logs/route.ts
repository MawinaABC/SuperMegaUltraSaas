import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { filterUnifiedLogs, type UnifiedLogEntry } from "@/lib/log-explorer";

export async function GET(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q") ?? "";
  const stream = searchParams.get("stream") ?? "ALL";
  const severity = searchParams.get("severity") ?? "ALL";

  const [runs, guardrails, webhooks, audits, tokenUsage] = await Promise.all([
    prisma.workflowRun.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { startedAt: "desc" },
      take: 25,
      include: { workflow: { select: { name: true } } },
    }),
    prisma.guardrailIncident.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.webhookEvent.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "desc" },
      take: 25,
      include: { endpoint: { select: { name: true, token: true } } },
    }),
    prisma.auditLog.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.tokenUsageRecord.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  const unified: UnifiedLogEntry[] = [
    ...runs.map((r) => ({
      id: `wf_${r.id}`,
      timestamp: r.startedAt.toISOString(),
      stream: "WORKFLOW" as const,
      severity: r.status === "FAILED" ? ("ERROR" as const) : ("INFO" as const),
      title: `Workflow Run: ${r.workflow.name}`,
      summary: `Status ${r.status} · Triggered by ${r.triggeredBy} · ${r.tokensUsed} tokens`,
      actor: r.triggeredBy,
      latencyMs: r.durationMs,
      traceId: `trc_wf_${r.id.slice(-8)}`,
      metadata: {
        runId: r.id,
        workflowId: r.workflowId,
        status: r.status,
        durationMs: r.durationMs,
        tokensUsed: r.tokensUsed,
      },
    })),
    ...guardrails.map((g) => ({
      id: `gr_${g.id}`,
      timestamp: g.createdAt.toISOString(),
      stream: "GUARDRAIL" as const,
      severity: g.actionTaken === "BLOCKED" ? ("ERROR" as const) : ("WARN" as const),
      title: `Firewall ${g.actionTaken} (${g.source})`,
      summary: `Risk ${g.riskScore}/100 · ${g.sanitizedPreview.slice(0, 96)}`,
      actor: g.source,
      latencyMs: 14,
      traceId: `trc_gr_${g.id.slice(-8)}`,
      metadata: {
        incidentId: g.id,
        actionTaken: g.actionTaken,
        riskScore: g.riskScore,
        sanitizedPreview: g.sanitizedPreview,
      },
    })),
    ...webhooks.map((w) => ({
      id: `wh_${w.id}`,
      timestamp: w.createdAt.toISOString(),
      stream: "WEBHOOK" as const,
      severity: w.statusCode >= 500 ? ("ERROR" as const) : w.statusCode >= 400 ? ("WARN" as const) : ("INFO" as const),
      title: `Webhook ${w.method} ${w.endpoint.name}`,
      summary: `HTTP ${w.statusCode} · Token ${w.endpoint.token}`,
      actor: w.endpoint.token,
      latencyMs: w.processingMs,
      traceId: `trc_wh_${w.id.slice(-8)}`,
      metadata: {
        webhookEventId: w.id,
        statusCode: w.statusCode,
        processingMs: w.processingMs,
        payloadPreview: w.payloadJson.slice(0, 220),
      },
    })),
    ...audits.map((a) => ({
      id: `au_${a.id}`,
      timestamp: a.createdAt.toISOString(),
      stream: "AUDIT" as const,
      severity: "INFO" as const,
      title: `Audit: ${a.action}`,
      summary: `${a.resourceType} action by ${a.actorEmail} (${a.ipAddress})`,
      actor: a.actorEmail,
      latencyMs: null,
      traceId: `trc_au_${a.id.slice(-8)}`,
      metadata: {
        auditId: a.id,
        resourceType: a.resourceType,
        resourceId: a.resourceId,
        ipAddress: a.ipAddress,
        details: a.metadataJson,
      },
    })),
    ...tokenUsage.map((t) => ({
      id: `fn_${t.id}`,
      timestamp: t.createdAt.toISOString(),
      stream: "FINOPS" as const,
      severity: t.costUsd > 35 ? ("WARN" as const) : ("INFO" as const),
      title: `LLM Trace: ${t.model}`,
      summary: `${t.sourceType} · ${t.sourceName} · $${t.costUsd.toFixed(2)} (${Math.round((t.inputTokens + t.outputTokens) / 1000)}k tok)`,
      actor: t.sourceType,
      latencyMs: t.latencyMs,
      traceId: `trc_fn_${t.id.slice(-8)}`,
      metadata: {
        model: t.model,
        sourceName: t.sourceName,
        inputTokens: t.inputTokens,
        outputTokens: t.outputTokens,
        cachedTokens: t.cachedTokens,
        costUsd: t.costUsd,
      },
    })),
  ];

  unified.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const filtered = filterUnifiedLogs(unified, {
    query,
    stream,
    severity,
    limit: 100,
  });

  return NextResponse.json(filtered);
}
