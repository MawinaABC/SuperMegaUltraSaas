import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateApiKey } from "@/lib/api-key-auth";
import { evaluateFeatureFlag, type FlagTargetingRule } from "@/lib/feature-flags";

export async function POST(req: NextRequest) {
  const auth = await authenticateApiKey(req, "analytics:read");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => ({}));
  const evalCtx = {
    userId: String(body?.userId || "anonymous"),
    email: body?.email ? String(body.email) : undefined,
    plan: body?.plan ? String(body.plan) : auth.workspace.plan,
    region: body?.region ? String(body.region) : undefined,
    role: body?.role ? String(body.role) : undefined,
  };

  const flags = await prisma.featureFlag.findMany({
    where: { workspaceId: auth.workspace.id },
  });

  const evaluations = flags.map((f) => {
    let rules: FlagTargetingRule[] = [];
    try {
      rules = JSON.parse(f.rulesJson || "[]");
    } catch {
      rules = [];
    }
    return evaluateFeatureFlag(
      { key: f.key, enabled: f.enabled, rolloutPct: f.rolloutPct, rules },
      evalCtx
    );
  });

  return NextResponse.json({
    workspace: auth.workspace.slug,
    context: evalCtx,
    flags: evaluations,
  });
}
