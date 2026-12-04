import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
  workspaceName: z.string().min(2).max(80).optional(),
  plan: z.enum(["STARTER", "PRO", "BUSINESS"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const wsName =
      parsed.data.workspaceName?.trim() || `${parsed.data.name.split(" ")[0]}'s Workspace`;
    const baseSlug = slugify(wsName);
    const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`;
    const plan = parsed.data.plan ?? "PRO";

    const user = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email,
        passwordHash,
      },
    });

    const workspace = await prisma.workspace.create({
      data: {
        name: wsName,
        slug: uniqueSlug,
        plan,
        aiCreditsLimit: plan === "BUSINESS" ? 100000 : plan === "PRO" ? 25000 : 2500,
        runsLimit: plan === "BUSINESS" ? 250000 : plan === "PRO" ? 50000 : 1000,
      },
    });

    await prisma.workspaceMember.create({
      data: {
        workspaceId: workspace.id,
        userId: user.id,
        role: "OWNER",
        status: "ACTIVE",
      },
    });

    // Seed starter metrics + 1 welcome workflow so the new workspace feels alive immediately
    const now = new Date();
    const starterMetrics = Array.from({ length: 14 }, (_, idx) => {
      const d = 13 - idx;
      return {
        workspaceId: workspace.id,
        timestamp: new Date(now.getTime() - d * 24 * 60 * 60 * 1000),
        incomingOps: 420 + idx * 48,
        automatedRuns: 240 + idx * 32,
        activeLeads: 85 + idx * 9,
        failedRuns: idx % 4 === 0 ? 1 : 0,
        revenue: 1200 + idx * 145,
        avgLatencyMs: 185 - idx * 2,
        hoursSaved: 11.5 + idx * 1.4,
      };
    });
    await prisma.metricPoint.createMany({ data: starterMetrics });

    await prisma.workflow.create({
      data: {
        workspaceId: workspace.id,
        name: "Welcome AI Automation Pipeline",
        description: "Starter workflow ready to customize and trigger.",
        category: "Starter",
        status: "ACTIVE",
        triggerType: "WEBHOOK",
        runCount: 12,
        successRate: 100,
        avgDurationMs: 240,
        lastRunAt: now,
        nodesJson: JSON.stringify([
          { id: "n1", type: "zifonNode", position: { x: 80, y: 140 }, data: { label: "Webhook Trigger", nodeType: "trigger_webhook", category: "trigger", config: {} } },
          { id: "n2", type: "zifonNode", position: { x: 360, y: 140 }, data: { label: "AI Intent Classifier", nodeType: "ai_classifier", category: "ai", config: { model: "zifon-neural-v4" } } },
          { id: "n3", type: "zifonNode", position: { x: 640, y: 140 }, data: { label: "Notify Team", nodeType: "action_slack", category: "action", config: { channel: "#general" } } },
        ]),
        edgesJson: JSON.stringify([
          { id: "e1-2", source: "n1", target: "n2", animated: true, style: { stroke: "#6D66F5", strokeWidth: 2 } },
          { id: "e2-3", source: "n2", target: "n3", animated: true, style: { stroke: "#6D66F5", strokeWidth: 2 } },
        ]),
      },
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      workspaceId: workspace.id,
    });

    await recordAuditLog({
      workspaceId: workspace.id,
      actorId: user.id,
      actorEmail: user.email,
      action: "auth.register",
      resourceType: "User",
      resourceId: user.id,
      metadata: { plan, workspaceName: workspace.name },
    });

    return NextResponse.json(
      {
        user: { id: user.id, name: user.name, email: user.email },
        workspace: { id: workspace.id, name: workspace.name, plan: workspace.plan },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Unable to create account" }, { status: 500 });
  }
}
