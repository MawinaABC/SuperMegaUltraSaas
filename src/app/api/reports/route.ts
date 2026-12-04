import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const reports = await prisma.report.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ reports });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const title = String(body?.title ?? "Executive AI Operations Snapshot").trim();
  const type = String(body?.type ?? "EXECUTIVE");
  const schedule = String(body?.schedule ?? "WEEKLY");

  const [metrics, leads, anomalies, workflows] = await Promise.all([
    prisma.metricPoint.findMany({ where: { workspaceId: ctx.workspace.id }, take: 30, orderBy: { timestamp: "desc" } }),
    prisma.lead.findMany({ where: { workspaceId: ctx.workspace.id } }),
    prisma.anomaly.findMany({ where: { workspaceId: ctx.workspace.id } }),
    prisma.workflow.findMany({ where: { workspaceId: ctx.workspace.id } }),
  ]);

  const totalOps = metrics.reduce((s, m) => s + m.incomingOps, 0);
  const hoursSaved = Math.round(metrics.reduce((s, m) => s + m.hoursSaved, 0));
  const pipelineValueUsd = Math.round(leads.reduce((s, l) => s + l.value, 0));

  const summary = {
    generatedAt: new Date().toISOString(),
    totalOps,
    hoursSaved,
    estimatedSavingsUsd: hoursSaved * 75,
    activeWorkflows: workflows.filter((w) => w.status === "ACTIVE").length,
    pipelineValueUsd,
    openAnomalies: anomalies.filter((a) => a.status !== "RESOLVED").length,
  };

  const report = await prisma.report.create({
    data: {
      workspaceId: ctx.workspace.id,
      title,
      type,
      schedule,
      summaryJson: JSON.stringify(summary),
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "report.generated",
    resourceType: "Report",
    resourceId: report.id,
    metadata: { title, type, schedule },
  });

  return NextResponse.json({ report }, { status: 201 });
}
