import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit";

const createSchema = z.object({
  key: z.string().min(2).max(64).optional(),
  name: z.string().min(2).max(100),
  description: z.string().max(300).optional(),
  enabled: z.boolean().optional(),
  rolloutPct: z.number().min(0).max(100).optional(),
});

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const flags = await prisma.featureFlag.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ flags });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid flag" },
      { status: 400 }
    );
  }

  const key = slugify(parsed.data.key || parsed.data.name);
  const flag = await prisma.featureFlag.create({
    data: {
      workspaceId: ctx.workspace.id,
      key,
      name: parsed.data.name.trim(),
      description: parsed.data.description?.trim() || "Progressive rollout feature flag.",
      enabled: parsed.data.enabled ?? true,
      rolloutPct: parsed.data.rolloutPct ?? 50,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "flag.created",
    resourceType: "FeatureFlag",
    resourceId: flag.id,
    metadata: { key: flag.key, rolloutPct: flag.rolloutPct },
  });

  return NextResponse.json({ flag }, { status: 201 });
}
