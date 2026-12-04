import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { describeCron, getNextCronRuns, isValidCron } from "@/lib/cron-parser";
import { recordAuditLog } from "@/lib/audit";

const VALID_STATUSES = new Set(["ACTIVE", "PAUSED", "DRAFT"]);

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.workflow.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) return NextResponse.json({ error: "Workflow not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const data: { scheduleCron?: string | null; status?: string; triggerType?: string } = {};

  if (typeof body.scheduleCron === "string") {
    const trimmed = body.scheduleCron.trim();
    if (!trimmed) {
      data.scheduleCron = null;
    } else {
      if (!isValidCron(trimmed)) {
        return NextResponse.json(
          { error: "Invalid 5-field cron expression (expected e.g. '30 8 * * 1-5')" },
          { status: 400 }
        );
      }
      data.scheduleCron = trimmed;
      data.triggerType = "SCHEDULE";
    }
  }

  if (typeof body.status === "string" && VALID_STATUSES.has(body.status)) {
    data.status = body.status;
  }

  const updated = await prisma.workflow.update({
    where: { id: existing.id },
    data,
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "schedule.updated",
    resourceType: "Workflow",
    resourceId: updated.id,
    metadata: {
      workflowName: updated.name,
      scheduleCron: updated.scheduleCron,
      status: updated.status,
    },
  });

  return NextResponse.json({
    workflow: {
      ...updated,
      cronDescription: updated.scheduleCron ? describeCron(updated.scheduleCron) : null,
      nextRuns: updated.scheduleCron ? getNextCronRuns(updated.scheduleCron, 5) : [],
    },
  });
}
