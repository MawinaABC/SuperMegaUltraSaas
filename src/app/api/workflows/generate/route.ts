import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { generateWorkflowFromNaturalLanguage } from "@/lib/cron-parser";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const prompt = String(body?.prompt ?? "").trim();
  if (prompt.length < 5) {
    return NextResponse.json(
      { error: "Describe your workflow in at least 5 characters." },
      { status: 400 }
    );
  }

  const spec = generateWorkflowFromNaturalLanguage(prompt);

  const workflow = await prisma.workflow.create({
    data: {
      workspaceId: ctx.workspace.id,
      name: spec.name,
      description: spec.description,
      category: spec.category,
      status: "ACTIVE",
      triggerType: spec.triggerType,
      scheduleCron: spec.scheduleCron,
      nodesJson: spec.nodesJson,
      edgesJson: spec.edgesJson,
      snapshots: {
        create: {
          version: 1,
          label: "AI Prompt-to-DAG initial synthesis",
          nodesJson: spec.nodesJson,
          edgesJson: spec.edgesJson,
        },
      },
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "workflow.ai_synthesized",
    resourceType: "Workflow",
    resourceId: workflow.id,
    metadata: { prompt, name: workflow.name },
  });

  return NextResponse.json({ workflow }, { status: 201 });
}
