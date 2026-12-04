"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Copy,
  Check,
  Terminal,
  Play,
  FileJson,
  Code2,
  KeyRound,
  X,
} from "lucide-react";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { EyebrowPill } from "@/components/marketing/EyebrowPill";

type SdkLang = "curl" | "typescript" | "python";

interface DocEndpoint {
  id: string;
  method: "GET" | "POST";
  path: string;
  defaultPath: string;
  scope: string;
  requiresAuth: boolean;
  desc: string;
  defaultBody?: string;
  snippets: Record<SdkLang, string>;
}

const ENDPOINTS: DocEndpoint[] = [
  {
    id: "health",
    method: "GET",
    path: "/api/health",
    defaultPath: "/api/health",
    scope: "public",
    requiresAuth: false,
    desc: "Enterprise platform health probe returning uptime, database connectivity, and SQLite query latency.",
    snippets: {
      curl: `curl -X GET "http://localhost:3000/api/health"`,
      typescript: `const res = await fetch("http://localhost:3000/api/health");
const health = await res.json();
console.log(health.status, health.dbLatencyMs);`,
      python: `import requests
r = requests.get("http://localhost:3000/api/health")
print(r.json())`,
    },
  },
  {
    id: "workflows-list",
    method: "GET",
    path: "/api/v1/workflows",
    defaultPath: "/api/v1/workflows",
    scope: "workflows:read",
    requiresAuth: true,
    desc: "List all workflows in the workspace along with run counts, SLA success rate, and average latency.",
    snippets: {
      curl: `curl -X GET "http://localhost:3000/api/v1/workflows" \\
  -H "Authorization: Bearer zfn_live_YOUR_API_KEY"`,
      typescript: `const res = await fetch("http://localhost:3000/api/v1/workflows", {
  headers: { Authorization: "Bearer zfn_live_YOUR_API_KEY" },
});
const { workflows } = await res.json();`,
      python: `import requests
r = requests.get(
    "http://localhost:3000/api/v1/workflows",
    headers={"Authorization": "Bearer zfn_live_YOUR_API_KEY"},
)
print(r.json()["workflows"])`,
    },
  },
  {
    id: "workflows-run",
    method: "POST",
    path: "/api/v1/workflows/:id/run",
    defaultPath: "/api/v1/workflows/WORKFLOW_ID/run",
    scope: "workflows:run",
    requiresAuth: true,
    desc: "Trigger a visual DAG workflow synchronously with custom JSON input and receive step-level trace output.",
    defaultBody: JSON.stringify(
      { payload: { leadEmail: "cto@enterprise.io", seats: 150 } },
      null,
      2
    ),
    snippets: {
      curl: `curl -X POST "http://localhost:3000/api/v1/workflows/WORKFLOW_ID/run" \\
  -H "Authorization: Bearer zfn_live_YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"payload": {"leadEmail": "cto@enterprise.io", "seats": 150}}'`,
      typescript: `const res = await fetch("http://localhost:3000/api/v1/workflows/WORKFLOW_ID/run", {
  method: "POST",
  headers: {
    Authorization: "Bearer zfn_live_YOUR_API_KEY",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ payload: { leadEmail: "cto@enterprise.io", seats: 150 } }),
});`,
      python: `import requests
r = requests.post(
    "http://localhost:3000/api/v1/workflows/WORKFLOW_ID/run",
    headers={"Authorization": "Bearer zfn_live_YOUR_API_KEY"},
    json={"payload": {"leadEmail": "cto@enterprise.io", "seats": 150}},
)`,
    },
  },
  {
    id: "metrics",
    method: "GET",
    path: "/api/v1/metrics",
    defaultPath: "/api/v1/metrics?days=30",
    scope: "analytics:read",
    requiresAuth: true,
    desc: "Retrieve time-series operational telemetry, hours reclaimed, revenue tracked, and latency averages.",
    snippets: {
      curl: `curl -X GET "http://localhost:3000/api/v1/metrics?days=30" \\
  -H "Authorization: Bearer zfn_live_YOUR_API_KEY"`,
      typescript: `const res = await fetch("http://localhost:3000/api/v1/metrics?days=30", {
  headers: { Authorization: "Bearer zfn_live_YOUR_API_KEY" },
});
const metrics = await res.json();`,
      python: `import requests
r = requests.get(
    "http://localhost:3000/api/v1/metrics",
    params={"days": 30},
    headers={"Authorization": "Bearer zfn_live_YOUR_API_KEY"},
)`,
    },
  },
  {
    id: "leads",
    method: "GET",
    path: "/api/v1/leads",
    defaultPath: "/api/v1/leads",
    scope: "leads:write",
    requiresAuth: true,
    desc: "Retrieve or ingest AI-scored enterprise CRM leads ranked by neural ICP propensity.",
    snippets: {
      curl: `curl -X GET "http://localhost:3000/api/v1/leads" \\
  -H "Authorization: Bearer zfn_live_YOUR_API_KEY"`,
      typescript: `const res = await fetch("http://localhost:3000/api/v1/leads", {
  headers: { Authorization: "Bearer zfn_live_YOUR_API_KEY" },
});
const { leads } = await res.json();`,
      python: `import requests
r = requests.get(
    "http://localhost:3000/api/v1/leads",
    headers={"Authorization": "Bearer zfn_live_YOUR_API_KEY"},
)`,
    },
  },
  {
    id: "flags-evaluate",
    method: "POST",
    path: "/api/v1/flags/evaluate",
    defaultPath: "/api/v1/flags/evaluate",
    scope: "workflows:read",
    requiresAuth: true,
    desc: "Evaluate a progressive rollout feature flag using deterministic FNV-1a consistent hashing and targeting rules.",
    defaultBody: JSON.stringify(
      {
        flagKey: "ai-autonomous-remediation",
        userId: "usr_enterprise_42",
        attributes: { plan: "BUSINESS", region: "EU-WEST" },
      },
      null,
      2
    ),
    snippets: {
      curl: `curl -X POST "http://localhost:3000/api/v1/flags/evaluate" \\
  -H "Authorization: Bearer zfn_live_YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"flagKey":"ai-autonomous-remediation","userId":"usr_enterprise_42","attributes":{"plan":"BUSINESS"}}'`,
      typescript: `const res = await fetch("http://localhost:3000/api/v1/flags/evaluate", {
  method: "POST",
  headers: {
    Authorization: "Bearer zfn_live_YOUR_API_KEY",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    flagKey: "ai-autonomous-remediation",
    userId: "usr_enterprise_42",
    attributes: { plan: "BUSINESS" },
  }),
});`,
      python: `import requests
r = requests.post(
    "http://localhost:3000/api/v1/flags/evaluate",
    headers={"Authorization": "Bearer zfn_live_YOUR_API_KEY"},
    json={"flagKey": "ai-autonomous-remediation", "userId": "usr_enterprise_42", "attributes": {"plan": "BUSINESS"}},
)`,
    },
  },
  {
    id: "webhook",
    method: "POST",
    path: "/api/webhooks/:token",
    defaultPath: "/api/webhooks/whk_zifon_leads_live_01",
    scope: "webhook-token",
    requiresAuth: false,
    desc: "Ingest real-time third-party webhook events and automatically trigger bound AI workflows.",
    defaultBody: JSON.stringify(
      { event: "lead.created", company: "Acme AI", value: 45000 },
      null,
      2
    ),
    snippets: {
      curl: `curl -X POST "http://localhost:3000/api/webhooks/whk_zifon_leads_live_01" \\
  -H "Content-Type: application/json" \\
  -d '{"event": "lead.created", "company": "Acme AI", "value": 45000}'`,
      typescript: `const res = await fetch("http://localhost:3000/api/webhooks/whk_zifon_leads_live_01", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ event: "lead.created", company: "Acme AI", value: 45000 }),
});`,
      python: `import requests
r = requests.post(
    "http://localhost:3000/api/webhooks/whk_zifon_leads_live_01",
    json={"event": "lead.created", "company": "Acme AI", "value": 45000},
)`,
    },
  },
];

