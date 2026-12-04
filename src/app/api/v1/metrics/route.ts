import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateApiKey } from "@/lib/api-key-auth";

export async function GET(req: NextRequest) {
  const auth = await authenticateApiKey(req, "analytics:read");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const days = Math.min(90, Math.max(1, Number(req.nextUrl.searchParams.get("days") || "30")));
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const metrics = await prisma.metricPoint.findMany({
    where: { workspaceId: auth.workspace.id, timestamp: { gte: since } },
    orderBy: { timestamp: "asc" },
  });

  return NextResponse.json({
    workspace: auth.workspace.slug,
    days,
    points: metrics.length,
    totals: {
      incomingOps: metrics.reduce((s, m) => s + m.incomingOps, 0),
      automatedRuns: metrics.reduce((s, m) => s + m.automatedRuns, 0),
      revenue: Math.round(metrics.reduce((s, m) => s + m.revenue, 0)),
      hoursSaved: Math.round(metrics.reduce((s, m) => s + m.hoursSaved, 0)),
    },
    series: metrics,
  });
}
