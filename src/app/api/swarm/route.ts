import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { executeMultiAgentSwarm, type SwarmTopology } from "@/lib/swarm-orchestrator";
import { calculateTokenCost } from "@/lib/finops-engine";
import { recordAuditLog } from "@/lib/audit";
import { emitWorkspaceEvent } from "@/lib/event-bus";

const VALID_TOPOLOGIES = new Set<SwarmTopology>(["HIERARCHICAL", "CONSENSUS", "SEQUENTIAL"]);

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const runs = await prisma.swarmRun.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
    take: 12,
  });

  return NextResponse.json({ runs });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const objective = typeof body.objective === "string" ? body.objective.trim() : "";
  const topology: SwarmTopology =
    typeof body.topology === "string" && VALID_TOPOLOGIES.has(body.topology as SwarmTopology)
      ? (body.topology as SwarmTopology)
      : "HIERARCHICAL";

  if (!objective) {
    return NextResponse.json({ error: "Swarm mission objective is required." }, { status: 400 });
  }

  const [workflowsCount, openAnomalies, leadsCount, chunks] = await Promise.all([
    prisma.workflow.count({ where: { workspaceId: ctx.workspace.id } }),
    prisma.anomaly.count({ where: { workspaceId: ctx.workspace.id, status: "OPEN" } }),
    prisma.lead.count({ where: { workspaceId: ctx.workspace.id } }),
    prisma.knowledgeChunk.findMany({
      where: { doc: { workspaceId: ctx.workspace.id } },
      take: 3,
      select: { content: true },
    }),
  ]);

  const result = executeMultiAgentSwarm({
    objective,
    topology,
    workspaceContext: {
      workspaceName: ctx.workspace.name,
      workflowsCount,
      openAnomalies,
      leadsCount,
      ragSnippets: chunks.map((c) => c.content),
    },
  });

  const run = await prisma.swarmRun.create({
    data: {
      workspaceId: ctx.workspace.id,
      objective,
      topology: result.topology,
      status: "COMPLETED",
      agentsJson: JSON.stringify(result.agents),
      messagesJson: JSON.stringify(result.messages),
      finalDeliverable: result.finalDeliverable,
      totalTokens: result.totalTokens,
      totalDurationMs: result.totalDurationMs,
      consensusScore: result.consensusScore,
    },
  });

  const cost = calculateTokenCost("zifon-ultra-4", result.totalTokens, Math.round(result.totalTokens * 0.4), 0);
  await prisma.tokenUsageRecord.create({
    data: {
      workspaceId: ctx.workspace.id,
      sourceType: "AGENT",
      sourceName: `Swarm (${result.topology})`,
      model: "zifon-ultra-4",
      inputTokens: result.totalTokens,
      outputTokens: Math.round(result.totalTokens * 0.4),
      cachedTokens: 0,
      costUsd: cost.costUsd,
      latencyMs: result.totalDurationMs,
    },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "swarm.mission_completed",
    resourceType: "SwarmRun",
    resourceId: run.id,
    metadata: {
      topology: result.topology,
      totalTokens: result.totalTokens,
      consensusScore: result.consensusScore,
    },
  });

  emitWorkspaceEvent(ctx.workspace.id, {
    kind: "workflow",
    title: `Multi-Agent Swarm Completed (${result.topology})`,
    detail: `5 agents · ${result.consensusScore}% consensus · ${result.totalDurationMs}ms`,
    status: "SUCCESS",
  });

  return NextResponse.json({ run, result }, { status: 201 });
}
