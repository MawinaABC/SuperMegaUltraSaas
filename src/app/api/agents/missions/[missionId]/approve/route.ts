import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireWorkspaceContext } from "@/lib/auth";
import { resolveAgentApproval } from "@/lib/agent-runtime";

const schema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ missionId: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { missionId } = await params;
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid decision" }, { status: 400 });
  }

  try {
    const mission = await resolveAgentApproval({
      missionId,
      workspaceId: ctx.workspace.id,
      decision: parsed.data.decision,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
    });
    return NextResponse.json({ mission });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Approval failed" },
      { status: 404 }
    );
  }
}
