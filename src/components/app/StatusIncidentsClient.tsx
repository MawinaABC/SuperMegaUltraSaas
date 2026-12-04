"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Radio,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  ExternalLink,
  Trash2,
  Clock,
} from "lucide-react";

interface StatusIncidentItem {
  id: string;
  title: string;
  severity: "MINOR" | "MAJOR" | "MAINTENANCE" | string;
  status: "INVESTIGATING" | "IDENTIFIED" | "MONITORING" | "RESOLVED" | string;
  component: string;
  message: string;
  createdAt: string;
  resolvedAt: string | null;
}

const COMPONENTS = [
  "Workflow Execution Engine",
  "Live Webhook Receiver",
  "RAG Semantic Search Cluster",
  "AI Prompt Studio",
  "AI Guardrails Firewall",
  "Public REST API v1",
];

export function StatusIncidentsClient() {
  const [incidents, setIncidents] = useState<StatusIncidentItem[]>([]);
  const [shareToken, setShareToken] = useState<string>("zifon-live-exec-demo");
  const [filter, setFilter] = useState<"ALL" | "OPEN" | "RESOLVED">("ALL");
  const [title, setTitle] = useState("");
  const [component, setComponent] = useState(COMPONENTS[0]);
  const [severity, setSeverity] = useState<"MINOR" | "MAJOR" | "MAINTENANCE">("MINOR");
  const [status, setStatus] = useState<"INVESTIGATING" | "MONITORING" | "RESOLVED">("INVESTIGATING");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function loadIncidents() {
    const res = await fetch("/api/incidents");
    if (res.ok) {
      const data = await res.json();
      setIncidents(data.incidents ?? []);
      if (data.primaryShareLink?.token) {
        setShareToken(data.primaryShareLink.token);
      }
    }
  }

  useEffect(() => {
    loadIncidents();
  }, []);

  async function createIncident(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSubmitting(true);
    const res = await fetch("/api/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, component, severity, status, message }),
    });
    setSubmitting(false);
    if (res.ok) {
      setTitle("");
      setMessage("");
      notify("Incident published to live public status page");
      await loadIncidents();
    }
  }

  async function updateStatus(id: string, nextStatus: string) {
    const res = await fetch(`/api/incidents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      notify(`Incident marked as ${nextStatus}`);
      await loadIncidents();
    }
  }

  async function deleteIncident(id: string) {
    const res = await fetch(`/api/incidents/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Incident deleted");
      await loadIncidents();
    }
  }

  const openNonMaintCount = incidents.filter(
    (i) => i.status !== "RESOLVED" && i.severity !== "MAINTENANCE"
  ).length;

  const filtered = incidents.filter((inc) => {
    if (filter === "OPEN") return inc.status !== "RESOLVED";
    if (filter === "RESOLVED") return inc.status === "RESOLVED";
    return true;
  });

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
            <Radio className="h-6 w-6 text-[#635bff]" /> Live Status & Incident Manager
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Publish incident advisories and maintenance windows that sync instantaneously to your public executive status pages.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
              openNonMaintCount > 0
                ? "bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30"
                : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                openNonMaintCount > 0 ? "bg-amber-400 animate-pulse" : "bg-emerald-400"
              }`}
            />
            {openNonMaintCount > 0
              ? `${openNonMaintCount} Active Incident${openNonMaintCount > 1 ? "s" : ""}`
              : "All Systems Operational"}
          </span>

          <Link
            href={`/share/${shareToken}`}
            target="_blank"
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-[#5d50ee]/25 hover:opacity-95"
          >
            Open Live Public Status <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Create Incident Form */}
      <form
        onSubmit={createIncident}
        className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <Plus className="h-4 w-4 text-[#635bff]" /> Publish Incident or Maintenance Window
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Incident title (e.g., EU-West Webhook Burst)"
            className="md:col-span-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2 text-xs outline-none focus:border-[#635bff]"
          />
          <select
            value={component}
            onChange={(e) => setComponent(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-3 py-2 text-xs outline-none focus:border-[#635bff]"
          >
            {COMPONENTS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as "MINOR" | "MAJOR" | "MAINTENANCE")}
              className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-2.5 py-2 text-xs outline-none focus:border-[#635bff]"
            >
              <option value="MINOR">Minor</option>
              <option value="MAJOR">Major</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "INVESTIGATING" | "MONITORING" | "RESOLVED")}
              className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-2.5 py-2 text-xs outline-none focus:border-[#635bff]"
            >
              <option value="INVESTIGATING">Investigating</option>
              <option value="MONITORING">Monitoring</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Customer-facing update summary & remediation details..."
            className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2 text-xs outline-none focus:border-[#635bff]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="shrink-0 whitespace-nowrap rounded-xl bg-[#635bff] px-5 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? "Publishing..." : "Publish Status Notice"}
          </button>
        </div>
      </form>

      {/* Filter Bar + Timeline */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="text-sm font-bold">Incident & Maintenance History ({filtered.length})</h2>
          <div className="flex items-center gap-1.5">
            {(["ALL", "OPEN", "RESOLVED"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  filter === f
                    ? "bg-[#635bff] text-white"
                    : "bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filtered.map((inc) => {
            const isResolved = inc.status === "RESOLVED";
            const isMaint = inc.severity === "MAINTENANCE";
            return (
              <div
                key={inc.id}
                className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {isMaint ? (
                      <Wrench className="h-4 w-4 text-sky-500 shrink-0" />
                    ) : isResolved ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                    )}
                    <span className="text-sm font-bold">{inc.title}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        inc.severity === "MAJOR"
                          ? "bg-rose-500/15 text-rose-500"
                          : inc.severity === "MAINTENANCE"
                          ? "bg-sky-500/15 text-sky-500"
                          : "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                      }`}
                    >
                      {inc.severity}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isResolved
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                          : "bg-[#635bff]/15 text-[#5b4ce6] dark:text-[#b4b2ff]"
                      }`}
                    >
                      {inc.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-[#a2a5c4] leading-relaxed">
                    {inc.message}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    <span>Component: {inc.component}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {new Date(inc.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!isResolved && inc.status !== "MONITORING" && (
                    <button
                      type="button"
                      onClick={() => updateStatus(inc.id, "MONITORING")}
                      className="shrink-0 whitespace-nowrap rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                    >
                      Mark Monitoring
                    </button>
                  )}
                  {!isResolved ? (
                    <button
                      type="button"
                      onClick={() => updateStatus(inc.id, "RESOLVED")}
                      className="shrink-0 whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      Resolve
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => updateStatus(inc.id, "INVESTIGATING")}
                      className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                    >
                      Reopen
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteIncident(inc.id)}
                    title="Delete incident"
                    className="rounded-lg border border-slate-200 dark:border-white/10 p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
