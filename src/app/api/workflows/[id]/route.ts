import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const patchSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(400).optional(),
  status: z.enum(["ACTIVE", "PAUSED", "DRAFT"]).optional(),
  category: z.string().max(60).optional(),
  nodesJson: z.string().optional(),
  edgesJson: z.string().optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const workflow = await prisma.workflow.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
    include: {
      runs: {
        orderBy: { startedAt: "desc" },
        take: 12,
        include: {
          steps: { orderBy: { orderIndex: "asc" } },
        },
      },
    },
  });

  if (!workflow) {
    return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
  }

  return NextResponse.json({ workflow });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.workflow.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    const graphChanged =
      parsed.data.nodesJson !== undefined || parsed.data.edgesJson !== undefined;

    const updated = await prisma.workflow.update({
      where: { id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description.trim() }
          : {}),
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.category ? { category: parsed.data.category } : {}),
        ...(parsed.data.nodesJson ? { nodesJson: parsed.data.nodesJson } : {}),
        ...(parsed.data.edgesJson ? { edgesJson: parsed.data.edgesJson } : {}),
        ...(graphChanged ? { version: { increment: 1 } } : {}),
      },
    });

    if (graphChanged) {
      await prisma.workflowSnapshot.create({
        data: {
          workflowId: updated.id,
          version: updated.version,
          label: `Saved v${updated.version} by ${ctx.user.name}`,
          nodesJson: updated.nodesJson,
          edgesJson: updated.edgesJson,
        },
      });
    }

    await recordAuditLog({
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      action: "workflow.updated",
      resourceType: "Workflow",
      resourceId: updated.id,
      metadata: { name: updated.name, status: updated.status, version: updated.version },
    });

    return NextResponse.json({ workflow: updated });
  } catch (err) {
    console.error("Patch workflow error:", err);
    return NextResponse.json({ error: "Failed to update workflow" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.workflow.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
  }

  await prisma.workflow.delete({ where: { id } });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "workflow.deleted",
    resourceType: "Workflow",
    resourceId: id,
    metadata: { name: existing.name },
  });

  return NextResponse.json({ ok: true });
}
