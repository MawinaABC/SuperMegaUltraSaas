"use client";

import React, { useEffect, useState } from "react";
import {
  Cpu,
  Play,
  Plus,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Wrench,
  Clock,
  Sparkles,
  X,
} from "lucide-react";
import type { AgentStepTrace, ProposedAgentAction } from "@/lib/agent-runtime";

interface AgentItem {
  id: string;
  name: string;
  role: string;
  description: string;
  model: string;
  autonomyLevel: string;
  status: string;
  missionsCompleted: number;
  successRate: number;
  toolsJson: string;
}

interface MissionItem {
  id: string;
  goal: string;
  status: "COMPLETED" | "AWAITING_APPROVAL" | "APPROVED" | "REJECTED";
  stepsJson: string;
  proposedActionJson: string | null;
  resultSummary: string;
  tokensUsed: number;
  durationMs: number;
  createdAt: string;
  agent: { id: string; name: string; role: string };
}

export function AgentsClient() {
  const [agents, setAgents] = useState<AgentItem[]>([]);
  const [missions, setMissions] = useState<MissionItem[]>([]);
  const [goalInputs, setGoalInputs] = useState<Record<string, string>>({});
  const [runningId, setRunningId] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newAgent, setNewAgent] = useState({
    name: "",
    role: "Operations AI",
    description: "",
    autonomyLevel: "SUPERVISED_HITL",
  });
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function loadAll() {
    const res = await fetch("/api/agents");
    if (res.ok) {
      const json = await res.json();
      setAgents(json.agents);
      setMissions(json.missions);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function deployMission(agent: AgentItem) {
    setRunningId(agent.id);
    try {
      const goal =
        goalInputs[agent.id]?.trim() ||
        `Run autonomous ${agent.role} audit and propose highest-impact workspace action`;
      const res = await fetch(`/api/agents/${agent.id}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal }),
      });
      if (res.ok) {
        const json = await res.json();
        setGoalInputs((prev) => ({ ...prev, [agent.id]: "" }));
        notify(
          json.mission.status === "AWAITING_APPROVAL"
            ? `${agent.name} completed analysis — awaiting HITL approval!`
            : `${agent.name} completed mission in ${json.mission.durationMs}ms!`
        );
        await loadAll();
      }
    } finally {
      setRunningId(null);
    }
  }

  async function resolveApproval(missionId: string, decision: "APPROVED" | "REJECTED") {
    setResolvingId(missionId);
    try {
      const res = await fetch(`/api/agents/missions/${missionId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      if (res.ok) {
        notify(
          decision === "APPROVED"
            ? "HITL Proposal APPROVED & executed cleanly!"
            : "HITL Proposal rejected."
        );
        await loadAll();
      }
    } finally {
      setResolvingId(null);
    }
  }

  async function createAgent(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAgent),
    });
    if (res.ok) {
      setCreateOpen(false);
      setNewAgent({ name: "", role: "Operations AI", description: "", autonomyLevel: "SUPERVISED_HITL" });
      notify("Custom AI Agent deployed to fleet!");
      await loadAll();
    }
  }

  const pendingApprovals = missions.filter((m) => m.status === "AWAITING_APPROVAL");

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
          <h1 className="text-2xl font-bold tracking-tight">Autonomous AI Agents & HITL Mission Control</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Deploy goal-driven multi-step AI agents against live workspace data with Human-in-the-Loop governance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6b62f8] to-[#5648e6] px-4 py-2.5 text-xs font-semibold text-white shadow-md cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Deploy Custom Agent
        </button>
      </div>

      {/* Pending HITL Approvals Banner */}
      {pendingApprovals.length > 0 && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-50/70 dark:bg-amber-500/10 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-amber-800 dark:text-amber-200">
            <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0" />
            <span>
              {pendingApprovals.length} agent mission{pendingApprovals.length > 1 ? "s" : ""} awaiting Human-in-the-Loop approval below before executing workspace actions.
            </span>
          </div>
        </div>
      )}

      {/* Agent Fleet Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {agents.map((agent) => {
          let tools: string[] = [];
          try {
            tools = JSON.parse(agent.toolsJson);
          } catch {
            tools = [];
          }
          return (
            <div
              key={agent.id}
              className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8c89ff] to-[#5648e6] text-white shadow-md">
                      <Cpu className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-sm font-bold">{agent.name}</h2>
                      <div className="text-[11px] text-slate-400">
                        {agent.role} · {agent.model}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      agent.autonomyLevel === "SUPERVISED_HITL"
                        ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                        : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                    }`}
                  >
                    {agent.autonomyLevel === "SUPERVISED_HITL" ? "HITL Supervised" : "Autonomous"}
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-[#9497b5] leading-relaxed">
                  {agent.description}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {tools.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:text-[#a8abca]"
                    >
                      <Wrench className="h-2.5 w-2.5 text-[#635bff]" /> {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{agent.missionsCompleted} missions completed</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {agent.successRate}% success
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    value={goalInputs[agent.id] ?? ""}
                    onChange={(e) =>
                      setGoalInputs((prev) => ({ ...prev, [agent.id]: e.target.value }))
                    }
                    placeholder="Optional custom mission objective..."
                    className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-xs outline-none focus:border-[#635bff]"
                  />
                  <button
                    type="button"
                    disabled={runningId === agent.id}
                    onClick={() => deployMission(agent)}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#5e54f0] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 cursor-pointer disabled:opacity-60"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {runningId === agent.id ? "Running..." : "Deploy Mission"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Mission Execution Ledger & HITL Approval Queue */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#635bff]" /> Mission Execution Traces & Approval Queue
        </h2>

        <div className="space-y-4">
          {missions.map((m) => {
            let steps: AgentStepTrace[] = [];
            let proposed: ProposedAgentAction | null = null;
            try {
              steps = JSON.parse(m.stepsJson);
              if (m.proposedActionJson) proposed = JSON.parse(m.proposedActionJson);
            } catch {
              // ignore
            }

            return (
              <div
                key={m.id}
                className={`rounded-2xl border p-5 space-y-4 ${
                  m.status === "AWAITING_APPROVAL"
                    ? "border-amber-500/45 bg-white dark:bg-[#111226] shadow-md"
                    : "border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold">{m.agent.name}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          m.status === "AWAITING_APPROVAL"
                            ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                            : m.status === "APPROVED" || m.status === "COMPLETED"
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                            : "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                        }`}
                      >
                        {m.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-medium text-slate-600 dark:text-[#cfd2ea]">
                      Goal: {m.goal}
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-[#9497b5]">
                      {m.resultSummary}
                    </div>
                  </div>

                  <div className="text-right text-[11px] text-slate-400">
                    <div className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {m.durationMs}ms · {m.tokensUsed} tok
                    </div>
                    <div>{new Date(m.createdAt).toLocaleString()}</div>
                  </div>
                </div>

                {/* Human-in-the-Loop Action Proposal Box */}
                {m.status === "AWAITING_APPROVAL" && proposed && (
                  <div className="rounded-xl border border-amber-500/35 bg-amber-50/70 dark:bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        Proposed Autonomous Action (Requires Approval)
                      </div>
                      <div className="mt-0.5 text-xs sm:text-sm font-bold">
                        {proposed.title}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-[#d5d7ee]">
                        {proposed.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={resolvingId === m.id}
                        onClick={() => resolveApproval(m.id, "REJECTED")}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-300 dark:border-rose-500/40 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                      <button
                        type="button"
                        disabled={resolvingId === m.id}
                        onClick={() => resolveApproval(m.id, "APPROVED")}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Execute
                      </button>
                    </div>
                  </div>
                )}

                {/* 4-Step Autonomous Reasoning Timeline */}
                <details open={m.status === "AWAITING_APPROVAL"} className="rounded-xl border border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02] p-3">
                  <summary className="text-xs font-semibold cursor-pointer">
                    Inspect {steps.length}-Step Agent Reasoning & Tool Calls
                  </summary>
                  <div className="mt-3 space-y-2.5">
                    {steps.map((st) => (
                      <div
                        key={st.step}
                        className="rounded-lg border border-slate-200/70 dark:border-white/10 bg-white dark:bg-[#080914] p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] font-bold text-[#5b4ce6] dark:text-[#b8b6ff]">
                            Step {st.step} · {st.tool}
                          </span>
                          <span className="text-[10px] text-slate-400">{st.durationMs}ms</span>
                        </div>
                        <div className="text-slate-600 dark:text-[#cfd2ea]">
                          <strong>Thought:</strong> {st.thought}
                        </div>
                        <div className="text-emerald-700 dark:text-emerald-300">
                          <strong>Observation:</strong> {st.observation}
                        </div>
                      </div>
                    ))}
                  </div>
                </details>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create Agent Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={createAgent}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0d0f20] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Deploy Custom AI Agent</h2>
              <button type="button" onClick={() => setCreateOpen(false)}><X className="h-4 w-4" /></button>
            </div>
            <input
              required
              placeholder="Agent Name (e.g. Growth Churn Hunter)"
              value={newAgent.name}
              onChange={(e) => setNewAgent({ ...newAgent, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-xs outline-none"
            />
            <input
              required
              placeholder="Role (e.g. Retention AI)"
              value={newAgent.role}
              onChange={(e) => setNewAgent({ ...newAgent, role: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-xs outline-none"
            />
            <textarea
              required
              rows={3}
              placeholder="Describe what this agent monitors and automates..."
              value={newAgent.description}
              onChange={(e) => setNewAgent({ ...newAgent, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-3 text-xs outline-none"
            />
            <select
              value={newAgent.autonomyLevel}
              onChange={(e) => setNewAgent({ ...newAgent, autonomyLevel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#121428] px-3.5 py-2.5 text-xs font-semibold outline-none"
            >
              <option value="SUPERVISED_HITL">Supervised (Human-in-the-Loop Approval)</option>
              <option value="AUTONOMOUS">Fully Autonomous</option>
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-semibold cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-xl bg-[#5e54f0] px-5 py-2 text-xs font-semibold text-white cursor-pointer">Deploy Agent</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
