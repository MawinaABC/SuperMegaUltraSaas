import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import {
  generateForecast,
  computeCohortMatrix,
  computeFunnel,
} from "@/lib/forecasting";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [metrics, leads, anomalies] = await Promise.all([
    prisma.metricPoint.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { timestamp: "asc" },
      take: 60,
    }),
    prisma.lead.findMany({
      where: { workspaceId: ctx.workspace.id },
      select: { stage: true, value: true },
    }),
    prisma.anomaly.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { detectedAt: "desc" },
    }),
  ]);

  const toSeries = (selector: (m: (typeof metrics)[number]) => number) =>
    metrics.map((m) => ({
      date: m.timestamp.toISOString().slice(0, 10),
      label: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(
        m.timestamp
      ),
      value: selector(m),
    }));

  return NextResponse.json({
    forecasts: {
      revenue: generateForecast(toSeries((m) => m.revenue), 21),
      incomingOps: generateForecast(toSeries((m) => m.incomingOps), 21),
      automatedRuns: generateForecast(toSeries((m) => m.automatedRuns), 21),
    },
    cohorts: computeCohortMatrix(),
    funnel: computeFunnel(leads),
    anomalies,
  });
}
