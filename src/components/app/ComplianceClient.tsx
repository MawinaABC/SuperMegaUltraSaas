"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ClipboardCheck,
  Download,
  Printer,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import type { CompliancePostureReport } from "@/lib/compliance-engine";

interface ComplianceApiPayload {
  workspaceName: string;
  generatedAt: string;
  signals: Record<string, unknown>;
  posture: CompliancePostureReport;
}

const FRAMEWORKS = ["ALL", "SOC 2", "ISO 27001", "GDPR", "HIPAA"] as const;

export function ComplianceClient() {
  const [data, setData] = useState<ComplianceApiPayload | null>(null);
  const [filter, setFilter] = useState<string>("ALL");

  useEffect(() => {
    fetch("/api/compliance")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json) setData(json);
      });
  }, []);

  function downloadEvidenceJson() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zifon-compliance-evidence-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-72 animate-pulse rounded-xl bg-slate-200 dark:bg-white/10" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/[0.06]" />
          ))}
        </div>
      </div>
    );
  }

  const { posture } = data;
  const visibleControls = posture.controls.filter((c) =>
    filter === "ALL" ? true : c.framework === filter
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <ClipboardCheck className="h-6 w-6 text-[#635bff]" /> Live Compliance & Evidence Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Automated live workspace posture audit across SOC 2 Type II, ISO 27001, GDPR, and HIPAA controls backed by real database evidence.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] px-3.5 py-2 text-xs font-semibold hover:border-[#635bff] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </button>
          <button
            type="button"
            onClick={downloadEvidenceJson}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export Auditor Evidence JSON
          </button>
        </div>
      </div>

      {/* Overall Score + 4 Framework Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="rounded-2xl border border-[#635bff]/35 bg-gradient-to-br from-[#635bff]/15 to-white dark:to-[#0c0d1b] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
            <span>Overall Readiness</span>
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="mt-2 text-4xl font-bold">{posture.overallScorePct}%</div>
          <div className="mt-2 text-[11px] text-slate-500 dark:text-[#9c9fbe]">
            {posture.passedControls} pass · {posture.warningControls} warn · {posture.failingControls} fail
          </div>
        </div>

        {posture.frameworks.map((fw) => (
          <div
            key={fw.name}
            className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">{fw.name}</span>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                {fw.scorePct}%
              </span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8b8df8] to-[#5848e8]"
                style={{ width: `${fw.scorePct}%` }}
              />
            </div>
            <div className="mt-2.5 text-[11px] text-slate-400">
              {fw.passed} / {fw.total} controls passing
            </div>
          </div>
        ))}
      </div>

      {/* Controls Matrix */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold">Automated Control Evidence ({visibleControls.length})</h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {FRAMEWORKS.map((fw) => (
              <button
                key={fw}
                type="button"
                onClick={() => setFilter(fw)}
                className={`rounded-lg px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                  filter === fw
                    ? "bg-[#635bff] text-white"
                    : "bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300"
                }`}
              >
                {fw}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {visibleControls.map((ctrl) => (
            <div
              key={ctrl.code}
              className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {ctrl.status === "PASS" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : ctrl.status === "WARN" ? (
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                  )}
                  <span className="font-mono text-xs font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
                    {ctrl.code}
                  </span>
                  <span className="rounded-md bg-slate-200/70 dark:bg-white/[0.07] px-2 py-0.5 text-[10px] font-bold">
                    {ctrl.framework}
                  </span>
                  <span className="text-xs font-bold">{ctrl.title}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-[#9c9fbe]">{ctrl.evidence}</p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    ctrl.status === "PASS"
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      : ctrl.status === "WARN"
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                      : "bg-rose-500/15 text-rose-500"
                  }`}
                >
                  {ctrl.status}
                </span>
                <Link
                  href={ctrl.remediationHref}
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0e1022] px-3 py-1.5 text-xs font-semibold hover:border-[#635bff]"
                >
                  Inspect <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
