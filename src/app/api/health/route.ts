import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const t0 = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    const dbLatencyMs = Math.max(1, Date.now() - t0);
    return NextResponse.json({
      status: "ok",
      service: "zifon-super-mega-ultra-saas",
      version: "4.4.0",
      db: "connected",
      dbLatencyMs,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "degraded",
        db: "disconnected",
        error: err instanceof Error ? err.message : "DB error",
      },
      { status: 503 }
    );
  }
}
