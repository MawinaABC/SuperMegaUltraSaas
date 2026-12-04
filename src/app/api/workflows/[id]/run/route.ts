import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { executeWorkflowInDb } from "@/lib/workflow-engine";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  let payload: Record<string, unknown> = {};
  try {
    const body = await req.json();
    if (body && typeof body === "object") {
      payload = body.payload && typeof body.payload === "object" ? body.payload : body;
    }
  } catch {
    payload = { event: "manual.trigger", seats: 85 };
  }

  try {
    const run = await executeWorkflowInDb({
      workflowId: id,
      workspaceId: ctx.workspace.id,
      triggeredBy: "manual",
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      inputPayload: payload,
    });
    return NextResponse.json({ run });
  } catch (err) {
    console.error("Run workflow error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Execution failed" },
      { status: 404 }
    );
  }
}
