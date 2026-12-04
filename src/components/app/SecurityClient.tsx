"use client";

import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  KeyRound,
  Plus,
  Copy,
  Check,
  Trash2,
  Terminal,
  Search,
  CheckCircle2,
  Lock,
  Smartphone,
  Building2,
  FileCode2,
} from "lucide-react";

interface MfaState {
  enabled: boolean;
  hasPendingSecret: boolean;
  maskedSecret: string | null;
  secret?: string | null;
  otpAuthUri?: string | null;
  previewCode?: string | null;
  secondsRemaining?: number;
}

interface SsoConfigItem {
  provider: string;
  entityId: string;
  ssoUrl: string;
  certificateFingerprint: string;
  allowedDomains: string;
  enforced: boolean;
}

interface ApiKeyItem {
  id: string;
  name: string;
  prefix: string;
  scopesJson: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

interface AuditLogItem {
  id: string;
  actorEmail: string;
  action: string;
  resourceType: string;
  metadataJson: string;
  ipAddress: string;
  createdAt: string;
}

const ALL_SCOPES = ["workflows:read", "workflows:run", "analytics:read", "leads:write"];

export function SecurityClient() {
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [keyName, setKeyName] = useState("");
  const [scopes, setScopes] = useState<string[]>(ALL_SCOPES);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [auditSearch, setAuditSearch] = useState("");
  const [apiTestKey, setApiTestKey] = useState("");
  const [apiTestEndpoint, setApiTestEndpoint] = useState("/api/v1/workflows");
  const [apiTestOutput, setApiTestOutput] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [mfa, setMfa] = useState<MfaState>({
    enabled: false,
    hasPendingSecret: false,
    maskedSecret: null,
  });
  const [mfaCodeInput, setMfaCodeInput] = useState("");
  const [mfaError, setMfaError] = useState<string | null>(null);
  const [sso, setSso] = useState<SsoConfigItem>({
    provider: "OKTA",
    entityId: "",
    ssoUrl: "",
    certificateFingerprint: "",
    allowedDomains: "zifon.ai",
    enforced: false,
  });
  const [spMetadataXml, setSpMetadataXml] = useState("");
  const [showXml, setShowXml] = useState(false);

  async function loadAll(q = "") {
    const [kRes, aRes, mRes, sRes] = await Promise.all([
      fetch("/api/security/keys"),
      fetch(`/api/security/audit${q ? `?q=${encodeURIComponent(q)}` : ""}`),
      fetch("/api/security/mfa"),
      fetch("/api/security/sso"),
    ]);
    if (kRes.ok) setKeys((await kRes.json()).keys);
    if (aRes.ok) setLogs((await aRes.json()).logs);
    if (mRes.ok) setMfa(await mRes.json());
    if (sRes.ok) {
      const sData = await sRes.json();
      if (sData.ssoConfig) setSso(sData.ssoConfig);
      if (sData.spMetadataXml) setSpMetadataXml(sData.spMetadataXml);
    }
  }

  async function handleMfaInitiate() {
    setMfaError(null);
    const res = await fetch("/api/security/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "initiate" }),
    });
    if (res.ok) {
      const data = await res.json();
      setMfa(data);
      if (data.previewCode) setMfaCodeInput(data.previewCode);
      notify("Generated new RFC-6238 TOTP secret. Verify the 6-digit code to enable.");
    }
  }

