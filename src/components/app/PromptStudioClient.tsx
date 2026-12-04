"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Sparkles,
  Plus,
  Save,
  Play,
  Trophy,
  Trash2,
  CheckCircle2,
  Cpu,
  Clock,
  Sliders,
} from "lucide-react";
import { extractTemplateVariables } from "@/lib/prompt-engine";

interface BenchmarkRecord {
  id: string;
  modelA: string;
  modelB: string;
  outputA: string;
  outputB: string;
  latencyAMs: number;
  latencyBMs: number;
  scoreA: number;
  scoreB: number;
  winner: string;
  createdAt: string;
}

interface PromptItem {
  id: string;
  name: string;
  category: string;
  systemPrompt: string;
  userTemplate: string;
  model: string;
  temperature: number;
  version: number;
  avgLatencyMs: number;
  avgScore: number;
  runCount: number;
  benchmarks: BenchmarkRecord[];
}

const MODELS = [
  { id: "zifon-neural-v4", label: "Zifon Neural v4 (Balanced)" },
  { id: "zifon-ops-fast", label: "Zifon Ops Fast (Sub-100ms)" },
  { id: "zifon-reasoner-pro", label: "Zifon Reasoner Pro (Deep)" },
];

export function PromptStudioClient() {
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Sales AI");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [userTemplate, setUserTemplate] = useState("");
  const [temperature, setTemperature] = useState(0.3);
  const [modelA, setModelA] = useState("zifon-neural-v4");
  const [modelB, setModelB] = useState("zifon-reasoner-pro");
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [activeBenchmark, setActiveBenchmark] = useState<BenchmarkRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  function hydrateEditor(item: PromptItem) {
    setSelectedId(item.id);
    setName(item.name);
    setCategory(item.category);
    setSystemPrompt(item.systemPrompt);
    setUserTemplate(item.userTemplate);
    setTemperature(item.temperature);
    setModelA(item.model || "zifon-neural-v4");
    setActiveBenchmark(item.benchmarks[0] ?? null);
    const vars = extractTemplateVariables(item.userTemplate);
    const defaults: Record<string, string> = {};
    for (const v of vars) {
      defaults[v] =
        v === "company"
          ? "QuantumPay"
          : v === "seats"
          ? "180"
          : v === "name"
          ? "Marcus Sterling"
          : v === "role"
          ? "CTO"
          : v === "region"
          ? "EU-West"
          : v === "deviation"
          ? "+44%"
          : v === "metric"
          ? "avgLatencyMs"
          : `sample_${v}`;
    }
    setVariables(defaults);
  }

  async function loadPrompts(keepSelectedId?: string) {
    const res = await fetch("/api/prompts");
    if (res.ok) {
      const json = await res.json();
      setPrompts(json.prompts);
      const target =
        json.prompts.find((p: PromptItem) => p.id === (keepSelectedId ?? selectedId)) ??
        json.prompts[0];
      if (target) hydrateEditor(target);
    }
  }

  useEffect(() => {
    loadPrompts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const detectedVars = useMemo(
    () => extractTemplateVariables(userTemplate),
    [userTemplate]
  );

  async function createPrompt() {
    const res = await fetch("/api/prompts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "New AI Agent Prompt",
        category: "Custom AI",
        systemPrompt: "You are a concise, accurate enterprise AI operations assistant.",
        userTemplate: "Analyze {{company}} with {{seats}} seats and recommend next step for {{goal}}.",
      }),
    });
    if (res.ok) {
      const json = await res.json();
      notify("Created new prompt template");
      await loadPrompts(json.prompt.id);
    }
  }

  async function savePrompt() {
    if (!selectedId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/prompts/${selectedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          category,
          systemPrompt,
          userTemplate,
          model: modelA,
          temperature,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        notify(`Saved "${json.prompt.name}" (v${json.prompt.version})`);
        await loadPrompts(selectedId);
      }
    } finally {
      setSaving(false);
    }
  }

  async function runBenchmark() {
    if (!selectedId) return;
    setRunning(true);
    try {
      const res = await fetch(`/api/prompts/${selectedId}/benchmark`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemPrompt,
          userTemplate,
          variables,
          modelA,
          modelB,
          temperature,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setActiveBenchmark(json.benchmark);
        notify(`Benchmark complete — Winner: ${json.benchmark.winner}`);
        await loadPrompts(selectedId);
      }
    } finally {
      setRunning(false);
    }
  }

  async function deletePrompt(id: string) {
    const res = await fetch(`/api/prompts/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Prompt deleted");
      await loadPrompts();
    }
  }

  const activePrompt = prompts.find((p) => p.id === selectedId) ?? null;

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
          <h1 className="text-2xl font-bold tracking-tight">AI Prompt Studio & A/B Benchmark Arena</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Version system prompts, interpolate dynamic variables, and benchmark neural models side-by-side.
          </p>
        </div>

        <button
          type="button"
          onClick={createPrompt}
          className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6b62f8] to-[#5648e6] px-4 py-2.5 text-xs font-semibold text-white shadow-md cursor-pointer"
        >
          <Plus className="h-4 w-4 shrink-0" /> New Prompt Template
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-5">
        {/* Template Library Sidebar */}
        <aside className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4 space-y-2.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
            Prompt Library ({prompts.length})
          </div>
          {prompts.map((p) => (
            <div
              key={p.id}
              onClick={() => hydrateEditor(p)}
              className={`group rounded-xl border p-3 cursor-pointer transition ${
                p.id === selectedId
                  ? "border-[#635bff] bg-indigo-50/50 dark:bg-[#635bff]/15"
                  : "border-slate-100 dark:border-white/[0.06] hover:border-[#635bff]/40"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold">{p.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {p.category} · v{p.version} · {p.avgScore}/100
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deletePrompt(p.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </aside>

        {/* Right Split Workbench */}
        {activePrompt && (
          <div className="space-y-5">
            {/* Prompt Editor Card */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="flex-1 min-w-[200px] bg-transparent text-base font-bold outline-none focus:underline"
                />
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-slate-100 dark:bg-white/10 px-2 py-1 text-[11px] font-semibold">
                    v{activePrompt.version} · {activePrompt.runCount} runs
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={savePrompt}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs font-semibold hover:border-[#635bff] cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" /> {saving ? "Saving..." : "Save"}
                  </button>
                  <button
                    type="button"
                    disabled={running}
                    onClick={runBenchmark}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6b62f8] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-md cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" /> {running ? "Benchmarking..." : "Run A/B Benchmark"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    System Instructions
                  </label>
                  <textarea
                    rows={4}
                    value={systemPrompt}
                    onChange={(e) => setSystemPrompt(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#070812] p-3 text-xs leading-relaxed outline-none focus:border-[#635bff]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    User Template (use {"{{variable}}"})
                  </label>
                  <textarea
                    rows={4}
                    value={userTemplate}
                    onChange={(e) => setUserTemplate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#070812] p-3 font-mono text-xs leading-relaxed outline-none focus:border-[#635bff]"
                  />
                </div>
              </div>

              {/* Dynamic Variable Inputs + Model Pickers */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Variant A Model
                  </label>
                  <select
                    value={modelA}
                    onChange={(e) => setModelA(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#121428] px-3 py-2 text-xs font-semibold outline-none"
                  >
                    {MODELS.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Variant B Model
                  </label>
                  <select
                    value={modelB}
                    onChange={(e) => setModelB(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#121428] px-3 py-2 text-xs font-semibold outline-none"
                  >
                    {MODELS.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1"><Sliders className="h-3 w-3" /> Temperature</span>
                    <span className="font-mono text-[#5b4ce6] dark:text-[#a5a3ff]">{temperature}</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.1}
                    value={temperature}
                    onChange={(e) => setTemperature(Number(e.target.value))}
                    className="w-full accent-[#635bff] mt-1.5"
                  />
                </div>
              </div>

              {detectedVars.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="text-[11px] font-bold text-slate-400">
                    Test Input Variables ({detectedVars.length} detected)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {detectedVars.map((v) => (
                      <div key={v}>
                        <span className="block text-[10px] font-mono text-[#5b4ce6] dark:text-[#b8b6ff] mb-0.5">
                          {`{{${v}}}`}
                        </span>
                        <input
                          value={variables[v] ?? ""}
                          onChange={(e) =>
                            setVariables((prev) => ({ ...prev, [v]: e.target.value }))
                          }
                          className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-2.5 py-1.5 text-xs outline-none focus:border-[#635bff]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Side-by-Side A/B Benchmark Arena */}
            {activeBenchmark ? (
              <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#635bff]" /> Side-by-Side Benchmark Scorecard
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-300">
                    <Trophy className="h-3.5 w-3.5" /> Winner: {activeBenchmark.winner}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    {
                      label: "Variant A",
                      model: activeBenchmark.modelA,
                      output: activeBenchmark.outputA,
                      latency: activeBenchmark.latencyAMs,
                      score: activeBenchmark.scoreA,
                      won: activeBenchmark.winner === activeBenchmark.modelA,
                    },
                    {
                      label: "Variant B",
                      model: activeBenchmark.modelB,
                      output: activeBenchmark.outputB,
                      latency: activeBenchmark.latencyBMs,
                      score: activeBenchmark.scoreB,
                      won: activeBenchmark.winner === activeBenchmark.modelB,
                    },
                  ].map((v) => (
                    <div
                      key={v.label}
                      className={`rounded-xl border p-4 space-y-3 ${
                        v.won
                          ? "border-emerald-500/45 bg-emerald-50/40 dark:bg-emerald-500/[0.07]"
                          : "border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                          <Cpu className="h-3.5 w-3.5 text-[#635bff]" /> {v.model}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] font-semibold">
                          <span className="inline-flex items-center gap-1 text-slate-400">
                            <Clock className="h-3 w-3" /> {v.latency}ms
                          </span>
                          <span className="rounded-md bg-[#5e54f0]/15 px-2 py-0.5 text-[#5b4ce6] dark:text-[#c4c3ff]">
                            {v.score}/100
                          </span>
                        </div>
                      </div>
                      <pre className="whitespace-pre-wrap rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-indigo-100 leading-relaxed">
                        {v.output}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-white/15 p-10 text-center text-xs text-slate-400">
                Click <strong>Run A/B Benchmark</strong> above to compare latency, quality score, and structured outputs across models.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
