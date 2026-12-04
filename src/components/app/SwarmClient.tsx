"use client";

import React, { useEffect, useState } from "react";
import {
  GitMerge,
  Play,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Cpu,
  Clock,
  ShieldCheck,
} from "lucide-react";
import type { SwarmAgentSpec, SwarmMessage, SwarmTopology } from "@/lib/swarm-orchestrator";

interface SwarmRunItem {
  id: string;
  objective: string;
  topology: SwarmTopology | string;
  status: string;
  agentsJson: string;
  messagesJson: string;
  finalDeliverable: string;
  totalTokens: number;
  totalDurationMs: number;
  consensusScore: number;
  createdAt: string;
}

const PRESETS = [
  "Audit Q4 enterprise churn risk & synthesize an automated retention playbook",
  "Correlate EU-West latency anomalies with FinOps spend & propose zero-downtime routing",
  "Compile SOC 2 Type II, GDPR & AI Guardrail board readiness executive brief",
];

function safeParse<T>(json: string): T[] {
  try {
    const parsed = JSON.parse(json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function SwarmClient() {
  const [runs, setRuns] = useState<SwarmRunItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [objective, setObjective] = useState(PRESETS[0]);
  const [topology, setTopology] = useState<SwarmTopology>("HIERARCHICAL");
  const [launching, setLaunching] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function loadRuns(selectRunId?: string) {
    const res = await fetch("/api/swarm");
    if (res.ok) {
      const json = await res.json();
      const list: SwarmRunItem[] = json.runs ?? [];
      setRuns(list);
      const target = selectRunId || selectedId || list[0]?.id || "";
      if (target && list.some((r) => r.id === target)) setSelectedId(target);
      else if (list[0]) setSelectedId(list[0].id);
    }
  }

  useEffect(() => {
    loadRuns();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function launchSwarm(e: React.FormEvent) {
    e.preventDefault();
    if (!objective.trim()) return;
    setLaunching(true);
    const res = await fetch("/api/swarm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ objective, topology }),
    });
    setLaunching(false);
    if (res.ok) {
      const json = await res.json();
      notify(
        `5-Agent Swarm completed (${json.run.topology}) — ${json.run.consensusScore}% consensus in ${json.run.totalDurationMs}ms`
      );
      await loadRuns(json.run.id);
    }
  }

  const activeRun = runs.find((r) => r.id === selectedId) ?? runs[0] ?? null;
  const agents = activeRun ? safeParse<SwarmAgentSpec>(activeRun.agentsJson) : [];
  const messages = activeRun ? safeParse<SwarmMessage>(activeRun.messagesJson) : [];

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
          <GitMerge className="h-6 w-6 text-[#635bff]" /> Multi-Agent Swarm Orchestration Studio
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
          Coordinate 5 specialized AI agents (Coordinator, RAG Researcher, FinOps Analyst, Guardrail Auditor, Synthesizer) over a shared message bus.
        </p>
      </div>

      {/* Mission Launcher */}
      <form
        onSubmit={launchSwarm}
        className="rounded-2xl border border-[#635bff]/30 bg-gradient-to-br from-[#635bff]/[0.06] to-white dark:from-[#635bff]/[0.12] dark:to-[#0c0d1b] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Sparkles className="h-4 w-4 text-[#635bff]" /> Launch Autonomous 5-Agent Swarm
          </div>
          <div className="flex items-center gap-1.5">
            {(["HIERARCHICAL", "CONSENSUS", "SEQUENTIAL"] as const).map((top) => (
              <button
                key={top}
                type="button"
                onClick={() => setTopology(top)}
                className={`rounded-lg px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                  topology === top
                    ? "bg-[#635bff] text-white shadow-xs"
                    : "border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-slate-600 dark:text-slate-300"
                }`}
              >
                {top}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setObjective(p)}
              className="rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0b0c18] px-3 py-1 text-[11px] text-slate-600 dark:text-[#a8abcc] hover:border-[#635bff] cursor-pointer"
            >
              {p.slice(0, 58)}...
            </button>
          ))}
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <textarea
            rows={2}
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="Describe the strategic operations objective for the 5-agent swarm..."
            className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070812] p-3 text-xs outline-none focus:border-[#635bff]"
          />
          <button
            type="submit"
            disabled={launching}
            className="shrink-0 whitespace-nowrap self-end md:self-stretch inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#5d50ee]/25 hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            <Play className="h-4 w-4" />
            {launching ? "Orchestrating Swarm..." : "Launch Multi-Agent Swarm"}
          </button>
        </div>
      </form>

      {/* Active Swarm Run View */}
      {activeRun && (
        <div className="space-y-5">
          {/* 5-Agent Handoff Pipeline Visual Strip */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[#635bff]" />
                <h2 className="text-sm font-bold">
                  5-Agent Handoff Graph ({activeRun.topology})
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
                  Consensus {activeRun.consensusScore}%
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {activeRun.totalDurationMs}ms · {activeRun.totalTokens.toLocaleString()} tok
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {agents.map((ag, idx) => {
                const msg = messages[idx];
                return (
                  <div
                    key={ag.id}
                    className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.03] p-3 space-y-1.5 relative"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-md bg-[#635bff] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        Stage {ag.stage}
                      </span>
                      <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                        {msg ? `${msg.latencyMs}ms` : "OK"}
                      </span>
                    </div>
                    <div className="text-xs font-bold">{ag.name}</div>
                    <div className="text-[10px] text-slate-500 dark:text-[#9699b8]">{ag.role}</div>
                    <div className="font-mono text-[10px] text-[#5b4ce6] dark:text-[#b4b2ff]">
                      {ag.model}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Message Bus Transcript + Synthesized Executive Brief */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-3">
              <h3 className="text-sm font-bold">Inter-Agent Message Bus Transcript</h3>
              <div className="space-y-3">
                {messages.map((m) => (
                  <div
                    key={m.step}
                    className="rounded-xl border border-slate-200/70 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-3.5 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 font-bold">
                        <span>{m.fromAgent}</span>
                        <ArrowRight className="h-3 w-3 text-[#635bff]" />
                        <span className="text-[#5b4ce6] dark:text-[#b4b2ff]">{m.toAgent}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px]">
                        <span className="rounded-md bg-[#635bff]/10 px-2 py-0.5 font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
                          {m.kind}
                        </span>
                        <span className="font-mono text-slate-400">
                          {m.confidencePct}% · {m.latencyMs}ms
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-[#a2a5c4] leading-relaxed">
                      {m.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="xl:col-span-5 space-y-4">
              <div className="rounded-2xl border border-emerald-500/30 bg-white dark:bg-[#0c0d1b] p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-4 w-4" /> Synthesized Executive Deliverable
                </div>
                <pre className="whitespace-pre-wrap rounded-xl bg-slate-950 p-4 font-sans text-xs text-slate-100 leading-relaxed">
                  {activeRun.finalDeliverable}
                </pre>
              </div>

              {/* Recent Swarm Runs */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4 space-y-2.5">
                <div className="text-xs font-bold">Recent Swarm Missions ({runs.length})</div>
                {runs.slice(0, 5).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedId(r.id)}
                    className={`w-full text-left rounded-xl border p-2.5 text-xs transition cursor-pointer ${
                      r.id === activeRun.id
                        ? "border-[#635bff] bg-[#635bff]/10"
                        : "border-slate-200/70 dark:border-white/[0.07] hover:border-[#635bff]/40"
                    }`}
                  >
                    <div className="font-semibold truncate">{r.objective}</div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                      <span>
                        {r.topology} · {r.consensusScore}% consensus
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {new Date(r.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
