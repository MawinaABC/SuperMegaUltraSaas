import crypto from "crypto";

/**
 * Deterministic GDPR Article 17 pseudonymization for personal email addresses.
 */
export function anonymizeEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  const digest = crypto.createHash("sha256").update(normalized, "utf8").digest("hex").slice(0, 12);
  return `redacted_${digest}@erased.invalid`;
}

/**
 * Generates an immutable SHA-256 cryptographic compliance receipt for a GDPR erasure execution.
 */
export function generateErasureReceiptHash(
  workspaceId: string,
  subjectEmail: string,
  recordsAnonymized: number,
  timestampIso: string
): string {
  const canonical = `${workspaceId}|${subjectEmail.trim().toLowerCase()}|${recordsAnonymized}|${timestampIso}`;
  return crypto.createHash("sha256").update(canonical, "utf8").digest("hex");
}

export interface RetentionEstimate {
  totalRecords: number;
  estimatedStorageKb: number;
  complianceGrade: "A+" | "A" | "B";
  summary: string;
}

export function estimateRetentionCompliance(
  counts: {
    auditLogs: number;
    workflowRuns: number;
    webhookEvents: number;
    guardrailIncidents: number;
  },
  policy: {
    auditLogDays: number;
    workflowRunDays: number;
    webhookEventDays: number;
    guardrailLogDays: number;
    autoPurgeEnabled: boolean;
  }
): RetentionEstimate {
  const totalRecords =
    counts.auditLogs +
    counts.workflowRuns +
    counts.webhookEvents +
    counts.guardrailIncidents;
  const estimatedStorageKb = Math.max(12, Math.round(totalRecords * 1.4));

  const meetsAuditMin = policy.auditLogDays >= 365;
  const boundedTelemetry = policy.workflowRunDays <= 180 && policy.webhookEventDays <= 180;

  let complianceGrade: "A+" | "A" | "B" = "B";
  if (policy.autoPurgeEnabled && meetsAuditMin && boundedTelemetry) {
    complianceGrade = "A+";
  } else if (meetsAuditMin || policy.autoPurgeEnabled) {
    complianceGrade = "A";
  }

  const summary =
    complianceGrade === "A+"
      ? "Full SOC 2 + GDPR data minimization alignment: 365d+ immutable audit retention with bounded operational telemetry auto-purge."
      : complianceGrade === "A"
      ? "Strong retention governance; enable auto-purge and keep audit logs ≥365d for A+ readiness."
      : "Review retention horizons to satisfy 365-day audit log minimums and GDPR storage minimization.";

  return {
    totalRecords,
    estimatedStorageKb,
    complianceGrade,
    summary,
  };
}
