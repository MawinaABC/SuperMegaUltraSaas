"use client";

import React, { useEffect, useState } from "react";
import { Gauge, Zap, CheckCircle2, ShieldAlert } from "lucide-react";
import type { BurstSimulationResult } from "@/lib/rate-limiter";

interface RateLimitPolicyItem {
  id: string;
  routePattern: string;
  requestsPerMinute: number;
  burstCapacity: number;
  enabled: boolean;
  blockedCount: number;
}

export function RateLimitsClient() {
  const [policies, setPolicies] = useState<RateLimitPolicyItem[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { rpm: number; burst: number }>>({});
  const [simPolicyId, setSimPolicyId] = useState("");
  const [burstRequests, setBurstRequests] = useState(60);
  const [simRunning, setSimRunning] = useState(false);
  const [simResult, setSimResult] = useState<BurstSimulationResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function loadPolicies(preserveId?: string) {
    const res = await fetch("/api/ratelimits");
    if (res.ok) {
      const json = await res.json();
      const list: RateLimitPolicyItem[] = json.policies ?? [];
      setPolicies(list);
      const nextDrafts: Record<string, { rpm: number; burst: number }> = {};
      for (const p of list) {
        nextDrafts[p.id] = { rpm: p.requestsPerMinute, burst: p.burstCapacity };
      }
      setDrafts(nextDrafts);
      const target = preserveId || simPolicyId || list[0]?.id || "";
      if (target && list.some((p) => p.id === target)) setSimPolicyId(target);
      else if (list[0]) setSimPolicyId(list[0].id);
    }
  }

  useEffect(() => {
    loadPolicies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function savePolicy(policy: RateLimitPolicyItem, enabledOverride?: boolean) {
    const d = drafts[policy.id] ?? {
      rpm: policy.requestsPerMinute,
      burst: policy.burstCapacity,
    };
    const res = await fetch("/api/ratelimits", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: policy.id,
        requestsPerMinute: d.rpm,
        burstCapacity: d.burst,
        enabled: enabledOverride ?? policy.enabled,
      }),
    });
    if (res.ok) {
      notify(`Updated token-bucket quota for ${policy.routePattern}`);
      await loadPolicies(simPolicyId);
    }
  }

  async function runBurstSim(e: React.FormEvent) {
    e.preventDefault();
    if (!simPolicyId) return;
    setSimRunning(true);
    const res = await fetch("/api/ratelimits/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ policyId: simPolicyId, burstRequests }),
    });
    setSimRunning(false);
    if (res.ok) {
      const json = await res.json();
      setSimResult(json.result);
      notify(
        `Burst test: ${json.result.allowed} allowed (200) · ${json.result.throttled429} throttled (429)`
      );
      await loadPolicies(simPolicyId);
    }
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#5b4ce6] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
          <Gauge className="h-6 w-6 text-[#635bff]" /> API Rate Limiting & Token-Bucket Quotas
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
          Live token-bucket enforcement wired directly into Public REST API v1 Bearer auth with configurable burst ceilings and HTTP 429 Retry-After headers.
        </p>
      </div>

      {/* Interactive Burst Simulator */}
      <form
        onSubmit={runBurstSim}
        className="rounded-2xl border border-[#635bff]/30 bg-gradient-to-br from-[#635bff]/[0.06] to-white dark:from-[#635bff]/[0.12] dark:to-[#0c0d1b] p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <Zap className="h-4 w-4 text-[#635bff]" /> Interactive API Burst & HTTP 429 Simulator
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <select
            value={simPolicyId}
            onChange={(e) => setSimPolicyId(e.target.value)}
            className="md:col-span-5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0e1022] px-3 pr-7 py-2 font-mono text-xs outline-none focus:border-[#635bff]"
          >
            {policies.map((p) => (
              <option key={p.id} value={p.id}>
                {p.routePattern} ({p.requestsPerMinute} RPM / {p.burstCapacity} burst)
              </option>
            ))}
          </select>
          <div className="md:col-span-4 flex items-center gap-2">
            {[20, 40, 60].map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setBurstRequests(cnt)}
                className={`flex-1 rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
                  burstRequests === cnt
                    ? "bg-[#635bff] text-white"
                    : "border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04]"
                }`}
              >
                {cnt} reqs
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={simRunning}
            className="md:col-span-3 shrink-0 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            {simRunning ? "Simulating..." : "Fire Burst Simulation"}
          </button>
        </div>

        {simResult && (
          <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#070812] p-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-50 dark:bg-white/[0.03] p-3">
                <div className="text-[10px] text-slate-400">Total Burst Calls</div>
                <div className="text-lg font-bold">{simResult.totalRequests}</div>
              </div>
              <div className="rounded-xl bg-emerald-500/10 p-3">
                <div className="text-[10px] text-emerald-600 dark:text-emerald-300">
                  Allowed (HTTP 200)
                </div>
                <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {simResult.allowed}
                </div>
              </div>
              <div className="rounded-xl bg-rose-500/10 p-3">
                <div className="text-[10px] text-rose-500">Throttled (HTTP 429)</div>
                <div className="text-lg font-bold text-rose-500">{simResult.throttled429}</div>
              </div>
              <div className="rounded-xl bg-amber-500/10 p-3">
                <div className="text-[10px] text-amber-600 dark:text-amber-300">
                  Retry-After Header
                </div>
                <div className="text-lg font-bold font-mono text-amber-600 dark:text-amber-300">
                  {simResult.retryAfterSec}s
                </div>
              </div>
            </div>

            {/* Visual Per-Request Bucket Drain Strip */}
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Request-by-Request Token Bucket Decision Strip (Green = 200 OK · Red = 429 Throttled)
              </div>
              <div className="flex flex-wrap gap-1">
                {simResult.timeline.map((t) => (
                  <span
                    key={t.reqNum}
                    title={`Req #${t.reqNum}: HTTP ${t.status} (${t.remaining} tokens left)`}
                    className={`h-4 w-2.5 rounded-xs ${
                      t.status === 200 ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </form>

      {/* Route Policies Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {policies.map((p) => {
          const d = drafts[p.id] ?? { rpm: p.requestsPerMinute, burst: p.burstCapacity };
          return (
            <div
              key={p.id}
              className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <code className="font-mono text-sm font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
                  {p.routePattern}
                </code>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-bold text-rose-500">
                    <ShieldAlert className="h-3 w-3" /> {p.blockedCount} blocked
                  </span>
                  <button
                    type="button"
                    onClick={() => savePolicy(p, !p.enabled)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                      p.enabled
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                        : "bg-slate-200 dark:bg-white/10 text-slate-500"
                    }`}
                  >
                    {p.enabled ? "ACTIVE" : "DISABLED"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Requests / Min (RPM)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={10000}
                    value={d.rpm}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [p.id]: { ...d, rpm: Number(e.target.value) },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Burst Bucket Capacity
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={d.burst}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [p.id]: { ...d, burst: Number(e.target.value) },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => savePolicy(p)}
                  className="shrink-0 whitespace-nowrap rounded-xl border border-[#635bff]/35 bg-[#635bff]/10 px-4 py-1.5 text-xs font-semibold text-[#5b4ce6] dark:text-[#b4b2ff] hover:bg-[#635bff]/20 cursor-pointer"
                >
                  Update Quota
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
