import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

const VALID_PROVIDERS = new Set(["OKTA", "ENTRA_ID", "GOOGLE_WORKSPACE", "ONELOGIN"]);

function buildSpMetadataXml(workspaceSlug: string, entityId: string) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<md:EntityDescriptor xmlns:md="urn:oasis:names:tc:SAML:2.0:metadata" entityID="https://app.zifon.ai/saml/${workspaceSlug}/metadata">
  <md:SPSSODescriptor AuthnRequestsSigned="true" WantAssertionsSigned="true" protocolSupportEnumeration="urn:oasis:names:tc:SAML:2.0:protocol">
    <md:NameIDFormat>urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress</md:NameIDFormat>
    <md:AssertionConsumerService Binding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST" Location="https://app.zifon.ai/api/auth/saml/${workspaceSlug}/acs" index="0" isDefault="true"/>
  </md:SPSSODescriptor>
  <!-- Configured IdP Entity: ${entityId} -->
</md:EntityDescriptor>`;
}

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ssoConfig = await prisma.ssoConfig.upsert({
    where: { workspaceId: ctx.workspace.id },
    update: {},
    create: {
      workspaceId: ctx.workspace.id,
      provider: "OKTA",
      entityId: `https://${ctx.workspace.slug}.okta.com/exk92a1f8c3`,
      ssoUrl: `https://${ctx.workspace.slug}.okta.com/app/zifon_ai_ops/sso/saml`,
      certificateFingerprint: "SHA256:9F:4C:22:8A:E1:7B:03:D6:55:1A:4F:8C:92:0E:B3:71",
      allowedDomains: "zifon.ai",
      enforced: false,
    },
  });

  return NextResponse.json({
    ssoConfig,
    spMetadataXml: buildSpMetadataXml(ctx.workspace.slug, ssoConfig.entityId),
  });
}

export async function PUT(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const provider =
    typeof body.provider === "string" && VALID_PROVIDERS.has(body.provider)
      ? body.provider
      : "OKTA";
  const entityId =
    typeof body.entityId === "string" && body.entityId.trim()
      ? body.entityId.trim()
      : `https://${ctx.workspace.slug}.okta.com/exk92a1f8c3`;
  const ssoUrl =
    typeof body.ssoUrl === "string" && body.ssoUrl.trim()
      ? body.ssoUrl.trim()
      : `https://${ctx.workspace.slug}.okta.com/app/zifon_ai_ops/sso/saml`;
  const certificateFingerprint =
    typeof body.certificateFingerprint === "string" && body.certificateFingerprint.trim()
      ? body.certificateFingerprint.trim()
      : "SHA256:9F:4C:22:8A:E1:7B:03:D6:55:1A:4F:8C:92:0E:B3:71";
  const allowedDomains =
    typeof body.allowedDomains === "string" ? body.allowedDomains.trim() : "zifon.ai";
  const enforced = Boolean(body.enforced);

  const ssoConfig = await prisma.ssoConfig.upsert({
    where: { workspaceId: ctx.workspace.id },
    update: {
      provider,
      entityId,
      ssoUrl,
      certificateFingerprint,
      allowedDomains,
      enforced,
    },
    create: {
      workspaceId: ctx.workspace.id,
      provider,
      entityId,
      ssoUrl,
      certificateFingerprint,
      allowedDomains,
      enforced,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "security.sso_updated",
    resourceType: "SsoConfig",
    resourceId: ssoConfig.id,
    metadata: { provider, enforced, allowedDomains },
  });

  return NextResponse.json({
    ssoConfig,
    spMetadataXml: buildSpMetadataXml(ctx.workspace.slug, ssoConfig.entityId),
  });
}
