import { NextRequest, NextResponse } from "next/server";
import { authenticateApiKey } from "@/lib/api-key-auth";
import { executeWorkflowInDb } from "@/lib/workflow-engine";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateApiKey(req, "workflows:run");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  let payload: Record<string, unknown> = {};
  try {
    const body = await req.json();
    payload = body?.payload ?? body ?? {};
  } catch {
    payload = { source: "api_v1" };
  }

  try {
    const run = await executeWorkflowInDb({
      workflowId: id,
      workspaceId: auth.workspace.id,
      triggeredBy: `api_key:${auth.apiKey.name}`,
      inputPayload: payload,
    });
    return NextResponse.json({ ok: true, run });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Workflow not found" },
      { status: 404 }
    );
  }
}
