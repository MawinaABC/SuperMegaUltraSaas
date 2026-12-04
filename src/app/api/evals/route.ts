import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const datasets = await prisma.evalDataset.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "asc" },
    include: {
      cases: { orderBy: { createdAt: "asc" } },
      runs: { orderBy: { createdAt: "desc" }, take: 8 },
    },
  });

  return NextResponse.json({ datasets });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description =
    typeof body.description === "string" && body.description.trim()
      ? body.description.trim()
      : "Golden regression evaluation dataset for production AI pipelines.";
  const targetModel =
    typeof body.targetModel === "string" && body.targetModel.trim()
      ? body.targetModel.trim()
      : "zifon-ultra-4";
  const passThresholdPct =
    typeof body.passThresholdPct === "number"
      ? Math.min(100, Math.max(50, body.passThresholdPct))
      : 80;

  if (!name) {
    return NextResponse.json({ error: "Dataset name is required" }, { status: 400 });
  }

  const dataset = await prisma.evalDataset.create({
    data: {
      workspaceId: ctx.workspace.id,
      name,
      description,
      targetModel,
      passThresholdPct,
      cases: {
        create: [
          {
            inputPrompt: `Evaluate baseline compliance and automation routing accuracy for ${name}.`,
            expectedKeywords: "verified,policy,routing,audit",
            expectedCategory: "baseline",
            maxLatencyMs: 650,
          },
        ],
      },
    },
    include: { cases: true, runs: true },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "evals.dataset_created",
    resourceType: "EvalDataset",
    resourceId: dataset.id,
    metadata: { name, targetModel, passThresholdPct },
  });

  return NextResponse.json({ dataset }, { status: 201 });
}
