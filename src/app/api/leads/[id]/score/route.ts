import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { computeAiLeadScore } from "@/lib/lead-scoring";
import { emitWorkspaceEvent } from "@/lib/event-bus";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const lead = await prisma.lead.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const scored = computeAiLeadScore({
    role: lead.role,
    value: lead.value,
    source: lead.source,
    stage: lead.stage,
  });

  const updated = await prisma.lead.update({
    where: { id },
    data: {
      aiScore: scored.score,
      aiReasoning: scored.reasoning,
      activities: {
        create: {
          type: "AI_SCORE",
          summary: `Re-scored by Zifon Neural Engine: ${scored.score}/100 — ${scored.reasoning}`,
        },
      },
    },
    include: { activities: { orderBy: { createdAt: "desc" }, take: 10 } },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "lead",
    title: `AI Lead Scored: ${updated.company}`,
    detail: `${updated.name} scored ${scored.score}/100`,
    status: "SUCCESS",
  });

  return NextResponse.json({ lead: updated });
}
