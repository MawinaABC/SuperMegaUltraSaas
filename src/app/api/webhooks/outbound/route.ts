import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { signWebhookPayload, computeExponentialBackoffMs } from "@/lib/webhook-signer";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";

const WORKSPACE_SIGNING_SECRET = "whsec_zifon_live_9a2f7c";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const deliveries = await prisma.outboundWebhookDelivery.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  const deliveredCount = deliveries.filter((d) => d.status === "DELIVERED").length;
  const dlqCount = deliveries.filter((d) => d.status === "FAILED_DLQ").length;
  const retriedCount = deliveries.filter((d) => d.status === "RETRIED_OK").length;

  return NextResponse.json({
    deliveries,
    stats: { deliveredCount, dlqCount, retriedCount },
    signingSecretPreview: "whsec_zifon_live_••••7c",
  });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const eventType =
    typeof body.eventType === "string" && body.eventType.trim()
      ? body.eventType.trim()
      : "workflow.completed";
  const targetUrl =
    typeof body.targetUrl === "string" && body.targetUrl.trim()
      ? body.targetUrl.trim()
      : "https://hooks.enterprise-crm.io/v1/zifon";
  const simulateFailure = Boolean(body.simulateFailure);

  const payloadObj =
    body.payload && typeof body.payload === "object"
      ? body.payload
      : {
          event: eventType,
          workspace: ctx.workspace.slug,
          dispatchedBy: ctx.user.email,
          timestamp: new Date().toISOString(),
        };
  const payloadJson = JSON.stringify(payloadObj);
  const signed = signWebhookPayload(payloadJson, WORKSPACE_SIGNING_SECRET);

  const status = simulateFailure ? "FAILED_DLQ" : "DELIVERED";
  const httpStatus = simulateFailure ? 503 : 200;
  const nextRetryAt = simulateFailure
    ? new Date(Date.now() + computeExponentialBackoffMs(1))
    : null;

  const delivery = await prisma.outboundWebhookDelivery.create({
    data: {
      workspaceId: ctx.workspace.id,
      eventType,
      targetUrl,
      signingSecret: WORKSPACE_SIGNING_SECRET,
      signatureHeader: signed.header,
      payloadJson,
      status,
      httpStatus,
      attemptCount: 1,
      nextRetryAt,
      latencyMs: simulateFailure ? 1240 : 88,
      lastError: simulateFailure
        ? "HTTP 503 Service Unavailable — queued in Dead-Letter Queue for exponential backoff replay"
        : null,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "webhook.outbound_dispatched",
    resourceType: "OutboundWebhookDelivery",
    resourceId: delivery.id,
    metadata: { eventType, targetUrl, status, httpStatus },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "webhook",
    title: `Outbound Webhook: ${eventType}`,
    detail: `${status} (HTTP ${httpStatus}) · HMAC-SHA256 signed`,
    status: simulateFailure ? "WARNING" : "SUCCESS",
  });

  return NextResponse.json({ delivery }, { status: 201 });
}
