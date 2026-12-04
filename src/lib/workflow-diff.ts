import type { GraphNode, GraphEdge } from "./workflow-engine";

export interface GraphDiffResult {
  addedNodes: Array<{ id: string; label: string }>;
  removedNodes: Array<{ id: string; label: string }>;
  modifiedNodes: Array<{ id: string; fromLabel: string; toLabel: string }>;
  addedEdges: number;
  removedEdges: number;
  isIdentical: boolean;
  summary: string;
}

export function computeGraphDiff(
  baseNodesJson: string,
  baseEdgesJson: string,
  currentNodesJson: string,
  currentEdgesJson: string
): GraphDiffResult {
  let baseNodes: GraphNode[] = [];
  let baseEdges: GraphEdge[] = [];
  let currentNodes: GraphNode[] = [];
  let currentEdges: GraphEdge[] = [];

  try {
    baseNodes = JSON.parse(baseNodesJson);
    baseEdges = JSON.parse(baseEdgesJson);
    currentNodes = JSON.parse(currentNodesJson);
    currentEdges = JSON.parse(currentEdgesJson);
  } catch {
    return {
      addedNodes: [],
      removedNodes: [],
      modifiedNodes: [],
      addedEdges: 0,
      removedEdges: 0,
      isIdentical: true,
      summary: "No diff available",
    };
  }

  const baseNodeMap = new Map(baseNodes.map((n) => [n.id, n]));
  const currNodeMap = new Map(currentNodes.map((n) => [n.id, n]));

  const addedNodes: Array<{ id: string; label: string }> = [];
  const removedNodes: Array<{ id: string; label: string }> = [];
  const modifiedNodes: Array<{ id: string; fromLabel: string; toLabel: string }> = [];

  for (const [id, curr] of currNodeMap.entries()) {
    const prev = baseNodeMap.get(id);
    if (!prev) {
      addedNodes.push({ id, label: curr.data?.label || id });
    } else {
      const prevConfig = JSON.stringify(prev.data?.config ?? {});
      const currConfig = JSON.stringify(curr.data?.config ?? {});
      if (
        prev.data?.label !== curr.data?.label ||
        prev.data?.nodeType !== curr.data?.nodeType ||
        prevConfig !== currConfig
      ) {
        modifiedNodes.push({
          id,
          fromLabel: prev.data?.label || id,
          toLabel: curr.data?.label || id,
        });
      }
    }
  }

  for (const [id, prev] of baseNodeMap.entries()) {
    if (!currNodeMap.has(id)) {
      removedNodes.push({ id, label: prev.data?.label || id });
    }
  }

  const baseEdgeKeys = new Set(baseEdges.map((e) => `${e.source}->${e.target}`));
  const currEdgeKeys = new Set(currentEdges.map((e) => `${e.source}->${e.target}`));

  let addedEdges = 0;
  let removedEdges = 0;
  for (const k of currEdgeKeys) if (!baseEdgeKeys.has(k)) addedEdges++;
  for (const k of baseEdgeKeys) if (!currEdgeKeys.has(k)) removedEdges++;

  const isIdentical =
    addedNodes.length === 0 &&
    removedNodes.length === 0 &&
    modifiedNodes.length === 0 &&
    addedEdges === 0 &&
    removedEdges === 0;

  const parts: string[] = [];
  if (addedNodes.length) parts.push(`+${addedNodes.length} node${addedNodes.length > 1 ? "s" : ""}`);
  if (removedNodes.length) parts.push(`-${removedNodes.length} node${removedNodes.length > 1 ? "s" : ""}`);
  if (modifiedNodes.length) parts.push(`~${modifiedNodes.length} modified`);
  if (addedEdges) parts.push(`+${addedEdges} edge${addedEdges > 1 ? "s" : ""}`);
  if (removedEdges) parts.push(`-${removedEdges} edge${removedEdges > 1 ? "s" : ""}`);

  return {
    addedNodes,
    removedNodes,
    modifiedNodes,
    addedEdges,
    removedEdges,
    isIdentical,
    summary: isIdentical ? "Matches live canvas" : parts.join(" · "),
  };
}