  async function handleMfaVerify(e: React.FormEvent) {
    e.preventDefault();
    setMfaError(null);
    const res = await fetch("/api/security/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify", code: mfaCodeInput }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMfaError(data.error || "Verification failed");
      return;
    }
    setMfaCodeInput("");
    notify("RFC-6238 TOTP 2FA enabled on your account!");
    await loadAll(auditSearch);
  }

  async function handleMfaDisable() {
    const res = await fetch("/api/security/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "disable" }),
    });
    if (res.ok) {
      notify("TOTP 2FA disabled");
      await loadAll(auditSearch);
    }
  }

  async function handleSsoSave(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/security/sso", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sso),
    });
    if (res.ok) {
      const data = await res.json();
      setSso(data.ssoConfig);
      setSpMetadataXml(data.spMetadataXml);
      notify(`Saved ${data.ssoConfig.provider} SAML 2.0 SSO configuration`);
      await loadAll(auditSearch);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function createKey(e: React.FormEvent) {
    e.preventDefault();
    if (!keyName.trim()) return;
    const res = await fetch("/api/security/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: keyName, scopes }),
    });
    if (res.ok) {
      const json = await res.json();
      setKeyName("");
      setRevealedKey(json.rawKey);
      setApiTestKey(json.rawKey);
      notify("Scoped API key created! Copy it now — it won't be shown again.");
      await loadAll(auditSearch);
    }
  }

  async function revokeKey(id: string) {
    const res = await fetch(`/api/security/keys/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("API key revoked");
      await loadAll(auditSearch);
    }
  }

  async function testLiveApi() {
    if (!apiTestKey.trim()) {
      setApiTestOutput("Paste a newly created zfn_live_... key above to test Bearer auth.");
      return;
    }
    const res = await fetch(apiTestEndpoint, {
      headers: { Authorization: `Bearer ${apiTestKey.trim()}` },
    });
    const text = await res.text();
    try {
      setApiTestOutput(`HTTP ${res.status}\n${JSON.stringify(JSON.parse(text), null, 2)}`);
    } catch {
      setApiTestOutput(`HTTP ${res.status}\n${text}`);
    }
  }

  function toggleScope(s: string) {
    setScopes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#5b4ce6] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Enterprise Security, API Keys & Audit Log</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
          SHA-256 hashed scoped Bearer keys, live Public REST API v1 tester, and immutable compliance audit trails.
        </p>
      </div>

      {/* Compliance Posture Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "SOC 2 Type II", status: "Controls Active" },
          { label: "GDPR & EU Data", status: "Compliant" },
          { label: "Key Hashing", status: "SHA-256 + Scopes" },
          { label: "Session Auth", status: "HttpOnly HS256 JWT" },
        ].map((c) => (
          <div
            key={c.label}
            className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4 flex items-center gap-3"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <div className="text-xs font-bold">{c.label}</div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400">{c.status}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Zero-Trust Identity: RFC-6238 TOTP 2FA + SAML 2.0 Enterprise SSO */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* TOTP 2FA Card */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-[#635bff]" />
              <h2 className="text-sm font-bold">RFC-6238 TOTP Authenticator (2FA)</h2>
            </div>
            <span
              className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                mfa.enabled
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                  : "bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300"
              }`}
            >
              {mfa.enabled ? "2FA Enabled" : "Not Configured"}
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-[#8f92b2]">
            Protect your workspace operator sessions with real RFC-6238 SHA-1 time-based one-time passwords compatible with 1Password, Authy, and Google Authenticator.
          </p>

          {!mfa.enabled && !mfa.hasPendingSecret && (
            <button
              type="button"
              onClick={handleMfaInitiate}
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" /> Setup Authenticator App
            </button>
          )}

          {!mfa.enabled && mfa.hasPendingSecret && mfa.secret && (
            <div className="rounded-xl border border-[#635bff]/30 bg-[#635bff]/[0.05] p-4 space-y-3">
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                {/* Deterministic QR-style Authenticator SVG */}
                <svg
                  viewBox="0 0 84 84"
                  className="h-20 w-20 shrink-0 rounded-lg bg-white p-1.5 border border-slate-200"
                  aria-label="TOTP Authenticator Matrix"
                >
                  {Array.from({ length: 49 }).map((_, idx) => {
                    const row = Math.floor(idx / 7);
                    const col = idx % 7;
                    const ch = mfa.secret!.charCodeAt(idx % mfa.secret!.length);
                    const isCorner =
                      (row < 2 && col < 2) || (row < 2 && col > 4) || (row > 4 && col < 2);
                    const filled = isCorner || (ch + row * 7 + col * 3) % 2 === 0;
                    return filled ? (
                      <rect
                        key={idx}
                        x={col * 12}
                        y={row * 12}
                        width="10"
                        height="10"
                        rx="2"
                        fill="#10122a"
                      />
                    ) : null;
                  })}
                </svg>

                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="text-[11px] font-bold">Base32 Secret Key</div>
                  <div className="font-mono text-xs bg-white dark:bg-[#070812] border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1.5 break-all">
                    {mfa.secret}
                  </div>
                  {mfa.previewCode && (
                    <div className="flex items-center justify-between text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      <span>
                        Live Demo Code: <code className="font-mono text-xs">{mfa.previewCode}</code>
                      </span>
                      <span className="text-slate-400">{mfa.secondsRemaining ?? 30}s window</span>
                    </div>
                  )}
                </div>
              </div>

              <form onSubmit={handleMfaVerify} className="flex items-center gap-2 pt-1">
                <input
                  value={mfaCodeInput}
                  onChange={(e) => setMfaCodeInput(e.target.value)}
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                  className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070812] px-3 py-2 font-mono text-xs tracking-widest outline-none focus:border-[#635bff]"
                />
                <button
                  type="submit"
                  className="shrink-0 whitespace-nowrap rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  Verify & Enable
                </button>
              </form>
              {mfaError && <div className="text-xs text-rose-500 font-medium">{mfaError}</div>}
            </div>
          )}

          {mfa.enabled && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
              <div>
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  Authenticator Active ({mfa.maskedSecret})
                </div>
                <div className="text-[11px] text-emerald-700/80 dark:text-emerald-200/80">
                  RFC-6238 SHA-1 verification active across all workspace logins.
                </div>
              </div>
              <button
                type="button"
                onClick={handleMfaDisable}
                className="shrink-0 whitespace-nowrap rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
              >
                Disable 2FA
              </button>
            </div>
          )}
        </div>

        {/* SAML 2.0 SSO Configurator */}
        <form
          onSubmit={handleSsoSave}
          className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#635bff]" />
              <h2 className="text-sm font-bold">SAML 2.0 Enterprise SSO</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowXml((v) => !v)}
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-[#635bff] cursor-pointer"
            >
              <FileCode2 className="h-3.5 w-3.5" /> {showXml ? "Hide SP XML" : "SP Metadata XML"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Identity Provider
              </label>
              <select
                value={sso.provider}
                onChange={(e) => setSso((s) => ({ ...s, provider: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-3 py-2 text-xs outline-none focus:border-[#635bff]"
              >
                <option value="OKTA">Okta Workforce Identity</option>
                <option value="ENTRA_ID">Microsoft Entra ID (Azure AD)</option>
                <option value="GOOGLE_WORKSPACE">Google Workspace SAML</option>
                <option value="ONELOGIN">OneLogin Enterprise</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Allowed Email Domains
              </label>
              <input
                value={sso.allowedDomains}
                onChange={(e) => setSso((s) => ({ ...s, allowedDomains: e.target.value }))}
                placeholder="zifon.ai,acme.io"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 text-xs outline-none focus:border-[#635bff]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              IdP SSO Target URL
            </label>
            <input
              value={sso.ssoUrl}
              onChange={(e) => setSso((s) => ({ ...s, ssoUrl: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 font-mono text-xs outline-none focus:border-[#635bff]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={sso.enforced}
                onChange={(e) => setSso((s) => ({ ...s, enforced: e.target.checked }))}
                className="h-4 w-4 rounded accent-[#635bff]"
              />
              Enforce SAML SSO for all workspace members
            </label>
            <button
              type="submit"
              className="shrink-0 whitespace-nowrap rounded-xl bg-[#635bff] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
            >
              Save SAML Config
            </button>
          </div>

          {showXml && spMetadataXml && (
            <pre className="max-h-36 overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-[10px] text-indigo-200 leading-relaxed">
              {spMetadataXml}
            </pre>
          )}
        </form>
      </div>

      {/* API Keys Manager + Live API v1 Playground */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#635bff]" />
            <h2 className="text-sm font-bold">Scoped Workspace API Keys</h2>
          </div>

          {revealedKey && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 p-3.5 space-y-2">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" /> Reveal-Once Secret Key (Copy Now)
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 truncate rounded-lg bg-slate-900 px-3 py-2 text-xs text-emerald-300">
                  {revealedKey}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(revealedKey);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          )}

          <form onSubmit={createKey} className="space-y-3">
            <div className="flex gap-2">
              <input
                required
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder="Key name (e.g. Production Worker)"
                className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2 text-xs outline-none focus:border-[#635bff]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-[#5e54f0] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Generate
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_SCOPES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleScope(s)}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-mono font-semibold cursor-pointer ${
                    scopes.includes(s)
                      ? "bg-[#5e54f0] text-white"
                      : "border border-slate-200 dark:border-white/10 text-slate-400"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </form>

          <div className="space-y-2 pt-2">
            {keys.map((k) => (
              <div
                key={k.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-white/[0.06] p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold truncate">{k.name}</span>
                    {k.revokedAt && (
                      <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-bold text-rose-500">
                        REVOKED
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">{k.prefix}</div>
                </div>
                {!k.revokedAt && (
                  <button
                    type="button"
                    onClick={() => revokeKey(k.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" /> Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Live Public API v1 Tester */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[#635bff]" />
            <h2 className="text-sm font-bold">Live Public REST API v1 Tester</h2>
          </div>

          <div className="space-y-2.5">
            <input
              value={apiTestKey}
              onChange={(e) => setApiTestKey(e.target.value)}
              placeholder="Paste Bearer key (zfn_live_...)"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2 font-mono text-xs outline-none"
            />
            <div className="flex gap-2">
              <select
                value={apiTestEndpoint}
                onChange={(e) => setApiTestEndpoint(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#121428] px-3 py-2 font-mono text-xs outline-none"
              >
                <option value="/api/v1/workflows">GET /api/v1/workflows</option>
                <option value="/api/v1/metrics?days=7">GET /api/v1/metrics?days=7</option>
                <option value="/api/v1/leads">GET /api/v1/leads</option>
              </select>
              <button
                type="button"
                onClick={testLiveApi}
                className="rounded-xl bg-[#5e54f0] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Send Request
              </button>
            </div>
          </div>

          <pre className="h-56 overflow-auto rounded-xl bg-slate-950 p-3.5 font-mono text-[11px] text-indigo-200">
            {apiTestOutput ||
              "// Generate an API key on the left (it auto-fills here!) and click Send Request to test live SHA-256 Bearer auth."}
          </pre>
        </div>
      </div>

      {/* Immutable Audit Log */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-bold">Immutable Workspace Audit Log</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              value={auditSearch}
              onChange={(e) => {
                setAuditSearch(e.target.value);
                loadAll(e.target.value);
              }}
              placeholder="Filter action, actor, resource..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 pl-9 pr-3 py-1.5 text-xs outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-400">
              <tr>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Actor</th>
                <th className="py-2.5 px-3">Resource</th>
                <th className="py-2.5 px-3">IP</th>
                <th className="py-2.5 px-3 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 px-3 font-mono font-semibold text-[#5b4ce6] dark:text-[#b8b6ff]">
                    {l.action}
                  </td>
                  <td className="py-2.5 px-3">{l.actorEmail}</td>
                  <td className="py-2.5 px-3 text-slate-500">{l.resourceType}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-400">{l.ipAddress}</td>
                  <td className="py-2.5 px-3 text-right text-slate-400">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
