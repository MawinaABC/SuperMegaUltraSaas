import { NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }
  return NextResponse.json({
    authenticated: true,
    user: ctx.user,
    workspace: ctx.workspace,
    role: ctx.role,
    workspaces: ctx.workspaces,
  });
}
