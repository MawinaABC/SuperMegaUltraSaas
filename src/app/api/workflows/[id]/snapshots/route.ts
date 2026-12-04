import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const wf = await prisma.workflow.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
    select: { id: true },
  });
  if (!wf) return NextResponse.json({ error: "Workflow not found" }, { status: 404 });

  const snapshots = await prisma.workflowSnapshot.findMany({
    where: { workflowId: id },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return NextResponse.json({ snapshots });
}
