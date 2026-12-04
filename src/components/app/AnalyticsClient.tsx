"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import {
  TrendingUp,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Sliders,
  Workflow,
} from "lucide-react";
import type { ForecastResult } from "@/lib/forecasting";

interface AnalyticsResponse {
  forecasts: {
    revenue: ForecastResult;
    incomingOps: ForecastResult;
    automatedRuns: ForecastResult;
  };
  cohorts: Array<{ cohort: string; size: number; weeks: Array<number | null> }>;
  funnel: Array<{
    stage: string;
    count: number;
    cumulativeCount: number;
    conversionPct: number;
    value: number;
  }>;
  anomalies: Array<{
    id: string;
    title: string;
    description: string;
    metric: string;
    severity: string;
    deviationPct: number;
    status: string;
    detectedAt: string;
  }>;
}

export function AnalyticsClient() {
  const router = useRouter();
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [metric, setMetric] = useState<"revenue" | "incomingOps" | "automatedRuns">("revenue");
  const [simAutoRate, setSimAutoRate] = useState(72);
  const [simConvLift, setSimConvLift] = useState(18);
  const [simLeadVol, setSimLeadVol] = useState(1400);
  const [toast, setToast] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/analytics");
    if (res.ok) setData(await res.json());
  }

  useEffect(() => {
    load();
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function updateAnomaly(id: string, status: "RESOLVED" | "INVESTIGATING") {
    const res = await fetch(`/api/anomalies/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(`Anomaly marked ${status}`);
      await load();
    }
  }

  async function autoRemediate(id: string) {
    const res = await fetch(`/api/anomalies/${id}/remediate`, { method: "POST" });
    if (res.ok) {
      const json = await res.json();
      notify(`Created auto-remediation workflow "${json.workflow.name}"`);
      router.push(`/app/workflows/${json.workflow.id}`);
    }
  }

  if (!data) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-9 w-64 rounded-xl bg-slate-200 dark:bg-white/10" />
        <div className="h-80 rounded-2xl bg-slate-200 dark:bg-white/10" />
      </div>
    );
  }

  const activeForecast = data.forecasts[metric];
  const projected90dArr = Math.round(
    simLeadVol * (0.14 * (1 + simConvLift / 100)) * 1850
  );
  const projectedHours = Math.round(simLeadVol * (simAutoRate / 100) * 1.4);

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
          <h1 className="text-2xl font-bold tracking-tight">Predictive Analytics & Anomaly Studio</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            OLS trend forecasting with 95% confidence cones, cohort retention, and AI anomaly remediation.
          </p>
        </div>

        <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] p-1 text-xs font-semibold shrink-0">
          {(
            [
              { id: "revenue", label: "Revenue ($)" },
              { id: "incomingOps", label: "Incoming Ops" },
              { id: "automatedRuns", label: "Automated Runs" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMetric(m.id)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition cursor-pointer ${
                metric === m.id
                  ? "bg-[#5e54f0] text-white"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Forecast Banner Stats + Confidence Cone Chart */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-sm font-bold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#635bff]" /> 21-Day Predictive Forecast (95% CI)
            </h2>
            <p className="text-xs text-slate-400">
              Solid line = historical actuals · Dashed lavender = OLS + seasonal forecast · Shaded band = 95% confidence interval
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="rounded-xl bg-indigo-50 dark:bg-[#635bff]/15 px-3 py-2">
              <div className="text-[10px] text-slate-500 dark:text-[#9c9fbe]">21d Horizon Total</div>
              <div className="font-bold text-[#5b4ce6] dark:text-[#b8b6ff]">
                {metric === "revenue"
                  ? `$${activeForecast.horizonTotal.toLocaleString()}`
                  : activeForecast.horizonTotal.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 px-3 py-2">
              <div className="text-[10px] text-slate-500 dark:text-[#9c9fbe]">Projected Growth</div>
              <div className="font-bold text-emerald-600 dark:text-emerald-300">
                {activeForecast.projectedGrowthPct >= 0 ? "+" : ""}
                {activeForecast.projectedGrowthPct}%
              </div>
            </div>
            <div className="rounded-xl bg-slate-100 dark:bg-white/[0.05] px-3 py-2">
              <div className="text-[10px] text-slate-500 dark:text-[#9c9fbe]">Model R²</div>
              <div className="font-bold">{activeForecast.rSquared}</div>
            </div>
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={activeForecast.points} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="ciGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b8df8" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#8b8df8" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} minTickGap={24} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0e1022",
                  border: "1px solid rgba(139,141,248,0.3)",
                  borderRadius: "12px",
                  color: "#fff",
                  fontSize: "12px",
                }}
              />
              <Area type="monotone" dataKey="upper" stroke="none" fill="url(#ciGrad)" name="Upper 95% CI" />
              <Line type="monotone" dataKey="predicted" stroke="#999bff" strokeDasharray="5 4" strokeWidth={2} dot={false} name="Forecast" />
              <Line type="monotone" dataKey="actual" stroke="#5848e8" strokeWidth={2.5} dot={false} name="Actual" connectNulls={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* What-If Simulator + Conversion Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Interactive What-If Simulator */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 shadow-xs space-y-5">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#635bff]" />
            <h2 className="text-sm font-bold">Interactive What-If ROI Simulator</h2>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-500 dark:text-[#9c9fbe]">Automation Coverage</span>
                <span className="font-bold text-[#5b4ce6] dark:text-[#a5a3ff]">{simAutoRate}%</span>
              </div>
              <input type="range" min={20} max={98} value={simAutoRate} onChange={(e) => setSimAutoRate(Number(e.target.value))} className="w-full accent-[#635bff]" />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-500 dark:text-[#9c9fbe]">AI Scoring Conversion Lift</span>
                <span className="font-bold text-[#5b4ce6] dark:text-[#a5a3ff]">+{simConvLift}%</span>
              </div>
              <input type="range" min={0} max={50} value={simConvLift} onChange={(e) => setSimConvLift(Number(e.target.value))} className="w-full accent-[#635bff]" />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-500 dark:text-[#9c9fbe]">Monthly Lead Volume</span>
                <span className="font-bold text-[#5b4ce6] dark:text-[#a5a3ff]">{simLeadVol.toLocaleString()}</span>
              </div>
              <input type="range" min={200} max={5000} step={100} value={simLeadVol} onChange={(e) => setSimLeadVol(Number(e.target.value))} className="w-full accent-[#635bff]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl bg-indigo-50 dark:bg-[#635bff]/15 p-4">
              <div className="text-[11px] text-slate-500 dark:text-[#9c9fbe]">Projected 90d Pipeline ARR</div>
              <div className="mt-1 text-2xl font-bold text-[#5b4ce6] dark:text-[#c5c4ff]">
                ${projected90dArr.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 p-4">
              <div className="text-[11px] text-slate-500 dark:text-[#9c9fbe]">Team Hours Reclaimed</div>
              <div className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-300">
                {projectedHours.toLocaleString()} hrs
              </div>
            </div>
          </div>
        </div>

        {/* Pipeline Funnel Chart */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 shadow-xs">
          <h2 className="text-sm font-bold mb-4">Pipeline Stage Conversion Funnel</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.funnel} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(148,163,184,0.2)" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis dataKey="stage" type="category" tick={{ fontSize: 11, fill: "#94a3b8" }} width={80} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0e1022",
                    border: "1px solid rgba(139,141,248,0.3)",
                    borderRadius: "10px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="cumulativeCount" fill="#635bff" radius={[0, 8, 8, 0]} name="Leads Reached" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Cohort Retention Heatmap */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 shadow-xs overflow-x-auto">
        <h2 className="text-sm font-bold mb-4">Weekly Cohort Retention Heatmap</h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-slate-400 border-b border-slate-100 dark:border-white/[0.06]">
              <th className="py-2 text-left">Cohort</th>
              <th className="py-2 text-left">Teams</th>
              {["W0", "W1", "W2", "W3", "W4", "W5"].map((w) => (
                <th key={w} className="py-2 text-center">{w}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
            {data.cohorts.map((row) => (
              <tr key={row.cohort}>
                <td className="py-2.5 font-semibold">{row.cohort}</td>
                <td className="py-2.5 text-slate-400">{row.size}</td>
                {row.weeks.map((pct, idx) => (
                  <td key={idx} className="p-1.5 text-center">
                    {pct === null ? (
                      <span className="text-slate-300 dark:text-white/15">—</span>
                    ) : (
                      <span
                        className="inline-block w-14 rounded-lg py-1 font-semibold text-white"
                        style={{
                          backgroundColor: `rgba(99, 91, 255, ${Math.max(0.25, pct / 105)})`,
                        }}
                      >
                        {pct}%
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* AI Anomaly Feed with 1-Click Auto-Remediate */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#635bff]" /> AI-Detected Anomalies & Auto-Remediation
          </h2>
        </div>

        <div className="space-y-3">
          {data.anomalies.map((an) => (
            <div
              key={an.id}
              className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-slate-100 dark:border-white/[0.07] p-4"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    an.severity === "CRITICAL"
                      ? "text-rose-500"
                      : an.severity === "HIGH"
                      ? "text-amber-500"
                      : "text-sky-500"
                  }`}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold">{an.title}</span>
                    <span className="rounded-md bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-bold">
                      {an.severity}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        an.status === "RESOLVED"
                          ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                          : "bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300"
                      }`}
                    >
                      {an.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-[#9497b5]">
                    {an.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {an.status !== "RESOLVED" && (
                  <button
                    type="button"
                    onClick={() => updateAnomaly(an.id, "RESOLVED")}
                    className="rounded-lg border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-semibold hover:border-emerald-500 cursor-pointer"
                  >
                    Resolve
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => autoRemediate(an.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5e54f0] px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110 cursor-pointer"
                >
                  <Workflow className="h-3.5 w-3.5" /> Auto-Remediate
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
