import { describe, it, expect } from "vitest";
import { WORKFLOW_TEMPLATES } from "@/lib/workflow-templates";
import { topologicalSortNodes, type GraphNode, type GraphEdge } from "@/lib/workflow-engine";

describe("Pre-Built Workflow Templates Integrity", () => {
  it("validates every template graph has parseable nodes, valid edges, and clean topological sort", () => {
    expect(WORKFLOW_TEMPLATES.length).toBeGreaterThanOrEqual(6);

    for (const tpl of WORKFLOW_TEMPLATES) {
      const nodes = JSON.parse(tpl.nodesJson) as GraphNode[];
      const edges = JSON.parse(tpl.edgesJson) as GraphEdge[];
      expect(nodes.length).toBeGreaterThanOrEqual(3);
      expect(edges.length).toBeGreaterThanOrEqual(2);

      const nodeIds = new Set(nodes.map((n) => n.id));
      for (const e of edges) {
        expect(nodeIds.has(e.source)).toBe(true);
        expect(nodeIds.has(e.target)).toBe(true);
      }

      const sorted = topologicalSortNodes(nodes, edges);
      expect(sorted.length).toBe(nodes.length);
    }
  });
});
