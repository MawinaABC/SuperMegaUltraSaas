export function computeAiLeadScore(input: {
  role?: string;
  value: number;
  source?: string;
  stage?: string;
}) {
  let score = 58;
  const r = (input.role || "").toLowerCase();
  if (
    r.includes("ceo") ||
    r.includes("cto") ||
    r.includes("vp") ||
    r.includes("chief") ||
    r.includes("founder") ||
    r.includes("ciso")
  ) {
    score += 18;
  } else if (r.includes("head") || r.includes("director")) {
    score += 12;
  }
  if (input.value >= 60000) score += 16;
  else if (input.value >= 30000) score += 10;
  else if (input.value >= 15000) score += 5;

  if (input.stage === "WON") score = Math.max(score, 95);
  else if (input.stage === "PROPOSAL") score += 6;

  score = Math.min(99, Math.max(40, score));
  const reasoning =
    score >= 90
      ? `Tier-1 Executive ICP (${input.role || "Buyer"}) with $${input.value.toLocaleString()} ACV potential. Immediate AE engagement recommended.`
      : score >= 78
      ? `Strong mid-market/enterprise fit with clear automation budget signals from ${input.source || "Inbound"}.`
      : `Early-stage inbound prospect; enroll in AI nurture sequence to warm buying intent.`;

  return { score, reasoning };
}
