import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const anomaly = await prisma.anomaly.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!anomaly) {
    return NextResponse.json({ error: "Anomaly not found" }, { status: 404 });
  }

  const wf = await prisma.workflow.create({
    data: {
      workspaceId: ctx.workspace.id,
      name: `Auto-Remediate: ${anomaly.title.slice(0, 55)}`,
      description: `AI remediation workflow triggered when ${anomaly.metric} deviates beyond baseline.`,
      category: "Auto-Remediation",
      status: "ACTIVE",
      triggerType: "THRESHOLD",
      nodesJson: JSON.stringify([
        { id: "n1", type: "zifonNode", position: { x: 60, y: 140 }, data: { label: `${anomaly.metric} Breach`, nodeType: "trigger_threshold", category: "trigger", config: { metric: anomaly.metric } } },
        { id: "n2", type: "zifonNode", position: { x: 340, y: 140 }, data: { label: "AI Root-Cause Diagnosis", nodeType: "ai_classifier", category: "ai", config: { model: "zifon-ops-fast" } } },
        { id: "n3", type: "zifonNode", position: { x: 620, y: 140 }, data: { label: "Self-Heal HTTP Action", nodeType: "action_http", category: "action", config: { url: "https://api.internal/remediate" } } },
        { id: "n4", type: "zifonNode", position: { x: 900, y: 140 }, data: { label: "Alert #ops-incidents", nodeType: "action_slack", category: "action", config: { channel: "#ops-incidents" } } },
      ]),
      edgesJson: JSON.stringify([
        { id: "e1", source: "n1", target: "n2", animated: true, style: { stroke: "#6D66F5", strokeWidth: 2 } },
        { id: "e2", source: "n2", target: "n3", animated: true, style: { stroke: "#6D66F5", strokeWidth: 2 } },
        { id: "e3", source: "n3", target: "n4", animated: true, style: { stroke: "#6D66F5", strokeWidth: 2 } },
      ]),
    },
  });

  await prisma.anomaly.update({
    where: { id },
    data: { status: "INVESTIGATING" },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "anomaly.auto_remediation_created",
    resourceType: "Workflow",
    resourceId: wf.id,
    metadata: { anomalyId: id, workflowName: wf.name },
  });

  return NextResponse.json({ workflow: wf }, { status: 201 });
}
