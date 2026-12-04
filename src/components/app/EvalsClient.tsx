"use client";

import React, { useEffect, useState } from "react";
import {
  FlaskConical,
  Play,
  Plus,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Clock,
  Sparkles,
} from "lucide-react";

interface EvalCaseItem {
  id: string;
  inputPrompt: string;
  expectedKeywords: string;
  expectedCategory: string;
  maxLatencyMs: number;
}

interface EvalCaseResult {
  caseId: string;
  inputPrompt: string;
  modelOutput: string;
  score: number;
  passed: boolean;
  latencyMs: number;
  matchedKeywords: string[];
  missingKeywords: string[];
}

interface EvalRunItem {
  id: string;
  model: string;
  baselinePassRate: number;
  passRatePct: number;
  avgScore: number;
  avgLatencyMs: number;
  passedCount: number;
  totalCount: number;
  regressionStatus: "PASS" | "REGRESSION" | "IMPROVED" | string;
  resultsJson: string;
  createdAt: string;
}

interface EvalDatasetItem {
  id: string;
  name: string;
  description: string;
  targetModel: string;
  passThresholdPct: number;
  lastPassRatePct: number;
  lastRunAt: string | null;
  cases: EvalCaseItem[];
  runs: EvalRunItem[];
}

const MODELS = [
  "zifon-ultra-4",
  "claude-3.7-sonnet",
  "gpt-4.1",
  "zifon-ops-fast",
  "llama-3.3-70b",
];

