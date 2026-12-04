import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { scanAndRedactPayload } from "@/lib/guardrails-engine";
import { emitWorkspaceEvent } from "@/lib/event-bus";

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const text = String(body?.text ?? "").trim();
  const source = String(body?.source ?? "red-team-simulator");
  if (!text) return NextResponse.json({ error: "Text payload required" }, { status: 400 });

  const policies = await prisma.guardrailPolicy.findMany({
    where: { workspaceId: ctx.workspace.id },
  });

  const isEnabled = (ruleType: string) =>
    policies.find((p) => p.ruleType === ruleType)?.enabled ?? true;

  const result = scanAndRedactPayload(text, {
    blockPii: isEnabled("PII_REDACTION"),
    blockInjections: isEnabled("PROMPT_INJECTION"),
    blockSecrets: isEnabled("SECRET_BLOCKER"),
  });

  let incident = null;
  if (result.findings.length > 0) {
    incident = await prisma.guardrailIncident.create({
      data: {
        workspaceId: ctx.workspace.id,
        source,
        actionTaken: result.action === "BLOCKED" ? "BLOCKED" : "REDACTED",
        riskScore: result.riskScore,
        findingsJson: JSON.stringify(result.findings),
        sanitizedPreview: result.sanitizedText.slice(0, 240),
      },
    });

    const triggeredTypes = new Set<string>();
    for (const f of result.findings) {
      if (f.category === "PROMPT_INJECTION") triggeredTypes.add("PROMPT_INJECTION");
      else if (f.category === "SECRET_LEAK") triggeredTypes.add("SECRET_BLOCKER");
      else triggeredTypes.add("PII_REDACTION");
    }

    for (const rt of triggeredTypes) {
      await prisma.guardrailPolicy.updateMany({
        where: { workspaceId: ctx.workspace.id, ruleType: rt },
        data: { triggersCount: { increment: 1 } },
      });
    }

    emitWorkspaceEvent(ctx.workspace.id, {
      kind: "audit",
      title: `Guardrail ${result.action} (Risk ${result.riskScore}/100)`,
      detail: `${result.findings.length} finding(s) intercepted on ${source}`,
      status: result.action === "BLOCKED" ? "FAILED" : "INFO",
    });
  }

  return NextResponse.json({ result, incident });
}
