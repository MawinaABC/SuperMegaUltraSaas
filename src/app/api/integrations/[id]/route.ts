import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const patchSchema = z.object({
  status: z.enum(["CONNECTED", "DISCONNECTED"]),
  config: z.record(z.string(), z.unknown()).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.integration.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  const updated = await prisma.integration.update({
    where: { id },
    data: {
      status: parsed.data.status,
      configJson: parsed.data.config ? JSON.stringify(parsed.data.config) : existing.configJson,
      lastSyncedAt: parsed.data.status === "CONNECTED" ? new Date() : existing.lastSyncedAt,
      eventsCount:
        parsed.data.status === "CONNECTED" && existing.eventsCount === 0
          ? 124
          : existing.eventsCount,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action:
      parsed.data.status === "CONNECTED"
        ? "integration.connected"
        : "integration.disconnected",
    resourceType: "Integration",
    resourceId: updated.id,
    metadata: { provider: updated.provider, name: updated.name },
  });

  return NextResponse.json({ integration: updated });
}
