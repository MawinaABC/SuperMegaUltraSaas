import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let policies = await prisma.rateLimitPolicy.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { routePattern: "asc" },
  });

  if (policies.length === 0) {
    await prisma.rateLimitPolicy.createMany({
      data: [
        { workspaceId: ctx.workspace.id, routePattern: "/api/v1/workflows", requestsPerMinute: 120, burstCapacity: 25, enabled: true },
        { workspaceId: ctx.workspace.id, routePattern: "/api/v1/router/complete", requestsPerMinute: 60, burstCapacity: 15, enabled: true },
        { workspaceId: ctx.workspace.id, routePattern: "/api/v1/flags/evaluate", requestsPerMinute: 600, burstCapacity: 80, enabled: true },
        { workspaceId: ctx.workspace.id, routePattern: "/api/webhooks/*", requestsPerMinute: 240, burstCapacity: 40, enabled: true },
      ],
    });
    policies = await prisma.rateLimitPolicy.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { routePattern: "asc" },
    });
  }

  return NextResponse.json({ policies });
}

export async function PATCH(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : "";
  const existing = await prisma.rateLimitPolicy.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Rate limit policy not found" }, { status: 404 });
  }

  const data: { requestsPerMinute?: number; burstCapacity?: number; enabled?: boolean } = {};
  if (typeof body.requestsPerMinute === "number") {
    data.requestsPerMinute = Math.min(10000, Math.max(5, Math.round(body.requestsPerMinute)));
  }
  if (typeof body.burstCapacity === "number") {
    data.burstCapacity = Math.min(500, Math.max(1, Math.round(body.burstCapacity)));
  }
  if (typeof body.enabled === "boolean") {
    data.enabled = body.enabled;
  }

  const policy = await prisma.rateLimitPolicy.update({
    where: { id: existing.id },
    data,
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "ratelimit.policy_updated",
    resourceType: "RateLimitPolicy",
    resourceId: policy.id,
    metadata: {
      routePattern: policy.routePattern,
      requestsPerMinute: policy.requestsPerMinute,
      burstCapacity: policy.burstCapacity,
      enabled: policy.enabled,
    },
  });

  return NextResponse.json({ policy });
}
