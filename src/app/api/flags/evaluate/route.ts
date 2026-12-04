import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { evaluateFeatureFlag, type FlagTargetingRule } from "@/lib/feature-flags";

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const evalCtx = {
    userId: String(body?.userId || ctx.user.id),
    email: String(body?.email || ctx.user.email),
    plan: String(body?.plan || ctx.workspace.plan),
    region: String(body?.region || "US-East"),
    role: String(body?.role || ctx.role),
  };

  const flags = await prisma.featureFlag.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { key: "asc" },
  });

  const evaluations = flags.map((f) => {
    let rules: FlagTargetingRule[] = [];
    try {
      rules = JSON.parse(f.rulesJson || "[]");
    } catch {
      rules = [];
    }
    return {
      name: f.name,
      rolloutPct: f.rolloutPct,
      ...evaluateFeatureFlag(
        { key: f.key, enabled: f.enabled, rolloutPct: f.rolloutPct, rules },
        evalCtx
      ),
    };
  });

  await prisma.featureFlag.updateMany({
    where: { workspaceId: ctx.workspace.id },
    data: { evaluationsCount: { increment: 1 } },
  });

  return NextResponse.json({ context: evalCtx, evaluations });
}
