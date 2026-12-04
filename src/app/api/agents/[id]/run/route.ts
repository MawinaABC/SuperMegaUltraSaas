import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { executeAgentMission } from "@/lib/agent-runtime";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const goal =
    String(body?.goal ?? "").trim() ||
    "Run autonomous workspace intelligence scan and propose top-impact action";

  try {
    const mission = await executeAgentMission({
      agentId: id,
      workspaceId: ctx.workspace.id,
      goal,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
    });
    return NextResponse.json({ mission }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Mission failed" },
      { status: 404 }
    );
  }
}
