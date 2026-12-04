"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  Workflow,
  BarChart3,
  Bot,
  Users,
  Plug,
  FileText,
  ShieldCheck,
  UserPlus,
  CreditCard,
  Settings,
  Search,
  Bell,
  Sun,
  Moon,
  ChevronDown,
  Plus,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Check,
  AlertTriangle,
  Sparkles,
  Cpu,
  BookOpen,
  Keyboard,
  ShieldAlert,
  Flag,
  DollarSign,
  Radio,
  FlaskConical,
  ScrollText,
  Store,
  BellRing,
  KeyRound,
  Network,
  CalendarClock,
  ClipboardCheck,
  GitMerge,
  Gauge,
  DatabaseBackup,
} from "lucide-react";
import { ZifonLogo } from "@/components/brand/ZifonLogo";
import { CommandPalette } from "./CommandPalette";

interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  plan: string;
  role: string;
}

interface AppShellProps {
  user: { id: string; name: string; email: string };
  workspace: {
    id: string;
    name: string;
    slug: string;
    plan: string;
    theme: string;
    aiCreditsUsed: number;
    aiCreditsLimit: number;
    runsUsed: number;
    runsLimit: number;
  };
  workspaces: WorkspaceSummary[];
  openAnomalies: Array<{ id: string; title: string; severity: string }>;
  children: React.ReactNode;
}

