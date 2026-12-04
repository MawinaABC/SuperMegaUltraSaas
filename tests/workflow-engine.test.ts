import { describe, it, expect } from "vitest";
import {
  topologicalSortNodes,
  evaluateNode,
  type GraphNode,
  type GraphEdge,
} from "@/lib/workflow-engine";

describe("Workflow DAG Execution Engine", () => {
  it("topologically sorts a linear workflow regardless of input node order", () => {
    const nodes: GraphNode[] = [
      { id: "n3", position: { x: 400, y: 0 }, data: { label: "Slack", nodeType: "action_slack", category: "action" } },
      { id: "n1", position: { x: 0, y: 0 }, data: { label: "Trigger", nodeType: "trigger_webhook", category: "trigger" } },
      { id: "n2", position: { x: 200, y: 0 }, data: { label: "AI", nodeType: "ai_classifier", category: "ai" } },
    ];
    const edges: GraphEdge[] = [
      { id: "e1", source: "n1", target: "n2" },
      { id: "e2", source: "n2", target: "n3" },
    ];

    const sorted = topologicalSortNodes(nodes, edges);
    expect(sorted.map((n) => n.id)).toEqual(["n1", "n2", "n3"]);
  });

  it("handles branching diamond DAGs preserving upstream dependencies", () => {
    const nodes: GraphNode[] = [
      { id: "start", position: { x: 0, y: 0 }, data: { label: "Start", nodeType: "trigger_lead", category: "trigger" } },
      { id: "left", position: { x: 200, y: -50 }, data: { label: "Score", nodeType: "ai_scorer", category: "ai" } },
      { id: "right", position: { x: 200, y: 50 }, data: { label: "Sentiment", nodeType: "ai_sentiment", category: "ai" } },
      { id: "merge", position: { x: 400, y: 0 }, data: { label: "Notify", nodeType: "action_email", category: "action" } },
    ];
    const edges: GraphEdge[] = [
      { id: "e1", source: "start", target: "left" },
      { id: "e2", source: "start", target: "right" },
      { id: "e3", source: "left", target: "merge" },
      { id: "e4", source: "right", target: "merge" },
    ];

    const ids = topologicalSortNodes(nodes, edges).map((n) => n.id);
    expect(ids[0]).toBe("start");
    expect(ids[3]).toBe("merge");
    expect(ids.slice(1, 3).sort()).toEqual(["left", "right"]);
  });

  it("gracefully handles cycles and disconnected nodes without hanging", () => {
    const nodes: GraphNode[] = [
      { id: "a", position: { x: 0, y: 0 }, data: { label: "A", nodeType: "logic_transform", category: "logic" } },
      { id: "b", position: { x: 100, y: 0 }, data: { label: "B", nodeType: "logic_transform", category: "logic" } },
      { id: "orphan", position: { x: 200, y: 0 }, data: { label: "Orphan", nodeType: "action_crm", category: "action" } },
    ];
    const edges: GraphEdge[] = [
      { id: "e1", source: "a", target: "b" },
      { id: "e2", source: "b", target: "a" },
    ];

    const ids = topologicalSortNodes(nodes, edges).map((n) => n.id);
    expect(ids).toHaveLength(3);
    expect(ids).toContain("orphan");
    expect(ids).toContain("a");
    expect(ids).toContain("b");
  });

  it("evaluates all node categories deterministically with structured outputs", () => {
    const types = [
      { nodeType: "trigger_webhook", category: "trigger", key: "triggered" },
      { nodeType: "ai_scorer", category: "ai", key: "score" },
      { nodeType: "ai_classifier", category: "ai", key: "category" },
      { nodeType: "ai_sentiment", category: "ai", key: "sentiment" },
      { nodeType: "ai_summarizer", category: "ai", key: "summary" },
      { nodeType: "logic_branch", category: "logic", key: "branchTaken" },
      { nodeType: "logic_transform", category: "logic", key: "normalized" },
      { nodeType: "action_slack", category: "action", key: "delivered" },
      { nodeType: "action_email", category: "action", key: "sent" },
      { nodeType: "action_http", category: "action", key: "httpStatus" },
      { nodeType: "action_crm", category: "action", key: "synced" },
    ];

    for (let i = 0; i < types.length; i++) {
      const t = types[i];
      const res = evaluateNode(
        {
          id: `node_${i}`,
          position: { x: 0, y: 0 },
          data: { label: t.nodeType, nodeType: t.nodeType, category: t.category, config: { threshold: 70 } },
        },
        { seats: 120, score: 85, message: "urgent latency alert" },
        i
      );
      expect(res.status).toBe("SUCCESS");
      expect(res.durationMs).toBeGreaterThan(0);
      expect(res.output).toHaveProperty(t.key);
    }
  });
});
