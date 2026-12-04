import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; snapshotId: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, snapshotId } = await params;
  const wf = await prisma.workflow.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!wf) return NextResponse.json({ error: "Workflow not found" }, { status: 404 });

  const snapshot = await prisma.workflowSnapshot.findFirst({
    where: { id: snapshotId, workflowId: id },
  });
  if (!snapshot) return NextResponse.json({ error: "Snapshot not found" }, { status: 404 });

  const updated = await prisma.workflow.update({
    where: { id },
    data: {
      nodesJson: snapshot.nodesJson,
      edgesJson: snapshot.edgesJson,
      version: { increment: 1 },
    },
  });

  await prisma.workflowSnapshot.create({
    data: {
      workflowId: id,
      version: updated.version,
      label: `Restored from v${snapshot.version}`,
      nodesJson: snapshot.nodesJson,
      edgesJson: snapshot.edgesJson,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "workflow.snapshot_restored",
    resourceType: "Workflow",
    resourceId: id,
    metadata: { restoredFromVersion: snapshot.version, newVersion: updated.version },
  });

  return NextResponse.json({ workflow: updated });
}
