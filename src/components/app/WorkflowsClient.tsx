"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Workflow as WorkflowIcon,
  Plus,
  Play,
  Pause,
  Sparkles,
  Search,
  Clock,
  CheckCircle2,
  Trash2,
  ArrowRight,
  Layers,
  X,
  Wand2,
} from "lucide-react";
import { describeCron } from "@/lib/cron-parser";

interface WorkflowItem {
  id: string;
  name: string;
  description: string;
  category: string;
  status: string;
  triggerType: string;
  scheduleCron?: string | null;
  version: number;
  runCount: number;
  successRate: number;
  avgDurationMs: number;
  lastRunAt: string | null;
}

interface TemplateItem {
  id: string;
  name: string;
  description: string;
  category: string;
  triggerType: string;
}

export function WorkflowsClient() {
  const router = useRouter();
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [templateModal, setTemplateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [nlPrompt, setNlPrompt] = useState("");
  const [synthesizing, setSynthesizing] = useState(false);

  async function synthesizeWorkflow(e: React.FormEvent) {
    e.preventDefault();
    if (!nlPrompt.trim() || synthesizing) return;
    setSynthesizing(true);
    try {
      const res = await fetch("/api/workflows/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: nlPrompt }),
      });
      if (res.ok) {
        const json = await res.json();
        router.push(`/app/workflows/${json.workflow.id}`);
      }
    } finally {
      setSynthesizing(false);
    }
  }

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/workflows");
      if (res.ok) {
        const json = await res.json();
        setWorkflows(json.workflows);
        setTemplates(json.templates);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function createWorkflow(templateId?: string) {
    setCreating(true);
    try {
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(templateId ? { templateId } : { name: "New AI Automation Pipeline" }),
      });
      if (res.ok) {
        const json = await res.json();
        setTemplateModal(false);
        router.push(`/app/workflows/${json.workflow.id}`);
      }
    } finally {
      setCreating(false);
    }
  }

  async function toggleStatus(wf: WorkflowItem) {
    const nextStatus = wf.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    const res = await fetch(`/api/workflows/${wf.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setWorkflows((prev) =>
        prev.map((w) => (w.id === wf.id ? { ...w, status: nextStatus } : w))
      );
      notify(`"${wf.name}" set to ${nextStatus}`);
    }
  }

  async function runNow(wf: WorkflowItem) {
    setRunningId(wf.id);
    try {
      const res = await fetch(`/api/workflows/${wf.id}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload: { source: "workflows_gallery", seats: 140 } }),
      });
      if (res.ok) {
        const json = await res.json();
        notify(`Executed "${wf.name}" (${json.run.steps.length} steps in ${json.run.durationMs}ms)`);
        await load();
      }
    } finally {
      setRunningId(null);
    }
  }

  async function deleteWorkflow(wf: WorkflowItem) {
    const res = await fetch(`/api/workflows/${wf.id}`, { method: "DELETE" });
    if (res.ok) {
      setWorkflows((prev) => prev.filter((w) => w.id !== wf.id));
      notify(`Deleted "${wf.name}"`);
    }
  }

  const filtered = workflows.filter((w) => {
    const matchQ =
      w.name.toLowerCase().includes(search.toLowerCase()) ||
      w.description.toLowerCase().includes(search.toLowerCase()) ||
      w.category.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "ALL" || w.status === statusFilter;
    return matchQ && matchStatus;
  });

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#5b4ce6] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Workflow Automation Hub</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Design, trigger, and trace visual DAG automations powered by Zifon Neural Nodes.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setTemplateModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0d0f20] px-4 py-2.5 text-xs font-semibold hover:border-[#635bff]/50 cursor-pointer"
          >
            <Layers className="h-3.5 w-3.5 text-[#635bff]" /> Templates ({templates.length})
          </button>
          <button
            type="button"
            disabled={creating}
            onClick={() => createWorkflow()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6b62f8] to-[#5648e6] px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#5d50ee]/30 hover:brightness-110 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> New Workflow
          </button>
        </div>
      </div>

      {/* AI Prompt-to-DAG Workflow Generator */}
      <form
        onSubmit={synthesizeWorkflow}
        className="rounded-2xl border border-[#635bff]/30 bg-gradient-to-r from-indigo-50/80 via-white to-violet-50/70 dark:from-[#12142d] dark:via-[#0c0d1b] dark:to-[#141132] p-4 space-y-2.5"
      >
        <div className="flex items-center gap-2 text-xs font-bold text-[#5b4ce6] dark:text-[#c4c3ff]">
          <Wand2 className="h-4 w-4" /> Generate Visual Workflow from Plain English
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={nlPrompt}
            onChange={(e) => setNlPrompt(e.target.value)}
            placeholder="e.g. When a Stripe payment fails, score churn risk and alert #billing on Slack"
            className="flex-1 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#070812] px-4 py-2.5 text-xs sm:text-sm outline-none focus:border-[#635bff]"
          />
          <button
            type="submit"
            disabled={synthesizing || !nlPrompt.trim()}
            className="shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6b62f8] to-[#5648e6] px-5 py-2.5 text-xs font-semibold text-white shadow-md cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {synthesizing ? "Synthesizing DAG..." : "Synthesize Workflow"}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            "When a Stripe payment fails, score churn risk and notify #billing on Slack",
            "Every weekday morning summarize executive KPIs and email founders",
            "When an inbound lead arrives, lookup SOC 2 policy via RAG and update CRM",
          ].map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setNlPrompt(ex)}
              className="rounded-full border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/[0.03] px-2.5 py-0.5 text-[10px] text-slate-500 dark:text-[#9c9fbe] hover:border-[#635bff] cursor-pointer"
            >
              {ex}
            </button>
          ))}
        </div>
      </form>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workflows by name or category..."
            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] pl-10 pr-4 py-2.5 text-xs sm:text-sm outline-none focus:border-[#635bff]"
          />
        </div>
        <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] p-1 text-xs font-semibold">
          {["ALL", "ACTIVE", "PAUSED"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                statusFilter === st
                  ? "bg-[#5e54f0] text-white"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 rounded-2xl bg-slate-200 dark:bg-white/10" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((wf) => (
            <div
              key={wf.id}
              className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 shadow-xs flex flex-col justify-between hover:border-[#635bff]/45 transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-[#635bff]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#5b4ce6] dark:text-[#b8b6ff]">
                    <WorkflowIcon className="h-3 w-3" /> {wf.category}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleStatus(wf)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider cursor-pointer ${
                        wf.status === "ACTIVE"
                          ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                          : "bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300"
                      }`}
                    >
                      {wf.status === "ACTIVE" ? (
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      ) : (
                        <Pause className="h-2.5 w-2.5" />
                      )}
                      {wf.status}
                    </button>
                    <button
                      type="button"
                      aria-label="Delete workflow"
                      onClick={() => deleteWorkflow(wf)}
                      className="rounded-lg p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <Link
                  href={`/app/workflows/${wf.id}`}
                  className="text-base font-bold hover:text-[#5b4ce6] dark:hover:text-[#a5a3ff] transition"
                >
                  {wf.name}
                </Link>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-[#8f92b2] line-clamp-2 leading-relaxed">
                  {wf.description}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 dark:bg-white/[0.03] p-2.5 text-center">
                  <div>
                    <div className="text-xs font-bold">{wf.runCount.toLocaleString()}</div>
                    <div className="text-[10px] text-slate-400">Runs</div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      {wf.successRate}%
                    </div>
                    <div className="text-[10px] text-slate-400">SLA</div>
                  </div>
                  <div>
                    <div className="text-xs font-bold">{wf.avgDurationMs}ms</div>
                    <div className="text-[10px] text-slate-400">Latency</div>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 truncate">
                  <Clock className="h-3 w-3 shrink-0" /> v{wf.version} ·{" "}
                  {wf.scheduleCron ? describeCron(wf.scheduleCron) : wf.triggerType}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={runningId === wf.id}
                    onClick={() => runNow(wf)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-semibold hover:border-[#635bff] cursor-pointer"
                  >
                    <Play className="h-3 w-3 text-[#5b4ce6] dark:text-[#a5a3ff]" />
                    {runningId === wf.id ? "..." : "Run"}
                  </button>
                  <Link
                    href={`/app/workflows/${wf.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#5e54f0] px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110"
                  >
                    Studio <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Template Gallery Modal */}
      {templateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setTemplateModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0d0f20] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#635bff]" /> One-Click AI Workflow Templates
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#8f92b2]">
                  Instantly deploy battle-tested multi-node pipelines into your workspace.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTemplateModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="rounded-xl border border-slate-200 dark:border-white/10 p-4 flex flex-col justify-between hover:border-[#635bff]/50 transition"
                >
                  <div>
                    <span className="inline-block rounded-full bg-indigo-50 dark:bg-[#635bff]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#5b4ce6] dark:text-[#b8b6ff] mb-2">
                      {tpl.category} · {tpl.triggerType}
                    </span>
                    <h3 className="text-sm font-bold">{tpl.name}</h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-[#8f92b2]">
                      {tpl.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={creating}
                    onClick={() => createWorkflow(tpl.id)}
                    className="mt-4 w-full rounded-lg bg-[#5e54f0] py-2 text-xs font-semibold text-white hover:brightness-110 cursor-pointer"
                  >
                    Deploy Template
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
