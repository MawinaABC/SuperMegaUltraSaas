import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const createSchema = z.object({
  name: z.string().min(2).max(120),
  category: z.string().max(60).optional(),
  systemPrompt: z.string().min(5).max(4000),
  userTemplate: z.string().min(3).max(4000),
  model: z.string().optional(),
  temperature: z.number().min(0).max(1).optional(),
});

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const prompts = await prisma.promptTemplate.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { updatedAt: "desc" },
    include: {
      benchmarks: {
        orderBy: { createdAt: "desc" },
        take: 8,
      },
    },
  });

  return NextResponse.json({ prompts });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid prompt template" },
      { status: 400 }
    );
  }

  const prompt = await prisma.promptTemplate.create({
    data: {
      workspaceId: ctx.workspace.id,
      name: parsed.data.name.trim(),
      category: parsed.data.category?.trim() || "Custom AI",
      systemPrompt: parsed.data.systemPrompt.trim(),
      userTemplate: parsed.data.userTemplate.trim(),
      model: parsed.data.model || "zifon-neural-v4",
      temperature: parsed.data.temperature ?? 0.3,
    },
    include: { benchmarks: true },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "prompt.created",
    resourceType: "PromptTemplate",
    resourceId: prompt.id,
    metadata: { name: prompt.name },
  });

  return NextResponse.json({ prompt }, { status: 201 });
}
