"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ScrollText,
  Search,
  RefreshCw,
  Download,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
} from "lucide-react";
import { exportLogsAsNdjson, type UnifiedLogEntry } from "@/lib/log-explorer";

const STREAMS = ["ALL", "WORKFLOW", "GUARDRAIL", "WEBHOOK", "AUDIT", "FINOPS"] as const;
const SEVERITIES = ["ALL", "INFO", "WARN", "ERROR"] as const;

export function LogExplorerClient() {
  const [entries, setEntries] = useState<UnifiedLogEntry[]>([]);
  const [facets, setFacets] = useState<{
    byStream: Record<string, number>;
    bySeverity: Record<string, number>;
  }>({ byStream: {}, bySeverity: {} });
  const [query, setQuery] = useState("");
  const [stream, setStream] = useState<string>("ALL");
  const [severity, setSeverity] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedTrace, setCopiedTrace] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (stream !== "ALL") params.set("stream", stream);
    if (severity !== "ALL") params.set("severity", severity);

    const res = await fetch(`/api/logs?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setEntries(data.entries ?? []);
      setFacets(data.facets ?? { byStream: {}, bySeverity: {} });
    }
    setLoading(false);
  }, [query, stream, severity]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadLogs();
    }, 150);
    return () => clearTimeout(t);
  }, [loadLogs]);

  function handleExportNdjson() {
    const content = exportLogsAsNdjson(entries);
    const blob = new Blob([content], { type: "application/x-ndjson" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zifon-logs-${new Date().toISOString().slice(0, 10)}.ndjson`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function copyTraceId(traceId: string) {
    navigator.clipboard.writeText(traceId);
    setCopiedTrace(traceId);
    setTimeout(() => setCopiedTrace(null), 1500);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <ScrollText className="h-6 w-6 text-[#635bff]" /> Unified Live Log Explorer
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Full-text distributed trace search across Workflow Runs, AI Guardrails, Webhooks, FinOps LLM Traces, and Compliance Audit Logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadLogs}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] px-3.5 py-2 text-xs font-semibold hover:border-[#635bff] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button
            type="button"
            onClick={handleExportNdjson}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export NDJSON
          </button>
        </div>
      </div>

      {/* Search + Facets Toolbar */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4 space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search trace IDs, workflows, emails, models, firewall payloads..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] pl-10 pr-4 py-2 text-xs outline-none focus:border-[#635bff]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {SEVERITIES.map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverity(sev)}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                  severity === sev
                    ? sev === "ERROR"
                      ? "bg-rose-600 text-white"
                      : sev === "WARN"
                      ? "bg-amber-500 text-white"
                      : "bg-[#635bff] text-white"
                    : "bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300"
                }`}
              >
                {sev} ({facets.bySeverity[sev] ?? 0})
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {STREAMS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStream(st)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                stream === st
                  ? "bg-[#635bff] text-white shadow-xs"
                  : "border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-slate-600 dark:text-slate-300 hover:border-[#635bff]/50"
              }`}
            >
              {st}{" "}
              <span className="opacity-75 font-mono">({facets.byStream[st] ?? 0})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Unified Log Stream Table */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.02] text-[10px] uppercase text-slate-400">
              <tr>
                <th className="py-2.5 px-3 w-7" />
                <th className="py-2.5 px-3 whitespace-nowrap">Stream</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Level</th>
                <th className="py-2.5 px-3">Event & Summary</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Trace ID</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-right">Latency</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    {loading ? "Loading live telemetry streams..." : "No matching log entries."}
                  </td>
                </tr>
              ) : (
                entries.map((entry) => {
                  const isOpen = expandedId === entry.id;
                  return (
                    <React.Fragment key={entry.id}>
                      <tr
                        onClick={() => setExpandedId(isOpen ? null : entry.id)}
                        className="hover:bg-slate-50 dark:hover:bg-white/[0.03] cursor-pointer transition"
                      >
                        <td className="py-2.5 px-3 text-slate-400">
                          {isOpen ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="rounded-md bg-[#635bff]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
                            {entry.stream}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              entry.severity === "ERROR"
                                ? "bg-rose-500/15 text-rose-500"
                                : entry.severity === "WARN"
                                ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                                : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                            }`}
                          >
                            {entry.severity}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 max-w-[340px]">
                          <div className="font-semibold truncate">{entry.title}</div>
                          <div className="text-[11px] text-slate-500 dark:text-[#8f92b2] truncate">
                            {entry.summary}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] whitespace-nowrap text-slate-500 dark:text-[#a8abcc]">
                          {entry.traceId}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap">
                          {entry.latencyMs !== null ? `${entry.latencyMs}ms` : "—"}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-400 whitespace-nowrap">
                          {new Date(entry.timestamp).toLocaleTimeString()}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-slate-50/90 dark:bg-[#070812]">
                          <td colSpan={7} className="p-4">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
                                Distributed Trace Inspector · {entry.traceId}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyTraceId(entry.traceId);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1 text-[10px] font-semibold hover:border-[#635bff] cursor-pointer"
                              >
                                {copiedTrace === entry.traceId ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-500" /> Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" /> Copy Trace ID
                                  </>
                                )}
                              </button>
                            </div>
                            <pre className="overflow-x-auto rounded-xl bg-slate-950 p-3.5 font-mono text-[11px] text-indigo-100 leading-relaxed">
                              {JSON.stringify(
                                {
                                  traceId: entry.traceId,
                                  stream: entry.stream,
                                  severity: entry.severity,
                                  actor: entry.actor,
                                  timestamp: entry.timestamp,
                                  metadata: entry.metadata,
                                },
                                null,
                                2
                              )}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
