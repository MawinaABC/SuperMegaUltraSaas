import { describe, it, expect } from "vitest";
import { scoreEvalCase, runEvalSuite, type EvalCaseInput } from "../src/lib/evals-engine";

const CASES: EvalCaseInput[] = [
  {
    id: "c1",
    inputPrompt: "Score enterprise fintech lead requesting SOC 2 and SAML SSO",
    expectedKeywords: "enterprise,soc 2,saml",
    maxLatencyMs: 700,
  },
  {
    id: "c2",
    inputPrompt: "Triage webhook 503 outage using exponential backoff and DLQ replay",
    expectedKeywords: "503,backoff,dlq",
    maxLatencyMs: 700,
  },
];

describe("AI Evals & Regression Datasets Engine", () => {
  it("scores 100/100 when all keywords match within latency SLA and high lexical overlap", () => {
    const res = scoreEvalCase({
      inputPrompt: "Score enterprise fintech lead requesting SOC 2 and SAML SSO",
      modelOutput:
        "Enterprise fintech lead requesting SOC 2 and SAML SSO has been scored and routed with audit compliance.",
      expectedKeywords: ["enterprise", "soc 2", "saml"],
      latencyMs: 210,
      maxLatencyMs: 700,
    });
    expect(res.score).toBe(100);
    expect(res.passed).toBe(true);
    expect(res.missingKeywords).toEqual([]);
  });

  it("penalizes missing expected assertions accurately", () => {
    const res = scoreEvalCase({
      inputPrompt: "Score enterprise fintech lead requesting SOC 2",
      modelOutput: "Generic short reply.",
      expectedKeywords: ["enterprise", "soc 2", "saml", "priority"],
      latencyMs: 200,
      maxLatencyMs: 700,
    });
    expect(res.score).toBeLessThan(50);
    expect(res.passed).toBe(false);
    expect(res.missingKeywords.length).toBe(4);
  });

  it("applies latency SLA penalty when response exceeds maxLatencyMs", () => {
    const fast = scoreEvalCase({
      inputPrompt: "Check SLA compliance",
      modelOutput: "Verified SLA compliance checks passed with full audit details.",
      expectedKeywords: ["sla", "compliance"],
      latencyMs: 180,
      maxLatencyMs: 500,
    });
    const slow = scoreEvalCase({
      inputPrompt: "Check SLA compliance",
      modelOutput: "Verified SLA compliance checks passed with full audit details.",
      expectedKeywords: ["sla", "compliance"],
      latencyMs: 1200,
      maxLatencyMs: 500,
    });
    expect(slow.score).toBeLessThan(fast.score);
  });

  it("returns IMPROVED when candidate model outperforms previous baseline above threshold", () => {
    const summary = runEvalSuite(CASES, "claude-3.7-sonnet", 80, 75);
    expect(summary.totalCount).toBe(2);
    expect(summary.passRatePct).toBe(100);
    expect(summary.regressionStatus).toBe("IMPROVED");
  });

  it("flags REGRESSION when pass rate falls below strict pass threshold", () => {
    const strictCases: EvalCaseInput[] = [
      {
        id: "c_strict",
        inputPrompt: "Complex compliance check",
        expectedKeywords: "alpha,beta,gamma,delta,epsilon",
        maxLatencyMs: 100, // tighter than llama latency
      },
    ];
    const summary = runEvalSuite(strictCases, "llama-3.3-70b", 100, 100);
    expect(summary.regressionStatus).toBe("REGRESSION");
    expect(summary.avgLatencyMs).toBeGreaterThan(100);
  });
});
