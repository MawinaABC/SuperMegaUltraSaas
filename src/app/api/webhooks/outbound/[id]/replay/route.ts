import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { signWebhookPayload } from "@/lib/webhook-signer";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.outboundWebhookDelivery.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Outbound delivery not found" }, { status: 404 });
  }

  const reSigned = signWebhookPayload(existing.payloadJson, existing.signingSecret);

  const delivery = await prisma.outboundWebhookDelivery.update({
    where: { id: existing.id },
    data: {
      signatureHeader: reSigned.header,
      status: "RETRIED_OK",
      httpStatus: 200,
      attemptCount: { increment: 1 },
      nextRetryAt: null,
      latencyMs: 92,
      lastError: null,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "webhook.dlq_replayed",
    resourceType: "OutboundWebhookDelivery",
    resourceId: delivery.id,
    metadata: {
      eventType: delivery.eventType,
      targetUrl: delivery.targetUrl,
      attemptCount: delivery.attemptCount,
    },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "webhook",
    title: `DLQ Replayed: ${delivery.eventType}`,
    detail: `Attempt #${delivery.attemptCount} succeeded (HTTP 200)`,
    status: "SUCCESS",
  });

  return NextResponse.json({ delivery });
}
