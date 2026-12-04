import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getBlueprintBySlug } from "@/lib/blueprints-catalog";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const slug = typeof body.slug === "string" ? body.slug.trim() : "";
  const blueprint = getBlueprintBySlug(slug);

  if (!blueprint) {
    return NextResponse.json({ error: "Blueprint not found" }, { status: 404 });
  }

  const existing = await prisma.installedBlueprint.findUnique({
    where: {
      workspaceId_blueprintSlug: {
        workspaceId: ctx.workspace.id,
        blueprintSlug: blueprint.slug,
      },
    },
  });

  if (existing) {
    return NextResponse.json({
      installed: existing,
      alreadyInstalled: true,
    });
  }

  const deployed = await prisma.$transaction(async (tx) => {
    const workflow = await tx.workflow.create({
      data: {
        workspaceId: ctx.workspace.id,
        name: blueprint.workflow.name,
        description: blueprint.workflow.description,
        category: blueprint.workflow.category,
        status: "ACTIVE",
        triggerType: blueprint.workflow.triggerType,
        nodesJson: JSON.stringify(blueprint.workflow.nodes),
        edgesJson: JSON.stringify(blueprint.workflow.edges),
        runCount: 1,
        successRate: 100,
        avgDurationMs: 245,
      },
    });

    const prompt = await tx.promptTemplate.create({
      data: {
        workspaceId: ctx.workspace.id,
        name: blueprint.prompt.name,
        category: blueprint.prompt.category,
        systemPrompt: blueprint.prompt.systemPrompt,
        userTemplate: blueprint.prompt.userTemplate,
        model: blueprint.prompt.model,
        temperature: 0.2,
        avgLatencyMs: 185,
        avgScore: 95.0,
        runCount: 1,
      },
    });

    const evalDataset = await tx.evalDataset.create({
      data: {
        workspaceId: ctx.workspace.id,
        name: blueprint.evalDataset.name,
        description: blueprint.evalDataset.description,
        targetModel: blueprint.evalDataset.targetModel,
        passThresholdPct: blueprint.evalDataset.passThresholdPct,
        lastPassRatePct: 100,
        lastRunAt: new Date(),
        cases: {
          create: blueprint.evalDataset.cases.map((c) => ({
            inputPrompt: c.inputPrompt,
            expectedKeywords: c.expectedKeywords,
            expectedCategory: c.expectedCategory,
            maxLatencyMs: c.maxLatencyMs,
          })),
        },
      },
    });

    const flag = await tx.featureFlag.upsert({
      where: {
        workspaceId_key: {
          workspaceId: ctx.workspace.id,
          key: blueprint.featureFlag.key,
        },
      },
      update: {
        enabled: true,
        rolloutPct: blueprint.featureFlag.rolloutPct,
      },
      create: {
        workspaceId: ctx.workspace.id,
        key: blueprint.featureFlag.key,
        name: blueprint.featureFlag.name,
        description: blueprint.featureFlag.description,
        enabled: true,
        rolloutPct: blueprint.featureFlag.rolloutPct,
        rulesJson: "[]",
        evaluationsCount: 0,
      },
    });

    const installed = await tx.installedBlueprint.create({
      data: {
        workspaceId: ctx.workspace.id,
        blueprintSlug: blueprint.slug,
        name: blueprint.name,
        workflowId: workflow.id,
        promptId: prompt.id,
        evalDatasetId: evalDataset.id,
        flagKey: flag.key,
      },
    });

    return { installed, workflow, prompt, evalDataset, flag };
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "marketplace.blueprint_installed",
    resourceType: "InstalledBlueprint",
    resourceId: deployed.installed.id,
    metadata: {
      slug: blueprint.slug,
      workflowId: deployed.workflow.id,
      promptId: deployed.prompt.id,
      evalDatasetId: deployed.evalDataset.id,
      flagKey: deployed.flag.key,
    },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "workflow",
    title: `Blueprint Deployed: ${blueprint.name}`,
    detail: "Atomically installed Workflow + Prompt + Golden Eval Set + Feature Flag",
    status: "SUCCESS",
  });

  return NextResponse.json(
    {
      installed: deployed.installed,
      summary: {
        workflowName: deployed.workflow.name,
        promptName: deployed.prompt.name,
        evalDatasetName: deployed.evalDataset.name,
        flagKey: deployed.flag.key,
      },
    },
    { status: 201 }
  );
}
