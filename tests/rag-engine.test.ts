import { describe, it, expect } from "vitest";
import {
  tokenize,
  chunkDocument,
  computeTermFrequency,
  cosineSimilarity,
  rankChunks,
} from "@/lib/rag-engine";

describe("RAG Semantic Vector Engine", () => {
  it("tokenizes text cleanly while stripping stopwords and punctuation", () => {
    const tokens = tokenize("The SOC 2 Type II policy enforces 365-day audit logs!");
    expect(tokens).toContain("soc");
    expect(tokens).toContain("policy");
    expect(tokens).toContain("audit");
    expect(tokens).not.toContain("the");
  });

  it("splits long documents into overlapping chunks cleanly", () => {
    const text = Array.from(
      { length: 20 },
      (_, i) => `Sentence number ${i + 1} describes Zifon enterprise workflow reliability.`
    ).join(" ");
    const chunks = chunkDocument(text, 240, 50);
    expect(chunks.length).toBeGreaterThan(3);
    for (const c of chunks) {
      expect(c.length).toBeLessThanOrEqual(260);
    }
  });

  it("computes cosine similarity and ranks the most semantically relevant chunk first", () => {
    const vec1 = computeTermFrequency("soc2 audit retention encryption security");
    const vec2 = computeTermFrequency("soc2 encryption policy retention");
    const vec3 = computeTermFrequency("pricing discounts monthly billing");
    expect(cosineSimilarity(vec1, vec2)).toBeGreaterThan(cosineSimilarity(vec1, vec3));

    const docs = [
      {
        id: "c1",
        docId: "d1",
        docTitle: "Pricing & Volume Discounts",
        category: "Sales",
        content: "Pro Plan is $49/month and Business Plan is $149/month with annual discounts.",
        tokens: computeTermFrequency("Pro Plan is $49/month and Business Plan is $149/month with annual discounts."),
      },
      {
        id: "c2",
        docId: "d2",
        docTitle: "SOC 2 Type II Security & Data Retention",
        category: "Security",
        content: "Immutable workspace audit logs are retained 365 days on Business with SHA-256 API keys.",
        tokens: computeTermFrequency("Immutable workspace audit logs are retained 365 days on Business with SHA-256 API keys."),
      },
      {
        id: "c3",
        docId: "d3",
        docTitle: "SRE Latency Runbook",
        category: "DevOps",
        content: "Scale worker pool replicas when P95 latency exceeds 400ms on EU-West cluster.",
        tokens: computeTermFrequency("Scale worker pool replicas when P95 latency exceeds 400ms on EU-West cluster."),
      },
    ];

    const hits = rankChunks("SOC 2 audit logs retention SHA-256", docs, 2);
    expect(hits.length).toBeGreaterThanOrEqual(1);
    expect(hits[0].docId).toBe("d2");
    expect(hits[0].score).toBeGreaterThan(0.4);
  });

  it("returns empty array for blank queries", () => {
    expect(rankChunks("   ", [], 4)).toEqual([]);
  });
});
