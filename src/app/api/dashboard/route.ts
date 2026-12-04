import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const daysParam = Number(req.nextUrl.searchParams.get("days") || "30");
  const days = [7, 30, 90].includes(daysParam) ? daysParam : 30;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [metrics, workflows, openAnomalies, leads, recentRuns, recentWebhooks, recentAudits] =
    await Promise.all([
      prisma.metricPoint.findMany({
        where: { workspaceId: ctx.workspace.id, timestamp: { gte: since } },
        orderBy: { timestamp: "asc" },
      }),
      prisma.workflow.findMany({
        where: { workspaceId: ctx.workspace.id },
        orderBy: { runCount: "desc" },
        take: 6,
      }),
      prisma.anomaly.findMany({
        where: { workspaceId: ctx.workspace.id, status: { not: "RESOLVED" } },
        orderBy: { detectedAt: "desc" },
        take: 5,
      }),
      prisma.lead.findMany({
        where: { workspaceId: ctx.workspace.id },
        select: { stage: true, value: true, aiScore: true },
      }),
      prisma.workflowRun.findMany({
        where: { workspaceId: ctx.workspace.id },
        include: { workflow: { select: { name: true } } },
        orderBy: { startedAt: "desc" },
        take: 8,
      }),
      prisma.webhookEvent.findMany({
        where: { workspaceId: ctx.workspace.id },
        include: { endpoint: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.auditLog.findMany({
        where: { workspaceId: ctx.workspace.id },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
    ]);

  const totalIncoming = metrics.reduce((s, m) => s + m.incomingOps, 0);
  const totalAutomated = metrics.reduce((s, m) => s + m.automatedRuns, 0);
  const totalFailed = metrics.reduce((s, m) => s + m.failedRuns, 0);
  const totalRevenue = metrics.reduce((s, m) => s + m.revenue, 0);
  const totalHoursSaved = metrics.reduce((s, m) => s + m.hoursSaved, 0);
  const avgLatencyMs =
    metrics.length > 0
      ? Math.round(metrics.reduce((s, m) => s + m.avgLatencyMs, 0) / metrics.length)
      : 165;

  const openPipelineValue = leads
    .filter((l) => l.stage !== "LOST")
    .reduce((s, l) => s + l.value, 0);

  const realtimeFeed = [
    ...recentRuns.map((r) => ({
      id: `run_${r.id}`,
      kind: "workflow" as const,
      title: r.workflow.name,
      detail: `${r.status} in ${r.durationMs}ms (${r.triggeredBy})`,
      status: r.status,
      timestamp: r.startedAt.toISOString(),
    })),
    ...recentWebhooks.map((w) => ({
      id: `wh_${w.id}`,
      kind: "webhook" as const,
      title: w.endpoint.name,
      detail: `HTTP ${w.statusCode} · ${w.processingMs}ms`,
      status: "SUCCESS",
      timestamp: w.createdAt.toISOString(),
    })),
    ...recentAudits.map((a) => ({
      id: `aud_${a.id}`,
      kind: "audit" as const,
      title: a.action,
      detail: `${a.resourceType} by ${a.actorEmail}`,
      status: "INFO",
      timestamp: a.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 12);

  return NextResponse.json({
    days,
    kpis: {
      totalIncoming,
      totalAutomated,
      automationRatePct:
        totalIncoming > 0 ? Math.round((totalAutomated / totalIncoming) * 1000) / 10 : 0,
      totalFailed,
      totalRevenue: Math.round(totalRevenue),
      totalHoursSaved: Math.round(totalHoursSaved),
      avgLatencyMs,
      openPipelineValue: Math.round(openPipelineValue),
      activeLeadsCount: leads.length,
      activeWorkflowsCount: workflows.filter((w) => w.status === "ACTIVE").length,
    },
    series: metrics.map((m) => ({
      date: m.timestamp.toISOString().slice(0, 10),
      label: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(
        m.timestamp
      ),
      incomingOps: m.incomingOps,
      automatedRuns: m.automatedRuns,
      revenue: Math.round(m.revenue),
      hoursSaved: Math.round(m.hoursSaved * 10) / 10,
      avgLatencyMs: m.avgLatencyMs,
      failedRuns: m.failedRuns,
    })),
    workflows,
    openAnomalies,
    realtimeFeed,
  });
}
