import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { generateRawApiKey } from "@/lib/api-key-auth";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const keys = await prisma.apiKey.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      prefix: true,
      scopesJson: true,
      lastUsedAt: true,
      revokedAt: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ keys });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const name = String(body?.name ?? "").trim();
  const scopes = Array.isArray(body?.scopes) && body.scopes.length > 0
    ? body.scopes.map(String)
    : ["workflows:read", "workflows:run", "analytics:read", "leads:write"];

  if (!name) return NextResponse.json({ error: "Key name required" }, { status: 400 });

  const { rawKey, prefix, keyHash } = generateRawApiKey();

  const key = await prisma.apiKey.create({
    data: {
      workspaceId: ctx.workspace.id,
      name,
      prefix,
      keyHash,
      scopesJson: JSON.stringify(scopes),
    },
    select: {
      id: true,
      name: true,
      prefix: true,
      scopesJson: true,
      createdAt: true,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "apikey.created",
    resourceType: "ApiKey",
    resourceId: key.id,
    metadata: { name, scopes },
  });

  return NextResponse.json({ key, rawKey }, { status: 201 });
}