const NAV_GROUPS = [
  {
    title: "Core Platform",
    items: [
      { href: "/app", label: "Dashboard", icon: LayoutGrid, exact: true },
      { href: "/app/workflows", label: "Workflows", icon: Workflow },
      { href: "/app/marketplace", label: "Blueprints Hub", icon: Store },
      { href: "/app/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/app/assistant", label: "AI Copilot", icon: Bot },
      { href: "/app/agents", label: "AI Agents", icon: Cpu },
      { href: "/app/swarm", label: "Agent Swarm", icon: GitMerge },
      { href: "/app/knowledge", label: "Knowledge RAG", icon: BookOpen },
      { href: "/app/prompts", label: "Prompt Studio", icon: Sparkles },
      { href: "/app/router", label: "Model Router", icon: Network },
      { href: "/app/evals", label: "AI Evals", icon: FlaskConical },
      { href: "/app/leads", label: "Leads CRM", icon: Users },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/app/integrations", label: "Integrations", icon: Plug },
      { href: "/app/guardrails", label: "AI Guardrails", icon: ShieldAlert },
      { href: "/app/flags", label: "Feature Flags", icon: Flag },
      { href: "/app/finops", label: "AI FinOps", icon: DollarSign },
      { href: "/app/status", label: "Status & Incidents", icon: Radio },
      { href: "/app/schedules", label: "Cron Schedules", icon: CalendarClock },
      { href: "/app/logs", label: "Log Explorer", icon: ScrollText },
      { href: "/app/alerts", label: "SLA Alerts", icon: BellRing },
      { href: "/app/ratelimits", label: "Rate Limits", icon: Gauge },
      { href: "/app/vault", label: "Secrets Vault", icon: KeyRound },
      { href: "/app/compliance", label: "Compliance", icon: ClipboardCheck },
      { href: "/app/governance", label: "Data Governance", icon: DatabaseBackup },
      { href: "/app/reports", label: "Reports", icon: FileText },
      { href: "/app/security", label: "Security & API", icon: ShieldCheck },
    ],
  },
  {
    title: "Workspace",
    items: [
      { href: "/app/team", label: "Team & RBAC", icon: UserPlus },
      { href: "/app/billing", label: "Billing", icon: CreditCard },
      { href: "/app/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function AppShell({
  user,
  workspace,
  workspaces,
  openAnomalies,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [theme, setTheme] = useState<"LIGHT" | "DARK">(
    workspace.theme === "DARK" ? "DARK" : "LIGHT"
  );
  const [cmdOpen, setCmdOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [wsOpen, setWsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [createWsOpen, setCreateWsOpen] = useState(false);
  const [newWsName, setNewWsName] = useState("");
  const [creatingWs, setCreatingWs] = useState(false);

  // Keyboard shortcut Cmd+K / Ctrl+K and Escape for drawers
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (
        e.key === "?" &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      } else if (e.key === "Escape") {
        setMobileNavOpen(false);
        setWsOpen(false);
        setNotifOpen(false);
        setShortcutsOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function toggleTheme() {
    const next = theme === "LIGHT" ? "DARK" : "LIGHT";
    setTheme(next);
    await fetch("/api/workspaces/current", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: next }),
    }).catch(() => {});
  }

  async function switchWorkspace(workspaceId: string) {
    setWsOpen(false);
    const res = await fetch("/api/workspaces/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId }),
    });
    if (res.ok) {
      router.refresh();
      window.location.reload();
    }
  }

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!newWsName.trim()) return;
    setCreatingWs(true);
    const res = await fetch("/api/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newWsName }),
    });
    setCreatingWs(false);
    if (res.ok) {
      setNewWsName("");
      setCreateWsOpen(false);
      window.location.reload();
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const creditPct = Math.min(
    100,
    Math.round((workspace.aiCreditsUsed / Math.max(1, workspace.aiCreditsLimit)) * 100)
  );
  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isDark = theme === "DARK";

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand + Workspace Switcher */}
      <div className="px-4 pt-5 pb-3">
        <div className="flex items-center justify-between mb-4 px-1">
          <Link href="/app">
            <ZifonLogo size="md" variant={isDark ? "dark" : "light"} showDot />
          </Link>
          <span className="rounded-md bg-[#635bff]/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#5b4ce6] dark:text-[#a8a6ff]">
            {workspace.plan}
          </span>
        </div>

        {/* Workspace Switcher Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setWsOpen((v) => !v)}
            className="w-full flex items-center justify-between rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-3 py-2 text-left transition hover:border-[#635bff]/50 cursor-pointer"
          >
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                {workspace.name}
              </div>
              <div className="truncate text-[10px] text-slate-500 dark:text-[#8b8eae]">
                {workspace.slug}
              </div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </button>

          {wsOpen && (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0e1022] p-1.5 shadow-xl">
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => switchWorkspace(ws.id)}
                  className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                >
                  <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                    {ws.name}
                  </span>
                  {ws.id === workspace.id && (
                    <Check className="h-3.5 w-3.5 text-[#5b4ce6] dark:text-[#a5a3ff]" />
                  )}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setWsOpen(false);
                  setCreateWsOpen(true);
                }}
                className="mt-1 w-full flex items-center gap-1.5 border-t border-slate-100 dark:border-white/10 px-2.5 pt-2 pb-1.5 text-xs font-semibold text-[#5b4ce6] dark:text-[#a5a3ff] hover:underline cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Create Workspace
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#6f7293]">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                      active
                        ? "bg-gradient-to-r from-[#685ef7] to-[#5648e6] text-white shadow-md shadow-[#5d50ee]/30"
                        : "text-slate-600 dark:text-[#a5a8c5] hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom AI Credits Card */}
      <div className="p-3 border-t border-slate-200/80 dark:border-white/[0.08]">
        <div className="rounded-xl border border-slate-200/80 dark:border-[#8b8df8]/20 bg-slate-50 dark:bg-[#0e1024] p-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
            <span>AI Credits</span>
            <span>{creditPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#8b8df8] to-[#5848e8]"
              style={{ width: `${creditPct}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500 dark:text-[#8689a8]">
            <span>
              {workspace.aiCreditsUsed.toLocaleString()} /{" "}
              {workspace.aiCreditsLimit.toLocaleString()}
            </span>
            <Link
              href="/app/billing"
              className="font-semibold text-[#5b4ce6] dark:text-[#a5a3ff] hover:underline"
            >
              Upgrade
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={isDark ? "dark" : ""}>
      <div className="min-h-screen flex bg-[#f6f7fb] dark:bg-[#05060f] text-slate-900 dark:text-white transition-colors duration-200">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#080914] sticky top-0 h-screen">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          >
            <div
              className="h-full w-64 bg-white dark:bg-[#080914] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-end p-2">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-2 text-slate-500"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {sidebarContent}
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Header */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 dark:border-white/[0.07] bg-white/90 dark:bg-[#080914]/85 px-4 sm:px-6 backdrop-blur-xl">
            <div className="flex items-center gap-3 flex-1 max-w-md">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden rounded-lg border border-slate-200 dark:border-white/10 p-2 text-slate-600 dark:text-slate-300"
              >
                <Menu className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2 text-xs text-slate-400 transition hover:border-[#635bff]/50 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Search className="h-3.5 w-3.5" />
                  Search anything, jump to workflow, or ask AI...
                </span>
                <kbd className="hidden sm:inline rounded bg-white dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-300 border border-slate-200 dark:border-white/10">
                  ⌘K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/"
                title="View Marketing Website"
                className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
              >
                Site <ExternalLink className="h-3 w-3" />
              </Link>

              <button
                type="button"
                onClick={() => setShortcutsOpen(true)}
                title="Keyboard shortcuts (?)"
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-200 hover:border-[#635bff]/50 cursor-pointer"
              >
                <Keyboard className="h-4 w-4" />
              </button>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                title={`Switch to ${isDark ? "Crisp Light" : "Obsidian Dark"} mode`}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-200 hover:border-[#635bff]/50 cursor-pointer"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {/* Notifications Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-200 hover:border-[#635bff]/50 cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {openAnomalies.length > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white">
                      {openAnomalies.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 top-full mt-2 w-80 rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0d0f20] p-3 shadow-2xl z-50">
                    <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-100 dark:border-white/10">
                      <span className="text-xs font-bold">Active Alerts</span>
                      <Link
                        href="/app/analytics"
                        onClick={() => setNotifOpen(false)}
                        className="text-[11px] font-semibold text-[#5b4ce6] dark:text-[#a5a3ff]"
                      >
                        View all
                      </Link>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {openAnomalies.length === 0 ? (
                        <div className="py-4 text-center text-xs text-slate-400">
                          All systems nominal. Zero open anomalies.
                        </div>
                      ) : (
                        openAnomalies.map((a) => (
                          <Link
                            key={a.id}
                            href="/app/analytics"
                            onClick={() => setNotifOpen(false)}
                            className="flex items-start gap-2.5 rounded-xl p-2 hover:bg-slate-50 dark:hover:bg-white/5"
                          >
                            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
                            <div>
                              <div className="text-xs font-semibold leading-snug">
                                {a.title}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                Severity: {a.severity}
                              </div>
                            </div>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Avatar & Sign Out */}
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-white/10">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#7c74ff] to-[#4e42d9] text-xs font-bold text-white">
                  {initials}
                </div>
                <div className="hidden md:block leading-tight">
                  <div className="text-xs font-semibold">{user.name}</div>
                  <div className="text-[10px] text-slate-500 dark:text-[#8689a8]">
                    {user.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  className="ml-1 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-rose-500 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </header>

          {/* Main Routed Workspace Content */}
          <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">
            {children}
          </main>
        </div>

        {/* Cmd+K Command Palette */}
        <CommandPalette
          open={cmdOpen}
          onClose={() => setCmdOpen(false)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        {/* Keyboard Shortcuts Cheatsheet Modal */}
        {shortcutsOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
            onClick={() => setShortcutsOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0d0f20] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <Keyboard className="h-4 w-4 text-[#635bff]" /> Keyboard Shortcuts
                </h2>
                <button type="button" onClick={() => setShortcutsOpen(false)} className="cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2 text-xs">
                {[
                  { keys: "⌘ K / Ctrl K", desc: "Open Global Command Palette" },
                  { keys: "?", desc: "Toggle Keyboard Shortcuts Cheatsheet" },
                  { keys: "Esc", desc: "Close open modals, drawers, or popovers" },
                  { keys: "↑ / ↓ / Enter", desc: "Navigate and run actions in Command Palette" },
                ].map((s) => (
                  <div
                    key={s.keys}
                    className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-white/[0.07] px-3.5 py-2.5"
                  >
                    <span className="text-slate-600 dark:text-slate-300">{s.desc}</span>
                    <kbd className="rounded-lg bg-slate-100 dark:bg-white/10 px-2 py-1 font-mono text-[10px] font-bold">
                      {s.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Create Workspace Modal */}
        {createWsOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
            onClick={() => setCreateWsOpen(false)}
          >
            <form
              onSubmit={handleCreateWorkspace}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0d0f20] p-6 shadow-2xl space-y-4"
            >
              <h2 className="text-lg font-bold">Create New Workspace</h2>
              <p className="text-xs text-slate-500 dark:text-[#9497b5]">
                Workspaces isolate your workflows, leads, API keys, and billing cleanly.
              </p>
              <input
                type="text"
                required
                value={newWsName}
                onChange={(e) => setNewWsName(e.target.value)}
                placeholder="e.g. Europe Enterprise Ops"
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-2.5 text-sm outline-none focus:border-[#635bff]"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateWsOpen(false)}
                  className="rounded-xl border border-slate-200 dark:border-white/15 px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingWs}
                  className="rounded-xl bg-[#5e54f0] px-5 py-2 text-xs font-semibold text-white hover:brightness-110 cursor-pointer disabled:opacity-60"
                >
                  {creatingWs ? "Creating..." : "Create Workspace"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
