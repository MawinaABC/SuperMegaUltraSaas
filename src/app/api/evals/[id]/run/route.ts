import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { runEvalSuite } from "@/lib/evals-engine";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const dataset = await prisma.evalDataset.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
    include: { cases: { orderBy: { createdAt: "asc" } } },
  });
  if (!dataset) {
    return NextResponse.json({ error: "Dataset not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const model =
    typeof body.model === "string" && body.model.trim()
      ? body.model.trim()
      : dataset.targetModel;

  const summary = runEvalSuite(
    dataset.cases,
    model,
    dataset.passThresholdPct,
    dataset.lastPassRatePct
  );

  const run = await prisma.evalRun.create({
    data: {
      datasetId: dataset.id,
      workspaceId: ctx.workspace.id,
      model,
      baselinePassRate: dataset.lastPassRatePct,
      passRatePct: summary.passRatePct,
      avgScore: summary.avgScore,
      avgLatencyMs: summary.avgLatencyMs,
      passedCount: summary.passedCount,
      totalCount: summary.totalCount,
      regressionStatus: summary.regressionStatus,
      resultsJson: JSON.stringify(summary.results),
    },
  });

  await prisma.evalDataset.update({
    where: { id: dataset.id },
    data: {
      targetModel: model,
      lastPassRatePct: summary.passRatePct,
      lastRunAt: new Date(),
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "evals.suite_executed",
    resourceType: "EvalDataset",
    resourceId: dataset.id,
    metadata: {
      datasetName: dataset.name,
      model,
      passRatePct: summary.passRatePct,
      regressionStatus: summary.regressionStatus,
    },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "prompt",
    title: `Eval Suite: ${dataset.name}`,
    detail: `${model} · ${summary.passRatePct}% pass (${summary.regressionStatus})`,
    status: summary.regressionStatus === "REGRESSION" ? "WARNING" : "SUCCESS",
  });

  return NextResponse.json({ run, summary });
}
