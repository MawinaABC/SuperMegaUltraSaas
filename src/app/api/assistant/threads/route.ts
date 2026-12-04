import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const threads = await prisma.chatThread.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { updatedAt: "desc" },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
    },
  });

  return NextResponse.json({ threads });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let title = "New AI Copilot Session";
  try {
    const body = await req.json();
    if (body?.title && typeof body.title === "string") {
      title = body.title.trim().slice(0, 80);
    }
  } catch {
    // default title
  }

  const thread = await prisma.chatThread.create({
    data: {
      workspaceId: ctx.workspace.id,
      userId: ctx.user.id,
      title,
    },
    include: { messages: true },
  });

  return NextResponse.json({ thread }, { status: 201 });
}
