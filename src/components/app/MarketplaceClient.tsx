"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Store,
  Sparkles,
  CheckCircle2,
  Workflow,
  FlaskConical,
  Flag,
  Clock,
  ArrowRight,
  Search,
  Rocket,
} from "lucide-react";

interface BlueprintCardItem {
  slug: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  estimatedHoursSavedPerWeek: number;
  difficulty: string;
  workflow: { name: string };
  prompt: { name: string };
  evalDataset: { name: string; cases: unknown[] };
  featureFlag: { key: string };
  installed: {
    id: string;
    workflowId: string | null;
    promptId: string | null;
    evalDatasetId: string | null;
    flagKey: string | null;
    installedAt: string;
  } | null;
}

const CATEGORIES = [
  "All",
  "Sales AI",
  "Security & Compliance",
  "SRE & DevOps",
  "Customer Ops",
  "FinOps",
];

export function MarketplaceClient() {
  const [blueprints, setBlueprints] = useState<BlueprintCardItem[]>([]);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [installingSlug, setInstallingSlug] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function loadBlueprints() {
    const res = await fetch("/api/marketplace");
    if (res.ok) {
      const json = await res.json();
      setBlueprints(json.blueprints ?? []);
    }
  }

  useEffect(() => {
    loadBlueprints();
  }, []);

  async function installBlueprint(bp: BlueprintCardItem) {
    setInstallingSlug(bp.slug);
    const res = await fetch("/api/marketplace/install", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: bp.slug }),
    });
    setInstallingSlug(null);
    if (res.ok) {
      notify(
        `Deployed "${bp.name}" — Workflow + Prompt + Golden Eval Set + Feature Flag installed atomically!`
      );
      await loadBlueprints();
    }
  }

  const filtered = blueprints.filter((bp) => {
    const matchCat = category === "All" || bp.category === category;
    const matchQ =
      !query.trim() ||
      bp.name.toLowerCase().includes(query.toLowerCase()) ||
      bp.tagline.toLowerCase().includes(query.toLowerCase()) ||
      bp.category.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQ;
  });

  const installedCount = blueprints.filter((b) => b.installed).length;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#5b4ce6] px-4 py-3 text-xs font-semibold text-white shadow-xl max-w-md">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Store className="h-6 w-6 text-[#635bff]" /> 1-Click AI Solution Blueprints Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Atomically deploy production-ready multi-module bundles — Visual DAG Workflow + Prompt Template + Golden Evals + Feature Flag — in a single click.
          </p>
        </div>

        <span className="shrink-0 whitespace-nowrap rounded-full border border-[#635bff]/30 bg-[#635bff]/10 px-3.5 py-1.5 text-xs font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
          {installedCount} / {blueprints.length} Blueprints Deployed
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? "bg-[#635bff] text-white shadow-xs"
                  : "border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] text-slate-600 dark:text-slate-300 hover:border-[#635bff]/50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search blueprints..."
            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] pl-9 pr-3 py-2 text-xs outline-none focus:border-[#635bff]"
          />
        </div>
      </div>

      {/* Blueprints Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((bp) => {
          const isInstalled = Boolean(bp.installed);
          return (
            <div
              key={bp.slug}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition ${
                isInstalled
                  ? "border-emerald-500/35 bg-emerald-500/[0.03] dark:bg-[#0c0d1b]"
                  : "border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] hover:border-[#635bff]/40"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#635bff]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
                      {bp.category}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                      <Clock className="h-3 w-3" /> Saves ~{bp.estimatedHoursSavedPerWeek}h/wk
                    </span>
                  </div>
                  {isInstalled && (
                    <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> Installed
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="text-base font-bold">{bp.name}</h2>
                  <p className="text-xs text-slate-600 dark:text-[#a2a5c4] mt-1 leading-relaxed">
                    {bp.description}
                  </p>
                </div>

                {/* 4 Bundled Artifacts */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-xl border border-slate-200/70 dark:border-white/[0.07] bg-slate-50/70 dark:bg-white/[0.02] p-2.5 text-[11px]">
                    <div className="flex items-center gap-1.5 font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
                      <Workflow className="h-3.5 w-3.5 shrink-0" /> Visual Workflow
                    </div>
                    <div className="truncate text-slate-500 dark:text-[#9699b8] mt-0.5">
                      {bp.workflow.name}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/70 dark:border-white/[0.07] bg-slate-50/70 dark:bg-white/[0.02] p-2.5 text-[11px]">
                    <div className="flex items-center gap-1.5 font-bold text-sky-600 dark:text-sky-300">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" /> Prompt Template
                    </div>
                    <div className="truncate text-slate-500 dark:text-[#9699b8] mt-0.5">
                      {bp.prompt.name}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/70 dark:border-white/[0.07] bg-slate-50/70 dark:bg-white/[0.02] p-2.5 text-[11px]">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-300">
                      <FlaskConical className="h-3.5 w-3.5 shrink-0" /> Golden Eval Set
                    </div>
                    <div className="truncate text-slate-500 dark:text-[#9699b8] mt-0.5">
                      {bp.evalDataset.cases.length} regression cases
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/70 dark:border-white/[0.07] bg-slate-50/70 dark:bg-white/[0.02] p-2.5 text-[11px]">
                    <div className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-300">
                      <Flag className="h-3.5 w-3.5 shrink-0" /> Feature Flag
                    </div>
                    <div className="truncate font-mono text-slate-500 dark:text-[#9699b8] mt-0.5">
                      {bp.featureFlag.key}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div className="pt-3 border-t border-slate-100 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
                {isInstalled && bp.installed ? (
                  <div className="flex flex-wrap items-center gap-2 w-full">
                    {bp.installed.workflowId && (
                      <Link
                        href={`/app/workflows/${bp.installed.workflowId}`}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#635bff] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95"
                      >
                        Open Workflow <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    <Link
                      href="/app/evals"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2 text-xs font-semibold hover:border-[#635bff]"
                    >
                      Open Evals
                    </Link>
                    <Link
                      href="/app/flags"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2 text-xs font-semibold hover:border-[#635bff]"
                    >
                      Open Flags
                    </Link>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={installingSlug === bp.slug}
                    onClick={() => installBlueprint(bp)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#5d50ee]/25 hover:opacity-95 disabled:opacity-60 cursor-pointer"
                  >
                    <Rocket className="h-3.5 w-3.5" />
                    {installingSlug === bp.slug
                      ? "Deploying 4 Modules Atomically..."
                      : "Deploy Full Blueprint"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
