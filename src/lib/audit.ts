import { prisma } from "./prisma";

export async function recordAuditLog(params: {
  workspaceId: string;
  actorId?: string | null;
  actorEmail: string;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        workspaceId: params.workspaceId,
        actorId: params.actorId ?? null,
        actorEmail: params.actorEmail,
        action: params.action,
        resourceType: params.resourceType,
        resourceId: params.resourceId ?? null,
        metadataJson: JSON.stringify(params.metadata ?? {}),
        ipAddress: params.ipAddress ?? "127.0.0.1",
      },
    });
  } catch (err) {
    console.error("Failed to record audit log:", err);
  }
}