export function EvalsClient() {
  const [datasets, setDatasets] = useState<EvalDatasetItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [candidateModel, setCandidateModel] = useState<string>("claude-3.7-sonnet");
  const [running, setRunning] = useState(false);
  const [newDsName, setNewDsName] = useState("");
  const [creatingDs, setCreatingDs] = useState(false);
  const [casePrompt, setCasePrompt] = useState("");
  const [caseKeywords, setCaseKeywords] = useState("");
  const [caseMaxLatency, setCaseMaxLatency] = useState(650);
  const [addingCase, setAddingCase] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function loadDatasets(preserveId?: string) {
    const res = await fetch("/api/evals");
    if (res.ok) {
      const json = await res.json();
      const list: EvalDatasetItem[] = json.datasets ?? [];
      setDatasets(list);
      const targetId = preserveId || selectedId || list[0]?.id || "";
      if (targetId && list.some((d) => d.id === targetId)) {
        setSelectedId(targetId);
      } else if (list[0]) {
        setSelectedId(list[0].id);
      }
    }
  }

  useEffect(() => {
    loadDatasets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = datasets.find((d) => d.id === selectedId) ?? datasets[0] ?? null;
  const latestRun = selected?.runs[0] ?? null;
  let latestResults: EvalCaseResult[] = [];
  if (latestRun?.resultsJson) {
    try {
      latestResults = JSON.parse(latestRun.resultsJson);
    } catch {
      latestResults = [];
    }
  }

  async function createDataset(e: React.FormEvent) {
    e.preventDefault();
    if (!newDsName.trim()) return;
    setCreatingDs(true);
    const res = await fetch("/api/evals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newDsName, targetModel: candidateModel, passThresholdPct: 80 }),
    });
    setCreatingDs(false);
    if (res.ok) {
      const json = await res.json();
      setNewDsName("");
      notify(`Created golden dataset "${json.dataset.name}"`);
      await loadDatasets(json.dataset.id);
    }
  }

  async function addGoldenCase(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !casePrompt.trim() || !caseKeywords.trim()) return;
    setAddingCase(true);
    const res = await fetch(`/api/evals/${selected.id}/cases`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        inputPrompt: casePrompt,
        expectedKeywords: caseKeywords,
        maxLatencyMs: caseMaxLatency,
      }),
    });
    setAddingCase(false);
    if (res.ok) {
      setCasePrompt("");
      setCaseKeywords("");
      notify("Added golden test case to dataset");
      await loadDatasets(selected.id);
    }
  }

  async function executeRegressionSuite() {
    if (!selected) return;
    setRunning(true);
    const res = await fetch(`/api/evals/${selected.id}/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: candidateModel }),
    });
    setRunning(false);
    if (res.ok) {
      const json = await res.json();
      notify(
        `Eval complete on ${candidateModel}: ${json.summary.passRatePct}% pass (${json.summary.regressionStatus})`
      );
      await loadDatasets(selected.id);
    }
  }

  const totalCases = datasets.reduce((s, d) => s + d.cases.length, 0);
  const avgPass =
    datasets.length > 0
      ? Number(
          (datasets.reduce((s, d) => s + d.lastPassRatePct, 0) / datasets.length).toFixed(1)
        )
      : 0;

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
            <FlaskConical className="h-6 w-6 text-[#635bff]" /> AI Evals & Regression Datasets
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Run deterministic golden-set assertions, latency SLA checks, and CI regression gates before promoting model upgrades.
          </p>
        </div>

        <form onSubmit={createDataset} className="flex items-center gap-2">
          <input
            value={newDsName}
            onChange={(e) => setNewDsName(e.target.value)}
            placeholder="New golden dataset name..."
            className="w-56 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] px-3 py-2 text-xs outline-none focus:border-[#635bff]"
          />
          <button
            type="submit"
            disabled={creatingDs}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-[#5d50ee]/25 hover:opacity-95 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> New Dataset
          </button>
        </form>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Golden Datasets</div>
          <div className="mt-1 text-2xl font-bold">{datasets.length}</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Total Golden Cases</div>
          <div className="mt-1 text-2xl font-bold text-[#635bff] dark:text-[#a8a6ff]">
            {totalCases}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Workspace Avg Pass Rate</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {avgPass}%
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
          <div className="text-xs text-slate-500 dark:text-[#8f92b2]">Selected CI Gate</div>
          <div className="mt-1.5">
            {latestRun ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                  latestRun.regressionStatus === "REGRESSION"
                    ? "bg-rose-500/15 text-rose-500"
                    : latestRun.regressionStatus === "IMPROVED"
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                    : "bg-[#635bff]/15 text-[#5b4ce6] dark:text-[#b4b2ff]"
                }`}
              >
                {latestRun.regressionStatus === "REGRESSION" ? (
                  <AlertTriangle className="h-3.5 w-3.5" />
                ) : (
                  <TrendingUp className="h-3.5 w-3.5" />
                )}
                {latestRun.regressionStatus} ({latestRun.passRatePct}%)
              </span>
            ) : (
              <span className="text-sm font-semibold text-slate-400">Not run yet</span>
            )}
          </div>
        </div>
      </div>

      {/* Main Split: Dataset Picker + Runner & Scorecard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Dataset List */}
        <div className="lg:col-span-4 space-y-3">
          {datasets.map((ds) => {
            const active = selected?.id === ds.id;
            const gate = ds.runs[0]?.regressionStatus ?? "PENDING";
            return (
              <button
                key={ds.id}
                type="button"
                onClick={() => setSelectedId(ds.id)}
                className={`w-full text-left rounded-2xl border p-4 transition cursor-pointer ${
                  active
                    ? "border-[#635bff] bg-[#635bff]/[0.06] dark:bg-[#635bff]/[0.12] shadow-sm"
                    : "border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] hover:border-[#635bff]/40"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-bold leading-snug">{ds.name}</div>
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      gate === "REGRESSION"
                        ? "bg-rose-500/15 text-rose-500"
                        : gate === "IMPROVED" || gate === "PASS"
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                        : "bg-slate-100 dark:bg-white/10 text-slate-500"
                    }`}
                  >
                    {gate}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-[#9699b8] line-clamp-2">
                  {ds.description}
                </p>
                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{ds.cases.length} golden cases</span>
                  <span className="font-mono text-[#5b4ce6] dark:text-[#b4b2ff]">
                    {ds.lastPassRatePct}% pass · {ds.targetModel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Active Dataset Runner + Scorecard */}
        {selected && (
          <div className="lg:col-span-8 space-y-5">
            {/* Run Toolbar */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">{selected.name}</h2>
                  <p className="text-xs text-slate-500 dark:text-[#8f92b2] mt-0.5">
                    Pass gate threshold: ≥{selected.passThresholdPct}% · {selected.cases.length} golden test cases
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={candidateModel}
                    onChange={(e) => setCandidateModel(e.target.value)}
                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-3 pr-7 py-2 font-mono text-xs outline-none focus:border-[#635bff]"
                  >
                    {MODELS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={running}
                    onClick={executeRegressionSuite}
                    className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {running ? "Evaluating..." : "Run Regression Suite"}
                  </button>
                </div>
              </div>

              {/* Historical Runs Pills */}
              {selected.runs.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-white/[0.07]">
                  <span className="text-[11px] font-semibold text-slate-400">Recent Runs:</span>
                  {selected.runs.slice(0, 5).map((r) => (
                    <span
                      key={r.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-2.5 py-1 text-[11px]"
                    >
                      <span className="font-mono font-semibold">{r.model}</span>
                      <span
                        className={`font-bold ${
                          r.regressionStatus === "REGRESSION"
                            ? "text-rose-500"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {r.passRatePct}%
                      </span>
                      <span className="text-slate-400">{r.avgLatencyMs}ms</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Case-by-Case Scorecard */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#635bff]" /> Golden Cases & Latest Run Scorecard
                </h3>
                {latestRun && (
                  <span className="text-xs text-slate-400">
                    Model: <code className="font-mono text-[#5b4ce6] dark:text-[#b4b2ff]">{latestRun.model}</code> · Avg {latestRun.avgScore}/100
                  </span>
                )}
              </div>

              <div className="space-y-2.5">
                {selected.cases.map((c) => {
                  const res = latestResults.find((r) => r.caseId === c.id);
                  return (
                    <div
                      key={c.id}
                      className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-xs font-semibold leading-relaxed">{c.inputPrompt}</div>
                        {res ? (
                          <span
                            className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              res.passed
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                                : "bg-rose-500/15 text-rose-500"
                            }`}
                          >
                            {res.passed ? "PASS" : "FAIL"} · {res.score}/100
                          </span>
                        ) : (
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-slate-200 dark:bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-slate-500">
                            PENDING
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="text-slate-400">Assertions:</span>
                        {c.expectedKeywords.split(",").map((kw) => {
                          const clean = kw.trim().toLowerCase();
                          const missed = res?.missingKeywords.includes(clean);
                          return (
                            <span
                              key={clean}
                              className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                                missed
                                  ? "bg-rose-500/15 text-rose-500 line-through"
                                  : "bg-[#635bff]/10 text-[#5b4ce6] dark:text-[#b8b6ff]"
                              }`}
                            >
                              {clean}
                            </span>
                          );
                        })}
                        <span className="ml-auto inline-flex items-center gap-1 text-slate-400">
                          <Clock className="h-3 w-3" />
                          {res ? `${res.latencyMs}ms / ` : ""}SLA ≤{c.maxLatencyMs}ms
                        </span>
                      </div>

                      {res && (
                        <div className="rounded-lg bg-white dark:bg-[#070812] border border-slate-200/70 dark:border-white/[0.06] px-3 py-2 text-[11px] text-slate-600 dark:text-[#a6a9c8]">
                          {res.modelOutput}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add Golden Test Case Form */}
              <form
                onSubmit={addGoldenCase}
                className="pt-4 border-t border-slate-100 dark:border-white/[0.08] space-y-3"
              >
                <div className="text-xs font-bold">Add Golden Test Case</div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  <input
                    value={casePrompt}
                    onChange={(e) => setCasePrompt(e.target.value)}
                    placeholder="Test prompt input (e.g., Classify urgent enterprise SOC 2 audit ticket)"
                    className="md:col-span-6 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 text-xs outline-none focus:border-[#635bff]"
                  />
                  <input
                    value={caseKeywords}
                    onChange={(e) => setCaseKeywords(e.target.value)}
                    placeholder="Expected keywords (comma-separated)"
                    className="md:col-span-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 text-xs outline-none focus:border-[#635bff]"
                  />
                  <input
                    type="number"
                    min={100}
                    max={5000}
                    value={caseMaxLatency}
                    onChange={(e) => setCaseMaxLatency(Number(e.target.value))}
                    className="md:col-span-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 text-xs outline-none focus:border-[#635bff]"
                    title="Max Latency SLA (ms)"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addingCase}
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-[#635bff]/35 bg-[#635bff]/10 px-4 py-2 text-xs font-semibold text-[#5b4ce6] dark:text-[#b4b2ff] hover:bg-[#635bff]/20 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> {addingCase ? "Adding..." : "Add Golden Case"}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
