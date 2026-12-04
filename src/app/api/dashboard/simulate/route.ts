import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { executeWorkflowInDb } from "@/lib/workflow-engine";

export async function POST() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const incomingBurst = 2850 + Math.floor(Math.random() * 900);
    const automatedBurst = Math.round(incomingBurst * 0.64);

    const metric = await prisma.metricPoint.create({
      data: {
        workspaceId: ctx.workspace.id,
        timestamp: new Date(),
        incomingOps: incomingBurst,
        automatedRuns: automatedBurst,
        activeLeads: 1200 + Math.floor(Math.random() * 250),
        failedRuns: Math.random() > 0.7 ? 1 : 0,
        revenue: 6400 + Math.floor(Math.random() * 2200),
        avgLatencyMs: 128 + Math.floor(Math.random() * 48),
        hoursSaved: Math.round(automatedBurst * 0.045 * 10) / 10,
      },
    });

    const activeWorkflow = await prisma.workflow.findFirst({
      where: { workspaceId: ctx.workspace.id, status: "ACTIVE" },
      orderBy: { runCount: "desc" },
    });

    let run = null;
    if (activeWorkflow) {
      run = await executeWorkflowInDb({
        workflowId: activeWorkflow.id,
        workspaceId: ctx.workspace.id,
        triggeredBy: "traffic-simulator",
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        inputPayload: {
          event: "burst.simulated",
          incomingOps: incomingBurst,
          seats: 95,
          source: "Command Center",
        },
      });
    }

    return NextResponse.json({
      ok: true,
      metric,
      runId: run?.id ?? null,
      workflowName: activeWorkflow?.name ?? null,
    });
  } catch (err) {
    console.error("Simulate error:", err);
    return NextResponse.json({ error: "Simulation failed" }, { status: 500 });
  }
}
