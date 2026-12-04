import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";

const VALID_STATUSES = new Set(["INVESTIGATING", "IDENTIFIED", "MONITORING", "RESOLVED"]);

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.statusIncident.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Incident not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const nextStatus =
    typeof body.status === "string" && VALID_STATUSES.has(body.status)
      ? body.status
      : existing.status;
  const nextMessage =
    typeof body.message === "string" && body.message.trim()
      ? body.message.trim()
      : existing.message;

  const updated = await prisma.statusIncident.update({
    where: { id: existing.id },
    data: {
      status: nextStatus,
      message: nextMessage,
      resolvedAt: nextStatus === "RESOLVED" ? new Date() : null,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "status.incident_updated",
    resourceType: "StatusIncident",
    resourceId: updated.id,
    metadata: { title: updated.title, status: updated.status },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "audit",
    title: `Incident ${updated.status}`,
    detail: updated.title,
    status: updated.status === "RESOLVED" ? "SUCCESS" : "WARNING",
  });

  return NextResponse.json({ incident: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.statusIncident.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Incident not found" }, { status: 404 });
  }

  await prisma.statusIncident.delete({ where: { id: existing.id } });
  return NextResponse.json({ deleted: true });
}
