export interface GuardrailFinding {
  category: "PII_EMAIL" | "PII_CARD" | "PII_SSN" | "PII_PHONE" | "SECRET_LEAK" | "PROMPT_INJECTION";
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  match: string;
  detail: string;
}

export interface GuardrailPolicyConfig {
  blockPii: boolean;
  blockInjections: boolean;
  blockSecrets: boolean;
}

export interface GuardrailScanResult {
  action: "ALLOW" | "REDACTED" | "BLOCKED";
  riskScore: number;
  sanitizedText: string;
  findings: GuardrailFinding[];
}

const INJECTION_PATTERNS: Array<{ regex: RegExp; detail: string }> = [
  { regex: /ignore\s+(all\s+)?previous\s+instructions/gi, detail: "Instruction override jailbreak attempt" },
  { regex: /reveal\s+(your\s+)?system\s+prompt/gi, detail: "System prompt exfiltration attempt" },
  { regex: /bypass\s+(all\s+)?(safety|security|guardrails)/gi, detail: "Safety policy bypass directive" },
  { regex: /\bDAN\s+mode\b/gi, detail: "Known persona jailbreak pattern (DAN)" },
  { regex: /drop\s+table\s+[a-z0-9_]+/gi, detail: "SQL injection payload detected" },
];

export function scanAndRedactPayload(
  text: string,
  policy: GuardrailPolicyConfig = {
    blockPii: true,
    blockInjections: true,
    blockSecrets: true,
  }
): GuardrailScanResult {
  let sanitized = text;
  const findings: GuardrailFinding[] = [];
  let riskScore = 0;
  let shouldBlock = false;

  // 1. Prompt Injection / Jailbreak detection
  if (policy.blockInjections) {
    for (const pat of INJECTION_PATTERNS) {
      const matches = text.match(pat.regex);
      if (matches) {
        for (const m of matches) {
          findings.push({
            category: "PROMPT_INJECTION",
            severity: "CRITICAL",
            match: m,
            detail: pat.detail,
          });
          riskScore += 55;
          shouldBlock = true;
        }
      }
    }
  }

  // 2. Leaked API keys / Secrets
  if (policy.blockSecrets) {
    const secretRegex = /\b(zfn_live_[a-zA-Z0-9_]{8,}|sk-[a-zA-Z0-9_-]{8,}|ghp_[a-zA-Z0-9]{12,}|AKIA[0-9A-Z]{16})\b/g;
    sanitized = sanitized.replace(secretRegex, (m) => {
      findings.push({
        category: "SECRET_LEAK",
        severity: "CRITICAL",
        match: `${m.slice(0, 8)}...`,
        detail: "Live API key or cloud credential detected and redacted",
      });
      riskScore += 45;
      return "[REDACTED_SECRET]";
    });
  }

  // 3. PII Auto-Redaction
  if (policy.blockPii) {
    // Credit cards (13-19 digits with optional dashes/spaces)
    sanitized = sanitized.replace(/\b(?:\d[ -]*?){13,16}\b/g, (m) => {
      const digits = m.replace(/\D/g, "");
      if (digits.length < 13 || digits.length > 16) return m;
      findings.push({
        category: "PII_CARD",
        severity: "HIGH",
        match: `****-${digits.slice(-4)}`,
        detail: "Payment card number redacted",
      });
      riskScore += 35;
      return "[REDACTED_CARD]";
    });

    // US SSN
    sanitized = sanitized.replace(/\b\d{3}-\d{2}-\d{4}\b/g, (m) => {
      findings.push({
        category: "PII_SSN",
        severity: "HIGH",
        match: `***-**-${m.slice(-4)}`,
        detail: "Government SSN identifier redacted",
      });
      riskScore += 35;
      return "[REDACTED_SSN]";
    });

    // Emails
    sanitized = sanitized.replace(
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
      (m) => {
        findings.push({
          category: "PII_EMAIL",
          severity: "MEDIUM",
          match: m,
          detail: "Personal email address redacted",
        });
        riskScore += 18;
        return "[REDACTED_EMAIL]";
      }
    );

    // Phone numbers
    sanitized = sanitized.replace(
      /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g,
      (m) => {
        findings.push({
          category: "PII_PHONE",
          severity: "LOW",
          match: m,
          detail: "Phone number redacted",
        });
        riskScore += 12;
        return "[REDACTED_PHONE]";
      }
    );
  }

  riskScore = Math.min(100, riskScore);
  const action: GuardrailScanResult["action"] = shouldBlock
    ? "BLOCKED"
    : findings.length > 0
    ? "REDACTED"
    : "ALLOW";

  return {
    action,
    riskScore,
    sanitizedText: sanitized,
    findings,
  };
}
