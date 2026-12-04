import { describe, it, expect } from "vitest";
import { evaluateNode } from "@/lib/workflow-engine";
import { prisma } from "@/lib/prisma";

describe("Wave 8 RAG Node & Seeded Agent Fleet Verification", () => {
  it("evaluates the new ai_rag_lookup workflow node with grounded citation output", () => {
    const res = evaluateNode(
      {
        id: "rag_1",
        position: { x: 0, y: 0 },
        data: { label: "RAG Knowledge Lookup", nodeType: "ai_rag_lookup", category: "ai" },
      },
      { query: "SOC 2 data retention" },
      1
    );
    expect(res.status).toBe("SUCCESS");
    expect(res.output).toHaveProperty("ragEngine");
    expect(res.output).toHaveProperty("similarityScore");
    expect(Number(res.output.similarityScore)).toBeGreaterThan(0.8);
  });

  it("verifies seeded Knowledge Docs, Vector Chunks, and AI Agents exist in SQLite", async () => {
    const [docCount, chunkCount, agentCount] = await Promise.all([
      prisma.knowledgeDoc.count(),
      prisma.knowledgeChunk.count(),
      prisma.aiAgent.count(),
    ]);
    expect(docCount).toBeGreaterThanOrEqual(4);
    expect(chunkCount).toBeGreaterThanOrEqual(4);
    expect(agentCount).toBeGreaterThanOrEqual(4);
  });
});
