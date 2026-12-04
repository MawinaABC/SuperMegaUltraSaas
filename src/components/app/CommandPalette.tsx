"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  LayoutGrid,
  Workflow,
  BarChart3,
  Bot,
  Users,
  Plug,
  FileText,
  ShieldCheck,
  CreditCard,
  Settings,
  Sun,
  Moon,
  Sparkles,
  CornerDownLeft,
} from "lucide-react";

interface CommandItem {
  id: string;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
}

export function CommandPalette({
  open,
  onClose,
  theme,
  onToggleTheme,
}: {
  open: boolean;
  onClose: () => void;
  theme: "LIGHT" | "DARK";
  onToggleTheme: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const items: CommandItem[] = [
    { id: "nav-dash", label: "Go to Command Center Dashboard", group: "Navigate", icon: LayoutGrid, action: () => router.push("/app") },
    { id: "nav-wf", label: "Open Visual AI Workflow Hub", group: "Navigate", icon: Workflow, action: () => router.push("/app/workflows") },
    { id: "nav-bp", label: "Open 1-Click Solution Blueprints Marketplace", group: "Navigate", icon: Sparkles, action: () => router.push("/app/marketplace") },
    { id: "nav-an", label: "Open Predictive Analytics Studio", group: "Navigate", icon: BarChart3, action: () => router.push("/app/analytics") },
    { id: "nav-ai", label: "Ask Natural Language AI Copilot", group: "Navigate", icon: Bot, action: () => router.push("/app/assistant") },
    { id: "nav-agents", label: "Open Autonomous AI Agents Mission Control", group: "Navigate", icon: Sparkles, action: () => router.push("/app/agents") },
    { id: "nav-swarm", label: "Open Multi-Agent Swarm Orchestration Studio", group: "Navigate", icon: Sparkles, action: () => router.push("/app/swarm") },
    { id: "nav-rag", label: "Open Knowledge Base & RAG Semantic Search", group: "Navigate", icon: FileText, action: () => router.push("/app/knowledge") },
    { id: "nav-prompts", label: "Open AI Prompt Studio & A/B Benchmarker", group: "Navigate", icon: Sparkles, action: () => router.push("/app/prompts") },
    { id: "nav-router", label: "Open AI Model Router & Fallback Gateway", group: "Navigate", icon: Sparkles, action: () => router.push("/app/router") },
    { id: "nav-evals", label: "Open AI Evals & Regression Datasets", group: "Navigate", icon: Sparkles, action: () => router.push("/app/evals") },
    { id: "nav-leads", label: "Open AI Lead & Operations CRM", group: "Navigate", icon: Users, action: () => router.push("/app/leads") },
    { id: "nav-int", label: "Manage Integrations & Live Webhooks", group: "Navigate", icon: Plug, action: () => router.push("/app/integrations") },
    { id: "nav-guard", label: "Open AI Guardrails & PII Redaction Firewall", group: "Navigate", icon: ShieldCheck, action: () => router.push("/app/guardrails") },
    { id: "nav-flags", label: "Open Feature Flags & Rollout Console", group: "Navigate", icon: Sparkles, action: () => router.push("/app/flags") },
    { id: "nav-finops", label: "Open AI FinOps & Token Cost Observatory", group: "Navigate", icon: CreditCard, action: () => router.push("/app/finops") },
    { id: "nav-status", label: "Open Live Status & Incident Manager", group: "Navigate", icon: ShieldCheck, action: () => router.push("/app/status") },
    { id: "nav-sched", label: "Open Scheduled Cron Jobs & Queue Monitor", group: "Navigate", icon: Workflow, action: () => router.push("/app/schedules") },
    { id: "nav-logs", label: "Open Unified Live Log Explorer", group: "Navigate", icon: FileText, action: () => router.push("/app/logs") },
    { id: "nav-alerts", label: "Open Custom SLA & Alert Routing Rules", group: "Navigate", icon: ShieldCheck, action: () => router.push("/app/alerts") },
    { id: "nav-ratelimits", label: "Open API Rate Limiting & Token-Bucket Console", group: "Navigate", icon: ShieldCheck, action: () => router.push("/app/ratelimits") },
    { id: "nav-vault", label: "Open AES-256-GCM Secrets Vault", group: "Navigate", icon: ShieldCheck, action: () => router.push("/app/vault") },
    { id: "nav-comp", label: "Open Live Compliance & Evidence Center", group: "Navigate", icon: ShieldCheck, action: () => router.push("/app/compliance") },
    { id: "nav-gov", label: "Open Data Governance, GDPR Erasure & Backups", group: "Navigate", icon: ShieldCheck, action: () => router.push("/app/governance") },
    { id: "nav-rep", label: "Executive Reports & Exports", group: "Navigate", icon: FileText, action: () => router.push("/app/reports") },
    { id: "nav-sec", label: "Security, API Keys & Audit Logs", group: "Navigate", icon: ShieldCheck, action: () => router.push("/app/security") },
    { id: "nav-bill", label: "Billing, Usage & Plan Upgrades", group: "Navigate", icon: CreditCard, action: () => router.push("/app/billing") },
    { id: "nav-set", label: "Workspace Settings", group: "Navigate", icon: Settings, action: () => router.push("/app/settings") },
    {
      id: "act-theme",
      label: `Switch to ${theme === "LIGHT" ? "Obsidian Dark" : "Crisp Light"} Mode`,
      group: "Quick Actions",
      icon: theme === "LIGHT" ? Moon : Sun,
      action: onToggleTheme,
    },
    {
      id: "act-docs",
      label: "Open Developer API v1 Docs",
      group: "Quick Actions",
      icon: Sparkles,
      action: () => router.push("/docs"),
    },
  ];

  const filtered = items.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase()) ||
    item.group.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => (i + 1) % Math.max(1, filtered.length));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => (i - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length));
      } else if (e.key === "Enter" && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].action();
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, filtered, selectedIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/55 backdrop-blur-sm pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0c0d1b] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-white/10 px-4 py-3.5">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to page, toggle theme, or run an action..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none"
          />
          <kbd className="rounded bg-slate-100 dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-300">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No matching commands found.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition cursor-pointer ${
                    active
                      ? "bg-[#5e54f0] text-white"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 opacity-85" />
                    <span className="font-medium">{item.label}</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] ${
                      active ? "text-white/80" : "text-slate-400"
                    }`}
                  >
                    {item.group}
                    {active && <CornerDownLeft className="h-3 w-3" />}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
