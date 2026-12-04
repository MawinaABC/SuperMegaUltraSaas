import { NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { describeCron, getNextCronRuns } from "@/lib/cron-parser";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [workflows, recentRuns] = await Promise.all([
    prisma.workflow.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        category: true,
        status: true,
        triggerType: true,
        scheduleCron: true,
        runCount: true,
        successRate: true,
        avgDurationMs: true,
        lastRunAt: true,
      },
    }),
    prisma.workflowRun.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { startedAt: "desc" },
      take: 12,
      include: { workflow: { select: { name: true } } },
    }),
  ]);

  const scheduledWorkflows = workflows
    .filter((w) => Boolean(w.scheduleCron))
    .map((w) => ({
      ...w,
      cronDescription: describeCron(w.scheduleCron!),
      nextRuns: getNextCronRuns(w.scheduleCron!, 5),
    }));

  const unscheduledWorkflows = workflows.filter((w) => !w.scheduleCron);

  return NextResponse.json({
    scheduledWorkflows,
    unscheduledWorkflows,
    recentRuns: recentRuns.map((r) => ({
      id: r.id,
      workflowId: r.workflowId,
      workflowName: r.workflow.name,
      status: r.status,
      triggeredBy: r.triggeredBy,
      durationMs: r.durationMs,
      tokensUsed: r.tokensUsed,
      startedAt: r.startedAt,
    })),
  });
}
