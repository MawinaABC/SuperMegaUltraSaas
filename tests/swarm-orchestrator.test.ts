import { describe, it, expect } from "vitest";
import { executeMultiAgentSwarm } from "../src/lib/swarm-orchestrator";

const WORKSPACE_CTX = {
  workspaceName: "Zifon Enterprise Labs",
  workflowsCount: 8,
  openAnomalies: 2,
  leadsCount: 16,
  ragSnippets: ["SOC 2 automated escalation cuts MTTR by 64%."],
};

describe("Multi-Agent Swarm Orchestration Engine", () => {
  it("executes a complete 5-agent handoff with 5 structured messages", () => {
    const res = executeMultiAgentSwarm({
      objective: "Audit enterprise churn risk and synthesize retention playbook",
      topology: "HIERARCHICAL",
      workspaceContext: WORKSPACE_CTX,
    });
    expect(res.agents.length).toBe(5);
    expect(res.messages.length).toBe(5);
    expect(res.messages.map((m) => m.kind)).toEqual([
      "PLAN",
      "RESEARCH",
      "FINOPS_AUDIT",
      "SECURITY_CHECK",
      "SYNTHESIS",
    ]);
  });

  it("supports HIERARCHICAL, CONSENSUS, and SEQUENTIAL topologies accurately", () => {
    const consensus = executeMultiAgentSwarm({
      objective: "Coordinate incident triage",
      topology: "CONSENSUS",
      workspaceContext: WORKSPACE_CTX,
    });
    const sequential = executeMultiAgentSwarm({
      objective: "Coordinate incident triage",
      topology: "SEQUENTIAL",
      workspaceContext: WORKSPACE_CTX,
    });
    expect(consensus.topology).toBe("CONSENSUS");
    expect(consensus.consensusScore).toBe(97);
    expect(sequential.topology).toBe("SEQUENTIAL");
    expect(sequential.messages[0].content).toContain("linear handoff");
  });

  it("scans and redacts embedded PII email via Guardrails before synthesis", () => {
    const res = executeMultiAgentSwarm({
      objective: "Contact VIP buyer ceo.secret@enterprise-bank.com about urgent Q4 renewal",
      topology: "HIERARCHICAL",
      workspaceContext: WORKSPACE_CTX,
    });
    expect(res.guardrailFindingsCount).toBeGreaterThanOrEqual(1);
    expect(res.finalDeliverable).not.toContain("ceo.secret@enterprise-bank.com");
    expect(res.finalDeliverable).toContain("[REDACTED_EMAIL]");
  });

  it("aggregates positive totalTokens and totalDurationMs across all agents", () => {
    const res = executeMultiAgentSwarm({
      objective: "Generate board briefing",
      topology: "HIERARCHICAL",
      workspaceContext: WORKSPACE_CTX,
    });
    const sumTokens = res.messages.reduce((s, m) => s + m.tokensUsed, 0);
    const sumMs = res.messages.reduce((s, m) => s + m.latencyMs, 0);
    expect(res.totalTokens).toBe(sumTokens);
    expect(res.totalDurationMs).toBe(sumMs);
    expect(res.totalTokens).toBeGreaterThan(1000);
  });

  it("grounds the executive deliverable in live workspace metrics", () => {
    const res = executeMultiAgentSwarm({
      objective: "Optimize revenue operations",
      topology: "CONSENSUS",
      workspaceContext: WORKSPACE_CTX,
    });
    expect(res.finalDeliverable).toContain("Zifon Enterprise Labs");
    expect(res.finalDeliverable).toContain("8 workflows");
    expect(res.finalDeliverable).toContain("16 CRM leads");
    expect(res.finalDeliverable).toContain("2 open operational anomaly");
  });
});
