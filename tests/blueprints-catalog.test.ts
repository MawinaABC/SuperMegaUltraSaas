import { describe, it, expect } from "vitest";
import {
  SOLUTION_BLUEPRINTS,
  getBlueprintBySlug,
} from "../src/lib/blueprints-catalog";

describe("1-Click AI Solution Blueprints Catalog", () => {
  it("contains 6 distinct production solution blueprints with unique slugs", () => {
    expect(SOLUTION_BLUEPRINTS.length).toBe(6);
    const slugs = new Set(SOLUTION_BLUEPRINTS.map((b) => b.slug));
    expect(slugs.size).toBe(6);
  });

  it("defines unique feature flag keys across all blueprints", () => {
    const keys = new Set(SOLUTION_BLUEPRINTS.map((b) => b.featureFlag.key));
    expect(keys.size).toBe(SOLUTION_BLUEPRINTS.length);
  });

  it("ensures every blueprint workflow has valid DAG edges referencing existing node IDs", () => {
    for (const bp of SOLUTION_BLUEPRINTS) {
      expect(bp.workflow.nodes.length).toBeGreaterThanOrEqual(3);
      const nodeIds = new Set(bp.workflow.nodes.map((n) => n.id));
      for (const edge of bp.workflow.edges) {
        expect(nodeIds.has(edge.source)).toBe(true);
        expect(nodeIds.has(edge.target)).toBe(true);
      }
    }
  });

  it("includes golden eval cases with expected keywords for every blueprint", () => {
    for (const bp of SOLUTION_BLUEPRINTS) {
      expect(bp.evalDataset.cases.length).toBeGreaterThanOrEqual(2);
      for (const c of bp.evalDataset.cases) {
        expect(c.inputPrompt.length).toBeGreaterThan(10);
        expect(c.expectedKeywords.split(",").length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("resolves blueprints cleanly via getBlueprintBySlug", () => {
    const sre = getBlueprintBySlug("sre-self-healing-ops");
    expect(sre).toBeDefined();
    expect(sre?.category).toBe("SRE & DevOps");
    expect(getBlueprintBySlug("non-existent-slug")).toBeUndefined();
  });
});
