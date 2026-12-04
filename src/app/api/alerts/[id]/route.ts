import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.alertRule.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) return NextResponse.json({ error: "Alert rule not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const data: { enabled?: boolean; threshold?: number } = {};
  if (typeof body.enabled === "boolean") data.enabled = body.enabled;
  if (typeof body.threshold === "number") data.threshold = body.threshold;

  const rule = await prisma.alertRule.update({
    where: { id: existing.id },
    data,
  });

  return NextResponse.json({ rule });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.alertRule.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) return NextResponse.json({ error: "Alert rule not found" }, { status: 404 });

  await prisma.alertRule.delete({ where: { id: existing.id } });
  return NextResponse.json({ deleted: true });
}
