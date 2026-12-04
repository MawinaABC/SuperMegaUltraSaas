"use client";

import React, { useEffect, useState } from "react";
import { Flag, Plus, Play, CheckCircle2, Trash2, X, Sliders } from "lucide-react";

interface FlagItem {
  id: string;
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  rolloutPct: number;
  rulesJson: string;
  evaluationsCount: number;
}

interface EvalRow {
  key: string;
  name: string;
  enabled: boolean;
  bucket: number;
  rolloutPct: number;
  reason: string;
}

export function FlagsClient() {
  const [flags, setFlags] = useState<FlagItem[]>([]);
  const [evalCtx, setEvalCtx] = useState({
    userId: "usr_enterprise_42",
    email: "cto@zifon.ai",
    plan: "BUSINESS",
    region: "EU-West",
  });
  const [evalResults, setEvalResults] = useState<EvalRow[]>([]);
  const [evaluating, setEvaluating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [newFlag, setNewFlag] = useState({ name: "", description: "", rolloutPct: 50 });
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  async function loadFlags() {
    const res = await fetch("/api/flags");
    if (res.ok) setFlags((await res.json()).flags);
  }

  async function runEvaluator() {
    setEvaluating(true);
    try {
      const res = await fetch("/api/flags/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(evalCtx),
      });
      if (res.ok) {
        const json = await res.json();
        setEvalResults(json.evaluations);
      }
    } finally {
      setEvaluating(false);
    }
  }

  useEffect(() => {
    loadFlags();
    runEvaluator();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function updateFlag(id: string, patch: { enabled?: boolean; rolloutPct?: number }) {
    const res = await fetch(`/api/flags/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await loadFlags();
      await runEvaluator();
      notify("Feature flag updated live!");
    }
  }

  async function createFlag(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/flags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newFlag),
    });
    if (res.ok) {
      setCreateOpen(false);
      setNewFlag({ name: "", description: "", rolloutPct: 50 });
      notify("Feature flag created!");
      await loadFlags();
      await runEvaluator();
    }
  }

  async function deleteFlag(id: string) {
    const res = await fetch(`/api/flags/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Flag deleted");
      await loadFlags();
      await runEvaluator();
    }
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#5b4ce6] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Feature Flags & Progressive Rollouts</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Deterministic FNV-1a consistent hashing rollouts, targeting rules, and instant kill switches.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6b62f8] to-[#5648e6] px-4 py-2.5 text-xs font-semibold text-white shadow-md cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Create Flag
        </button>
      </div>

      {/* Flags Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {flags.map((f) => {
          let rules: Array<{ attribute: string; operator: string; value: string }> = [];
          try {
            rules = JSON.parse(f.rulesJson || "[]");
          } catch {
            rules = [];
          }
          return (
            <div
              key={f.id}
              className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-3.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Flag className="h-4 w-4 text-[#635bff] shrink-0" />
                    <span className="text-sm font-bold">{f.name}</span>
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                    {f.key} · {f.evaluationsCount.toLocaleString()} evals
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateFlag(f.id, { enabled: !f.enabled })}
                    className={`rounded-full px-3 py-1 text-[10px] font-bold cursor-pointer ${
                      f.enabled
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-200 dark:bg-white/10 text-slate-500"
                    }`}
                  >
                    {f.enabled ? "ON" : "OFF"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFlag(f.id)}
                    className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-[#9497b5]">{f.description}</p>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400 inline-flex items-center gap-1">
                    <Sliders className="h-3 w-3" /> Consistent Hash Rollout
                  </span>
                  <span className="font-bold text-[#5b4ce6] dark:text-[#b8b6ff]">
                    {f.rolloutPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={f.rolloutPct}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setFlags((prev) =>
                      prev.map((item) =>
                        item.id === f.id ? { ...item, rolloutPct: val } : item
                      )
                    );
                  }}
                  onMouseUp={(e) =>
                    updateFlag(f.id, { rolloutPct: Number((e.target as HTMLInputElement).value) })
                  }
                  onTouchEnd={(e) =>
                    updateFlag(f.id, { rolloutPct: Number((e.target as HTMLInputElement).value) })
                  }
                  className="w-full accent-[#635bff]"
                />
              </div>

              {rules.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {rules.map((r, idx) => (
                    <span
                      key={idx}
                      className="rounded-md bg-indigo-50 dark:bg-[#635bff]/15 px-2 py-0.5 font-mono text-[10px] text-[#5b4ce6] dark:text-[#c4c3ff]"
                    >
                      IF {r.attribute} {r.operator} &ldquo;{r.value}&rdquo;
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Live Deterministic SDK Evaluator */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold">Live Deterministic SDK Flag Evaluator</h2>
          <button
            type="button"
            disabled={evaluating}
            onClick={runEvaluator}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#5e54f0] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" /> {evaluating ? "Evaluating..." : "Evaluate Context"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            value={evalCtx.userId}
            onChange={(e) => setEvalCtx({ ...evalCtx, userId: e.target.value })}
            placeholder="userId"
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-xs font-mono outline-none"
          />
          <input
            value={evalCtx.email}
            onChange={(e) => setEvalCtx({ ...evalCtx, email: e.target.value })}
            placeholder="email"
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-xs font-mono outline-none"
          />
          <select
            value={evalCtx.plan}
            onChange={(e) => setEvalCtx({ ...evalCtx, plan: e.target.value })}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#121428] px-3 py-2 text-xs font-semibold outline-none"
          >
            <option value="STARTER">STARTER</option>
            <option value="PRO">PRO</option>
            <option value="BUSINESS">BUSINESS</option>
          </select>
          <input
            value={evalCtx.region}
            onChange={(e) => setEvalCtx({ ...evalCtx, region: e.target.value })}
            placeholder="region (e.g. EU-West)"
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-xs font-mono outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-400">
              <tr>
                <th className="py-2.5 px-3">Flag Key</th>
                <th className="py-2.5 px-3">Hash Bucket</th>
                <th className="py-2.5 px-3">Result</th>
                <th className="py-2.5 px-3">Evaluation Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {evalResults.map((r) => (
                <tr key={r.key}>
                  <td className="py-2.5 px-3 font-mono font-bold">{r.key}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-400">{r.bucket}/99</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        r.enabled
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                          : "bg-slate-200 dark:bg-white/10 text-slate-500"
                      }`}
                    >
                      {r.enabled ? "ENABLED" : "DISABLED"}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-500 dark:text-[#9c9fbe]">{r.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Flag Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={createFlag}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0d0f20] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Create Feature Flag</h2>
              <button type="button" onClick={() => setCreateOpen(false)}><X className="h-4 w-4" /></button>
            </div>
            <input
              required
              value={newFlag.name}
              onChange={(e) => setNewFlag({ ...newFlag, name: e.target.value })}
              placeholder="Flag Name (e.g. Autonomous Billing Guard)"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-xs outline-none"
            />
            <textarea
              rows={2}
              value={newFlag.description}
              onChange={(e) => setNewFlag({ ...newFlag, description: e.target.value })}
              placeholder="What does this rollout control?"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-3 text-xs outline-none"
            />
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Initial Rollout</span>
                <strong>{newFlag.rolloutPct}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={newFlag.rolloutPct}
                onChange={(e) => setNewFlag({ ...newFlag, rolloutPct: Number(e.target.value) })}
                className="w-full accent-[#635bff]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-semibold cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-xl bg-[#5e54f0] px-5 py-2 text-xs font-semibold text-white cursor-pointer">Create Flag</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
