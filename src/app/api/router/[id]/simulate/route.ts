import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { simulateGatewayRequest, type RouteTarget } from "@/lib/model-router";
import { emitWorkspaceEvent } from "@/lib/event-bus";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const route = await prisma.modelRoute.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!route) return NextResponse.json({ error: "Route not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const prompt =
    typeof body.prompt === "string" && body.prompt.trim()
      ? body.prompt.trim()
      : "Summarize enterprise Q4 pipeline risks and top remediation workflows.";
  const simulatePrimaryOutage = Boolean(body.simulatePrimaryOutage);

  let targets: RouteTarget[] = [];
  try {
    targets = JSON.parse(route.targetsJson || "[]");
  } catch {
    targets = [];
  }

  const result = simulateGatewayRequest(
    {
      name: route.name,
      strategy: route.strategy,
      targets,
      fallbackModel: route.fallbackModel,
    },
    prompt,
    { simulatePrimaryOutage, seed: Date.now() % 10000 }
  );

  const updated = await prisma.modelRoute.update({
    where: { id: route.id },
    data: {
      requestsCount: { increment: 1 },
      failoverCount: result.failoverTriggered ? { increment: 1 } : undefined,
      avgLatencyMs: Math.round((route.avgLatencyMs * 4 + result.latencyMs) / 5),
    },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "metric",
    title: `Gateway Routed: ${route.slug}`,
    detail: `${result.selectedModel} (${result.latencyMs}ms)${result.failoverTriggered ? " · FAILOVER" : ""}`,
    status: result.failoverTriggered ? "WARNING" : "SUCCESS",
  });

  return NextResponse.json({ result, route: updated });
}
