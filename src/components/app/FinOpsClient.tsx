"use client";

import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  DollarSign,
  Sparkles,
  Zap,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Database,
  SlidersHorizontal,
  Activity,
} from "lucide-react";

interface FinOpsBudget {
  id: string;
  monthlyLimitUsd: number;
  alertThresholdPct: number;
  semanticCacheEnabled: boolean;
  activeModelTier: "MAX_QUALITY" | "BALANCED" | "ECO_TURBO" | string;
}

interface FinOpsSummary {
  totalSpendUsd: number;
  totalCacheSavingsUsd: number;
  totalTokens: number;
  cacheHitRatePct: number;
  avgCostPer1kOpsUsd: number;
  projectedMonthlySpendUsd: number;
  budgetUtilizationPct: number;
  alertTriggered: boolean;
  dailySeries: Array<{
    date: string;
    spendUsd: number;
    cacheSavingsUsd: number;
    tokens: number;
  }>;
  byModel: Array<{
    model: string;
    spendUsd: number;
    tokens: number;
    sharePct: number;
  }>;
  bySource: Array<{
    sourceType: string;
    spendUsd: number;
    count: number;
  }>;
  recommendations: Array<{
    id: string;
    title: string;
    impactUsdPerMonth: number;
    targetTier: "ECO_TURBO" | "BALANCED";
    description: string;
  }>;
}

interface TokenUsageRecord {
  id: string;
  sourceType: string;
  sourceName: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
  costUsd: number;
  latencyMs: number;
  createdAt: string;
}

interface TierProjection {
  projectedMonthlySpendUsd: number;
  deltaUsd: number;
  savingsPct: number;
}

