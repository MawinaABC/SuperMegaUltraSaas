import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const lead = await prisma.lead.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const body = await req.json();
  const summary = String(body?.summary ?? "").trim();
  const type = String(body?.type ?? "NOTE");
  if (!summary) return NextResponse.json({ error: "Summary required" }, { status: 400 });

  const activity = await prisma.leadActivity.create({
    data: { leadId: id, type, summary },
  });

  return NextResponse.json({ activity }, { status: 201 });
}
