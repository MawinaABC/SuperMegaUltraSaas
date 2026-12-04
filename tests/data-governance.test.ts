import { describe, it, expect } from "vitest";
import {
  anonymizeEmail,
  generateErasureReceiptHash,
  estimateRetentionCompliance,
} from "../src/lib/data-governance";

describe("Data Governance & GDPR Article 17 Engine", () => {
  it("produces deterministic redacted pseudonyms case-insensitively", () => {
    const a = anonymizeEmail("Alice.Smith@Enterprise.EU");
    const b = anonymizeEmail("  alice.smith@enterprise.eu ");
    expect(a).toBe(b);
    expect(a).toMatch(/^redacted_[a-f0-9]{12}@erased\.invalid$/);
  });

  it("maps distinct subject emails to distinct pseudonyms", () => {
    const a = anonymizeEmail("user1@example.com");
    const b = anonymizeEmail("user2@example.com");
    expect(a).not.toBe(b);
  });

  it("generates tamper-sensitive 64-hex SHA-256 compliance receipts", () => {
    const r1 = generateErasureReceiptHash("ws_1", "user@eu.io", 2, "2026-12-04T12:00:00Z");
    const r2 = generateErasureReceiptHash("ws_1", "user@eu.io", 3, "2026-12-04T12:00:00Z");
    expect(r1).toMatch(/^[a-f0-9]{64}$/);
    expect(r1).not.toBe(r2);
  });

  it("assigns compliance grade A+ when audit logs >= 365d and auto-purge is bounded", () => {
    const res = estimateRetentionCompliance(
      { auditLogs: 40, workflowRuns: 20, webhookEvents: 15, guardrailIncidents: 10 },
      {
        auditLogDays: 365,
        workflowRunDays: 90,
        webhookEventDays: 60,
        guardrailLogDays: 180,
        autoPurgeEnabled: true,
      }
    );
    expect(res.totalRecords).toBe(85);
    expect(res.complianceGrade).toBe("A+");
  });

  it("downgrades retention posture when auto-purge is off and audit retention is below 365d", () => {
    const res = estimateRetentionCompliance(
      { auditLogs: 10, workflowRuns: 10, webhookEvents: 10, guardrailIncidents: 10 },
      {
        auditLogDays: 90,
        workflowRunDays: 300,
        webhookEventDays: 300,
        guardrailLogDays: 300,
        autoPurgeEnabled: false,
      }
    );
    expect(res.complianceGrade).toBe("B");
  });
});
