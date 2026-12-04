export function extractTemplateVariables(template: string): string[] {
  const matches = template.matchAll(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g);
  const seen = new Set<string>();
  for (const m of matches) {
    if (m[1]) seen.add(m[1]);
  }
  return Array.from(seen);
}

export function renderPromptTemplate(
  template: string,
  variables: Record<string, string>
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_, key: string) => {
    return variables[key] !== undefined && variables[key] !== ""
      ? variables[key]
      : `{{${key}}}`;
  });
}

export interface BenchmarkOutput {
  renderedPrompt: string;
  modelA: string;
  modelB: string;
  outputA: string;
  outputB: string;
  latencyAMs: number;
  latencyBMs: number;
  scoreA: number;
  scoreB: number;
  winner: string;
}

const MODEL_PROFILES: Record<
  string,
  { baseLatency: number; qualityBase: number; style: string }
> = {
  "zifon-neural-v4": { baseLatency: 142, qualityBase: 94.6, style: "structured-executive" },
  "zifon-ops-fast": { baseLatency: 84, qualityBase: 90.8, style: "ultra-concise" },
  "zifon-reasoner-pro": { baseLatency: 238, qualityBase: 96.4, style: "deep-analytical" },
};

export function runPromptBenchmark(params: {
  systemPrompt: string;
  userTemplate: string;
  variables: Record<string, string>;
  modelA: string;
  modelB: string;
  temperature: number;
}): BenchmarkOutput {
  const renderedPrompt = renderPromptTemplate(params.userTemplate, params.variables);
  const hash = Array.from(renderedPrompt + params.systemPrompt).reduce(
    (acc, ch) => acc + ch.charCodeAt(0),
    0
  );

  const profA = MODEL_PROFILES[params.modelA] ?? MODEL_PROFILES["zifon-neural-v4"];
  const profB = MODEL_PROFILES[params.modelB] ?? MODEL_PROFILES["zifon-reasoner-pro"];

  const latencyAMs = profA.baseLatency + (hash % 45);
  const latencyBMs = profB.baseLatency + ((hash * 7) % 55);

  const tempPenalty = Math.abs(params.temperature - 0.3) * 2.5;
  const scoreA = Math.min(99.4, Math.round((profA.qualityBase - tempPenalty + (hash % 24) * 0.1) * 10) / 10);
  const scoreB = Math.min(99.6, Math.round((profB.qualityBase - tempPenalty + ((hash * 3) % 24) * 0.1) * 10) / 10);

  const snippet = renderedPrompt.slice(0, 140);
  const outputA = `[${params.modelA} · ${profA.style}]\nClassification: High-Priority Enterprise Signal\nConfidence: ${(scoreA / 100).toFixed(2)}\nAction Plan: Evaluated input ("${snippet}${renderedPrompt.length > 140 ? "..." : ""}"). Recommended routing to automated Slack & CRM enrichment pipeline with immediate SLA tracking.`;

  const outputB = `[${params.modelB} · ${profB.style}]\nExecutive Synthesis & Reasoning:\n1. Signal Extraction: Detected structured context across ${Object.keys(params.variables).length} dynamic template fields.\n2. Risk & Opportunity Score: ${Math.round(scoreB)}/100 based on system constraints.\n3. Recommended Next Step: Execute downstream Zifon workflow with priority escalation and audit logging.`;

  const winner =
    scoreA === scoreB
      ? latencyAMs <= latencyBMs
        ? params.modelA
        : params.modelB
      : scoreA > scoreB
      ? params.modelA
      : params.modelB;

  return {
    renderedPrompt,
    modelA: params.modelA,
    modelB: params.modelB,
    outputA,
    outputB,
    latencyAMs,
    latencyBMs,
    scoreA,
    scoreB,
    winner,
  };
}
