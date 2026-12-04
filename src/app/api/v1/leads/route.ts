import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateApiKey } from "@/lib/api-key-auth";
import { computeAiLeadScore } from "@/lib/lead-scoring";

export async function GET(req: NextRequest) {
  const auth = await authenticateApiKey(req, "analytics:read");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const leads = await prisma.lead.findMany({
    where: { workspaceId: auth.workspace.id },
    orderBy: { aiScore: "desc" },
    take: 50,
  });

  return NextResponse.json({ workspace: auth.workspace.slug, count: leads.length, leads });
}

export async function POST(req: NextRequest) {
  const auth = await authenticateApiKey(req, "leads:write");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  if (!body?.name || !body?.email || !body?.company) {
    return NextResponse.json(
      { error: "name, email, and company are required" },
      { status: 400 }
    );
  }

  const value = Number(body.value ?? 25000);
  const scored = computeAiLeadScore({ role: body.role, value, source: "REST API v1", stage: "NEW" });

  const lead = await prisma.lead.create({
    data: {
      workspaceId: auth.workspace.id,
      name: String(body.name),
      email: String(body.email).toLowerCase(),
      company: String(body.company),
      role: String(body.role ?? "Buyer"),
      value,
      stage: "NEW",
      source: "REST API v1",
      aiScore: scored.score,
      aiReasoning: scored.reasoning,
    },
  });

  return NextResponse.json({ ok: true, lead }, { status: 201 });
}
