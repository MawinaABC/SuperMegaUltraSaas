import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const links = await prisma.shareLink.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ links });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const title =
    String(body?.title ?? "").trim() || `${ctx.workspace.name} — Live Executive Status`;
  const token = `zifon-${crypto.randomBytes(6).toString("hex")}`;

  const link = await prisma.shareLink.create({
    data: {
      workspaceId: ctx.workspace.id,
      token,
      title,
      showRevenue: body?.showRevenue !== false,
      showWorkflows: body?.showWorkflows !== false,
      showAnomalies: body?.showAnomalies !== false,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "sharelink.created",
    resourceType: "ShareLink",
    resourceId: link.id,
    metadata: { title, token },
  });

  return NextResponse.json({ link }, { status: 201 });
}
