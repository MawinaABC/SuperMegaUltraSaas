import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const createSchema = z.object({
  name: z.string().min(2).max(100),
  role: z.string().min(2).max(80),
  description: z.string().min(5).max(400),
  model: z.string().optional(),
  autonomyLevel: z.enum(["AUTONOMOUS", "SUPERVISED_HITL"]).optional(),
});

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [agents, missions] = await Promise.all([
    prisma.aiAgent.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { missionsCompleted: "desc" },
    }),
    prisma.agentMission.findMany({
      where: { workspaceId: ctx.workspace.id },
      include: { agent: { select: { id: true, name: true, role: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return NextResponse.json({ agents, missions });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid agent" },
      { status: 400 }
    );
  }

  const agent = await prisma.aiAgent.create({
    data: {
      workspaceId: ctx.workspace.id,
      name: parsed.data.name.trim(),
      role: parsed.data.role.trim(),
      description: parsed.data.description.trim(),
      model: parsed.data.model || "zifon-reasoner-pro",
      autonomyLevel: parsed.data.autonomyLevel || "SUPERVISED_HITL",
      toolsJson: JSON.stringify([
        "analytics.run_ols_forecast",
        "crm.query_top_opportunities",
        "rag.search_knowledge_base",
      ]),
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "agent.created",
    resourceType: "AiAgent",
    resourceId: agent.id,
    metadata: { name: agent.name, autonomyLevel: agent.autonomyLevel },
  });

  return NextResponse.json({ agent }, { status: 201 });
}
