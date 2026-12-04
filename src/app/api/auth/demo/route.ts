import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST() {
  try {
    const demoUser = await prisma.user.findUnique({
      where: { email: "demo@zifon.ai" },
      include: {
        memberships: {
          where: { status: "ACTIVE" },
          include: { workspace: true },
          orderBy: { joinedAt: "asc" },
        },
      },
    });

    if (!demoUser || demoUser.memberships.length === 0) {
      return NextResponse.json(
        { error: "Demo workspace is not seeded yet. Run npm run db:setup." },
        { status: 500 }
      );
    }

    const ws = demoUser.memberships[0].workspace;
    await setSessionCookie({
      userId: demoUser.id,
      email: demoUser.email,
      name: demoUser.name,
      workspaceId: ws.id,
    });

    await recordAuditLog({
      workspaceId: ws.id,
      actorId: demoUser.id,
      actorEmail: demoUser.email,
      action: "auth.demo_login",
      resourceType: "Session",
      metadata: { workspace: ws.name },
    });

    return NextResponse.json({
      user: { id: demoUser.id, name: demoUser.name, email: demoUser.email },
      workspace: { id: ws.id, name: ws.name, plan: ws.plan },
    });
  } catch (err) {
    console.error("Demo login error:", err);
    return NextResponse.json({ error: "Unable to launch demo" }, { status: 500 });
  }
}
