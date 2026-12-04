"use client";

import React, { useEffect, useState } from "react";
import {
  KeyRound,
  Lock,
  Plus,
  Eye,
  EyeOff,
  RotateCcw,
  Trash2,
  Copy,
  Check,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

interface VaultSecretItem {
  id: string;
  keyName: string;
  environment: "PRODUCTION" | "STAGING" | "DEVELOPMENT" | string;
  description: string;
  maskedPreview: string;
  version: number;
  lastRotatedAt: string;
  createdAt: string;
}

export function VaultClient() {
  const [secrets, setSecrets] = useState<VaultSecretItem[]>([]);
  const [envFilter, setEnvFilter] = useState<string>("ALL");
  const [keyName, setKeyName] = useState("");
  const [environment, setEnvironment] = useState<"PRODUCTION" | "STAGING" | "DEVELOPMENT">("PRODUCTION");
  const [value, setValue] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [rotatingId, setRotatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function loadSecrets() {
    const res = await fetch("/api/vault");
    if (res.ok) {
      const json = await res.json();
      setSecrets(json.secrets ?? []);
    }
  }

  useEffect(() => {
    loadSecrets();
  }, []);

  async function addSecret(e: React.FormEvent) {
    e.preventDefault();
    if (!keyName.trim() || !value.trim()) return;
    setSaving(true);
    const res = await fetch("/api/vault", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keyName, environment, value, description }),
    });
    setSaving(false);
    if (res.ok) {
      const json = await res.json();
      setKeyName("");
      setValue("");
      setDescription("");
      notify(`Encrypted ${json.secret.keyName} with AES-256-GCM (${json.secret.environment})`);
      await loadSecrets();
    }
  }

  async function toggleReveal(id: string) {
    if (revealed[id]) {
      setRevealed((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      return;
    }

    const res = await fetch(`/api/vault/${id}`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setRevealed((prev) => ({ ...prev, [id]: data.plaintext }));
      notify(`Audited decryption reveal logged for ${data.keyName}`);
    }
  }

  async function rotateSecret(id: string) {
    setRotatingId(id);
    const res = await fetch(`/api/vault/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autoGenerate: true }),
    });
    setRotatingId(null);
    if (res.ok) {
      const json = await res.json();
      setRevealed((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      notify(`Rotated ${json.secret.keyName} to v${json.secret.version}`);
      await loadSecrets();
    }
  }

  async function deleteSecret(id: string) {
    const res = await fetch(`/api/vault/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Secret permanently deleted from vault");
      await loadSecrets();
    }
  }

  function copyRef(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  const filtered = secrets.filter((s) =>
    envFilter === "ALL" ? true : s.environment === envFilter
  );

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
            <KeyRound className="h-6 w-6 text-[#635bff]" /> AES-256-GCM Secrets & Environment Vault
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Authenticated symmetric encryption at rest with per-secret 96-bit IVs, 128-bit GCM auth tags, audited reveals, and 1-click rotation.
          </p>
        </div>

        <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4" /> AES-256-GCM Active
        </span>
      </div>

      {/* Add Encrypted Secret Form */}
      <form
        onSubmit={addSecret}
        className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <Lock className="h-4 w-4 text-[#635bff]" /> Encrypt & Store New Secret
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            placeholder="KEY_NAME (e.g., ANTHROPIC_API_KEY)"
            className="md:col-span-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2 font-mono text-xs outline-none focus:border-[#635bff]"
          />
          <select
            value={environment}
            onChange={(e) =>
              setEnvironment(e.target.value as "PRODUCTION" | "STAGING" | "DEVELOPMENT")
            }
            className="md:col-span-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-3 pr-7 py-2 text-xs outline-none focus:border-[#635bff]"
          >
            <option value="PRODUCTION">PRODUCTION</option>
            <option value="STAGING">STAGING</option>
            <option value="DEVELOPMENT">DEVELOPMENT</option>
          </select>
          <input
            type="password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Secret plaintext value (encrypted immediately)"
            className="md:col-span-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2 font-mono text-xs outline-none focus:border-[#635bff]"
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Usage description (optional)"
            className="md:col-span-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2 text-xs outline-none focus:border-[#635bff]"
          />
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-[11px] text-slate-400">
            Reference secrets inside workflow nodes with{" "}
            <code className="font-mono text-[#5b4ce6] dark:text-[#b4b2ff]">
              {"{{secrets.KEY_NAME}}"}
            </code>
          </span>
          <button
            type="submit"
            disabled={saving}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> {saving ? "Encrypting..." : "Encrypt & Save Secret"}
          </button>
        </div>
      </form>

      {/* Secrets List */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold">Stored Encrypted Secrets ({filtered.length})</h2>
          <div className="flex items-center gap-1.5">
            {["ALL", "PRODUCTION", "STAGING", "DEVELOPMENT"].map((env) => (
              <button
                key={env}
                type="button"
                onClick={() => setEnvFilter(env)}
                className={`rounded-lg px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                  envFilter === env
                    ? "bg-[#635bff] text-white"
                    : "bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300"
                }`}
              >
                {env}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {filtered.map((s) => {
            const plain = revealed[s.id];
            const templateRef = `{{secrets.${s.keyName}}}`;
            return (
              <div
                key={s.id}
                className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold">{s.keyName}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        s.environment === "PRODUCTION"
                          ? "bg-rose-500/15 text-rose-500"
                          : s.environment === "STAGING"
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                          : "bg-sky-500/15 text-sky-600 dark:text-sky-300"
                      }`}
                    >
                      {s.environment}
                    </span>
                    <span className="rounded-md bg-[#635bff]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
                      v{s.version}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyRef(`ref_${s.id}`, templateRef)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070812] px-2 py-0.5 font-mono text-[10px] text-slate-500 hover:border-[#635bff] cursor-pointer"
                    >
                      {copiedId === `ref_${s.id}` ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {templateRef}
                    </button>
                  </div>

                  {s.description && (
                    <div className="text-[11px] text-slate-500 dark:text-[#9699b8]">
                      {s.description}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
                    <span
                      className={`rounded-lg px-2.5 py-1 ${
                        plain
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-slate-200/70 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {plain ?? s.maskedPreview}
                    </span>
                    <span className="font-sans text-slate-400">
                      Rotated {new Date(s.lastRotatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleReveal(s.id)}
                    className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0e1022] px-3 py-1.5 text-xs font-semibold hover:border-[#635bff] cursor-pointer"
                  >
                    {plain ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {plain ? "Hide" : "Reveal"}
                  </button>
                  <button
                    type="button"
                    disabled={rotatingId === s.id}
                    onClick={() => rotateSecret(s.id)}
                    className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-lg border border-[#635bff]/35 bg-[#635bff]/10 px-3 py-1.5 text-xs font-semibold text-[#5b4ce6] dark:text-[#b4b2ff] hover:bg-[#635bff]/20 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {rotatingId === s.id ? "Rotating..." : "Rotate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSecret(s.id)}
                    className="rounded-lg border border-slate-200 dark:border-white/10 p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                    title="Delete secret"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
