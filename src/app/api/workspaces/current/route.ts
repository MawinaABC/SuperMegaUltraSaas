import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const patchSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  theme: z.enum(["LIGHT", "DARK"]).optional(),
});

export async function PATCH(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid workspace settings" }, { status: 400 });
    }

    const updated = await prisma.workspace.update({
      where: { id: ctx.workspace.id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
        ...(parsed.data.theme ? { theme: parsed.data.theme } : {}),
      },
    });

    await recordAuditLog({
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      action: "workspace.updated",
      resourceType: "Workspace",
      resourceId: updated.id,
      metadata: parsed.data,
    });

    return NextResponse.json({ workspace: updated });
  } catch (err) {
    console.error("Update workspace error:", err);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
