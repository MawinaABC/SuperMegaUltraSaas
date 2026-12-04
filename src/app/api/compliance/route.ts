import { NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { evaluateCompliancePosture } from "@/lib/compliance-engine";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [
    user,
    ssoConfig,
    vaultSecretsCount,
    guardrailPoliciesEnabled,
    activeApiKeysCount,
    auditLogsCount,
    evalMin,
    dlqFailedCount,
    openIncidentsCount,
    alertRulesEnabled,
    activeMembersCount,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: ctx.user.id },
      select: { totpEnabled: true },
    }),
    prisma.ssoConfig.findUnique({
      where: { workspaceId: ctx.workspace.id },
    }),
    prisma.vaultSecret.count({
      where: { workspaceId: ctx.workspace.id },
    }),
    prisma.guardrailPolicy.count({
      where: { workspaceId: ctx.workspace.id, enabled: true },
    }),
    prisma.apiKey.count({
      where: { workspaceId: ctx.workspace.id, revokedAt: null },
    }),
    prisma.auditLog.count({
      where: { workspaceId: ctx.workspace.id },
    }),
    prisma.evalDataset.aggregate({
      where: { workspaceId: ctx.workspace.id },
      _min: { lastPassRatePct: true },
    }),
    prisma.outboundWebhookDelivery.count({
      where: { workspaceId: ctx.workspace.id, status: "FAILED_DLQ" },
    }),
    prisma.statusIncident.count({
      where: {
        workspaceId: ctx.workspace.id,
        status: { not: "RESOLVED" },
        severity: { not: "MAINTENANCE" },
      },
    }),
    prisma.alertRule.count({
      where: { workspaceId: ctx.workspace.id, enabled: true },
    }),
    prisma.workspaceMember.count({
      where: { workspaceId: ctx.workspace.id, status: "ACTIVE" },
    }),
  ]);

  const signals = {
    mfaEnabled: Boolean(user?.totpEnabled),
    ssoConfigured: Boolean(ssoConfig),
    ssoEnforced: Boolean(ssoConfig?.enforced),
    vaultSecretsCount,
    guardrailPoliciesEnabled,
    activeApiKeysCount,
    auditLogsCount,
    minEvalPassRatePct: Number((evalMin._min.lastPassRatePct ?? 100).toFixed(1)),
    dlqFailedCount,
    openIncidentsCount,
    alertRulesEnabled,
    activeMembersCount,
  };

  const posture = evaluateCompliancePosture(signals);

  return NextResponse.json({
    workspaceName: ctx.workspace.name,
    generatedAt: new Date().toISOString(),
    signals,
    posture,
  });
}
