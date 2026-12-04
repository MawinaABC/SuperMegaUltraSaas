import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { computeAiLeadScore } from "@/lib/lead-scoring";

const createLeadSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  company: z.string().min(1).max(100),
  role: z.string().max(80).optional(),
  stage: z.enum(["NEW", "QUALIFIED", "PROPOSAL", "WON", "LOST"]).optional(),
  value: z.number().min(0).optional(),
  source: z.string().max(60).optional(),
});

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const leads = await prisma.lead.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: [{ aiScore: "desc" }, { createdAt: "desc" }],
    include: {
      activities: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });

  return NextResponse.json({ leads });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = createLeadSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid lead" }, { status: 400 });
  }

  const value = parsed.data.value ?? 24000;
  const stage = parsed.data.stage ?? "NEW";
  const scored = computeAiLeadScore({
    role: parsed.data.role,
    value,
    source: parsed.data.source,
    stage,
  });

  const lead = await prisma.lead.create({
    data: {
      workspaceId: ctx.workspace.id,
      name: parsed.data.name.trim(),
      email: parsed.data.email.toLowerCase().trim(),
      company: parsed.data.company.trim(),
      role: parsed.data.role?.trim() || "Decision Maker",
      stage,
      value,
      aiScore: scored.score,
      aiReasoning: scored.reasoning,
      source: parsed.data.source?.trim() || "Inbound",
      activities: {
        create: {
          type: "AI_SCORE",
          summary: `Lead created and auto-scored at ${scored.score}/100 by Zifon Neural ICP.`,
        },
      },
    },
    include: { activities: true },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "lead.created",
    resourceType: "Lead",
    resourceId: lead.id,
    metadata: { company: lead.company, value: lead.value, aiScore: lead.aiScore },
  });

  return NextResponse.json({ lead }, { status: 201 });
}
