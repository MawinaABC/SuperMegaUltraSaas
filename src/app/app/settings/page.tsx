import React from "react";
import { redirect } from "next/navigation";
import { requireWorkspaceContext } from "@/lib/auth";
import { SettingsClient } from "@/components/app/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) redirect("/login");
  return <SettingsClient workspace={ctx.workspace} />;
}
