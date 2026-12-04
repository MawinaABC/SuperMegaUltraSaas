import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const schema = z.object({
  plan: z.enum(["STARTER", "PRO", "BUSINESS"]),
  billingCycle: z.enum(["MONTHLY", "YEARLY"]).default("MONTHLY"),
});

const PLAN_CONFIG = {
  STARTER: { monthlyCents: 0, yearlyCents: 0, aiCreditsLimit: 2500, runsLimit: 1000, label: "Starter Plan" },
  PRO: { monthlyCents: 4900, yearlyCents: 49200, aiCreditsLimit: 25000, runsLimit: 50000, label: "Pro Plan" },
  BUSINESS: { monthlyCents: 14900, yearlyCents: 151200, aiCreditsLimit: 100000, runsLimit: 250000, label: "Business Plan" },
} as const;

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid plan selection" }, { status: 400 });

  const cfg = PLAN_CONFIG[parsed.data.plan];
  const amountCents =
    parsed.data.billingCycle === "YEARLY" ? cfg.yearlyCents : cfg.monthlyCents;

  const updated = await prisma.workspace.update({
    where: { id: ctx.workspace.id },
    data: {
      plan: parsed.data.plan,
      billingCycle: parsed.data.billingCycle,
      aiCreditsLimit: cfg.aiCreditsLimit,
      runsLimit: cfg.runsLimit,
    },
  });

  const now = new Date();
  const periodEnd = new Date(
    now.getTime() +
      (parsed.data.billingCycle === "YEARLY" ? 365 : 30) * 24 * 60 * 60 * 1000
  );

  let invoice = null;
  if (amountCents > 0) {
    invoice = await prisma.invoice.create({
      data: {
        workspaceId: ctx.workspace.id,
        number: `INV-${now.getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        amountCents,
        status: "PAID",
        planName: `${cfg.label} (${parsed.data.billingCycle === "YEARLY" ? "Yearly" : "Monthly"})`,
        periodStart: now,
        periodEnd,
      },
    });
  }

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "billing.plan_changed",
    resourceType: "Billing",
    resourceId: updated.id,
    metadata: { plan: parsed.data.plan, cycle: parsed.data.billingCycle, amountCents },
  });

  return NextResponse.json({ workspace: updated, invoice });
}
