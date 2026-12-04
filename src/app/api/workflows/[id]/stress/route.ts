import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";
import { runSyntheticStressBatch } from "@/lib/stress-engine";
import type { GraphNode, GraphEdge } from "@/lib/workflow-engine";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const workflow = await prisma.workflow.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });

  if (!workflow) {
    return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const iterations =
    typeof body.iterations === "number" ? Math.min(50, Math.max(5, Math.round(body.iterations))) : 25;
  const chaosFaultRate =
    typeof body.chaosFaultRate === "number"
      ? Math.min(0.3, Math.max(0, body.chaosFaultRate))
      : 0.05;

  let nodes: GraphNode[] = [];
  let edges: GraphEdge[] = [];
  try {
    nodes = JSON.parse(workflow.nodesJson || "[]");
    edges = JSON.parse(workflow.edgesJson || "[]");
  } catch {
    return NextResponse.json({ error: "Invalid workflow graph JSON" }, { status: 400 });
  }

  const report = runSyntheticStressBatch(nodes, edges, {
    iterations,
    chaosFaultRate,
    seed: Date.now() % 100000,
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "workflow.stress_benchmark",
    resourceType: "Workflow",
    resourceId: workflow.id,
    metadata: {
      workflowName: workflow.name,
      iterations: report.iterations,
      chaosFaultRate,
      p95Ms: report.percentiles.p95Ms,
      slaPct: report.slaPct,
    },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "workflow",
    title: `Stress Benchmark: ${workflow.name}`,
    detail: `${report.iterations} runs · P95 ${report.percentiles.p95Ms}ms · ${report.slaPct}% SLA`,
    status: report.slaPct >= 95 ? "SUCCESS" : "WARNING",
  });

  return NextResponse.json({ report });
}
