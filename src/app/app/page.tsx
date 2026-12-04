import React from "react";
import { redirect } from "next/navigation";
import { requireWorkspaceContext } from "@/lib/auth";
import { DashboardClient } from "@/components/app/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) redirect("/login");
  return <DashboardClient workspaceName={ctx.workspace.name} />;
}
