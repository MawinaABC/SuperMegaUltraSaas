import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";

const VALID_SEVERITIES = new Set(["MINOR", "MAJOR", "MAINTENANCE"]);
const VALID_STATUSES = new Set(["INVESTIGATING", "IDENTIFIED", "MONITORING", "RESOLVED"]);

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [incidents, primaryShareLink] = await Promise.all([
    prisma.statusIncident.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.shareLink.findFirst({
      where: { workspaceId: ctx.workspace.id, isActive: true },
      orderBy: { createdAt: "asc" },
      select: { token: true, title: true },
    }),
  ]);

  return NextResponse.json({ incidents, primaryShareLink });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const component =
    typeof body.component === "string" && body.component.trim()
      ? body.component.trim()
      : "Workflow Execution Engine";
  const severity =
    typeof body.severity === "string" && VALID_SEVERITIES.has(body.severity)
      ? body.severity
      : "MINOR";
  const status =
    typeof body.status === "string" && VALID_STATUSES.has(body.status)
      ? body.status
      : "INVESTIGATING";

  if (!title || !message) {
    return NextResponse.json({ error: "Title and message are required." }, { status: 400 });
  }

  const incident = await prisma.statusIncident.create({
    data: {
      workspaceId: ctx.workspace.id,
      title,
      message,
      component,
      severity,
      status,
      resolvedAt: status === "RESOLVED" ? new Date() : null,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "status.incident_created",
    resourceType: "StatusIncident",
    resourceId: incident.id,
    metadata: { title, severity, status, component },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "audit",
    title: `Status Notice: ${title}`,
    detail: `${severity} · ${status} · ${component}`,
    status: status === "RESOLVED" ? "SUCCESS" : "WARNING",
  });

  return NextResponse.json({ incident }, { status: 201 });
}
