import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PublicShareView } from "@/components/marketing/PublicShareView";

export const dynamic = "force-dynamic";

export default async function PublicSharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const link = await prisma.shareLink.findUnique({
    where: { token },
    include: { workspace: true },
  });

  if (!link || !link.isActive) {
    notFound();
  }

  const updatedLink = await prisma.shareLink.update({
    where: { id: link.id },
    data: { viewCount: { increment: 1 } },
  });

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [metrics, workflows, incidents] = await Promise.all([
    prisma.metricPoint.findMany({
      where: { workspaceId: link.workspaceId, timestamp: { gte: since } },
      orderBy: { timestamp: "asc" },
    }),
    prisma.workflow.findMany({
      where: { workspaceId: link.workspaceId, status: "ACTIVE" },
      orderBy: { runCount: "desc" },
      take: 6,
      select: { id: true, name: true, status: true, runCount: true, successRate: true },
    }),
    prisma.statusIncident.findMany({
      where: { workspaceId: link.workspaceId },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        title: true,
        severity: true,
        status: true,
        component: true,
        message: true,
        createdAt: true,
      },
    }),
  ]);

  const kpis = {
    totalIncoming: metrics.reduce((s, m) => s + m.incomingOps, 0),
    totalAutomated: metrics.reduce((s, m) => s + m.automatedRuns, 0),
    totalRevenue: Math.round(metrics.reduce((s, m) => s + m.revenue, 0)),
    totalHoursSaved: Math.round(metrics.reduce((s, m) => s + m.hoursSaved, 0)),
    avgLatencyMs: metrics.length
      ? Math.round(metrics.reduce((s, m) => s + m.avgLatencyMs, 0) / metrics.length)
      : 150,
  };

  return (
    <PublicShareView
      title={link.title}
      workspaceName={link.workspace.name}
      viewCount={updatedLink.viewCount}
      showRevenue={link.showRevenue}
      showWorkflows={link.showWorkflows}
      kpis={kpis}
      series={metrics.map((m) => ({
        label: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(
          m.timestamp
        ),
        incomingOps: m.incomingOps,
        revenue: Math.round(m.revenue),
      }))}
      workflows={workflows}
      incidents={incidents.map((inc) => ({
        ...inc,
        createdAt: inc.createdAt.toISOString(),
      }))}
    />
  );
}
