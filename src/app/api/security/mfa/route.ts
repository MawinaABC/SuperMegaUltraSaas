import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";
import {
  buildOtpAuthUri,
  generateBase32Secret,
  generateTotpCode,
  getTotpSecondsRemaining,
  verifyTotpCode,
} from "@/lib/totp";

function maskSecret(secret: string | null): string | null {
  if (!secret) return null;
  if (secret.length <= 8) return "****";
  return `${secret.slice(0, 4)}••••••${secret.slice(-4)}`;
}

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: ctx.user.id },
    select: { id: true, email: true, totpEnabled: true, totpSecret: true },
  });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const hasPendingSecret = !user.totpEnabled && Boolean(user.totpSecret);
  const otpAuthUri =
    hasPendingSecret && user.totpSecret
      ? buildOtpAuthUri("Zifon AI", user.email, user.totpSecret)
      : null;

  return NextResponse.json({
    enabled: user.totpEnabled,
    hasPendingSecret,
    maskedSecret: maskSecret(user.totpSecret),
    secret: hasPendingSecret ? user.totpSecret : null,
    otpAuthUri,
    previewCode:
      hasPendingSecret && user.totpSecret ? generateTotpCode(user.totpSecret) : null,
    secondsRemaining: getTotpSecondsRemaining(),
  });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const action = typeof body.action === "string" ? body.action : "";

  if (action === "initiate") {
    const secret = generateBase32Secret(20);
    await prisma.user.update({
      where: { id: ctx.user.id },
      data: { totpSecret: secret, totpEnabled: false },
    });

    const otpAuthUri = buildOtpAuthUri("Zifon AI", ctx.user.email, secret);
    return NextResponse.json({
      enabled: false,
      hasPendingSecret: true,
      secret,
      maskedSecret: maskSecret(secret),
      otpAuthUri,
      previewCode: generateTotpCode(secret),
      secondsRemaining: getTotpSecondsRemaining(),
    });
  }

  if (action === "verify") {
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const user = await prisma.user.findUnique({
      where: { id: ctx.user.id },
      select: { totpSecret: true },
    });

    if (!user?.totpSecret) {
      return NextResponse.json(
        { error: "No pending TOTP enrollment secret found. Click Setup first." },
        { status: 400 }
      );
    }

    const ok = verifyTotpCode(user.totpSecret, code, Date.now(), 1);
    if (!ok) {
      return NextResponse.json(
        { error: "Invalid 6-digit RFC-6238 verification code." },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: ctx.user.id },
      data: { totpEnabled: true },
    });

    await recordAuditLog({
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      action: "security.mfa_enabled",
      resourceType: "User",
      resourceId: ctx.user.id,
      metadata: { standard: "RFC-6238 TOTP SHA-1" },
    });

    emitWorkspaceEvent(ctx.workspace.id, {
      kind: "audit",
      title: "RFC-6238 TOTP 2FA Enabled",
      detail: `${ctx.user.email} enrolled authenticator MFA`,
      status: "SUCCESS",
    });

    return NextResponse.json({
      enabled: true,
      hasPendingSecret: false,
      maskedSecret: maskSecret(user.totpSecret),
    });
  }

  if (action === "disable") {
    await prisma.user.update({
      where: { id: ctx.user.id },
      data: { totpEnabled: false, totpSecret: null },
    });

    await recordAuditLog({
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      action: "security.mfa_disabled",
      resourceType: "User",
      resourceId: ctx.user.id,
      metadata: {},
    });

    return NextResponse.json({
      enabled: false,
      hasPendingSecret: false,
      maskedSecret: null,
    });
  }

  return NextResponse.json({ error: "Unsupported MFA action" }, { status: 400 });
}
