import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword, setSessionCookie } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email and password." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          where: { status: "ACTIVE" },
          include: { workspace: true },
          orderBy: { joinedAt: "asc" },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const primaryWorkspace = user.memberships[0]?.workspace;
    if (!primaryWorkspace) {
      return NextResponse.json(
        { error: "No active workspace found for this account." },
        { status: 403 }
      );
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      workspaceId: primaryWorkspace.id,
    });

    await recordAuditLog({
      workspaceId: primaryWorkspace.id,
      actorId: user.id,
      actorEmail: user.email,
      action: "auth.login",
      resourceType: "Session",
      resourceId: user.id,
    });

    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email },
      workspace: {
        id: primaryWorkspace.id,
        name: primaryWorkspace.name,
        plan: primaryWorkspace.plan,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
