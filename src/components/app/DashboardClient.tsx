"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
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
  Activity,
  Zap,
  DollarSign,
  AlertTriangle,
  Play,
  Download,
  RefreshCw,
  TrendingUp,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Sparkles,
  Share2,
  Radio,
  Copy,
  Check,
  X,
  ExternalLink,
} from "lucide-react";
import { formatCompactNumber, formatCurrency } from "@/lib/utils";

interface DashboardData {
  days: number;
  kpis: {
    totalIncoming: number;
    totalAutomated: number;
    automationRatePct: number;
    totalFailed: number;
    totalRevenue: number;
    totalHoursSaved: number;
    avgLatencyMs: number;
    openPipelineValue: number;
    activeLeadsCount: number;
    activeWorkflowsCount: number;
  };
  series: Array<{
    date: string;
    label: string;
    incomingOps: number;
    automatedRuns: number;
    revenue: number;
    hoursSaved: number;
    avgLatencyMs: number;
    failedRuns: number;
  }>;
  workflows: Array<{
    id: string;
    name: string;
    category: string;
    status: string;
    runCount: number;
    successRate: number;
    avgDurationMs: number;
  }>;
  openAnomalies: Array<{
    id: string;
    title: string;
    metric: string;
    severity: string;
    deviationPct: number;
  }>;
  realtimeFeed: Array<{
    id: string;
    kind: "workflow" | "webhook" | "audit";
    title: string;
    detail: string;
    status: string;
    timestamp: string;
  }>;
}

type MetricKey = "incomingOps" | "revenue" | "hoursSaved" | "avgLatencyMs";

