import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";

const VALID_TIERS = new Set(["MAX_QUALITY", "BALANCED", "ECO_TURBO"]);

export async function PATCH(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const data: {
    monthlyLimitUsd?: number;
    alertThresholdPct?: number;
    semanticCacheEnabled?: boolean;
    activeModelTier?: string;
  } = {};

  if (typeof body.monthlyLimitUsd === "number" && body.monthlyLimitUsd >= 100) {
    data.monthlyLimitUsd = Math.min(1_000_000, Math.round(body.monthlyLimitUsd));
  }
  if (typeof body.alertThresholdPct === "number") {
    data.alertThresholdPct = Math.min(100, Math.max(10, Math.round(body.alertThresholdPct)));
  }
  if (typeof body.semanticCacheEnabled === "boolean") {
    data.semanticCacheEnabled = body.semanticCacheEnabled;
  }
  if (typeof body.activeModelTier === "string" && VALID_TIERS.has(body.activeModelTier)) {
    data.activeModelTier = body.activeModelTier;
  }

  const budget = await prisma.finOpsBudget.upsert({
    where: { workspaceId: ctx.workspace.id },
    update: data,
    create: {
      workspaceId: ctx.workspace.id,
      monthlyLimitUsd: data.monthlyLimitUsd ?? 2500,
      alertThresholdPct: data.alertThresholdPct ?? 80,
      semanticCacheEnabled: data.semanticCacheEnabled ?? true,
      activeModelTier: data.activeModelTier ?? "BALANCED",
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "finops.budget_updated",
    resourceType: "FinOpsBudget",
    resourceId: budget.id,
    metadata: {
      monthlyLimitUsd: budget.monthlyLimitUsd,
      activeModelTier: budget.activeModelTier,
      semanticCacheEnabled: budget.semanticCacheEnabled,
    },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "metric",
    title: "FinOps Policy Updated",
    detail: `Tier: ${budget.activeModelTier} · Cap: $${budget.monthlyLimitUsd}/mo`,
    status: "SUCCESS",
  });

  return NextResponse.json({ budget });
}
