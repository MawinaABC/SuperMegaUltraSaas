import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";

const patchSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  category: z.string().max(60).optional(),
  systemPrompt: z.string().min(3).max(4000).optional(),
  userTemplate: z.string().min(3).max(4000).optional(),
  model: z.string().optional(),
  temperature: z.number().min(0).max(1).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.promptTemplate.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) return NextResponse.json({ error: "Prompt not found" }, { status: 404 });

  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

  const updated = await prisma.promptTemplate.update({
    where: { id },
    data: {
      ...parsed.data,
      version: { increment: 1 },
    },
    include: { benchmarks: { orderBy: { createdAt: "desc" }, take: 8 } },
  });

  return NextResponse.json({ prompt: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.promptTemplate.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) return NextResponse.json({ error: "Prompt not found" }, { status: 404 });

  await prisma.promptTemplate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