export function DashboardClient({ workspaceName }: { workspaceName: string }) {
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [metricKey, setMetricKey] = useState<MetricKey>("incomingOps");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [runningWfId, setRunningWfId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareLinks, setShareLinks] = useState<
    Array<{ id: string; token: string; title: string; viewCount: number }>
  >([]);
  const [newShareTitle, setNewShareTitle] = useState("");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [preset, setPreset] = useState<"executive" | "sre" | "revops">("executive");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("zifon_dashboard_preset");
      if (saved === "executive" || saved === "sre" || saved === "revops") {
        setPreset(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  function selectPreset(next: "executive" | "sre" | "revops") {
    setPreset(next);
    if (next === "sre") setMetricKey("avgLatencyMs");
    else if (next === "revops") setMetricKey("revenue");
    else setMetricKey("incomingOps");
    try {
      localStorage.setItem("zifon_dashboard_preset", next);
    } catch {
      // ignore
    }
  }

  const loadData = useCallback(async (selectedDays: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/dashboard?days=${selectedDays}`);
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(days);
  }, [days, loadData]);

  // Real-time Server-Sent Events (SSE) subscription
  useEffect(() => {
    const es = new EventSource("/api/events/stream");
    es.addEventListener("connected", () => {
      setSseConnected(true);
    });
    es.addEventListener("workspace_event", (ev) => {
      try {
        const parsed = JSON.parse((ev as MessageEvent).data);
        setData((prev) =>
          prev
            ? {
                ...prev,
                realtimeFeed: [parsed, ...prev.realtimeFeed].slice(0, 14),
              }
            : prev
        );
      } catch {
        // ignore malformed sse event
      }
    });
    es.onerror = () => {
      setSseConnected(false);
    };
    return () => {
      es.close();
    };
  }, []);

  async function openShareModal() {
    setShareOpen(true);
    const res = await fetch("/api/share");
    if (res.ok) setShareLinks((await res.json()).links);
  }

  async function createShareLink(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/share", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newShareTitle.trim() || `${workspaceName} — Live Executive Status`,
      }),
    });
    if (res.ok) {
      setNewShareTitle("");
      const listRes = await fetch("/api/share");
      if (listRes.ok) setShareLinks((await listRes.json()).links);
      showToast("Public live status link published!");
    }
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleSimulateTraffic() {
    setSimulating(true);
    try {
      const res = await fetch("/api/dashboard/simulate", { method: "POST" });
      if (res.ok) {
        const json = await res.json();
        showToast(
          `Traffic burst simulated (+${json.metric.incomingOps} ops${
            json.workflowName ? ` & ran "${json.workflowName}"` : ""
          })`
        );
        await loadData(days);
      }
    } finally {
      setSimulating(false);
    }
  }

  async function handleQuickRun(wfId: string, wfName: string) {
    setRunningWfId(wfId);
    try {
      const res = await fetch(`/api/workflows/${wfId}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload: { source: "dashboard_quick_run", seats: 110 } }),
      });
      if (res.ok) {
        const json = await res.json();
        showToast(`Executed "${wfName}" in ${json.run.durationMs}ms`);
        await loadData(days);
      }
    } finally {
      setRunningWfId(null);
    }
  }

  function exportCsv() {
    if (!data) return;
    const headers = ["date", "incomingOps", "automatedRuns", "revenue", "hoursSaved", "avgLatencyMs", "failedRuns"];
    const rows = data.series.map((s) =>
      [s.date, s.incomingOps, s.automatedRuns, s.revenue, s.hoursSaved, s.avgLatencyMs, s.failedRuns].join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zifon-telemetry-${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!data && loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-64 rounded-xl bg-slate-200 dark:bg-white/10" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-slate-200 dark:bg-white/10" />
          ))}
        </div>
        <div className="h-80 rounded-2xl bg-slate-200 dark:bg-white/10" />
      </div>
    );
  }

  if (!data) return null;

  const kpiCards = [
    {
      label: "Incoming Operations",
      value: formatCompactNumber(data.kpis.totalIncoming),
      sub: `${data.kpis.activeWorkflowsCount} active pipelines`,
      delta: "+18.4%",
      positive: true,
      icon: Activity,
      tint: "bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300",
    },
    {
      label: "Automated Runs",
      value: formatCompactNumber(data.kpis.totalAutomated),
      sub: `${data.kpis.automationRatePct}% automation coverage`,
      delta: "+21.2%",
      positive: true,
      icon: Zap,
      tint: "bg-indigo-50 dark:bg-[#635bff]/20 text-[#5b4ce6] dark:text-[#a5a3ff]",
    },
    {
      label: "Active Pipeline Value",
      value: formatCurrency(data.kpis.openPipelineValue),
      sub: `${data.kpis.activeLeadsCount} AI-scored leads`,
      delta: "+14.8%",
      positive: true,
      icon: DollarSign,
      tint: "bg-blue-50 dark:bg-sky-500/15 text-blue-600 dark:text-sky-300",
    },
    {
      label: "Hours Reclaimed",
      value: `${data.kpis.totalHoursSaved.toLocaleString()}h`,
      sub: `${data.kpis.avgLatencyMs}ms avg latency · ${data.kpis.totalFailed} errors`,
      delta: "-24.5% err",
      positive: true,
      icon: Clock,
      tint: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#5b4ce6] px-4 py-3 text-xs font-semibold text-white shadow-xl shadow-[#5b4ce6]/35">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Command Center</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Live AI operations, telemetry & realtime execution stream for{" "}
            <span className="font-semibold text-slate-700 dark:text-white">
              {workspaceName}
            </span>
          </p>
          <div className="mt-2.5 inline-flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] p-0.5 text-[11px] font-semibold">
            {(
              [
                { id: "executive", label: "Executive View" },
                { id: "sre", label: "SRE Ops View" },
                { id: "revops", label: "RevOps View" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPreset(p.id)}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1 transition cursor-pointer ${
                  preset === p.id
                    ? "bg-[#5e54f0] text-white"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-semibold ${
              sseConnected
                ? "border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-slate-200 dark:border-white/10 text-slate-400"
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${sseConnected ? "animate-pulse" : ""}`} />
            {sseConnected ? "SSE Live" : "Connecting..."}
          </span>

          <button
            type="button"
            onClick={openShareModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0d0f20] px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#635bff]/50 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5 text-[#635bff]" /> Share Live Link
          </button>

          <button
            type="button"
            onClick={handleSimulateTraffic}
            disabled={simulating}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6b62f8] to-[#5648e6] px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#5d50ee]/30 transition hover:brightness-110 cursor-pointer disabled:opacity-60"
          >
            {simulating ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Simulate Live Traffic
          </button>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0d0f20] px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#635bff]/50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 shadow-xs transition hover:border-[#635bff]/40"
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.tint}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                  <TrendingUp className="h-3 w-3" /> {card.delta}
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight">
                {card.value}
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                {card.label}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400 dark:text-[#7f82a1]">
                {card.sub}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Chart + Realtime Stream */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.75fr_1fr] gap-5">
        {/* Operations & Telemetry Chart */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: "incomingOps", label: "Operations" },
                  { key: "revenue", label: "Revenue ($)" },
                  { key: "hoursSaved", label: "Hours Saved" },
                  { key: "avgLatencyMs", label: "Latency (ms)" },
                ] as Array<{ key: MetricKey; label: string }>
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setMetricKey(tab.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    metricKey === tab.key
                      ? "bg-[#5e54f0] text-white"
                      : "text-slate-500 dark:text-[#9497b5] hover:bg-slate-100 dark:hover:bg-white/5"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-white/[0.05] p-1 text-xs font-semibold">
              {([7, 30, 90] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                    days === d
                      ? "bg-white dark:bg-[#1a1c36] text-[#5b4ce6] dark:text-white shadow-xs"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#635bff" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#635bff" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.2)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={22}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                />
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
                  dataKey={metricKey}
                  stroke="#635bff"
                  strokeWidth={2.5}
                  fill="url(#dashAreaGrad)"
                  activeDot={{ r: 5, fill: "#635bff", stroke: "#fff", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Realtime Live Stream */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold">Realtime Event Stream</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            </div>
            <Link
              href="/app/security"
              className="text-[11px] font-semibold text-[#5b4ce6] dark:text-[#a5a3ff] hover:underline"
            >
              Audit log
            </Link>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto max-h-72 pr-1">
            {data.realtimeFeed.map((ev) => (
              <div
                key={ev.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        ev.status === "FAILED"
                          ? "bg-rose-500"
                          : ev.kind === "workflow"
                          ? "bg-emerald-500"
                          : ev.kind === "webhook"
                          ? "bg-sky-500"
                          : "bg-[#7c74ff]"
                      }`}
                    />
                    <span className="truncate text-xs font-semibold">{ev.title}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-[#8a8dab]">
                    {ev.detail}
                  </div>
                </div>
                <span className="shrink-0 text-[10px] text-slate-400">
                  {new Date(ev.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Active Workflows Quick-Run + Open Anomalies */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Quick-Run Workflows */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold">Top AI Workflows</h2>
            <Link
              href="/app/workflows"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5b4ce6] dark:text-[#a5a3ff] hover:underline"
            >
              Open Builder <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.workflows.slice(0, 4).map((wf) => (
              <div
                key={wf.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-white/[0.06] p-3 hover:border-[#635bff]/35 transition"
              >
                <div className="min-w-0">
                  <Link
                    href={`/app/workflows/${wf.id}`}
                    className="block truncate text-xs sm:text-sm font-semibold hover:text-[#5b4ce6] dark:hover:text-[#a5a3ff]"
                  >
                    {wf.name}
                  </Link>
                  <div className="text-[11px] text-slate-500 dark:text-[#8689a8]">
                    {wf.runCount.toLocaleString()} runs · {wf.successRate}% SLA · {wf.avgDurationMs}ms
                  </div>
                </div>
                <button
                  type="button"
                  disabled={runningWfId === wf.id}
                  onClick={() => handleQuickRun(wf.id, wf.name)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#5e54f0]/10 dark:bg-[#635bff]/20 px-3 py-1.5 text-xs font-semibold text-[#5b4ce6] dark:text-[#b8b6ff] hover:bg-[#5e54f0] hover:text-white transition cursor-pointer"
                >
                  <Play className="h-3 w-3" />
                  {runningWfId === wf.id ? "Running..." : "Run"}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Open Anomalies */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold">AI-Detected Anomalies</h2>
            <Link
              href="/app/analytics"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5b4ce6] dark:text-[#a5a3ff] hover:underline"
            >
              Analytics Studio <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {data.openAnomalies.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Zero open anomalies detected across your telemetry streams.
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.openAnomalies.map((an) => (
                <div
                  key={an.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-white/[0.06] p-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <AlertTriangle
                      className={`h-4 w-4 shrink-0 mt-0.5 ${
                        an.severity === "CRITICAL"
                          ? "text-rose-500"
                          : an.severity === "HIGH"
                          ? "text-amber-500"
                          : "text-sky-500"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs sm:text-sm font-semibold">
                        {an.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-[#8689a8]">
                        Metric: {an.metric} · Deviation {an.deviationPct > 0 ? "+" : ""}
                        {an.deviationPct}%
                      </div>
                    </div>
                  </div>
                  <Link
                    href="/app/analytics"
                    className="shrink-0 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1 text-[11px] font-semibold hover:border-[#635bff]"
                  >
                    Investigate
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Public Live Share Modal */}
      {shareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setShareOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0d0f20] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">Share Live Public Dashboard</h2>
                <p className="text-xs text-slate-400">
                  Publish a read-only obsidian executive status link for investors or customers.
                </p>
              </div>
              <button type="button" onClick={() => setShareOpen(false)} className="p-1 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={createShareLink} className="flex gap-2">
              <input
                value={newShareTitle}
                onChange={(e) => setNewShareTitle(e.target.value)}
                placeholder="Snapshot title (e.g. Q4 Board Live Status)"
                className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-xs outline-none focus:border-[#635bff]"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#5e54f0] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Publish
              </button>
            </form>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {shareLinks.map((lnk) => {
                const path = `/share/${lnk.token}`;
                return (
                  <div
                    key={lnk.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{lnk.title}</div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {path} · {lnk.viewCount} views
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(`${window.location.origin}${path}`);
                          setCopiedToken(lnk.token);
                          setTimeout(() => setCopiedToken(null), 1800);
                        }}
                        className="rounded-lg border border-slate-200 dark:border-white/10 p-1.5 cursor-pointer"
                      >
                        {copiedToken === lnk.token ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <Link
                        href={path}
                        target="_blank"
                        className="rounded-lg bg-[#5e54f0] p-1.5 text-white"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
