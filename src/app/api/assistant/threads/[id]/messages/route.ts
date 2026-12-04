import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { runWorkspaceCopilot } from "@/lib/ai-copilot";
import { scanAndRedactPayload } from "@/lib/guardrails-engine";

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

  const policies = await prisma.guardrailPolicy.findMany({
    where: { workspaceId: ctx.workspace.id },
  });
  const isPolicyOn = (rt: string) =>
    policies.find((p) => p.ruleType === rt)?.enabled ?? true;

  const scan = scanAndRedactPayload(content, {
    blockPii: isPolicyOn("PII_REDACTION"),
    blockInjections: isPolicyOn("PROMPT_INJECTION"),
    blockSecrets: isPolicyOn("SECRET_BLOCKER"),
  });

  if (scan.findings.length > 0) {
    await prisma.guardrailIncident.create({
      data: {
        workspaceId: ctx.workspace.id,
        source: "copilot",
        actionTaken: scan.action === "BLOCKED" ? "BLOCKED" : "REDACTED",
        riskScore: scan.riskScore,
        findingsJson: JSON.stringify(scan.findings),
        sanitizedPreview: scan.sanitizedText.slice(0, 220),
      },
    });
  }

  const userMsg = await prisma.chatMessage.create({
    data: {
      threadId: thread.id,
      role: "USER",
      content: scan.sanitizedText,
    },
  });

  if (scan.action === "BLOCKED") {
    const assistantMsg = await prisma.chatMessage.create({
      data: {
        threadId: thread.id,
        role: "ASSISTANT",
        content: `**Zifon AI Guardrails Shield Triggered (Risk ${scan.riskScore}/100):**\nYour prompt was intercepted and blocked because it triggered **${scan.findings.length} critical safety finding(s)** (${scan.findings.map((f) => f.detail).join("; ")}).\n\nThis incident has been logged in **AI Guardrails** for compliance review.`,
        toolCallsJson: JSON.stringify([
          { tool: "guardrails.firewall_block", status: "completed", durationMs: 8 },
        ]),
      },
    });
    return NextResponse.json({ userMessage: userMsg, assistantMessage: assistantMsg });
  }

  const aiResult = await runWorkspaceCopilot({
    workspaceId: ctx.workspace.id,
    userId: ctx.user.id,
    userEmail: ctx.user.email,
    prompt: scan.sanitizedText,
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
