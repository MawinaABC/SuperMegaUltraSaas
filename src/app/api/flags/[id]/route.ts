import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const patchSchema = z.object({
  enabled: z.boolean().optional(),
  rolloutPct: z.number().min(0).max(100).optional(),
  rulesJson: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.featureFlag.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) return NextResponse.json({ error: "Flag not found" }, { status: 404 });

  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

  const updated = await prisma.featureFlag.update({
    where: { id },
    data: parsed.data,
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "flag.updated",
    resourceType: "FeatureFlag",
    resourceId: id,
    metadata: { key: existing.key, ...parsed.data },
  });

  return NextResponse.json({ flag: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.featureFlag.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) return NextResponse.json({ error: "Flag not found" }, { status: 404 });

  await prisma.featureFlag.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
