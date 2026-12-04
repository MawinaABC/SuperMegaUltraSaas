import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { simulateBurstTraffic } from "@/lib/rate-limiter";
import { emitWorkspaceEvent } from "@/lib/event-bus";

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const policyId = typeof body.policyId === "string" ? body.policyId : "";
  const burstRequests =
    typeof body.burstRequests === "number" ? Math.min(100, Math.max(5, Math.round(body.burstRequests))) : 40;

  const policy = policyId
    ? await prisma.rateLimitPolicy.findFirst({
        where: { id: policyId, workspaceId: ctx.workspace.id },
      })
    : await prisma.rateLimitPolicy.findFirst({
        where: { workspaceId: ctx.workspace.id },
        orderBy: { routePattern: "asc" },
      });

  if (!policy) {
    return NextResponse.json({ error: "Rate limit policy not found" }, { status: 404 });
  }

  const result = simulateBurstTraffic(
    burstRequests,
    policy.requestsPerMinute,
    policy.burstCapacity
  );

  const updated =
    result.throttled429 > 0
      ? await prisma.rateLimitPolicy.update({
          where: { id: policy.id },
          data: { blockedCount: { increment: result.throttled429 } },
        })
      : policy;

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "metric",
    title: `Burst Test: ${policy.routePattern}`,
    detail: `${result.allowed} OK (200) · ${result.throttled429} Throttled (429)`,
    status: result.throttled429 > 0 ? "WARNING" : "SUCCESS",
  });

  return NextResponse.json({ result, policy: updated });
}
