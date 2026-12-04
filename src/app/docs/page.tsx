"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BookOpen, Copy, Check, Terminal } from "lucide-react";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { EyebrowPill } from "@/components/marketing/EyebrowPill";

const ENDPOINTS = [
  {
    method: "GET",
    path: "/api/v1/workflows",
    scope: "workflows:read",
    desc: "List all workflows in the workspace along with run statistics and active status.",
    curl: `curl -X GET "http://localhost:3000/api/v1/workflows" \\
  -H "Authorization: Bearer zfn_live_YOUR_API_KEY"`,
  },
  {
    method: "POST",
    path: "/api/v1/workflows/:id/run",
    scope: "workflows:run",
    desc: "Trigger a visual DAG workflow asynchronously or synchronously with custom JSON input.",
    curl: `curl -X POST "http://localhost:3000/api/v1/workflows/WORKFLOW_ID/run" \\
  -H "Authorization: Bearer zfn_live_YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"payload": {"leadEmail": "cto@enterprise.io", "seats": 150}}'`,
  },
  {
    method: "GET",
    path: "/api/v1/metrics",
    scope: "analytics:read",
    desc: "Retrieve time-series operational telemetry, hours saved, and latency averages.",
    curl: `curl -X GET "http://localhost:3000/api/v1/metrics?days=30" \\
  -H "Authorization: Bearer zfn_live_YOUR_API_KEY"`,
  },
  {
    method: "POST",
    path: "/api/webhooks/:token",
    scope: "webhook-token",
    desc: "Ingest real-time third-party webhook events and automatically trigger bound workflows.",
    curl: `curl -X POST "http://localhost:3000/api/webhooks/whk_zifon_leads_live_01" \\
  -H "Content-Type: application/json" \\
  -d '{"event": "lead.created", "company": "Acme AI", "value": 45000}'`,
  },
];

export default function DocsPage() {
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  function copySnippet(path: string, code: string) {
    navigator.clipboard.writeText(code);
    setCopiedPath(path);
    setTimeout(() => setCopiedPath(null), 1800);
  }

  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-20 pb-24">
        <div className="text-center max-w-2xl mx-auto">
          <EyebrowPill icon={<BookOpen className="h-3.5 w-3.5" />} label="Developer API v1" />
          <h1 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-transparent">
            Zifon REST API & Webhooks
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#9093b2]">
            Authenticate with scoped Bearer keys (<code className="text-[#a8a6ff]">zfn_live_*</code>) created in your workspace Security Center.
          </p>
          <div className="mt-6">
            <Link
              href="/login"
              className="zifon-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs sm:text-sm font-semibold text-white"
            >
              <Terminal className="h-4 w-4" /> Generate API Key in Dashboard
            </Link>
          </div>
        </div>

        <div className="mt-14 space-y-6">
          {ENDPOINTS.map((ep) => (
            <div key={ep.path} className="zifon-card rounded-2xl p-6 sm:p-7">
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
                  <code className="text-sm sm:text-base font-mono text-white">
                    {ep.path}
                  </code>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-0.5 text-[11px] text-[#9b9fbe]">
                  Scope: {ep.scope}
                </span>
              </div>

              <p className="text-sm text-[#9598b5] mb-4">{ep.desc}</p>

              <div className="relative rounded-xl border border-white/10 bg-[#05060d] p-4 font-mono text-xs text-[#d6d8f2] overflow-x-auto">
                <button
                  type="button"
                  onClick={() => copySnippet(ep.path, ep.curl)}
                  className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-white/80 hover:bg-white/10 cursor-pointer"
                >
                  {copiedPath === ep.path ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy
                    </>
                  )}
                </button>
                <pre className="pr-20 whitespace-pre-wrap">{ep.curl}</pre>
              </div>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