export function FinOpsClient() {
  const [budget, setBudget] = useState<FinOpsBudget | null>(null);
  const [summary, setSummary] = useState<FinOpsSummary | null>(null);
  const [tierProjections, setTierProjections] = useState<Record<string, TierProjection>>({});
  const [recentRecords, setRecentRecords] = useState<TokenUsageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [limitInput, setLimitInput] = useState(2500);
  const [alertInput, setAlertInput] = useState(80);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function loadFinOps() {
    const res = await fetch("/api/finops");
    if (res.ok) {
      const data = await res.json();
      setBudget(data.budget);
      setSummary(data.summary);
      setTierProjections(data.tierProjections ?? {});
      setRecentRecords(data.recentRecords ?? []);
      setLimitInput(data.budget.monthlyLimitUsd);
      setAlertInput(data.budget.alertThresholdPct);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadFinOps();
  }, []);

  async function patchBudget(patch: Partial<FinOpsBudget>, successMsg: string) {
    setSaving(true);
    const res = await fetch("/api/finops/budget", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    setSaving(false);
    if (res.ok) {
      notify(successMsg);
      await loadFinOps();
    }
  }

  async function simulateTokenBurst() {
    setSimulating(true);
    const res = await fetch("/api/finops/simulate", { method: "POST" });
    setSimulating(false);
    if (res.ok) {
      const json = await res.json();
      notify(`Ingested ${json.insertedCount} live model traces (+$${json.addedCostUsd.toFixed(2)})`);
      await loadFinOps();
    }
  }

  if (loading || !budget || !summary) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-xl bg-slate-200 dark:bg-white/10" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/[0.06]"
            />
          ))}
        </div>
      </div>
    );
  }

  const utilizationBarWidth = Math.min(100, Math.max(4, summary.budgetUtilizationPct));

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
            <DollarSign className="h-6 w-6 text-[#635bff]" /> AI FinOps & Token Cost Observatory
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Real-time LLM token spend attribution, semantic cache savings, monthly budget caps, and 1-click model tier routing.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="shrink-0 whitespace-nowrap rounded-full border border-[#635bff]/30 bg-[#635bff]/10 px-3 py-1.5 text-xs font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
            Tier: {budget.activeModelTier}
          </span>
          <button
            type="button"
            disabled={simulating}
            onClick={simulateTokenBurst}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-[#5d50ee]/25 hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5" />
            {simulating ? "Ingesting..." : "Simulate Live Token Burst"}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8f92b2]">
            <span>30d AI Spend</span>
            {summary.alertTriggered ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-500">
                <AlertTriangle className="h-3 w-3" /> Cap Alert
              </span>
            ) : (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                Within Cap
              </span>
            )}
          </div>
          <div className="mt-1.5 text-2xl font-bold">
            ${summary.totalSpendUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                summary.alertTriggered
                  ? "bg-gradient-to-r from-amber-500 to-rose-500"
                  : "bg-gradient-to-r from-[#8b8df8] to-[#5848e8]"
              }`}
              style={{ width: `${utilizationBarWidth}%` }}
            />
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-[#8f92b2]">
            {summary.budgetUtilizationPct}% of ${budget.monthlyLimitUsd.toLocaleString()} monthly cap
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8f92b2]">
            <span>Semantic Cache Saved</span>
            <Database className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            ${summary.totalCacheSavingsUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-2 text-[11px] text-slate-500 dark:text-[#8f92b2]">
            {summary.cacheHitRatePct}% prompt prefix cache hit rate
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8f92b2]">
            <span>Blended Cost / 1k Ops</span>
            <Activity className="h-4 w-4 text-[#635bff]" />
          </div>
          <div className="mt-1.5 text-2xl font-bold">${summary.avgCostPer1kOpsUsd.toFixed(2)}</div>
          <div className="mt-2 text-[11px] text-slate-500 dark:text-[#8f92b2]">
            {(summary.totalTokens / 1_000_000).toFixed(1)}M total tokens processed
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8f92b2]">
            <span>Projected EOM Burn</span>
            <TrendingDown className="h-4 w-4 text-[#8b8df8]" />
          </div>
          <div className="mt-1.5 text-2xl font-bold">
            ${summary.projectedMonthlySpendUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-2 text-[11px] text-slate-500 dark:text-[#8f92b2]">
            Eco-Turbo projected: ${tierProjections.ECO_TURBO?.projectedMonthlySpendUsd?.toLocaleString() ?? "—"}
          </div>
        </div>
      </div>

      {/* Main Chart + Model Attribution */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold">30-Day Daily Token Spend vs. Semantic Cache Savings</h2>
              <p className="text-[11px] text-slate-500 dark:text-[#8f92b2]">
                Daily USD burn (periwinkle) compared against avoided inference spend via prompt caching (emerald).
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.dailySeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="finSpendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#635bff" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#635bff" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="finSaveGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,152,248,0.12)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#8f92b2" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#8f92b2" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0e1022",
                    border: "1px solid rgba(139,141,248,0.3)",
                    borderRadius: "12px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="spendUsd"
                  name="Spend (USD)"
                  stroke="#635bff"
                  strokeWidth={2.5}
                  fill="url(#finSpendGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="cacheSavingsUsd"
                  name="Cache Saved (USD)"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#finSaveGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Spend by Model & Source */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-5">
          <div>
            <h2 className="text-sm font-bold mb-3">Cost Attribution by Model</h2>
            <div className="space-y-3">
              {summary.byModel.map((m) => (
                <div key={m.model} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold truncate">{m.model}</span>
                    <span className="shrink-0 whitespace-nowrap font-bold">
                      ${m.spendUsd.toFixed(2)}{" "}
                      <span className="font-normal text-slate-400">({m.sharePct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#8b8df8] to-[#5848e8]"
                      style={{ width: `${Math.max(4, m.sharePct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-white/[0.08]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              Spend by Platform Surface
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {summary.bySource.map((s) => (
                <div
                  key={s.sourceType}
                  className="rounded-xl border border-slate-200/70 dark:border-white/[0.07] bg-slate-50/70 dark:bg-white/[0.02] p-2.5"
                >
                  <div className="text-[10px] font-bold uppercase text-slate-400">{s.sourceType}</div>
                  <div className="text-sm font-bold mt-0.5">${s.spendUsd.toFixed(2)}</div>
                  <div className="text-[10px] text-slate-400">{s.count} traces</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Budget Policy + 1-Click AI Cost Optimizer */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#635bff]" />
            <h2 className="text-sm font-bold">Budget Guardrails & Routing Policy</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Monthly Hard Cap (USD)
              </label>
              <input
                type="number"
                min={100}
                step={100}
                value={limitInput}
                onChange={(e) => setLimitInput(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 text-sm font-semibold outline-none focus:border-[#635bff]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Soft Alert Threshold ({alertInput}%)
              </label>
              <input
                type="range"
                min={25}
                max={95}
                value={alertInput}
                onChange={(e) => setAlertInput(Number(e.target.value))}
                className="w-full accent-[#635bff] mt-2"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={budget.semanticCacheEnabled}
                onChange={(e) =>
                  patchBudget(
                    { semanticCacheEnabled: e.target.checked },
                    `Semantic Prompt Caching ${e.target.checked ? "enabled" : "disabled"}`
                  )
                }
                className="h-4 w-4 rounded accent-[#635bff]"
              />
              Enable Semantic Prefix Caching (saves up to 42%)
            </label>

            <button
              type="button"
              disabled={saving}
              onClick={() =>
                patchBudget(
                  { monthlyLimitUsd: limitInput, alertThresholdPct: alertInput },
                  "FinOps monthly budget cap saved"
                )
              }
              className="shrink-0 whitespace-nowrap rounded-xl border border-[#635bff]/35 bg-[#635bff]/10 px-4 py-2 text-xs font-semibold text-[#5b4ce6] dark:text-[#b8b6ff] hover:bg-[#635bff]/20 cursor-pointer"
            >
              Save Budget Guard
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-white/[0.07]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Active Model Routing Tier
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["MAX_QUALITY", "BALANCED", "ECO_TURBO"] as const).map((tier) => {
                const active = budget.activeModelTier === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() =>
                      patchBudget({ activeModelTier: tier }, `Switched model routing tier to ${tier}`)
                    }
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "border-[#635bff] bg-[#635bff] text-white shadow-md shadow-[#635bff]/30"
                        : "border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-slate-600 dark:text-slate-300 hover:border-[#635bff]/50"
                    }`}
                  >
                    {tier.replace("_", " ")}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 1-Click Optimizer */}
        <div className="rounded-2xl border border-[#635bff]/25 bg-gradient-to-br from-[#635bff]/[0.06] to-white dark:from-[#635bff]/[0.12] dark:to-[#0c0d1b] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#635bff]" />
              <h2 className="text-sm font-bold">1-Click AI Cost Optimizer</h2>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
              Live Savings Model
            </span>
          </div>

          <div className="space-y-3">
            {summary.recommendations.map((rec) => {
              const applied =
                budget.activeModelTier === rec.targetTier && budget.semanticCacheEnabled;
              return (
                <div
                  key={rec.id}
                  className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0b0c18] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-bold">{rec.title}</div>
                    <p className="text-[11px] text-slate-500 dark:text-[#9699b8] leading-relaxed">
                      {rec.description}
                    </p>
                    <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      Estimated savings: ~${rec.impactUsdPerMonth.toLocaleString()}/month
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={saving || applied}
                    onClick={() =>
                      patchBudget(
                        { activeModelTier: rec.targetTier, semanticCacheEnabled: true },
                        `Applied ${rec.targetTier} optimization (~$${rec.impactUsdPerMonth}/mo projected savings)`
                      )
                    }
                    className={`shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                      applied
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 cursor-default"
                        : "bg-[#635bff] text-white hover:opacity-95"
                    }`}
                  >
                    {applied ? "Applied" : "Apply Optimization"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Token Traces Table */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5">
        <h2 className="text-sm font-bold mb-3">Recent Token Usage Traces</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-400">
              <tr>
                <th className="py-2.5 px-3 whitespace-nowrap">Surface</th>
                <th className="py-2.5 px-3">Workload</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Model</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-right">Tokens (In/Out)</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-right">Cached</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-right">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {recentRecords.slice(0, 10).map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="rounded-md bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-bold">
                      {r.sourceType}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-medium truncate max-w-[220px]">{r.sourceName}</td>
                  <td className="py-2.5 px-3 font-mono whitespace-nowrap text-[#5b4ce6] dark:text-[#b4b2ff]">
                    {r.model}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap">
                    {(r.inputTokens / 1000).toFixed(0)}k / {(r.outputTokens / 1000).toFixed(0)}k
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap text-emerald-600 dark:text-emerald-400">
                    {(r.cachedTokens / 1000).toFixed(0)}k
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold whitespace-nowrap">
                    ${r.costUsd.toFixed(2)}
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
