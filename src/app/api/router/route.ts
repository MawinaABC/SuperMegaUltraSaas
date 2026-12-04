import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

const VALID_STRATEGIES = new Set(["WEIGHTED", "LATENCY_FIRST", "COST_FIRST", "FAILOVER"]);

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const routes = await prisma.modelRoute.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ routes });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const rawSlug =
    typeof body.slug === "string" && body.slug.trim() ? body.slug.trim() : name;
  const slug = rawSlug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const strategy =
    typeof body.strategy === "string" && VALID_STRATEGIES.has(body.strategy)
      ? body.strategy
      : "WEIGHTED";
  const fallbackModel =
    typeof body.fallbackModel === "string" && body.fallbackModel.trim()
      ? body.fallbackModel.trim()
      : "zifon-ops-fast";

  if (!name || !slug) {
    return NextResponse.json({ error: "Route name is required." }, { status: 400 });
  }

  const defaultTargets = Array.isArray(body.targets) && body.targets.length > 0
    ? body.targets
    : [
        { model: "zifon-ultra-4", weightPct: 70, maxLatencyMs: 650, circuitOpen: false },
        { model: "gpt-4.1", weightPct: 30, maxLatencyMs: 750, circuitOpen: false },
      ];

  const route = await prisma.modelRoute.create({
    data: {
      workspaceId: ctx.workspace.id,
      name,
      slug,
      strategy,
      targetsJson: JSON.stringify(defaultTargets),
      fallbackModel,
      enabled: true,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "router.policy_created",
    resourceType: "ModelRoute",
    resourceId: route.id,
    metadata: { name, slug, strategy, fallbackModel },
  });

  return NextResponse.json({ route }, { status: 201 });
}
