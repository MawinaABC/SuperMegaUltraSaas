"use client";

import React, { useState } from "react";
import { CheckCircle2, Save, Sun, Moon, Cpu } from "lucide-react";

export function SettingsClient({
  workspace,
}: {
  workspace: { id: string; name: string; slug: string; plan: string; theme: string };
}) {
  const [name, setName] = useState(workspace.name);
  const [theme, setTheme] = useState<"LIGHT" | "DARK">(
    workspace.theme === "DARK" ? "DARK" : "LIGHT"
  );
  const [aiModel, setAiModel] = useState("zifon-neural-v4");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/workspaces/current", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, theme }),
      });
      if (res.ok) {
        setToast("Workspace settings saved! Refreshing theme...");
        setTimeout(() => window.location.reload(), 700);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#5b4ce6] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Workspace Settings</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
          Configure workspace identity, appearance theme, and AI neural model defaults.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-6 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              Workspace Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm outline-none focus:border-[#635bff]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              Workspace Slug (Immutable)
            </label>
            <input
              readOnly
              value={workspace.slug}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-slate-400 font-mono outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-2">
            Workspace Theme Mode
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTheme("LIGHT")}
              className={`flex items-center gap-3 rounded-xl border p-4 text-left cursor-pointer ${
                theme === "LIGHT"
                  ? "border-[#635bff] bg-indigo-50/60 dark:bg-[#635bff]/15"
                  : "border-slate-200 dark:border-white/10"
              }`}
            >
              <Sun className="h-5 w-5 text-amber-500" />
              <div>
                <div className="text-xs font-bold">Crisp Light</div>
                <div className="text-[11px] text-slate-400">Signature Zifon daylight UI</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTheme("DARK")}
              className={`flex items-center gap-3 rounded-xl border p-4 text-left cursor-pointer ${
                theme === "DARK"
                  ? "border-[#635bff] bg-indigo-50/60 dark:bg-[#635bff]/15"
                  : "border-slate-200 dark:border-white/10"
              }`}
            >
              <Moon className="h-5 w-5 text-[#8b8df8]" />
              <div>
                <div className="text-xs font-bold">Obsidian Dark</div>
                <div className="text-[11px] text-slate-400">Midnight focus aesthetic</div>
              </div>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1.5 flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 text-[#635bff]" /> Default Neural Inference Engine
          </label>
          <select
            value={aiModel}
            onChange={(e) => setAiModel(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#121428] px-3.5 py-2.5 text-sm outline-none"
          >
            <option value="zifon-neural-v4">Zifon Neural v4 (Fast Local + Tool-Calling)</option>
            <option value="openai-byok">OpenAI GPT-4o (BYOK via OPENAI_API_KEY)</option>
            <option value="gemini-byok">Google Gemini 2.5 Pro (BYOK via GEMINI_API_KEY)</option>
          </select>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#5e54f0] px-6 py-2.5 text-xs font-semibold text-white shadow-md hover:brightness-110 cursor-pointer disabled:opacity-60"
          >
            <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Workspace Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
