import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { estimateRetentionCompliance } from "@/lib/data-governance";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [policy, erasures, auditLogs, workflowRuns, webhookEvents, guardrailIncidents, leads] =
    await Promise.all([
      prisma.dataRetentionPolicy.upsert({
        where: { workspaceId: ctx.workspace.id },
        update: {},
        create: {
          workspaceId: ctx.workspace.id,
          auditLogDays: 365,
          workflowRunDays: 90,
          webhookEventDays: 60,
          guardrailLogDays: 180,
          autoPurgeEnabled: true,
        },
      }),
      prisma.erasureRequest.findMany({
        where: { workspaceId: ctx.workspace.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      prisma.auditLog.count({ where: { workspaceId: ctx.workspace.id } }),
      prisma.workflowRun.count({ where: { workspaceId: ctx.workspace.id } }),
      prisma.webhookEvent.count({ where: { workspaceId: ctx.workspace.id } }),
      prisma.guardrailIncident.count({ where: { workspaceId: ctx.workspace.id } }),
      prisma.lead.count({ where: { workspaceId: ctx.workspace.id } }),
    ]);

  const counts = { auditLogs, workflowRuns, webhookEvents, guardrailIncidents, leads };
  const compliance = estimateRetentionCompliance(counts, policy);

  return NextResponse.json({ policy, erasures, counts, compliance });
}

export async function PATCH(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const clampDays = (val: unknown, fallback: number) =>
    typeof val === "number" ? Math.min(3650, Math.max(7, Math.round(val))) : fallback;

  const policy = await prisma.dataRetentionPolicy.upsert({
    where: { workspaceId: ctx.workspace.id },
    update: {
      auditLogDays: clampDays(body.auditLogDays, 365),
      workflowRunDays: clampDays(body.workflowRunDays, 90),
      webhookEventDays: clampDays(body.webhookEventDays, 60),
      guardrailLogDays: clampDays(body.guardrailLogDays, 180),
      autoPurgeEnabled:
        typeof body.autoPurgeEnabled === "boolean" ? body.autoPurgeEnabled : true,
    },
    create: {
      workspaceId: ctx.workspace.id,
      auditLogDays: clampDays(body.auditLogDays, 365),
      workflowRunDays: clampDays(body.workflowRunDays, 90),
      webhookEventDays: clampDays(body.webhookEventDays, 60),
      guardrailLogDays: clampDays(body.guardrailLogDays, 180),
      autoPurgeEnabled:
        typeof body.autoPurgeEnabled === "boolean" ? body.autoPurgeEnabled : true,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "governance.retention_updated",
    resourceType: "DataRetentionPolicy",
    resourceId: policy.id,
    metadata: {
      auditLogDays: policy.auditLogDays,
      workflowRunDays: policy.workflowRunDays,
      autoPurgeEnabled: policy.autoPurgeEnabled,
    },
  });

  return NextResponse.json({ policy });
}
