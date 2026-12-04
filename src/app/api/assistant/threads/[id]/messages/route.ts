import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { runWorkspaceCopilot } from "@/lib/ai-copilot";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const thread = await prisma.chatThread.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!thread) {
    return NextResponse.json({ error: "Thread not found" }, { status: 404 });
  }

  const body = await req.json();
  const content = String(body?.content ?? "").trim();
  if (!content) {
    return NextResponse.json({ error: "Message content is required" }, { status: 400 });
  }

  const userMsg = await prisma.chatMessage.create({
    data: {
      threadId: thread.id,
      role: "USER",
      content,
    },
  });

  const aiResult = await runWorkspaceCopilot({
    workspaceId: ctx.workspace.id,
    userId: ctx.user.id,
    userEmail: ctx.user.email,
    prompt: content,
  });

  const assistantMsg = await prisma.chatMessage.create({
    data: {
      threadId: thread.id,
      role: "ASSISTANT",
      content: aiResult.content,
      toolCallsJson: JSON.stringify(aiResult.toolCalls),
      widgetsJson: JSON.stringify(aiResult.widgets),
    },
  });

  await prisma.chatThread.update({
    where: { id: thread.id },
    data: {
      title:
        thread.title === "New AI Copilot Session"
          ? content.slice(0, 56)
          : thread.title,
      updatedAt: new Date(),
    },
  });

  await prisma.workspace.update({
    where: { id: ctx.workspace.id },
    data: { aiCreditsUsed: { increment: 25 } },
  });

  return NextResponse.json({ userMessage: userMsg, assistantMessage: assistantMsg });
}
