import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let policies = await prisma.guardrailPolicy.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { ruleType: "asc" },
  });

  if (policies.length === 0) {
    await prisma.guardrailPolicy.createMany({
      data: [
        { workspaceId: ctx.workspace.id, name: "PII Auto-Redaction (Email, Card, SSN, Phone)", ruleType: "PII_REDACTION", enabled: true, action: "REDACT" },
        { workspaceId: ctx.workspace.id, name: "Prompt Injection & Jailbreak Shield", ruleType: "PROMPT_INJECTION", enabled: true, action: "BLOCK" },
        { workspaceId: ctx.workspace.id, name: "Live Secret & API Key Blocker", ruleType: "SECRET_BLOCKER", enabled: true, action: "REDACT" },
        { workspaceId: ctx.workspace.id, name: "RAG Grounded Citation Enforcement", ruleType: "HALLUCINATION_GUARD", enabled: true, action: "WARN" },
      ],
    });
    policies = await prisma.guardrailPolicy.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { ruleType: "asc" },
    });
  }

  const incidents = await prisma.guardrailIncident.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return NextResponse.json({ policies, incidents });
}
