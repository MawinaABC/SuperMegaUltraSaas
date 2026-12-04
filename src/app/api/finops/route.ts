import { NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildFinOpsSummary, estimateTierSavings } from "@/lib/finops-engine";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const budget = await prisma.finOpsBudget.upsert({
    where: { workspaceId: ctx.workspace.id },
    update: {},
    create: {
      workspaceId: ctx.workspace.id,
      monthlyLimitUsd: 2500,
      alertThresholdPct: 80,
      semanticCacheEnabled: true,
      activeModelTier: "BALANCED",
    },
  });

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const records = await prisma.tokenUsageRecord.findMany({
    where: { workspaceId: ctx.workspace.id, createdAt: { gte: since } },
    orderBy: { createdAt: "desc" },
    take: 300,
  });

  const summary = buildFinOpsSummary(records, budget);
  const tierProjections = {
    MAX_QUALITY: estimateTierSavings(records, "MAX_QUALITY", budget.semanticCacheEnabled),
    BALANCED: estimateTierSavings(records, "BALANCED", budget.semanticCacheEnabled),
    ECO_TURBO: estimateTierSavings(records, "ECO_TURBO", budget.semanticCacheEnabled),
  };

  return NextResponse.json({
    budget,
    summary,
    tierProjections,
    recentRecords: records.slice(0, 20),
  });
}
