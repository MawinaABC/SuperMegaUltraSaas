import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { runPromptBenchmark } from "@/lib/prompt-engine";
import { emitWorkspaceEvent } from "@/lib/event-bus";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const template = await prisma.promptTemplate.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!template) return NextResponse.json({ error: "Prompt not found" }, { status: 404 });

  const body = await req.json();
  const variables: Record<string, string> =
    body?.variables && typeof body.variables === "object" ? body.variables : {};
  const modelA = String(body?.modelA || template.model || "zifon-neural-v4");
  const modelB = String(body?.modelB || "zifon-reasoner-pro");

  const result = runPromptBenchmark({
    systemPrompt: body?.systemPrompt ? String(body.systemPrompt) : template.systemPrompt,
    userTemplate: body?.userTemplate ? String(body.userTemplate) : template.userTemplate,
    variables,
    modelA,
    modelB,
    temperature: typeof body?.temperature === "number" ? body.temperature : template.temperature,
  });

  const benchmark = await prisma.promptBenchmark.create({
    data: {
      templateId: template.id,
      workspaceId: ctx.workspace.id,
      inputJson: JSON.stringify(variables),
      modelA: result.modelA,
      modelB: result.modelB,
      outputA: result.outputA,
      outputB: result.outputB,
      latencyAMs: result.latencyAMs,
      latencyBMs: result.latencyBMs,
      scoreA: result.scoreA,
      scoreB: result.scoreB,
      winner: result.winner,
    },
  });

  await prisma.promptTemplate.update({
    where: { id: template.id },
    data: {
      runCount: { increment: 1 },
      avgLatencyMs: Math.round((result.latencyAMs + result.latencyBMs) / 2),
      avgScore: Math.max(result.scoreA, result.scoreB),
    },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "prompt",
    title: `Prompt A/B Benchmark: ${template.name}`,
    detail: `Winner: ${result.winner} (${Math.max(result.scoreA, result.scoreB)}/100)`,
    status: "SUCCESS",
  });

  return NextResponse.json({ benchmark, result }, { status: 201 });
}
