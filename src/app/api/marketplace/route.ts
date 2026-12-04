import { NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SOLUTION_BLUEPRINTS } from "@/lib/blueprints-catalog";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const installedList = await prisma.installedBlueprint.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { installedAt: "desc" },
  });

  const installedBySlug = new Map(installedList.map((item) => [item.blueprintSlug, item]));

  const blueprints = SOLUTION_BLUEPRINTS.map((bp) => ({
    ...bp,
    installed: installedBySlug.get(bp.slug) ?? null,
  }));

  return NextResponse.json({ blueprints, installedCount: installedList.length });
}
