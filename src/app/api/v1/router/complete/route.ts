import { NextRequest, NextResponse } from "next/server";
import { authenticateApiKey } from "@/lib/api-key-auth";
import { prisma } from "@/lib/prisma";
import { simulateGatewayRequest, type RouteTarget } from "@/lib/model-router";

export async function POST(req: NextRequest) {
  const auth = await authenticateApiKey(req, "workflows:run");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => ({}));
  const routeSlug = typeof body.routeSlug === "string" ? body.routeSlug.trim() : "";
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const simulatePrimaryOutage = Boolean(body.simulatePrimaryOutage);

  if (!prompt) {
    return NextResponse.json({ error: "prompt is required" }, { status: 400 });
  }

  const route = routeSlug
    ? await prisma.modelRoute.findFirst({
        where: { workspaceId: auth.workspace.id, slug: routeSlug, enabled: true },
      })
    : await prisma.modelRoute.findFirst({
        where: { workspaceId: auth.workspace.id, enabled: true },
        orderBy: { createdAt: "asc" },
      });

  if (!route) {
    return NextResponse.json({ error: "No active model route found" }, { status: 404 });
  }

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

  await Promise.all([
    prisma.modelRoute.update({
      where: { id: route.id },
      data: {
        requestsCount: { increment: 1 },
        failoverCount: result.failoverTriggered ? { increment: 1 } : undefined,
      },
    }),
    prisma.tokenUsageRecord.create({
      data: {
        workspaceId: auth.workspace.id,
        sourceType: "WORKFLOW",
        sourceName: `Gateway: ${route.slug}`,
        model: result.selectedModel,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        cachedTokens: Math.round(result.inputTokens * 0.3),
        costUsd: result.estimatedCostUsd,
        latencyMs: result.latencyMs,
      },
    }),
  ]);

  return NextResponse.json({
    workspace: auth.workspace.slug,
    routeSlug: route.slug,
    strategy: route.strategy,
    ...result,
  });
}
