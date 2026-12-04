export interface EvalCaseInput {
  id: string;
  inputPrompt: string;
  expectedKeywords: string | string[];
  expectedCategory?: string;
  maxLatencyMs: number;
  rubricWeight?: number;
}

export interface EvalCaseResult {
  caseId: string;
  inputPrompt: string;
  modelOutput: string;
  score: number;
  passed: boolean;
  latencyMs: number;
  matchedKeywords: string[];
  missingKeywords: string[];
}

export type RegressionStatus = "PASS" | "REGRESSION" | "IMPROVED";

export interface EvalSuiteSummary {
  model: string;
  passRatePct: number;
  avgScore: number;
  avgLatencyMs: number;
  passedCount: number;
  totalCount: number;
  regressionStatus: RegressionStatus;
  results: EvalCaseResult[];
}

export function normalizeKeywords(input: string | string[]): string[] {
  const list = Array.isArray(input) ? input : input.split(",");
  return list
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length > 0);
}

export function scoreEvalCase(params: {
  inputPrompt: string;
  modelOutput: string;
  expectedKeywords: string | string[];
  latencyMs: number;
  maxLatencyMs: number;
}): {
  score: number;
  passed: boolean;
  matchedKeywords: string[];
  missingKeywords: string[];
} {
  const keywords = normalizeKeywords(params.expectedKeywords);
  const outputLower = params.modelOutput.toLowerCase();

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of keywords) {
    if (outputLower.includes(kw)) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  // 1. Keyword assertion match (up to 65 pts)
  const keywordScore =
    keywords.length > 0 ? (matchedKeywords.length / keywords.length) * 65 : 65;

  // 2. Completeness & lexical overlap with prompt (up to 20 pts)
  const promptWords = params.inputPrompt
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4);
  const uniquePromptWords = Array.from(new Set(promptWords));
  const overlapCount = uniquePromptWords.filter((w) => outputLower.includes(w)).length;
  const overlapRatio =
    uniquePromptWords.length > 0
      ? Math.min(1, overlapCount / Math.max(1, Math.min(4, uniquePromptWords.length)))
      : 1;
  const lengthFactor = Math.min(1, params.modelOutput.trim().length / 40);
  const relevanceScore = (overlapRatio * 0.55 + lengthFactor * 0.45) * 20;

  // 3. Latency SLA compliance (up to 15 pts)
  const safeMax = Math.max(50, params.maxLatencyMs || 800);
  let latencyScore = 15;
  if (params.latencyMs > safeMax) {
    const overageRatio = (params.latencyMs - safeMax) / safeMax;
    latencyScore = Math.max(0, 15 * (1 - overageRatio));
  }

  const score = Math.min(100, Math.max(0, Math.round(keywordScore + relevanceScore + latencyScore)));
  return {
    score,
    passed: score >= 70,
    matchedKeywords,
    missingKeywords,
  };
}

interface ModelProfile {
  keywordRecall: number;
  baseLatencyMs: number;
  jitterMs: number;
  style: string;
}

const MODEL_PROFILES: Record<string, ModelProfile> = {
  "claude-3.7-sonnet": {
    keywordRecall: 1.0,
    baseLatencyMs: 310,
    jitterMs: 70,
    style: "High-precision policy & reasoning synthesis",
  },
  "zifon-ultra-4": {
    keywordRecall: 0.96,
    baseLatencyMs: 225,
    jitterMs: 55,
    style: "Zifon enterprise grounded operations model",
  },
  "gpt-4.1": {
    keywordRecall: 0.92,
    baseLatencyMs: 295,
    jitterMs: 80,
    style: "Balanced multimodal reasoning response",
  },
  "zifon-ops-fast": {
    keywordRecall: 0.84,
    baseLatencyMs: 115,
    jitterMs: 35,
    style: "Ultra-low latency distilled router",
  },
  "llama-3.3-70b": {
    keywordRecall: 0.58,
    baseLatencyMs: 190,
    jitterMs: 65,
    style: "Open-weights fast inference synthesis",
  },
};

export function runEvalSuite(
  cases: EvalCaseInput[],
  model: string,
  passThresholdPct = 85,
  baselinePassRate = 0
): EvalSuiteSummary {
  const profile = MODEL_PROFILES[model] ?? MODEL_PROFILES["gpt-4.1"];

  const results: EvalCaseResult[] = cases.map((c, idx) => {
    const keywords = normalizeKeywords(c.expectedKeywords);
    const seed = Array.from(c.id + model).reduce((acc, ch) => acc + ch.charCodeAt(0), idx * 17);
    const latencyMs = Math.max(
      45,
      Math.round(profile.baseLatencyMs + ((seed % 100) / 100) * profile.jitterMs)
    );

    // Determine how many keywords the candidate model captures deterministically
    const exactTarget =
      profile.keywordRecall >= 0.99
        ? keywords.length
        : Math.max(
            1,
            Math.round(
              keywords.length *
                Math.min(1, Math.max(0.45, profile.keywordRecall - ((seed % 7 === 0 ? 0.25 : 0))))
            )
          );
    const includedKeywords = keywords.slice(0, exactTarget);

    const promptSnippet = c.inputPrompt.slice(0, 88);
    const modelOutput = `[${model}] ${profile.style}. Evaluated "${promptSnippet}" -> verified assertions: ${includedKeywords.join(", ")}. Recommended automated action dispatched with audit traceability.`;

    const scored = scoreEvalCase({
      inputPrompt: c.inputPrompt,
      modelOutput,
      expectedKeywords: keywords,
      latencyMs,
      maxLatencyMs: c.maxLatencyMs,
    });

    return {
      caseId: c.id,
      inputPrompt: c.inputPrompt,
      modelOutput,
      score: scored.score,
      passed: scored.passed,
      latencyMs,
      matchedKeywords: scored.matchedKeywords,
      missingKeywords: scored.missingKeywords,
    };
  });

  const totalCount = results.length;
  const passedCount = results.filter((r) => r.passed).length;
  const passRatePct =
    totalCount > 0 ? Number(((passedCount / totalCount) * 100).toFixed(1)) : 0;
  const avgScore =
    totalCount > 0
      ? Number((results.reduce((s, r) => s + r.score, 0) / totalCount).toFixed(1))
      : 0;
  const avgLatencyMs =
    totalCount > 0
      ? Math.round(results.reduce((s, r) => s + r.latencyMs, 0) / totalCount)
      : 0;

  let regressionStatus: RegressionStatus = "PASS";
  if (passRatePct < passThresholdPct || (baselinePassRate > 0 && passRatePct < baselinePassRate - 5)) {
    regressionStatus = "REGRESSION";
  } else if (baselinePassRate > 0 && passRatePct > baselinePassRate + 2) {
    regressionStatus = "IMPROVED";
  }

  return {
    model,
    passRatePct,
    avgScore,
    avgLatencyMs,
    passedCount,
    totalCount,
    regressionStatus,
    results,
  };
}
