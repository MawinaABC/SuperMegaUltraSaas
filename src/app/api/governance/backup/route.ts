import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [
    workflows,
    promptTemplates,
    evalDatasets,
    featureFlags,
    alertRules,
    modelRoutes,
    retentionPolicy,
    vaultInventory,
  ] = await Promise.all([
    prisma.workflow.findMany({ where: { workspaceId: ctx.workspace.id } }),
    prisma.promptTemplate.findMany({ where: { workspaceId: ctx.workspace.id } }),
    prisma.evalDataset.findMany({
      where: { workspaceId: ctx.workspace.id },
      include: { cases: true },
    }),
    prisma.featureFlag.findMany({ where: { workspaceId: ctx.workspace.id } }),
    prisma.alertRule.findMany({ where: { workspaceId: ctx.workspace.id } }),
    prisma.modelRoute.findMany({ where: { workspaceId: ctx.workspace.id } }),
    prisma.dataRetentionPolicy.findUnique({ where: { workspaceId: ctx.workspace.id } }),
    prisma.vaultSecret.findMany({
      where: { workspaceId: ctx.workspace.id },
      select: { keyName: true, environment: true, version: true, maskedPreview: true },
    }),
  ]);

  const payload = {
    schemaVersion: "zifon-backup/v1",
    exportedAt: new Date().toISOString(),
    workspace: {
      id: ctx.workspace.id,
      name: ctx.workspace.name,
      slug: ctx.workspace.slug,
      plan: ctx.workspace.plan,
    },
    counts: {
      workflows: workflows.length,
      promptTemplates: promptTemplates.length,
      evalDatasets: evalDatasets.length,
      featureFlags: featureFlags.length,
      alertRules: alertRules.length,
      modelRoutes: modelRoutes.length,
      vaultSecretsInventoried: vaultInventory.length,
    },
    data: {
      workflows,
      promptTemplates,
      evalDatasets,
      featureFlags,
      alertRules,
      modelRoutes,
      retentionPolicy,
      vaultInventory,
    },
  };

  const integrityChecksum = crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "governance.backup_exported",
    resourceType: "Workspace",
    resourceId: ctx.workspace.id,
    metadata: { integrityChecksum: integrityChecksum.slice(0, 16) },
  });

  return NextResponse.json({
    integrityChecksum,
    snapshot: payload,
  });
}
