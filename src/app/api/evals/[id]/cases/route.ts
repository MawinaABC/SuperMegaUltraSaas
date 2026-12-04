import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const dataset = await prisma.evalDataset.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!dataset) {
    return NextResponse.json({ error: "Dataset not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const inputPrompt = typeof body.inputPrompt === "string" ? body.inputPrompt.trim() : "";
  const expectedKeywords =
    typeof body.expectedKeywords === "string" ? body.expectedKeywords.trim() : "";
  const expectedCategory =
    typeof body.expectedCategory === "string" && body.expectedCategory.trim()
      ? body.expectedCategory.trim()
      : "custom";
  const maxLatencyMs =
    typeof body.maxLatencyMs === "number"
      ? Math.min(5000, Math.max(100, Math.round(body.maxLatencyMs)))
      : 700;

  if (!inputPrompt || !expectedKeywords) {
    return NextResponse.json(
      { error: "Prompt and expected keywords are required." },
      { status: 400 }
    );
  }

  const evalCase = await prisma.evalCase.create({
    data: {
      datasetId: dataset.id,
      inputPrompt,
      expectedKeywords,
      expectedCategory,
      maxLatencyMs,
    },
  });

  return NextResponse.json({ evalCase }, { status: 201 });
}
