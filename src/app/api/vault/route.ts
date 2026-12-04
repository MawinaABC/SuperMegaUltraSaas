import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptSecretValue, normalizeSecretKeyName } from "@/lib/vault-crypto";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";

const VALID_ENVS = new Set(["PRODUCTION", "STAGING", "DEVELOPMENT"]);

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const secrets = await prisma.vaultSecret.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: [{ environment: "asc" }, { keyName: "asc" }],
    select: {
      id: true,
      keyName: true,
      environment: true,
      description: true,
      maskedPreview: true,
      version: true,
      lastRotatedAt: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ secrets });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const rawKeyName = typeof body.keyName === "string" ? body.keyName : "";
  const value = typeof body.value === "string" ? body.value.trim() : "";
  const environment =
    typeof body.environment === "string" && VALID_ENVS.has(body.environment)
      ? body.environment
      : "PRODUCTION";
  const description = typeof body.description === "string" ? body.description.trim() : "";

  if (!rawKeyName.trim() || !value) {
    return NextResponse.json(
      { error: "Secret key name and value are required." },
      { status: 400 }
    );
  }

  const keyName = normalizeSecretKeyName(rawKeyName);
  const enc = encryptSecretValue(value);

  const existing = await prisma.vaultSecret.findUnique({
    where: {
      workspaceId_keyName_environment: {
        workspaceId: ctx.workspace.id,
        keyName,
        environment,
      },
    },
  });

  const secret = existing
    ? await prisma.vaultSecret.update({
        where: { id: existing.id },
        data: {
          description: description || existing.description,
          ciphertextB64: enc.ciphertextB64,
          ivB64: enc.ivB64,
          authTagB64: enc.authTagB64,
          maskedPreview: enc.maskedPreview,
          version: { increment: 1 },
          lastRotatedAt: new Date(),
        },
        select: {
          id: true,
          keyName: true,
          environment: true,
          description: true,
          maskedPreview: true,
          version: true,
          lastRotatedAt: true,
          createdAt: true,
        },
      })
    : await prisma.vaultSecret.create({
        data: {
          workspaceId: ctx.workspace.id,
          keyName,
          environment,
          description,
          ciphertextB64: enc.ciphertextB64,
          ivB64: enc.ivB64,
          authTagB64: enc.authTagB64,
          maskedPreview: enc.maskedPreview,
          version: 1,
          lastRotatedAt: new Date(),
        },
        select: {
          id: true,
          keyName: true,
          environment: true,
          description: true,
          maskedPreview: true,
          version: true,
          lastRotatedAt: true,
          createdAt: true,
        },
      });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: existing ? "vault.secret_updated" : "vault.secret_created",
    resourceType: "VaultSecret",
    resourceId: secret.id,
    metadata: { keyName, environment, version: secret.version, cipher: "AES-256-GCM" },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "audit",
    title: `Vault Secret Encrypted: ${keyName}`,
    detail: `${environment} · v${secret.version} · AES-256-GCM`,
    status: "SUCCESS",
  });

  return NextResponse.json({ secret }, { status: 201 });
}
