"use client";

import React, { useEffect, useState } from "react";
import { FileText, Plus, Download, Printer, Trash2, CheckCircle2 } from "lucide-react";

interface ReportItem {
  id: string;
  title: string;
  type: string;
  schedule: string;
  summaryJson: string;
  createdAt: string;
}

export function ReportsClient() {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [selected, setSelected] = useState<ReportItem | null>(null);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("EXECUTIVE");
  const [schedule, setSchedule] = useState("WEEKLY");
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/reports");
    if (res.ok) {
      const json = await res.json();
      setReports(json.reports);
      if (!selected && json.reports[0]) setSelected(json.reports[0]);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  async function generateReport(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || `${type} AI Operations Report`,
          type,
          schedule,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setTitle("");
        setSelected(json.report);
        notify("Live executive report generated!");
        await load();
      }
    } finally {
      setCreating(false);
    }
  }

  async function deleteReport(id: string) {
    const res = await fetch(`/api/reports/${id}`, { method: "DELETE" });
    if (res.ok) {
      if (selected?.id === id) setSelected(null);
      notify("Report deleted");
      await load();
    }
  }

  function downloadJson(report: ReportItem) {
    const blob = new Blob(
      [JSON.stringify({ ...report, summary: JSON.parse(report.summaryJson || "{}") }, null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.title.toLowerCase().replace(/\s+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const parsedSummary = selected ? (JSON.parse(selected.summaryJson || "{}") as Record<string, unknown>) : null;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#5b4ce6] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Executive Reports & Exports</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
          Snapshot live workspace ROI, pipeline forecasts, and compliance posture for leadership.
        </p>
      </div>

      {/* Generator Bar */}
      <form
        onSubmit={generateReport}
        className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4 flex flex-col md:flex-row gap-3"
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Report title (e.g. Monthly Board AI ROI Summary)"
          className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2 text-xs sm:text-sm outline-none focus:border-[#635bff]"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#121428] px-3 py-2 text-xs font-semibold outline-none"
        >
          <option value="EXECUTIVE">Executive ROI</option>
          <option value="PIPELINE">Sales Pipeline</option>
          <option value="ANOMALY">Reliability & Anomalies</option>
        </select>
        <select
          value={schedule}
          onChange={(e) => setSchedule(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#121428] px-3 py-2 text-xs font-semibold outline-none"
        >
          <option value="ON_DEMAND">On-Demand</option>
          <option value="DAILY">Daily Digest</option>
          <option value="WEEKLY">Weekly Digest</option>
          <option value="MONTHLY">Monthly Board</option>
        </select>
        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5e54f0] px-5 py-2 text-xs font-semibold text-white hover:brightness-110 cursor-pointer"
        >
          <Plus className="h-4 w-4" /> {creating ? "Generating..." : "Generate Live Report"}
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5">
        {/* Saved Reports List */}
        <div className="space-y-2.5">
          {reports.map((r) => (
            <div
              key={r.id}
              onClick={() => setSelected(r)}
              className={`rounded-2xl border p-4 cursor-pointer transition ${
                selected?.id === r.id
                  ? "border-[#635bff] bg-indigo-50/50 dark:bg-[#635bff]/15"
                  : "border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] hover:border-[#635bff]/40"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#635bff]" />
                  <span className="text-xs font-bold">{r.title}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteReport(r.id);
                  }}
                  className="text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                <span>{r.type} · {r.schedule}</span>
                <span>{new Date(r.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Printable Report Preview */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-6">
          {selected && parsedSummary ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/10">
                <div>
                  <span className="rounded-full bg-indigo-50 dark:bg-[#635bff]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#5b4ce6] dark:text-[#b8b6ff]">
                    {selected.type} · {selected.schedule}
                  </span>
                  <h2 className="mt-2 text-xl font-bold">{selected.title}</h2>
                  <p className="text-xs text-slate-400">
                    Generated {new Date(selected.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => downloadJson(selected)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#5e54f0] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print / PDF
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {Object.entries(parsedSummary)
                  .filter(([k]) => k !== "generatedAt")
                  .map(([key, val]) => (
                    <div
                      key={key}
                      className="rounded-xl border border-slate-100 dark:border-white/[0.07] bg-slate-50/70 dark:bg-white/[0.03] p-4"
                    >
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        {key.replace(/([A-Z])/g, " $1")}
                      </div>
                      <div className="mt-1 text-lg font-bold text-[#5b4ce6] dark:text-[#c5c4ff]">
                        {typeof val === "number" ? val.toLocaleString() : String(val)}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <div className="py-16 text-center text-xs text-slate-400">
              Select or generate a report to preview and export.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
