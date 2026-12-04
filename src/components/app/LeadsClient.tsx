"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Sparkles,
  LayoutGrid,
  Table as TableIcon,
  Download,
  X,
  ArrowRight,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface LeadActivityItem {
  id: string;
  type: string;
  summary: string;
  createdAt: string;
}

interface LeadItem {
  id: string;
  name: string;
  email: string;
  company: string;
  role: string;
  stage: "NEW" | "QUALIFIED" | "PROPOSAL" | "WON" | "LOST";
  value: number;
  aiScore: number;
  aiReasoning: string;
  source: string;
  activities: LeadActivityItem[];
}

const STAGES: Array<{ id: LeadItem["stage"]; label: string; color: string }> = [
  { id: "NEW", label: "New", color: "bg-sky-500" },
  { id: "QUALIFIED", label: "Qualified", color: "bg-[#635bff]" },
  { id: "PROPOSAL", label: "Proposal", color: "bg-amber-500" },
  { id: "WON", label: "Won", color: "bg-emerald-500" },
];

export function LeadsClient() {
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [view, setView] = useState<"kanban" | "table">("kanban");
  const [search, setSearch] = useState("");
  const [selectedLead, setSelectedLead] = useState<LeadItem | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newLead, setNewLead] = useState({ name: "", email: "", company: "", role: "VP Engineering", value: "45000", source: "Inbound Demo" });
  const [noteText, setNoteText] = useState("");
  const [scoringId, setScoringId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/leads");
    if (res.ok) {
      const json = await res.json();
      setLeads(json.leads);
      if (selectedLead) {
        const refreshed = json.leads.find((l: LeadItem) => l.id === selectedLead.id);
        if (refreshed) setSelectedLead(refreshed);
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newLead,
        value: Number(newLead.value) || 24000,
      }),
    });
    if (res.ok) {
      setAddOpen(false);
      setNewLead({ name: "", email: "", company: "", role: "VP Engineering", value: "45000", source: "Inbound Demo" });
      notify("Lead added and AI-scored!");
      await load();
    }
  }

  async function moveStage(lead: LeadItem, nextStage: LeadItem["stage"]) {
    const res = await fetch(`/api/leads/${lead.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: nextStage }),
    });
    if (res.ok) {
      notify(`${lead.company} moved to ${nextStage}`);
      await load();
    }
  }

  async function rescoreLead(leadId: string) {
    setScoringId(leadId);
    try {
      const res = await fetch(`/api/leads/${leadId}/score`, { method: "POST" });
      if (res.ok) {
        const json = await res.json();
        notify(`AI ICP Score updated: ${json.lead.aiScore}/100`);
        await load();
      }
    } finally {
      setScoringId(null);
    }
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedLead || !noteText.trim()) return;
    const res = await fetch(`/api/leads/${selectedLead.id}/activities`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "NOTE", summary: noteText }),
    });
    if (res.ok) {
      setNoteText("");
      await load();
    }
  }

  async function deleteLead(id: string) {
    const res = await fetch(`/api/leads/${id}`, { method: "DELETE" });
    if (res.ok) {
      setSelectedLead(null);
      notify("Lead removed");
      await load();
    }
  }

  function exportCsv() {
    const header = ["Name", "Email", "Company", "Role", "Stage", "Value", "AIScore", "Source"];
    const rows = leads.map((l) =>
      [l.name, l.email, l.company, l.role, l.stage, l.value, l.aiScore, l.source].join(",")
    );
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zifon-leads-crm.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const filtered = leads.filter(
    (l) =>
      l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.company.toLowerCase().includes(search.toLowerCase()) ||
      l.email.toLowerCase().includes(search.toLowerCase())
  );

  const totalPipeline = leads.filter((l) => l.stage !== "LOST").reduce((s, l) => s + l.value, 0);
  const wonRevenue = leads.filter((l) => l.stage === "WON").reduce((s, l) => s + l.value, 0);
  const avgScore = leads.length
    ? Math.round(leads.reduce((s, l) => s + l.aiScore, 0) / leads.length)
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
          <h1 className="text-2xl font-bold tracking-tight">AI Lead & Operations CRM</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Neural ICP lead scoring, pipeline velocity tracking, and instant stage management.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6b62f8] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-md cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Lead
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Pipeline", value: formatCurrency(totalPipeline) },
          { label: "Closed Won", value: formatCurrency(wonRevenue) },
          { label: "Average AI ICP Score", value: `${avgScore}/100` },
          { label: "Total Active Leads", value: String(leads.length) },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4"
          >
            <div className="text-[11px] text-slate-400">{k.label}</div>
            <div className="mt-1 text-xl font-bold">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Search + View Switcher */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search leads by name, company, or email..."
            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] pl-10 pr-4 py-2 text-xs sm:text-sm outline-none focus:border-[#635bff]"
          />
        </div>

        <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setView("kanban")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 cursor-pointer ${
              view === "kanban" ? "bg-[#5e54f0] text-white" : "text-slate-500"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Kanban
          </button>
          <button
            type="button"
            onClick={() => setView("table")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 cursor-pointer ${
              view === "table" ? "bg-[#5e54f0] text-white" : "text-slate-500"
            }`}
          >
            <TableIcon className="h-3.5 w-3.5" /> Table
          </button>
        </div>
      </div>

      {/* Kanban View */}
      {view === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {STAGES.map((stage, sIdx) => {
            const stageLeads = filtered.filter((l) => l.stage === stage.id);
            const stageTotal = stageLeads.reduce((s, l) => s + l.value, 0);
            const nextStage = STAGES[sIdx + 1]?.id;

            return (
              <div
                key={stage.id}
                className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#090a16] p-3.5 flex flex-col"
              >
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${stage.color}`} />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {stage.label}
                    </span>
                    <span className="rounded-full bg-slate-200 dark:bg-white/10 px-2 py-0.5 text-[10px] font-bold">
                      {stageLeads.length}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {formatCurrency(stageTotal)}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {stageLeads.map((lead) => (
                    <div
                      key={lead.id}
                      onClick={() => setSelectedLead(lead)}
                      className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0e1022] p-3.5 shadow-xs hover:border-[#635bff]/50 transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-bold truncate">{lead.company}</span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-[#635bff]/20 px-2 py-0.5 text-[10px] font-bold text-[#5b4ce6] dark:text-[#b8b6ff]">
                          <Sparkles className="h-2.5 w-2.5" /> {lead.aiScore}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        {lead.name} · <span className="text-slate-400">{lead.role}</span>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(lead.value)}
                        </span>
                        {nextStage && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveStage(lead, nextStage);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-white/[0.06] px-2 py-1 text-[10px] font-semibold hover:bg-[#5e54f0] hover:text-white transition cursor-pointer"
                          >
                            Advance <ArrowRight className="h-2.5 w-2.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="py-3.5 px-4">Company & Contact</th>
                <th className="py-3.5 px-3">Stage</th>
                <th className="py-3.5 px-3">Value</th>
                <th className="py-3.5 px-3">AI Score</th>
                <th className="py-3.5 px-3">Source</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
              {filtered.map((lead) => (
                <tr
                  key={lead.id}
                  onClick={() => setSelectedLead(lead)}
                  className="hover:bg-slate-50 dark:hover:bg-white/[0.02] cursor-pointer"
                >
                  <td className="py-3 px-4">
                    <div className="font-bold">{lead.company}</div>
                    <div className="text-slate-400">{lead.name} ({lead.email})</div>
                  </td>
                  <td className="py-3 px-3 font-semibold">{lead.stage}</td>
                  <td className="py-3 px-3 font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(lead.value)}
                  </td>
                  <td className="py-3 px-3 font-bold text-[#5b4ce6] dark:text-[#b8b6ff]">
                    {lead.aiScore}/100
                  </td>
                  <td className="py-3 px-3 text-slate-500">{lead.source}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        rescoreLead(lead.id);
                      }}
                      className="rounded-lg bg-[#5e54f0]/10 px-2.5 py-1 text-[11px] font-semibold text-[#5b4ce6] dark:text-[#b8b6ff] cursor-pointer"
                    >
                      Re-Score
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Slide-Over Lead Detail Drawer */}
      {selectedLead && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
          onClick={() => setSelectedLead(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-md overflow-y-auto bg-white dark:bg-[#0c0d1b] border-l border-slate-200 dark:border-white/10 p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold">{selectedLead.company}</h2>
                <p className="text-xs text-slate-400">
                  {selectedLead.name} · {selectedLead.role}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-[#635bff]/30 bg-indigo-50/70 dark:bg-[#635bff]/15 p-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-[#5b4ce6] dark:text-[#c5c4ff] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" /> AI ICP Score: {selectedLead.aiScore}/100
                </span>
                <button
                  type="button"
                  disabled={scoringId === selectedLead.id}
                  onClick={() => rescoreLead(selectedLead.id)}
                  className="rounded-lg bg-[#5e54f0] px-2.5 py-1 text-[10px] font-semibold text-white cursor-pointer"
                >
                  {scoringId === selectedLead.id ? "Scoring..." : "Re-Score AI"}
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-[#cfd2ea] leading-relaxed">
                {selectedLead.aiReasoning}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3">
                <div className="text-slate-400">Deal Value</div>
                <div className="font-bold text-base mt-0.5">{formatCurrency(selectedLead.value)}</div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3">
                <div className="text-slate-400 mb-1">Stage</div>
                <select
                  value={selectedLead.stage}
                  onChange={(e) => moveStage(selectedLead, e.target.value as LeadItem["stage"])}
                  className="w-full rounded-lg bg-slate-100 dark:bg-white/10 px-2 py-1 text-xs font-bold outline-none"
                >
                  {STAGES.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Activity Timeline
              </h3>
              <form onSubmit={addNote} className="flex gap-2 mb-3">
                <input
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add call or deal note..."
                  className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-xs outline-none focus:border-[#635bff]"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#5e54f0] px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Log
                </button>
              </form>
              <div className="space-y-2">
                {selectedLead.activities.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl border border-slate-100 dark:border-white/[0.06] p-2.5 text-xs"
                  >
                    <div className="text-[10px] font-bold text-[#5b4ce6] dark:text-[#a5a3ff]">
                      {a.type}
                    </div>
                    <div className="mt-0.5 text-slate-600 dark:text-slate-300">{a.summary}</div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => deleteLead(selectedLead.id)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/30 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Lead
            </button>
          </div>
        </div>
      )}

      {/* Add Lead Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setAddOpen(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0d0f20] p-6 shadow-2xl space-y-3.5"
          >
            <h2 className="text-lg font-bold">Add New Lead</h2>
            <input required placeholder="Contact Name" value={newLead.name} onChange={(e) => setNewLead({ ...newLead, name: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-xs outline-none" />
            <input required type="email" placeholder="Work Email" value={newLead.email} onChange={(e) => setNewLead({ ...newLead, email: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-xs outline-none" />
            <input required placeholder="Company Name" value={newLead.company} onChange={(e) => setNewLead({ ...newLead, company: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-xs outline-none" />
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="Role (e.g. CTO)" value={newLead.role} onChange={(e) => setNewLead({ ...newLead, role: e.target.value })} className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-xs outline-none" />
              <input type="number" placeholder="ACV ($)" value={newLead.value} onChange={(e) => setNewLead({ ...newLead, value: e.target.value })} className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-xs outline-none" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-semibold cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-xl bg-[#5e54f0] px-5 py-2 text-xs font-semibold text-white cursor-pointer">Create & AI Score</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
