"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Play,
  Pause,
  CheckCircle2,
  Clock,
  Plus,
  ExternalLink,
} from "lucide-react";

interface ScheduledWorkflowItem {
  id: string;
  name: string;
  category: string;
  status: string;
  scheduleCron: string;
  cronDescription: string;
  nextRuns: string[];
  runCount: number;
  successRate: number;
  avgDurationMs: number;
}

interface UnscheduledWorkflowItem {
  id: string;
  name: string;
}

interface QueueRunItem {
  id: string;
  workflowId: string;
  workflowName: string;
  status: string;
  triggeredBy: string;
  durationMs: number;
  tokensUsed: number;
  startedAt: string;
}

export function SchedulesClient() {
  const [scheduled, setScheduled] = useState<ScheduledWorkflowItem[]>([]);
  const [unscheduled, setUnscheduled] = useState<UnscheduledWorkflowItem[]>([]);
  const [recentRuns, setRecentRuns] = useState<QueueRunItem[]>([]);
  const [cronDrafts, setCronDrafts] = useState<Record<string, string>>({});
  const [attachWfId, setAttachWfId] = useState("");
  const [attachCron, setAttachCron] = useState("0 */2 * * *");
  const [runningId, setRunningId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function loadSchedules() {
    const res = await fetch("/api/schedules");
    if (res.ok) {
      const json = await res.json();
      const sList: ScheduledWorkflowItem[] = json.scheduledWorkflows ?? [];
      const uList: UnscheduledWorkflowItem[] = json.unscheduledWorkflows ?? [];
      setScheduled(sList);
      setUnscheduled(uList);
      setRecentRuns(json.recentRuns ?? []);
      const drafts: Record<string, string> = {};
      for (const s of sList) drafts[s.id] = s.scheduleCron;
      setCronDrafts(drafts);
      if (!attachWfId && uList[0]) setAttachWfId(uList[0].id);
    }
  }

  useEffect(() => {
    loadSchedules();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveCron(id: string, scheduleCron: string) {
    const res = await fetch(`/api/schedules/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduleCron }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Invalid cron expression");
      return;
    }
    notify(`Schedule updated: ${data.workflow.cronDescription}`);
    await loadSchedules();
  }

  async function toggleStatus(wf: ScheduledWorkflowItem) {
    const next = wf.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    const res = await fetch(`/api/schedules/${wf.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      notify(`${wf.name} ${next === "ACTIVE" ? "resumed" : "paused"}`);
      await loadSchedules();
    }
  }

  async function triggerNow(wf: ScheduledWorkflowItem) {
    setRunningId(wf.id);
    const res = await fetch(`/api/workflows/${wf.id}/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: { event: "cron.manual_trigger", cron: wf.scheduleCron } }),
    });
    setRunningId(null);
    if (res.ok) {
      const data = await res.json();
      notify(`Executed "${wf.name}" in ${data.run.durationMs}ms (${data.run.status})`);
      await loadSchedules();
    }
  }

  async function attachNewSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!attachWfId || !attachCron.trim()) return;
    await saveCron(attachWfId, attachCron);
  }

  const activeCount = scheduled.filter((s) => s.status === "ACTIVE").length;
  const pausedCount = scheduled.filter((s) => s.status !== "ACTIVE").length;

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
          <CalendarClock className="h-6 w-6 text-[#635bff]" /> Scheduled Cron Jobs & Queue Monitor
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
          Manage recurring 5-field UTC cron pipelines, preview exact next 5 execution timestamps, pause/resume schedules, or trigger immediate runs.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Scheduled Pipelines</div>
          <div className="mt-1 text-2xl font-bold">{scheduled.length}</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Active Cron Jobs</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {activeCount}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Paused Jobs</div>
          <div className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">
            {pausedCount}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Recent Queue Runs</div>
          <div className="mt-1 text-2xl font-bold text-[#635bff] dark:text-[#a8a6ff]">
            {recentRuns.length}
          </div>
        </div>
      </div>

      {/* Attach Cron Schedule to Any Workflow */}
      {unscheduled.length > 0 && (
        <form
          onSubmit={attachNewSchedule}
          className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3"
        >
          <span className="text-xs font-bold whitespace-nowrap">Attach Cron Schedule:</span>
          <select
            value={attachWfId}
            onChange={(e) => setAttachWfId(e.target.value)}
            className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-3 pr-7 py-2 text-xs outline-none focus:border-[#635bff]"
          >
            {unscheduled.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
          <input
            value={attachCron}
            onChange={(e) => setAttachCron(e.target.value)}
            placeholder="0 */2 * * *"
            className="w-full md:w-40 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 font-mono text-xs outline-none focus:border-[#635bff]"
          />
          <button
            type="submit"
            className="shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#635bff] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Schedule
          </button>
        </form>
      )}

      {/* Scheduled Jobs List */}
      <div className="space-y-4">
        {scheduled.map((wf) => (
          <div
            key={wf.id}
            className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-3.5"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold">{wf.name}</h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      wf.status === "ACTIVE"
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                        : "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                    }`}
                  >
                    {wf.status}
                  </span>
                  <span className="rounded-md bg-[#635bff]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#5b4ce6] dark:text-[#b4b2ff]">
                    {wf.cronDescription}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {wf.runCount.toLocaleString()} runs · {wf.successRate}% SLA · Avg {wf.avgDurationMs}ms
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={cronDrafts[wf.id] ?? wf.scheduleCron}
                  onChange={(e) =>
                    setCronDrafts((prev) => ({ ...prev, [wf.id]: e.target.value }))
                  }
                  className="w-36 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-2.5 py-1.5 font-mono text-xs outline-none focus:border-[#635bff]"
                />
                <button
                  type="button"
                  onClick={() => saveCron(wf.id, cronDrafts[wf.id] ?? wf.scheduleCron)}
                  className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-semibold hover:border-[#635bff] cursor-pointer"
                >
                  Save Cron
                </button>
                <button
                  type="button"
                  onClick={() => toggleStatus(wf)}
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-semibold hover:border-[#635bff] cursor-pointer"
                >
                  {wf.status === "ACTIVE" ? (
                    <>
                      <Pause className="h-3 w-3" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" /> Resume
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={runningId === wf.id}
                  onClick={() => triggerNow(wf)}
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  <Play className="h-3 w-3" /> {runningId === wf.id ? "Running..." : "Run Now"}
                </button>
              </div>
            </div>

            {/* Next 5 Scheduled Runs */}
            <div className="pt-2 border-t border-slate-100 dark:border-white/[0.07]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Next 5 Scheduled UTC Executions
              </div>
              <div className="flex flex-wrap gap-2">
                {wf.nextRuns.map((iso) => (
                  <span
                    key={iso}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-2.5 py-1 font-mono text-[11px]"
                  >
                    <Clock className="h-3 w-3 text-[#635bff]" />
                    {iso.replace("T", " ").slice(0, 16)} UTC
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Execution Queue */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5">
        <h2 className="text-sm font-bold mb-3">Recent Execution Queue Feed</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-400">
              <tr>
                <th className="py-2 px-3">Workflow</th>
                <th className="py-2 px-3 whitespace-nowrap">Status</th>
                <th className="py-2 px-3 whitespace-nowrap">Trigger</th>
                <th className="py-2 px-3 whitespace-nowrap text-right">Duration</th>
                <th className="py-2 px-3 whitespace-nowrap text-right">Started</th>
                <th className="py-2 px-3 whitespace-nowrap text-right">Studio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {recentRuns.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 px-3 font-semibold">{r.workflowName}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                      {r.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono whitespace-nowrap text-slate-500">
                    {r.triggeredBy}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap">
                    {r.durationMs}ms
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-400 whitespace-nowrap">
                    {new Date(r.startedAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <Link
                      href={`/app/workflows/${r.workflowId}`}
                      className="inline-flex items-center gap-1 text-[#5b4ce6] dark:text-[#b4b2ff] font-semibold hover:underline"
                    >
                      Inspect <ExternalLink className="h-3 w-3" />
                    </Link>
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
