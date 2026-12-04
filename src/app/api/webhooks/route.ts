import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [endpoints, events, workflows] = await Promise.all([
    prisma.webhookEndpoint.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { events: true } } },
    }),
    prisma.webhookEvent.findMany({
      where: { workspaceId: ctx.workspace.id },
      include: { endpoint: { select: { name: true, token: true } } },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.workflow.findMany({
      where: { workspaceId: ctx.workspace.id },
      select: { id: true, name: true },
    }),
  ]);

  return NextResponse.json({ endpoints, events, workflows });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const name = String(body?.name ?? "").trim();
  const targetWorkflowId = body?.targetWorkflowId ? String(body.targetWorkflowId) : null;
  if (!name) return NextResponse.json({ error: "Endpoint name required" }, { status: 400 });

  const token = `whk_zifon_${crypto.randomBytes(8).toString("hex")}`;
  const endpoint = await prisma.webhookEndpoint.create({
    data: {
      workspaceId: ctx.workspace.id,
      name,
      token,
      targetWorkflowId,
      isActive: true,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "webhook.endpoint_created",
    resourceType: "WebhookEndpoint",
    resourceId: endpoint.id,
    metadata: { name, targetWorkflowId },
  });

  return NextResponse.json({ endpoint }, { status: 201 });
}
