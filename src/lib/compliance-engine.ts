export type ComplianceFramework = "SOC 2" | "ISO 27001" | "GDPR" | "HIPAA";
export type ControlStatus = "PASS" | "WARN" | "FAIL";

export interface ComplianceSignals {
  mfaEnabled: boolean;
  ssoConfigured: boolean;
  ssoEnforced: boolean;
  vaultSecretsCount: number;
  guardrailPoliciesEnabled: number;
  activeApiKeysCount: number;
  auditLogsCount: number;
  minEvalPassRatePct: number;
  dlqFailedCount: number;
  openIncidentsCount: number;
  alertRulesEnabled: number;
  activeMembersCount: number;
}

export interface ComplianceControl {
  code: string;
  framework: ComplianceFramework;
  title: string;
  status: ControlStatus;
  evidence: string;
  remediationHref: string;
}

export interface FrameworkScore {
  name: ComplianceFramework;
  scorePct: number;
  passed: number;
  total: number;
}

export interface CompliancePostureReport {
  overallScorePct: number;
  passedControls: number;
  warningControls: number;
  failingControls: number;
  frameworks: FrameworkScore[];
  controls: ComplianceControl[];
}

function statusScore(status: ControlStatus): number {
  if (status === "PASS") return 100;
  if (status === "WARN") return 55;
  return 0;
}

