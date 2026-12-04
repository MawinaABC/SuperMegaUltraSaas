import { describe, it, expect } from "vitest";
import { computeGraphDiff } from "@/lib/workflow-diff";

describe("Workflow Structural Graph Diff Engine", () => {
  const baseNodes = JSON.stringify([
    { id: "n1", position: { x: 0, y: 0 }, data: { label: "Webhook", nodeType: "trigger_webhook", category: "trigger", config: {} } },
    { id: "n2", position: { x: 200, y: 0 }, data: { label: "Classifier", nodeType: "ai_classifier", category: "ai", config: { model: "v1" } } },
  ]);
  const baseEdges = JSON.stringify([{ id: "e1", source: "n1", target: "n2" }]);

  it("reports identical when graphs match", () => {
    const diff = computeGraphDiff(baseNodes, baseEdges, baseNodes, baseEdges);
    expect(diff.isIdentical).toBe(true);
    expect(diff.summary).toBe("Matches live canvas");
  });

  it("detects added nodes, modified configs, removed nodes, and edge deltas", () => {
    const nextNodes = JSON.stringify([
      { id: "n1", position: { x: 0, y: 0 }, data: { label: "Webhook", nodeType: "trigger_webhook", category: "trigger", config: {} } },
      { id: "n2", position: { x: 200, y: 0 }, data: { label: "Classifier v2", nodeType: "ai_classifier", category: "ai", config: { model: "v2" } } },
      { id: "n3", position: { x: 400, y: 0 }, data: { label: "Slack Alert", nodeType: "action_slack", category: "action", config: {} } },
    ]);
    const nextEdges = JSON.stringify([
      { id: "e1", source: "n1", target: "n2" },
      { id: "e2", source: "n2", target: "n3" },
    ]);

    const diff = computeGraphDiff(baseNodes, baseEdges, nextNodes, nextEdges);
    expect(diff.isIdentical).toBe(false);
    expect(diff.addedNodes).toHaveLength(1);
    expect(diff.modifiedNodes).toHaveLength(1);
    expect(diff.removedNodes).toHaveLength(0);
    expect(diff.addedEdges).toBe(1);
    expect(diff.summary).toContain("+1 node");
    expect(diff.summary).toContain("~1 modified");
  });
});
