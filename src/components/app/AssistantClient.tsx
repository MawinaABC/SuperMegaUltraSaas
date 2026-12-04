"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Plus,
  Send,
  Trash2,
  Sparkles,
  CheckCircle2,
  Loader2,
  ArrowUpRight,
  Wrench,
} from "lucide-react";
import type { CopilotToolCall, CopilotWidget } from "@/lib/ai-copilot";

interface MessageItem {
  id: string;
  role: string;
  content: string;
  toolCallsJson?: string | null;
  widgetsJson?: string | null;
  createdAt: string;
}

interface ThreadItem {
  id: string;
  title: string;
  updatedAt: string;
  messages: MessageItem[];
}

const QUICK_PROMPTS = [
  { label: "Workspace Health Audit", prompt: "/audit" },
  { label: "30-Day Revenue Forecast", prompt: "/forecast" },
  { label: "Rank Top Enterprise Leads", prompt: "/leads" },
  { label: "Build Churn Prevention Workflow", prompt: "/create-workflow Predictive Churn Prevention" },
];

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-bold text-slate-950 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[11px] text-[#5b4ce6] dark:text-[#c7c5ff]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function AssistantClient() {
  const [threads, setThreads] = useState<ThreadItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  async function loadThreads(selectId?: string) {
    const res = await fetch("/api/assistant/threads");
    if (res.ok) {
      const json = await res.json();
      setThreads(json.threads);
      if (selectId) setActiveId(selectId);
      else if (!activeId && json.threads[0]) setActiveId(json.threads[0].id);
    }
  }

  useEffect(() => {
    loadThreads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeId, threads, sending]);

  const activeThread = threads.find((t) => t.id === activeId) ?? null;

  async function createThread() {
    const res = await fetch("/api/assistant/threads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New AI Copilot Session" }),
    });
    if (res.ok) {
      const json = await res.json();
      setThreads((prev) => [json.thread, ...prev]);
      setActiveId(json.thread.id);
    }
  }

  async function deleteThread(id: string) {
    const res = await fetch(`/api/assistant/threads/${id}`, { method: "DELETE" });
    if (res.ok) {
      const next = threads.filter((t) => t.id !== id);
      setThreads(next);
      if (activeId === id) setActiveId(next[0]?.id ?? null);
    }
  }

  async function sendMessage(text?: string) {
    const content = (text ?? input).trim();
    if (!content || sending) return;

    let targetThreadId = activeId;
    if (!targetThreadId) {
      const createRes = await fetch("/api/assistant/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: content.slice(0, 56) }),
      });
      if (!createRes.ok) return;
      const created = await createRes.json();
      setThreads((prev) => [created.thread, ...prev]);
      targetThreadId = created.thread.id;
      setActiveId(targetThreadId);
    }

    setInput("");
    setSending(true);
    try {
      const res = await fetch(`/api/assistant/threads/${targetThreadId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (res.ok) {
        await loadThreads(targetThreadId!);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 h-[calc(100vh-8.5rem)] min-h-[600px]">
      {/* Left Thread Sidebar */}
      <aside className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4 flex flex-col">
        <button
          type="button"
          onClick={createThread}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6b62f8] to-[#5648e6] py-2.5 text-xs font-semibold text-white shadow-md shadow-[#5d50ee]/30 hover:brightness-110 cursor-pointer mb-4"
        >
          <Plus className="h-4 w-4" /> New Copilot Chat
        </button>

        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 mb-2">
          Conversations
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5">
          {threads.map((t) => (
            <div
              key={t.id}
              onClick={() => setActiveId(t.id)}
              className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium cursor-pointer transition ${
                t.id === activeId
                  ? "bg-indigo-50 dark:bg-[#635bff]/20 text-[#5b4ce6] dark:text-white"
                  : "text-slate-600 dark:text-[#9c9fbe] hover:bg-slate-50 dark:hover:bg-white/5"
              }`}
            >
              <span className="truncate flex-1">{t.title}</span>
              <button
                type="button"
                aria-label="Delete thread"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteThread(t.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* Right Chat Stream */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] flex flex-col overflow-hidden">
        {/* Top Copilot Header */}
        <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-white/[0.07] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#8c89ff] to-[#5648e6] text-white">
              <Bot className="h-4 w-4" />
            </span>
            <div>
              <h1 className="text-sm font-bold">Zifon Natural Language AI Copilot</h1>
              <p className="text-[11px] text-slate-400">
                Connected live to workspace KPIs, Leads CRM, Anomalies & Workflow Builder
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
            <Sparkles className="h-3 w-3" /> Live Tool-Calling
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!activeThread || activeThread.messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto py-8">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#635bff]/15 text-[#635bff] mb-4">
                <Sparkles className="h-7 w-7" />
              </div>
              <h2 className="text-lg font-bold">Ask anything about your business</h2>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-[#8f92b2]">
                Query live telemetry, run 30-day revenue forecasts, rank high-intent leads, or scaffold new AI workflows right from chat.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp.label}
                    type="button"
                    onClick={() => sendMessage(qp.prompt)}
                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-3.5 py-3 text-left text-xs font-semibold hover:border-[#635bff] transition cursor-pointer"
                  >
                    <div>{qp.label}</div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">{qp.prompt}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeThread.messages.map((msg) => {
              const isUser = msg.role === "USER";
              let toolCalls: CopilotToolCall[] = [];
              let widgets: CopilotWidget[] = [];
              try {
                if (msg.toolCallsJson) toolCalls = JSON.parse(msg.toolCallsJson);
                if (msg.widgetsJson) widgets = JSON.parse(msg.widgetsJson);
              } catch {
                // ignore
              }

              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-2xl rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                      isUser
                        ? "bg-gradient-to-r from-[#685ef7] to-[#5648e6] text-white"
                        : "border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-[#101225] text-slate-800 dark:text-[#e1e3f8]"
                    }`}
                  >
                    {/* Executed tool trace chips */}
                    {!isUser && toolCalls.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2.5">
                        {toolCalls.map((tc, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 text-[10px] font-mono text-emerald-700 dark:text-emerald-300"
                          >
                            <Wrench className="h-2.5 w-2.5" />
                            {tc.tool} · {tc.durationMs}ms
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="whitespace-pre-line text-xs sm:text-sm">
                      {isUser ? msg.content : renderFormattedText(msg.content)}
                    </div>

                    {/* Inline Live Widgets */}
                    {!isUser && widgets.length > 0 && (
                      <div className="mt-3.5 space-y-3">
                        {widgets.map((w, idx) => {
                          if (w.type === "kpi_strip" && w.items) {
                            return (
                              <div key={idx} className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {w.items.map((item) => (
                                  <div
                                    key={item.label}
                                    className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#090a16] p-2.5"
                                  >
                                    <div className="text-[10px] text-slate-400">{item.label}</div>
                                    <div className="text-sm font-bold text-[#5b4ce6] dark:text-[#b8b6ff]">
                                      {item.value}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            );
                          }
                          if (w.type === "leads_table" && w.leads) {
                            return (
                              <div
                                key={idx}
                                className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#090a16] overflow-hidden"
                              >
                                <table className="w-full text-[11px]">
                                  <thead className="bg-slate-50 dark:bg-white/[0.04] text-slate-400">
                                    <tr>
                                      <th className="py-2 px-3 text-left">Company</th>
                                      <th className="py-2 px-2 text-left">Stage</th>
                                      <th className="py-2 px-2 text-right">Value</th>
                                      <th className="py-2 px-3 text-right">AI Score</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                                    {w.leads.map((l) => (
                                      <tr key={l.company + l.name}>
                                        <td className="py-2 px-3 font-semibold">{l.company}</td>
                                        <td className="py-2 px-2">{l.stage}</td>
                                        <td className="py-2 px-2 text-right">
                                          ${l.value.toLocaleString()}
                                        </td>
                                        <td className="py-2 px-3 text-right font-bold text-[#5b4ce6] dark:text-[#a5a3ff]">
                                          {l.aiScore}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            );
                          }
                          if (w.type === "knowledge_citations" && w.citations) {
                            return (
                              <div key={idx} className="space-y-2">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Grounded RAG Knowledge Citations
                                </div>
                                {w.citations.map((c, cIdx) => (
                                  <div
                                    key={cIdx}
                                    className="rounded-xl border border-indigo-500/25 bg-white dark:bg-[#090a16] p-3 text-xs space-y-1"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-bold text-[#5b4ce6] dark:text-[#b8b6ff]">
                                        {c.docTitle}
                                      </span>
                                      <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                                        {Math.round(c.score * 100)}% match
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-[#9c9fbe] line-clamp-3">
                                      {c.snippet}...
                                    </p>
                                  </div>
                                ))}
                              </div>
                            );
                          }
                          if (w.type === "workflow_created" && w.workflow) {
                            return (
                              <div
                                key={idx}
                                className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 p-3"
                              >
                                <div className="flex items-center gap-2">
                                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                  <div>
                                    <div className="text-xs font-bold">{w.workflow.name}</div>
                                    <div className="text-[10px] text-slate-500 dark:text-emerald-200/70">
                                      Deployed · Status: {w.workflow.status}
                                    </div>
                                  </div>
                                </div>
                                <Link
                                  href={`/app/workflows/${w.workflow.id}`}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#5e54f0] px-3 py-1.5 text-[11px] font-semibold text-white"
                                >
                                  Open Studio <ArrowUpRight className="h-3 w-3" />
                                </Link>
                              </div>
                            );
                          }
                          return null;
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-[#635bff]" />
              Querying live workspace tools...
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Bottom Prompt Bar */}
        <div className="border-t border-slate-200/70 dark:border-white/[0.07] p-3.5">
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp.prompt}
                type="button"
                onClick={() => sendMessage(qp.prompt)}
                className="rounded-full border border-slate-200 dark:border-white/10 px-2.5 py-1 text-[10px] font-semibold text-slate-500 dark:text-[#9c9fbe] hover:border-[#635bff] hover:text-[#5b4ce6] dark:hover:text-white cursor-pointer"
              >
                {qp.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Zifon AI (or type /audit, /forecast, /leads, /create-workflow ...)"
              className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080914] px-4 py-2.5 text-xs sm:text-sm outline-none focus:border-[#635bff]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#5e54f0] px-4 py-2.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" /> Send
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
