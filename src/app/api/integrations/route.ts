import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let integrations = await prisma.integration.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });

  // If a brand-new workspace has 0 integrations, seed default connectors cleanly
  if (integrations.length === 0) {
    const defaults = [
      { provider: "slack", name: "Slack", category: "Communication" },
      { provider: "github", name: "GitHub", category: "Engineering" },
      { provider: "stripe", name: "Stripe", category: "Billing" },
      { provider: "hubspot", name: "HubSpot", category: "CRM" },
      { provider: "notion", name: "Notion", category: "Knowledge" },
      { provider: "linear", name: "Linear", category: "Engineering" },
      { provider: "openai", name: "OpenAI", category: "AI Models" },
      { provider: "salesforce", name: "Salesforce", category: "CRM" },
    ];
    await prisma.integration.createMany({
      data: defaults.map((d) => ({
        workspaceId: ctx.workspace.id,
        ...d,
        status: "DISCONNECTED",
      })),
    });
    integrations = await prisma.integration.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: [{ status: "asc" }, { name: "asc" }],
    });
  }

  return NextResponse.json({ integrations });
}