interface TryResult {
  status: number;
  latencyMs: number;
  body: string;
}

export default function DocsPage() {
  const [sdkLang, setSdkLang] = useState<SdkLang>("curl");
  const [bearerKey, setBearerKey] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openTryId, setOpenTryId] = useState<string | null>("health");
  const [pathOverrides, setPathOverrides] = useState<Record<string, string>>({});
  const [bodyOverrides, setBodyOverrides] = useState<Record<string, string>>({});
  const [tryResults, setTryResults] = useState<Record<string, TryResult>>({});
  const [runningId, setRunningId] = useState<string | null>(null);
  const [specPreview, setSpecPreview] = useState<string | null>(null);

  function copySnippet(id: string, code: string) {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  async function openSpecModal() {
    const res = await fetch("/api/openapi.json");
    if (res.ok) {
      const json = await res.json();
      setSpecPreview(JSON.stringify(json, null, 2));
    }
  }

  async function runTryIt(ep: DocEndpoint) {
    setRunningId(ep.id);
    const targetPath = pathOverrides[ep.id] ?? ep.defaultPath;
    const headers: Record<string, string> = {};
    if (ep.requiresAuth && bearerKey.trim()) {
      headers["Authorization"] = `Bearer ${bearerKey.trim()}`;
    }
    if (ep.method === "POST") {
      headers["Content-Type"] = "application/json";
    }

    const start = performance.now();
    try {
      const res = await fetch(targetPath, {
        method: ep.method,
        headers,
        body: ep.method === "POST" ? bodyOverrides[ep.id] ?? ep.defaultBody ?? "{}" : undefined,
      });
      const latencyMs = Math.max(1, Math.round(performance.now() - start));
      const raw = await res.text();
      let formatted = raw;
      try {
        formatted = JSON.stringify(JSON.parse(raw), null, 2);
      } catch {
        // leave plain text
      }
      setTryResults((prev) => ({
        ...prev,
        [ep.id]: { status: res.status, latencyMs, body: formatted },
      }));
    } catch (err) {
      const latencyMs = Math.max(1, Math.round(performance.now() - start));
      setTryResults((prev) => ({
        ...prev,
        [ep.id]: {
          status: 0,
          latencyMs,
          body: err instanceof Error ? err.message : "Network error",
        },
      }));
    } finally {
      setRunningId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-20 pb-24">
        <div className="text-center max-w-3xl mx-auto">
          <EyebrowPill icon={<BookOpen className="h-3.5 w-3.5" />} label="OpenAPI 3.1 · Developer API v1" />
          <h1 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-transparent">
            Zifon REST API & Interactive Playground
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#9093b2]">
            Authenticate with scoped Bearer keys (<code className="text-[#a8a6ff]">zfn_live_*</code>), inspect the machine-readable OpenAPI 3.1 schema, or execute live requests right in your browser.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className="zifon-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold text-white"
            >
              <Terminal className="h-4 w-4" /> Generate API Key
            </Link>
            <button
              type="button"
              onClick={openSpecModal}
              className="inline-flex items-center gap-2 rounded-xl border border-[#8b8df8]/35 bg-[#635bff]/15 px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#c9c8ff] hover:bg-[#635bff]/25 cursor-pointer"
            >
              <FileJson className="h-4 w-4" /> Preview OpenAPI 3.1 Spec
            </button>
            <a
              href="/api/openapi.json"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white/85 hover:bg-white/10"
            >
              /api/openapi.json
            </a>
          </div>
        </div>

        {/* Global SDK Switcher + Optional Bearer Token Bar */}
        <div className="mt-10 zifon-card rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-[#8b8df8] shrink-0" />
            <span className="text-xs font-semibold text-[#b8bbe0] mr-1">SDK Language:</span>
            {(["curl", "typescript", "python"] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setSdkLang(lang)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition cursor-pointer ${
                  sdkLang === lang
                    ? "bg-[#635bff] text-white shadow-md shadow-[#635bff]/30"
                    : "bg-white/[0.05] text-[#9b9fbe] hover:text-white"
                }`}
              >
                {lang === "curl" ? "cURL" : lang}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-md">
            <KeyRound className="h-4 w-4 text-[#8b8df8] shrink-0" />
            <input
              value={bearerKey}
              onChange={(e) => setBearerKey(e.target.value)}
              placeholder="Optional Bearer token (zfn_live_...) for Try It Live"
              className="w-full rounded-xl border border-white/10 bg-[#05060d] px-3 py-1.5 text-xs font-mono text-white placeholder:text-[#6f7293] outline-none focus:border-[#8b8df8]"
            />
          </div>
        </div>

        {/* Endpoints List */}
        <div className="mt-8 space-y-6">
          {ENDPOINTS.map((ep) => {
            const snippet = ep.snippets[sdkLang];
            const isTryOpen = openTryId === ep.id;
            const resData = tryResults[ep.id];

            return (
              <div key={ep.id} className="zifon-card rounded-2xl p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                        ep.method === "POST"
                          ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                          : "bg-indigo-500/20 text-[#b4b2ff] border border-[#8b8df8]/35"
                      }`}
                    >
                      {ep.method}
                    </span>
                    <code className="text-sm sm:text-base font-mono text-white">{ep.path}</code>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-0.5 text-[11px] text-[#9b9fbe]">
                      Scope: {ep.scope}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenTryId(isTryOpen ? null : ep.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#8b8df8]/35 bg-[#635bff]/15 px-3 py-1 text-xs font-semibold text-[#c5c4ff] hover:bg-[#635bff]/25 cursor-pointer"
                    >
                      <Play className="h-3 w-3" /> {isTryOpen ? "Hide Runner" : "Try It Live"}
                    </button>
                  </div>
                </div>

                <p className="text-sm text-[#9598b5] mb-4">{ep.desc}</p>

                <div className="relative rounded-xl border border-white/10 bg-[#05060d] p-4 font-mono text-xs text-[#d6d8f2] overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => copySnippet(ep.id, snippet)}
                    className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-white/80 hover:bg-white/10 cursor-pointer"
                  >
                    {copiedId === ep.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy
                      </>
                    )}
                  </button>
                  <pre className="pr-20 whitespace-pre-wrap">{snippet}</pre>
                </div>

                {/* Live Try-It Runner */}
                {isTryOpen && (
                  <div className="mt-4 rounded-xl border border-[#8b8df8]/25 bg-[#080916] p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        value={pathOverrides[ep.id] ?? ep.defaultPath}
                        onChange={(e) =>
                          setPathOverrides((p) => ({ ...p, [ep.id]: e.target.value }))
                        }
                        className="flex-1 rounded-lg border border-white/10 bg-[#05060d] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#8b8df8]"
                      />
                      <button
                        type="button"
                        disabled={runningId === ep.id}
                        onClick={() => runTryIt(ep)}
                        className="shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#635bff] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" />
                        {runningId === ep.id ? "Sending..." : "Send Live Request"}
                      </button>
                    </div>

                    {ep.method === "POST" && (
                      <textarea
                        rows={3}
                        value={bodyOverrides[ep.id] ?? ep.defaultBody ?? "{}"}
                        onChange={(e) =>
                          setBodyOverrides((b) => ({ ...b, [ep.id]: e.target.value }))
                        }
                        className="w-full rounded-lg border border-white/10 bg-[#05060d] p-3 font-mono text-xs text-indigo-100 outline-none focus:border-[#8b8df8]"
                      />
                    )}

                    {resData && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-bold ${
                              resData.status >= 200 && resData.status < 300
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-amber-500/20 text-amber-300"
                            }`}
                          >
                            HTTP {resData.status || "ERR"}
                          </span>
                          <span className="font-mono text-[#9093b2]">{resData.latencyMs}ms</span>
                        </div>
                        <pre className="max-h-60 overflow-auto rounded-lg bg-black/70 p-3 font-mono text-[11px] text-emerald-300 leading-relaxed">
                          {resData.body}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      {/* OpenAPI Spec Modal */}
      {specPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setSpecPreview(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[82vh] flex flex-col rounded-2xl border border-[#8b8df8]/30 bg-[#0b0c18] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div className="flex items-center gap-2 text-sm font-bold">
                <FileJson className="h-4 w-4 text-[#8b8df8]" /> Zifon OpenAPI 3.1.0 Specification
              </div>
              <button
                type="button"
                onClick={() => setSpecPreview(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto p-5 font-mono text-[11px] text-[#c7c9ec] leading-relaxed">
              {specPreview}
            </pre>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
