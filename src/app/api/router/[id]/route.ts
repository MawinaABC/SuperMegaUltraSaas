import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

const VALID_STRATEGIES = new Set(["WEIGHTED", "LATENCY_FIRST", "COST_FIRST", "FAILOVER"]);

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.modelRoute.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) return NextResponse.json({ error: "Model route not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const data: {
    strategy?: string;
    targetsJson?: string;
    fallbackModel?: string;
    enabled?: boolean;
  } = {};

  if (typeof body.strategy === "string" && VALID_STRATEGIES.has(body.strategy)) {
    data.strategy = body.strategy;
  }
  if (Array.isArray(body.targets)) {
    data.targetsJson = JSON.stringify(body.targets);
  }
  if (typeof body.fallbackModel === "string" && body.fallbackModel.trim()) {
    data.fallbackModel = body.fallbackModel.trim();
  }
  if (typeof body.enabled === "boolean") {
    data.enabled = body.enabled;
  }

  const route = await prisma.modelRoute.update({
    where: { id: existing.id },
    data,
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "router.policy_updated",
    resourceType: "ModelRoute",
    resourceId: route.id,
    metadata: { slug: route.slug, strategy: route.strategy, enabled: route.enabled },
  });

  return NextResponse.json({ route });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.modelRoute.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) return NextResponse.json({ error: "Model route not found" }, { status: 404 });

  await prisma.modelRoute.delete({ where: { id: existing.id } });
  return NextResponse.json({ deleted: true });
}
