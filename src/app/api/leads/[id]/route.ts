import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";

const patchSchema = z.object({
  stage: z.enum(["NEW", "QUALIFIED", "PROPOSAL", "WON", "LOST"]).optional(),
  value: z.number().min(0).optional(),
  role: z.string().max(80).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.lead.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  const updated = await prisma.lead.update({
    where: { id },
    data: {
      ...(parsed.data.stage ? { stage: parsed.data.stage } : {}),
      ...(parsed.data.value !== undefined ? { value: parsed.data.value } : {}),
      ...(parsed.data.role ? { role: parsed.data.role } : {}),
      lastContactAt: new Date(),
    },
    include: { activities: { orderBy: { createdAt: "desc" }, take: 10 } },
  });

  if (parsed.data.stage && parsed.data.stage !== existing.stage) {
    await prisma.leadActivity.create({
      data: {
        leadId: id,
        type: "STAGE_CHANGE",
        summary: `Stage moved from ${existing.stage} → ${parsed.data.stage} by ${ctx.user.name}.`,
      },
    });
  }

  return NextResponse.json({ lead: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.lead.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  await prisma.lead.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
