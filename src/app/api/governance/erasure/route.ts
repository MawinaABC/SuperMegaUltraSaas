import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { anonymizeEmail, generateErasureReceiptHash } from "@/lib/data-governance";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const subjectEmail = typeof body.subjectEmail === "string" ? body.subjectEmail.trim() : "";

  if (!subjectEmail || !subjectEmail.includes("@")) {
    return NextResponse.json({ error: "Valid subject email is required." }, { status: 400 });
  }

  const targetLower = subjectEmail.toLowerCase();
  const leads = await prisma.lead.findMany({
    where: { workspaceId: ctx.workspace.id },
    select: { id: true, email: true },
  });

  const matchingLeads = leads.filter((l) => l.email.toLowerCase() === targetLower);
  const redactedEmail = anonymizeEmail(subjectEmail);

  for (const lead of matchingLeads) {
    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        name: "[GDPR ERASED]",
        email: redactedEmail,
        aiReasoning: "Personal data cryptographically anonymized under GDPR Article 17.",
      },
    });
  }

  const nowIso = new Date().toISOString();
  const receiptHash = generateErasureReceiptHash(
    ctx.workspace.id,
    subjectEmail,
    matchingLeads.length,
    nowIso
  );

  const request = await prisma.erasureRequest.create({
    data: {
      workspaceId: ctx.workspace.id,
      subjectEmail,
      recordsAnonymized: matchingLeads.length,
      receiptHash,
      executedBy: ctx.user.email,
      status: "COMPLETED",
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "governance.gdpr_erasure_executed",
    resourceType: "ErasureRequest",
    resourceId: request.id,
    metadata: {
      recordsAnonymized: matchingLeads.length,
      receiptHash: receiptHash.slice(0, 16),
    },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "audit",
    title: "GDPR Article 17 Erasure Executed",
    detail: `${matchingLeads.length} lead record(s) anonymized · SHA-256 receipt issued`,
    status: "SUCCESS",
  });

  return NextResponse.json({ request }, { status: 201 });
}
