import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  decryptSecretValue,
  encryptSecretValue,
  generateRotatedSecretValue,
} from "@/lib/vault-crypto";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";

/**
 * POST /api/vault/[id] -> Audited decryption reveal of a single secret.
 */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const record = await prisma.vaultSecret.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!record) return NextResponse.json({ error: "Secret not found" }, { status: 404 });

  const plaintext = decryptSecretValue({
    ciphertextB64: record.ciphertextB64,
    ivB64: record.ivB64,
    authTagB64: record.authTagB64,
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "vault.secret_revealed",
    resourceType: "VaultSecret",
    resourceId: record.id,
    metadata: { keyName: record.keyName, environment: record.environment, version: record.version },
  });

  return NextResponse.json({
    id: record.id,
    keyName: record.keyName,
    version: record.version,
    plaintext,
  });
}

/**
 * PATCH /api/vault/[id] -> 1-click cryptographic secret rotation.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const record = await prisma.vaultSecret.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!record) return NextResponse.json({ error: "Secret not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const nextPlaintext =
    typeof body.value === "string" && body.value.trim()
      ? body.value.trim()
      : generateRotatedSecretValue(record.keyName.slice(0, 6).toLowerCase());

  const enc = encryptSecretValue(nextPlaintext);
  const updated = await prisma.vaultSecret.update({
    where: { id: record.id },
    data: {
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
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "vault.secret_rotated",
    resourceType: "VaultSecret",
    resourceId: updated.id,
    metadata: { keyName: updated.keyName, version: updated.version },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "audit",
    title: `Secret Rotated: ${updated.keyName}`,
    detail: `New AES-256-GCM version v${updated.version}`,
    status: "SUCCESS",
  });

  return NextResponse.json({ secret: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const record = await prisma.vaultSecret.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!record) return NextResponse.json({ error: "Secret not found" }, { status: 404 });

  await prisma.vaultSecret.delete({ where: { id: record.id } });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "vault.secret_deleted",
    resourceType: "VaultSecret",
    resourceId: record.id,
    metadata: { keyName: record.keyName, environment: record.environment },
  });

  return NextResponse.json({ deleted: true });
}
