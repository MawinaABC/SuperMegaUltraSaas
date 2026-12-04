import { NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateTokenCost } from "@/lib/finops-engine";
import { emitWorkspaceEvent } from "@/lib/event-bus";

export async function POST() {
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

  const modelForTier = (defaultModel: string) => {
    if (budget.activeModelTier === "ECO_TURBO") {
      return defaultModel === "claude-3.7-sonnet" ? "gpt-4.1" : "zifon-ops-fast";
    }
    if (budget.activeModelTier === "MAX_QUALITY") {
      return defaultModel === "zifon-ops-fast" ? "zifon-ultra-4" : defaultModel;
    }
    return defaultModel;
  };

  const batchSpecs = [
    { sourceType: "WORKFLOW", sourceName: "AI Lead Qualification & Slack Alert", baseModel: "zifon-ultra-4", inTok: 1_240_000, outTok: 290_000 },
    { sourceType: "AGENT", sourceName: "RevOps Autonomous Qualifier", baseModel: "claude-3.7-sonnet", inTok: 980_000, outTok: 245_000 },
    { sourceType: "COPILOT", sourceName: "Executive Intelligence Copilot", baseModel: "gpt-4.1", inTok: 860_000, outTok: 210_000 },
    { sourceType: "PROMPT", sourceName: "Support Triage Classifier", baseModel: "zifon-ops-fast", inTok: 1_550_000, outTok: 340_000 },
    { sourceType: "WORKFLOW", sourceName: "RAG Knowledge Enrichment", baseModel: "llama-3.3-70b", inTok: 1_120_000, outTok: 260_000 },
  ];

  let addedCostUsd = 0;
  const rows = batchSpecs.map((spec, idx) => {
    const model = modelForTier(spec.baseModel);
    const cachedTokens = budget.semanticCacheEnabled
      ? Math.round(spec.inTok * (0.36 + idx * 0.03))
      : 0;
    const cost = calculateTokenCost(model, spec.inTok, spec.outTok, cachedTokens);
    addedCostUsd += cost.costUsd;

    return {
      workspaceId: ctx.workspace.id,
      sourceType: spec.sourceType,
      sourceName: spec.sourceName,
      model,
      inputTokens: spec.inTok,
      outputTokens: spec.outTok,
      cachedTokens,
      costUsd: cost.costUsd,
      latencyMs: 130 + idx * 35,
      createdAt: new Date(Date.now() - idx * 60_000),
    };
  });

  await prisma.tokenUsageRecord.createMany({ data: rows });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "metric",
    title: "Live Token Usage Ingested",
    detail: `5 model traces recorded ($${addedCostUsd.toFixed(2)} blended cost)`,
    status: "SUCCESS",
  });

  return NextResponse.json({
    insertedCount: rows.length,
    addedCostUsd: Number(addedCostUsd.toFixed(2)),
  });
}
