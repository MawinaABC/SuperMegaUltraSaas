import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext, WORKSPACE_COOKIE_NAME } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit";

const createSchema = z.object({
  name: z.string().min(2).max(80),
  plan: z.enum(["STARTER", "PRO", "BUSINESS"]).optional(),
});

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Workspace name must be 2–80 characters" }, { status: 400 });
    }

    const plan = parsed.data.plan ?? "PRO";
    const slug = `${slugify(parsed.data.name)}-${Math.random().toString(36).slice(2, 6)}`;

    const workspace = await prisma.workspace.create({
      data: {
        name: parsed.data.name.trim(),
        slug,
        plan,
        aiCreditsLimit: plan === "BUSINESS" ? 100000 : plan === "PRO" ? 25000 : 2500,
        runsLimit: plan === "BUSINESS" ? 250000 : plan === "PRO" ? 50000 : 1000,
      },
    });

    await prisma.workspaceMember.create({
      data: {
        workspaceId: workspace.id,
        userId: ctx.user.id,
        role: "OWNER",
        status: "ACTIVE",
      },
    });

    // Starter 14d metrics
    const now = new Date();
    await prisma.metricPoint.createMany({
      data: Array.from({ length: 14 }, (_, idx) => ({
        workspaceId: workspace.id,
        timestamp: new Date(now.getTime() - (13 - idx) * 24 * 60 * 60 * 1000),
        incomingOps: 350 + idx * 42,
        automatedRuns: 210 + idx * 28,
        activeLeads: 45 + idx * 5,
        failedRuns: idx % 5 === 0 ? 1 : 0,
        revenue: 980 + idx * 120,
        avgLatencyMs: 175 - idx * 2,
        hoursSaved: 9.2 + idx * 1.1,
      })),
    });

    const cookieStore = await cookies();
    cookieStore.set(WORKSPACE_COOKIE_NAME, workspace.id, {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    await recordAuditLog({
      workspaceId: workspace.id,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      action: "workspace.created",
      resourceType: "Workspace",
      resourceId: workspace.id,
      metadata: { name: workspace.name, plan },
    });

    return NextResponse.json({ workspace }, { status: 201 });
  } catch (err) {
    console.error("Create workspace error:", err);
    return NextResponse.json({ error: "Failed to create workspace" }, { status: 500 });
  }
}
