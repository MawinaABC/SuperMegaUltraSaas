import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateApiKey } from "@/lib/api-key-auth";

export async function GET(req: NextRequest) {
  const auth = await authenticateApiKey(req, "workflows:read");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const workflows = await prisma.workflow.findMany({
    where: { workspaceId: auth.workspace.id },
    select: {
      id: true,
      name: true,
      category: true,
      status: true,
      triggerType: true,
      version: true,
      runCount: true,
      successRate: true,
      avgDurationMs: true,
      lastRunAt: true,
    },
    orderBy: { runCount: "desc" },
  });

  return NextResponse.json({
    workspace: auth.workspace.slug,
    count: workflows.length,
    workflows,
  });
}
