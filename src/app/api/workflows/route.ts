import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { WORKFLOW_TEMPLATES } from "@/lib/workflow-templates";
import { recordAuditLog } from "@/lib/audit";

const createSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(400).optional(),
  category: z.string().max(60).optional(),
  triggerType: z.enum(["WEBHOOK", "SCHEDULE", "LEAD", "THRESHOLD", "MANUAL"]).optional(),
  templateId: z.string().optional(),
});

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workflows = await prisma.workflow.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    include: {
      _count: { select: { runs: true } },
    },
  });

  return NextResponse.json({ workflows, templates: WORKFLOW_TEMPLATES });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid workflow parameters" }, { status: 400 });
    }

    const template = parsed.data.templateId
      ? WORKFLOW_TEMPLATES.find((t) => t.id === parsed.data.templateId)
      : undefined;

    const defaultNodes = JSON.stringify([
      {
        id: "n1",
        type: "zifonNode",
        position: { x: 80, y: 150 },
        data: { label: "Webhook Trigger", nodeType: "trigger_webhook", category: "trigger", config: {} },
      },
      {
        id: "n2",
        type: "zifonNode",
        position: { x: 380, y: 150 },
        data: { label: "AI Intent Classifier", nodeType: "ai_classifier", category: "ai", config: { model: "zifon-neural-v4" } },
      },
      {
        id: "n3",
        type: "zifonNode",
        position: { x: 680, y: 150 },
        data: { label: "Notify Slack", nodeType: "action_slack", category: "action", config: { channel: "#zifon-alerts" } },
      },
    ]);

    const defaultEdges = JSON.stringify([
      { id: "e1-2", source: "n1", target: "n2", animated: true, style: { stroke: "#6D66F5", strokeWidth: 2 } },
      { id: "e2-3", source: "n2", target: "n3", animated: true, style: { stroke: "#6D66F5", strokeWidth: 2 } },
    ]);

    const workflow = await prisma.workflow.create({
      data: {
        workspaceId: ctx.workspace.id,
        name: parsed.data.name?.trim() || template?.name || "Untitled AI Workflow",
        description:
          parsed.data.description?.trim() ||
          template?.description ||
          "Custom visual AI automation pipeline.",
        category: parsed.data.category || template?.category || "Automation",
        triggerType: parsed.data.triggerType || template?.triggerType || "WEBHOOK",
        status: "ACTIVE",
        nodesJson: template?.nodesJson ?? defaultNodes,
        edgesJson: template?.edgesJson ?? defaultEdges,
      },
    });

    await recordAuditLog({
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      action: "workflow.created",
      resourceType: "Workflow",
      resourceId: workflow.id,
      metadata: { name: workflow.name, templateId: template?.id ?? null },
    });

    return NextResponse.json({ workflow }, { status: 201 });
  } catch (err) {
    console.error("Create workflow error:", err);
    return NextResponse.json({ error: "Failed to create workflow" }, { status: 500 });
  }
}
