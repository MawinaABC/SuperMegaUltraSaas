"use client";

import React, { useEffect, useState } from "react";
import {
  Network,
  Plus,
  Play,
  ShieldAlert,
  CheckCircle2,
  Zap,
  Activity,
  Trash2,
} from "lucide-react";
import type { RouteTarget, GatewaySimulationResult } from "@/lib/model-router";

interface ModelRouteItem {
  id: string;
  name: string;
  slug: string;
  strategy: "WEIGHTED" | "LATENCY_FIRST" | "COST_FIRST" | "FAILOVER" | string;
  targetsJson: string;
  fallbackModel: string;
  timeoutMs: number;
  enabled: boolean;
  requestsCount: number;
  failoverCount: number;
  avgLatencyMs: number;
}

const STRATEGIES = ["WEIGHTED", "LATENCY_FIRST", "COST_FIRST", "FAILOVER"] as const;
const MODELS = [
  "zifon-ultra-4",
  "claude-3.7-sonnet",
  "gpt-4.1",
  "zifon-ops-fast",
  "llama-3.3-70b",
];

function parseTargets(json: string): RouteTarget[] {
  try {
    const parsed = JSON.parse(json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function RouterClient() {
  const [routes, setRoutes] = useState<ModelRouteItem[]>([]);
  const [newName, setNewName] = useState("");
  const [newStrategy, setNewStrategy] = useState<string>("WEIGHTED");
  const [newFallback, setNewFallback] = useState<string>("zifon-ops-fast");
  const [simRouteId, setSimRouteId] = useState<string>("");
  const [simPrompt, setSimPrompt] = useState(
    "Analyze Q4 enterprise expansion pipeline and recommend top 3 automated follow-up workflows."
  );
  const [simOutage, setSimOutage] = useState(false);
  const [simRunning, setSimRunning] = useState(false);
  const [simResult, setSimResult] = useState<GatewaySimulationResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function loadRoutes(preserveSimId?: string) {
    const res = await fetch("/api/router");
    if (res.ok) {
      const json = await res.json();
      const list: ModelRouteItem[] = json.routes ?? [];
      setRoutes(list);
      const target = preserveSimId || simRouteId || list[0]?.id || "";
      if (target && list.some((r) => r.id === target)) setSimRouteId(target);
      else if (list[0]) setSimRouteId(list[0].id);
    }
  }

  useEffect(() => {
    loadRoutes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createRoute(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    const res = await fetch("/api/router", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName,
        strategy: newStrategy,
        fallbackModel: newFallback,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      setNewName("");
      notify(`Created AI Gateway route "/api/v1/router/complete" (${json.route.slug})`);
      await loadRoutes(json.route.id);
    }
  }

  async function updateStrategy(route: ModelRouteItem, strategy: string) {
    const res = await fetch(`/api/router/${route.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ strategy }),
    });
    if (res.ok) {
      notify(`Updated ${route.slug} routing strategy to ${strategy}`);
      await loadRoutes(simRouteId);
    }
  }

  async function toggleCircuitBreaker(route: ModelRouteItem, targetIdx: number) {
    const targets = parseTargets(route.targetsJson);
    const updated = targets.map((t, idx) =>
      idx === targetIdx ? { ...t, circuitOpen: !t.circuitOpen } : t
    );
    const res = await fetch(`/api/router/${route.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targets: updated }),
    });
    if (res.ok) {
      const toggled = updated[targetIdx];
      notify(
        `${toggled.model} circuit breaker ${toggled.circuitOpen ? "OPENED (tripped)" : "CLOSED (healthy)"}`
      );
      await loadRoutes(simRouteId);
    }
  }

  async function deleteRoute(id: string) {
    const res = await fetch(`/api/router/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Model route deleted");
      await loadRoutes();
    }
  }

  async function runSimulation(e: React.FormEvent) {
    e.preventDefault();
    if (!simRouteId) return;
    setSimRunning(true);
    const res = await fetch(`/api/router/${simRouteId}/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: simPrompt, simulatePrimaryOutage: simOutage }),
    });
    setSimRunning(false);
    if (res.ok) {
      const json = await res.json();
      setSimResult(json.result);
      notify(
        `Routed to ${json.result.selectedModel} in ${json.result.latencyMs}ms${
          json.result.failoverTriggered ? " (Failover engaged)" : ""
        }`
      );
      await loadRoutes(simRouteId);
    }
  }

  const totalRequests = routes.reduce((s, r) => s + r.requestsCount, 0);
  const totalFailovers = routes.reduce((s, r) => s + r.failoverCount, 0);
  const avgLatency =
    routes.length > 0
      ? Math.round(routes.reduce((s, r) => s + r.avgLatencyMs, 0) / routes.length)
      : 0;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#5b4ce6] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Network className="h-6 w-6 text-[#635bff]" /> AI Model Router & Fallback Gateway
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Weighted A/B traffic splitting, latency/cost routing, live circuit breakers, and zero-downtime automatic failover via{" "}
            <code className="font-mono text-[#5b4ce6] dark:text-[#b4b2ff]">/api/v1/router/complete</code>.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Active Gateways</div>
          <div className="mt-1 text-2xl font-bold">{routes.filter((r) => r.enabled).length}</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Total Routed Calls</div>
          <div className="mt-1 text-2xl font-bold text-[#635bff] dark:text-[#a8a6ff]">
            {totalRequests.toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Automatic Failovers</div>
          <div className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">
            {totalFailovers}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Avg Gateway Latency</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {avgLatency}ms
          </div>
        </div>
      </div>

      {/* Live Gateway Simulator */}
      <form
        onSubmit={runSimulation}
        className="rounded-2xl border border-[#635bff]/30 bg-gradient-to-br from-[#635bff]/[0.06] to-white dark:from-[#635bff]/[0.12] dark:to-[#0c0d1b] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Zap className="h-4 w-4 text-[#635bff]" /> Live Gateway Traffic & Failover Simulator
          </div>
          <span className="rounded-full bg-[#635bff]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
            POST /api/v1/router/complete
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <select
            value={simRouteId}
            onChange={(e) => setSimRouteId(e.target.value)}
            className="md:col-span-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0e1022] px-3 pr-7 py-2 text-xs font-semibold outline-none focus:border-[#635bff]"
          >
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.slug})
              </option>
            ))}
          </select>
          <input
            value={simPrompt}
            onChange={(e) => setSimPrompt(e.target.value)}
            placeholder="Enter live gateway prompt..."
            className="md:col-span-6 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070812] px-3.5 py-2 text-xs outline-none focus:border-[#635bff]"
          />
          <button
            type="submit"
            disabled={simRunning}
            className="md:col-span-2 shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" /> {simRunning ? "Routing..." : "Send Request"}
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={simOutage}
            onChange={(e) => setSimOutage(e.target.checked)}
            className="h-4 w-4 rounded accent-[#635bff]"
          />
          Simulate Primary Model Outage (force circuit breaker failover)
        </label>

        {simResult && (
          <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#070812] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
                  Target: {simResult.selectedModel}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    simResult.failoverTriggered
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                      : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                  }`}
                >
                  {simResult.circuitStatus}
                </span>
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                {simResult.latencyMs}ms · {simResult.inputTokens + simResult.outputTokens} tok · $
                {simResult.estimatedCostUsd.toFixed(4)}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-[#9699b8]">
              Decision: {simResult.routeReason}
            </div>
            <div className="rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-emerald-300 leading-relaxed">
              {simResult.responsePreview}
            </div>
          </div>
        )}
      </form>

      {/* Route Cards */}
      <div className="space-y-4">
        {routes.map((route) => {
          const targets = parseTargets(route.targetsJson);
          const totalW = Math.max(1, targets.reduce((s, t) => s + t.weightPct, 0));
          const colors = ["bg-[#635bff]", "bg-emerald-500", "bg-sky-500", "bg-amber-500"];

          return (
            <div
              key={route.id}
              className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold">{route.name}</h2>
                    <code className="rounded-md bg-slate-100 dark:bg-white/[0.06] px-2 py-0.5 text-[11px] text-[#5b4ce6] dark:text-[#b4b2ff]">
                      {route.slug}
                    </code>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                      Fallback: {route.fallbackModel}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Activity className="h-3 w-3" /> {route.requestsCount.toLocaleString()} calls
                    </span>
                    <span>{route.failoverCount} failovers</span>
                    <span>Avg {route.avgLatencyMs}ms</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={route.strategy}
                    onChange={(e) => updateStrategy(route, e.target.value)}
                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-3 pr-7 py-1.5 text-xs font-semibold outline-none focus:border-[#635bff]"
                  >
                    {STRATEGIES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => deleteRoute(route.id)}
                    className="rounded-lg border border-slate-200 dark:border-white/10 p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                    title="Delete route"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Stacked Weight Distribution Bar */}
              <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-white/10">
                {targets.map((t, idx) => (
                  <div
                    key={t.model}
                    style={{ width: `${(t.weightPct / totalW) * 100}%` }}
                    className={`${
                      t.circuitOpen ? "bg-rose-500/60" : colors[idx % colors.length]
                    } transition-all`}
                    title={`${t.model}: ${t.weightPct}%`}
                  />
                ))}
              </div>

              {/* Per-Target Circuit Breakers */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {targets.map((t, idx) => (
                  <div
                    key={t.model}
                    className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${
                      t.circuitOpen
                        ? "border-rose-500/35 bg-rose-500/5"
                        : "border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold truncate">{t.model}</div>
                      <div className="text-[11px] text-slate-400">
                        {t.weightPct}% weight · SLA ≤{t.maxLatencyMs}ms
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCircuitBreaker(route, idx)}
                      className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                        t.circuitOpen
                          ? "bg-rose-500 text-white"
                          : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 hover:bg-rose-500/15 hover:text-rose-500"
                      }`}
                    >
                      {t.circuitOpen ? (
                        <>
                          <ShieldAlert className="h-3 w-3" /> Circuit Open
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Healthy
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create New Route Bar */}
      <form
        onSubmit={createRoute}
        className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 flex flex-col md:flex-row items-stretch md:items-center gap-3"
      >
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New gateway route name (e.g., EU Compliance Router)"
          className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2 text-xs outline-none focus:border-[#635bff]"
        />
        <select
          value={newStrategy}
          onChange={(e) => setNewStrategy(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-3 pr-7 py-2 text-xs outline-none focus:border-[#635bff]"
        >
          {STRATEGIES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <select
          value={newFallback}
          onChange={(e) => setNewFallback(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-3 pr-7 py-2 font-mono text-xs outline-none focus:border-[#635bff]"
        >
          {MODELS.map((m) => (
            <option key={m} value={m}>
              Fallback: {m}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#635bff] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" /> Create Gateway Route
        </button>
      </form>
    </div>
  );
}