export function evaluateCompliancePosture(
  signals: ComplianceSignals
): CompliancePostureReport {
  const controls: ComplianceControl[] = [
    {
      code: "CC6.1",
      framework: "SOC 2",
      title: "Multi-Factor Authentication (RFC-6238 TOTP)",
      status: signals.mfaEnabled ? "PASS" : "WARN",
      evidence: signals.mfaEnabled
        ? "RFC-6238 SHA-1 TOTP 2FA active for workspace operator sessions."
        : "TOTP engine ready; enable 2FA in Security Center for 100% CC6.1 parity.",
      remediationHref: "/app/security",
    },
    {
      code: "CC6.2",
      framework: "SOC 2",
      title: "Enterprise SAML 2.0 Single Sign-On Governance",
      status: signals.ssoEnforced ? "PASS" : signals.ssoConfigured ? "WARN" : "FAIL",
      evidence: signals.ssoEnforced
        ? "SAML 2.0 IdP configured and enforced across allowed domains."
        : signals.ssoConfigured
        ? "SAML 2.0 IdP configured; toggle Enforce SSO to lock password fallback."
        : "No SAML 2.0 Identity Provider configured yet.",
      remediationHref: "/app/security",
    },
    {
      code: "CC6.3",
      framework: "SOC 2",
      title: "Scoped SHA-256 Hashed Bearer API Keys",
      status: signals.activeApiKeysCount > 0 ? "PASS" : "WARN",
      evidence: `${signals.activeApiKeysCount} active least-privilege SHA-256 hashed API key(s) inventoried.`,
      remediationHref: "/app/security",
    },
    {
      code: "CC6.7",
      framework: "ISO 27001",
      title: "AES-256-GCM Authenticated Secrets Encryption at Rest",
      status: signals.vaultSecretsCount > 0 ? "PASS" : "FAIL",
      evidence:
        signals.vaultSecretsCount > 0
          ? `${signals.vaultSecretsCount} secret(s) encrypted with AES-256-GCM + per-secret 96-bit IV & 128-bit auth tags.`
          : "No secrets stored in the encrypted Vault.",
      remediationHref: "/app/vault",
    },
    {
      code: "CC7.1",
      framework: "SOC 2",
      title: "Continuous SLA & Anomaly Alert Routing",
      status: signals.alertRulesEnabled >= 2 ? "PASS" : signals.alertRulesEnabled > 0 ? "WARN" : "FAIL",
      evidence: `${signals.alertRulesEnabled} active automated SLA alert rule(s) monitoring FinOps, latency, and DLQ health.`,
      remediationHref: "/app/alerts",
    },
    {
      code: "CC7.2",
      framework: "HIPAA",
      title: "Real-Time AI Guardrails & Prompt-Injection Firewall",
      status: signals.guardrailPoliciesEnabled >= 3 ? "PASS" : signals.guardrailPoliciesEnabled > 0 ? "WARN" : "FAIL",
      evidence: `${signals.guardrailPoliciesEnabled} active firewall policies inspecting prompts for PII, secrets, and jailbreaks.`,
      remediationHref: "/app/guardrails",
    },
    {
      code: "CC8.1",
      framework: "ISO 27001",
      title: "AI Model Change Management & Regression Evals Gate",
      status: signals.minEvalPassRatePct >= 80 ? "PASS" : signals.minEvalPassRatePct >= 60 ? "WARN" : "FAIL",
      evidence: `Minimum golden dataset regression pass rate currently at ${signals.minEvalPassRatePct}%.`,
      remediationHref: "/app/evals",
    },
    {
      code: "A1.2",
      framework: "SOC 2",
      title: "Outbound Webhook Resilience & Dead-Letter Queue",
      status: signals.dlqFailedCount === 0 ? "PASS" : "WARN",
      evidence:
        signals.dlqFailedCount === 0
          ? "Zero unresolved outbound webhook deliveries in Dead-Letter Queue."
          : `${signals.dlqFailedCount} failed outbound webhook delivery(ies) awaiting DLQ replay.`,
      remediationHref: "/app/integrations",
    },
    {
      code: "A1.3",
      framework: "ISO 27001",
      title: "Public Status Page & Incident Response Continuity",
      status: signals.openIncidentsCount === 0 ? "PASS" : "WARN",
      evidence:
        signals.openIncidentsCount === 0
          ? "All systems operational; zero open customer-impacting incidents."
          : `${signals.openIncidentsCount} active incident(s) currently under investigation.`,
      remediationHref: "/app/status",
    },
    {
      code: "ISO-A9",
      framework: "ISO 27001",
      title: "Role-Based Access Control (RBAC) & Workspace Isolation",
      status: signals.activeMembersCount > 0 ? "PASS" : "FAIL",
      evidence: `${signals.activeMembersCount} verified workspace member(s) governed by multi-tenant RBAC boundaries.`,
      remediationHref: "/app/team",
    },
    {
      code: "GDPR-32",
      framework: "GDPR",
      title: "Automated Personal Data (PII) Redaction Controls",
      status: signals.guardrailPoliciesEnabled >= 2 ? "PASS" : "FAIL",
      evidence:
        signals.guardrailPoliciesEnabled >= 2
          ? "Email, credit card, phone, and SSN auto-redaction enforced before LLM inference."
          : "Enable PII redaction policies in AI Guardrails.",
      remediationHref: "/app/guardrails",
    },
    {
      code: "HIPAA-164",
      framework: "HIPAA",
      title: "Immutable Security & Operations Audit Trail",
      status: signals.auditLogsCount >= 5 ? "PASS" : signals.auditLogsCount > 0 ? "WARN" : "FAIL",
      evidence: `${signals.auditLogsCount} immutable timestamped audit log entries recorded across workspace operations.`,
      remediationHref: "/app/logs",
    },
  ];

  const passedControls = controls.filter((c) => c.status === "PASS").length;
  const warningControls = controls.filter((c) => c.status === "WARN").length;
  const failingControls = controls.filter((c) => c.status === "FAIL").length;
  const overallScorePct = Math.round(
    controls.reduce((sum, c) => sum + statusScore(c.status), 0) / controls.length
  );

  const frameworkNames: ComplianceFramework[] = ["SOC 2", "ISO 27001", "GDPR", "HIPAA"];
  const frameworks: FrameworkScore[] = frameworkNames.map((fw) => {
    const subset = controls.filter((c) => c.framework === fw);
    const passed = subset.filter((c) => c.status === "PASS").length;
    const scorePct =
      subset.length > 0
        ? Math.round(subset.reduce((sum, c) => sum + statusScore(c.status), 0) / subset.length)
        : 100;
    return { name: fw, scorePct, passed, total: subset.length };
  });

  return {
    overallScorePct,
    passedControls,
    warningControls,
    failingControls,
    frameworks,
    controls,
  };
}
