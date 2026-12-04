"use client";

import React, { useEffect, useState } from "react";
import {
  DatabaseBackup,
  ShieldAlert,
  Download,
  CheckCircle2,
  Sliders,
  FileCheck2,
} from "lucide-react";

interface RetentionPolicy {
  auditLogDays: number;
  workflowRunDays: number;
  webhookEventDays: number;
  guardrailLogDays: number;
  autoPurgeEnabled: boolean;
}

interface ErasureItem {
  id: string;
  subjectEmail: string;
  recordsAnonymized: number;
  receiptHash: string;
  executedBy: string;
  status: string;
  createdAt: string;
}

export function GovernanceClient() {
  const [policy, setPolicy] = useState<RetentionPolicy>({
    auditLogDays: 365,
    workflowRunDays: 90,
    webhookEventDays: 60,
    guardrailLogDays: 180,
    autoPurgeEnabled: true,
  });
  const [erasures, setErasures] = useState<ErasureItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [compliance, setCompliance] = useState<{
    totalRecords: number;
    estimatedStorageKb: number;
    complianceGrade: string;
    summary: string;
  }>({ totalRecords: 0, estimatedStorageKb: 0, complianceGrade: "A+", summary: "" });
  const [subjectEmail, setSubjectEmail] = useState("");
  const [erasing, setErasing] = useState(false);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [backupChecksum, setBackupChecksum] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function loadGovernance() {
    const res = await fetch("/api/governance");
    if (res.ok) {
      const json = await res.json();
      if (json.policy) setPolicy(json.policy);
      setErasures(json.erasures ?? []);
      setCounts(json.counts ?? {});
      if (json.compliance) setCompliance(json.compliance);
    }
  }

  useEffect(() => {
    loadGovernance();
  }, []);

  async function savePolicy(e: React.FormEvent) {
    e.preventDefault();
    setSavingPolicy(true);
    const res = await fetch("/api/governance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(policy),
    });
    setSavingPolicy(false);
    if (res.ok) {
      notify("Data retention policies saved");
      await loadGovernance();
    }
  }

  async function executeErasure(e: React.FormEvent) {
    e.preventDefault();
    if (!subjectEmail.trim()) return;
    setErasing(true);
    const res = await fetch("/api/governance/erasure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subjectEmail }),
    });
    setErasing(false);
    if (res.ok) {
      const json = await res.json();
      setSubjectEmail("");
      notify(
        `GDPR Erasure completed (${json.request.recordsAnonymized} record(s) anonymized) · SHA-256 receipt issued`
      );
      await loadGovernance();
    }
  }

  async function exportBackupSnapshot() {
    setExporting(true);
    const res = await fetch("/api/governance/backup");
    setExporting(false);
    if (res.ok) {
      const json = await res.json();
      setBackupChecksum(json.integrityChecksum);
      const blob = new Blob([JSON.stringify(json, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `zifon-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify("Portable Workspace Backup Snapshot exported with SHA-256 checksum!");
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <DatabaseBackup className="h-6 w-6 text-[#635bff]" /> Data Governance, GDPR Erasure & Backups
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Configure table retention horizons, execute cryptographic GDPR Article 17 Right-to-Erasure requests, and export verified workspace backups.
          </p>
        </div>

        <button
          type="button"
          disabled={exporting}
          onClick={exportBackupSnapshot}
          className="shrink-0 whitespace-nowrap inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-[#5d50ee]/25 hover:opacity-95 disabled:opacity-60 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          {exporting ? "Generating Snapshot..." : "Download Workspace Backup (.json)"}
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Governed Telemetry Rows</div>
          <div className="mt-1 text-2xl font-bold">{compliance.totalRecords.toLocaleString()}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">~{compliance.estimatedStorageKb} KB footprint</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Retention Posture Grade</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {compliance.complianceGrade}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">GDPR Erasures Executed</div>
          <div className="mt-1 text-2xl font-bold text-[#635bff] dark:text-[#a8a6ff]">
            {erasures.length}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">CRM Subjects Monitored</div>
          <div className="mt-1 text-2xl font-bold">{counts.leads ?? 0}</div>
        </div>
      </div>

      {backupChecksum && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
            <FileCheck2 className="h-4 w-4" /> Last Backup SHA-256 Integrity Checksum:
          </span>
          <code className="font-mono text-[11px] text-emerald-800 dark:text-emerald-200 break-all">
            {backupChecksum}
          </code>
        </div>
      )}

      {/* 2-Column Retention Policy + GDPR Erasure */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <form
          onSubmit={savePolicy}
          className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-bold">
            <Sliders className="h-4 w-4 text-[#635bff]" /> Data Retention Horizons (Days)
          </div>
          <p className="text-xs text-slate-500 dark:text-[#8f92b2]">{compliance.summary}</p>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Audit Logs ({counts.auditLogs ?? 0} rows)
              </label>
              <input
                type="number"
                min={30}
                max={3650}
                value={policy.auditLogDays}
                onChange={(e) => setPolicy((p) => ({ ...p, auditLogDays: Number(e.target.value) }))}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Workflow Runs ({counts.workflowRuns ?? 0} rows)
              </label>
              <input
                type="number"
                min={7}
                max={365}
                value={policy.workflowRunDays}
                onChange={(e) =>
                  setPolicy((p) => ({ ...p, workflowRunDays: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Webhook Payloads ({counts.webhookEvents ?? 0} rows)
              </label>
              <input
                type="number"
                min={7}
                max={365}
                value={policy.webhookEventDays}
                onChange={(e) =>
                  setPolicy((p) => ({ ...p, webhookEventDays: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Guardrail Logs ({counts.guardrailIncidents ?? 0} rows)
              </label>
              <input
                type="number"
                min={14}
                max={730}
                value={policy.guardrailLogDays}
                onChange={(e) =>
                  setPolicy((p) => ({ ...p, guardrailLogDays: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={policy.autoPurgeEnabled}
                onChange={(e) =>
                  setPolicy((p) => ({ ...p, autoPurgeEnabled: e.target.checked }))
                }
                className="h-4 w-4 rounded accent-[#635bff]"
              />
              Enable nightly automated retention purge
            </label>
            <button
              type="submit"
              disabled={savingPolicy}
              className="shrink-0 whitespace-nowrap rounded-xl bg-[#635bff] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
            >
              {savingPolicy ? "Saving..." : "Save Retention Policy"}
            </button>
          </div>
        </form>

        {/* GDPR Article 17 Erasure */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold">
            <ShieldAlert className="h-4 w-4 text-rose-500" /> GDPR Article 17 Right-to-Erasure
          </div>
          <p className="text-xs text-slate-500 dark:text-[#8f92b2]">
            Cryptographically pseudonymizes matching CRM subject records and generates an immutable SHA-256 compliance receipt for DPO audits.
          </p>

          <form onSubmit={executeErasure} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="email"
              required
              value={subjectEmail}
              onChange={(e) => setSubjectEmail(e.target.value)}
              placeholder="data-subject@company.eu"
              className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2 text-xs outline-none focus:border-[#635bff]"
            />
            <button
              type="submit"
              disabled={erasing}
              className="shrink-0 whitespace-nowrap rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60 cursor-pointer"
            >
              {erasing ? "Anonymizing..." : "Execute Cryptographic Erasure"}
            </button>
          </form>

          <div className="space-y-2.5 pt-2">
            <div className="text-xs font-bold">Issued Erasure Compliance Receipts</div>
            {erasures.map((er) => (
              <div
                key={er.id}
                className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-3 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold truncate">{er.subjectEmail}</span>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                    {er.recordsAnonymized} anonymized · {er.status}
                  </span>
                </div>
                <div className="font-mono text-[10px] text-slate-400 truncate">
                  SHA-256 Receipt: {er.receiptHash}
                </div>
                <div className="text-[10px] text-slate-400">
                  Executed by {er.executedBy} · {new Date(er.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
