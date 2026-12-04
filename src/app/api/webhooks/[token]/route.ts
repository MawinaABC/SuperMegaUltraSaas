import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { executeWorkflowInDb } from "@/lib/workflow-engine";
import { emitWorkspaceEvent } from "@/lib/event-bus";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const start = Date.now();
  const { token } = await params;

  const endpoint = await prisma.webhookEndpoint.findUnique({
    where: { token },
  });

  if (!endpoint || !endpoint.isActive) {
    return NextResponse.json(
      { error: "Webhook endpoint not found or inactive" },
      { status: 404 }
    );
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = await req.json();
  } catch {
    payload = { raw: "empty-body" };
  }

  const headersObj: Record<string, string> = {};
  req.headers.forEach((val, key) => {
    if (["content-type", "user-agent", "x-source", "x-zifon-event"].includes(key.toLowerCase())) {
      headersObj[key] = val;
    }
  });

  let runId: string | null = null;
  if (endpoint.targetWorkflowId) {
    try {
      const run = await executeWorkflowInDb({
        workflowId: endpoint.targetWorkflowId,
        workspaceId: endpoint.workspaceId,
        triggeredBy: `webhook:${endpoint.name}`,
        inputPayload: payload,
      });
      runId = run.id;
    } catch (err) {
      console.error("Webhook linked workflow failed:", err);
    }
  }

  const processingMs = Math.max(12, Date.now() - start);
  const event = await prisma.webhookEvent.create({
    data: {
      endpointId: endpoint.id,
      workspaceId: endpoint.workspaceId,
      method: "POST",
      headersJson: JSON.stringify(headersObj),
      payloadJson: JSON.stringify(payload),
      statusCode: 200,
      processingMs,
    },
  });

  await prisma.webhookEndpoint.update({
    where: { id: endpoint.id },
    data: { lastTriggeredAt: new Date() },
  });

  emitWorkspaceEvent(endpoint.workspaceId, {
    kind: "webhook",
    title: endpoint.name,
    detail: `HTTP 200 · ${processingMs}ms${runId ? " · triggered workflow" : ""}`,
    status: "SUCCESS",
  });

  return NextResponse.json({
    ok: true,
    eventId: event.id,
    runId,
    processingMs,
  });
}
