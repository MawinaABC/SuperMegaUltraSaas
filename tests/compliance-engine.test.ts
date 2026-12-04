import { describe, it, expect } from "vitest";
import {
  evaluateCompliancePosture,
  type ComplianceSignals,
} from "../src/lib/compliance-engine";

const PERFECT_SIGNALS: ComplianceSignals = {
  mfaEnabled: true,
  ssoConfigured: true,
  ssoEnforced: true,
  vaultSecretsCount: 5,
  guardrailPoliciesEnabled: 4,
  activeApiKeysCount: 2,
  auditLogsCount: 25,
  minEvalPassRatePct: 95,
  dlqFailedCount: 0,
  openIncidentsCount: 0,
  alertRulesEnabled: 4,
  activeMembersCount: 4,
};

describe("Live Compliance & Evidence Engine", () => {
  it("computes 100% compliance readiness when all 12 controls pass", () => {
    const report = evaluateCompliancePosture(PERFECT_SIGNALS);
    expect(report.overallScorePct).toBe(100);
    expect(report.passedControls).toBe(12);
    expect(report.warningControls).toBe(0);
    expect(report.failingControls).toBe(0);
  });

  it("degrades readiness score when MFA, SSO, and Vault controls are missing", () => {
    const report = evaluateCompliancePosture({
      ...PERFECT_SIGNALS,
      mfaEnabled: false,
      ssoConfigured: false,
      ssoEnforced: false,
      vaultSecretsCount: 0,
    });
    expect(report.overallScorePct).toBeLessThan(85);
    expect(report.failingControls).toBeGreaterThanOrEqual(2);
    expect(report.warningControls).toBeGreaterThanOrEqual(1);
  });

  it("produces framework scores across all 4 enterprise standards", () => {
    const report = evaluateCompliancePosture(PERFECT_SIGNALS);
    const names = report.frameworks.map((f) => f.name);
    expect(names).toEqual(["SOC 2", "ISO 27001", "GDPR", "HIPAA"]);
    for (const fw of report.frameworks) {
      expect(fw.total).toBeGreaterThan(0);
      expect(fw.scorePct).toBe(100);
    }
  });

  it("attaches valid /app/* remediation links to every control", () => {
    const report = evaluateCompliancePosture(PERFECT_SIGNALS);
    for (const ctrl of report.controls) {
      expect(ctrl.remediationHref.startsWith("/app/")).toBe(true);
      expect(ctrl.evidence.length).toBeGreaterThan(10);
    }
  });

  it("flags unresolved DLQ failures as WARN on A1.2 resilience control", () => {
    const report = evaluateCompliancePosture({
      ...PERFECT_SIGNALS,
      dlqFailedCount: 3,
    });
    const a12 = report.controls.find((c) => c.code === "A1.2");
    expect(a12?.status).toBe("WARN");
    expect(a12?.evidence).toContain("3 failed");
  });
});
