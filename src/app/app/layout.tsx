import React from "react";
import { redirect } from "next/navigation";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app/AppShell";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) {
    redirect("/login");
  }

  const openAnomalies = await prisma.anomaly.findMany({
    where: { workspaceId: ctx.workspace.id, status: { not: "RESOLVED" } },
    orderBy: { detectedAt: "desc" },
    take: 5,
    select: { id: true, title: true, severity: true },
  });

  return (
    <AppShell
      user={ctx.user}
      workspace={ctx.workspace}
      workspaces={ctx.workspaces}
      openAnomalies={openAnomalies}
    >
      {children}
    </AppShell>
  );
}
