"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, CreditCard, Sparkles, Printer, X } from "lucide-react";

interface BillingWorkspace {
  id: string;
  name: string;
  plan: "STARTER" | "PRO" | "BUSINESS";
  billingCycle: "MONTHLY" | "YEARLY";
  aiCreditsUsed: number;
  aiCreditsLimit: number;
  runsUsed: number;
  runsLimit: number;
}

interface InvoiceItem {
  id: string;
  number: string;
  amountCents: number;
  status: string;
  planName: string;
  periodStart: string;
  periodEnd: string;
  createdAt: string;
}

const PLANS = [
  { id: "STARTER" as const, name: "Starter Plan", monthly: 0, yearly: 0, credits: "2,500", runs: "1,000" },
  { id: "PRO" as const, name: "Pro Plan", monthly: 49, yearly: 41, credits: "25,000", runs: "50,000" },
  { id: "BUSINESS" as const, name: "Business Plan", monthly: 149, yearly: 126, credits: "100,000", runs: "250,000" },
];

export function BillingClient() {
  const [ws, setWs] = useState<BillingWorkspace | null>(null);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [cycle, setCycle] = useState<"MONTHLY" | "YEARLY">("MONTHLY");
  const [upgrading, setUpgrading] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<InvoiceItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/billing");
    if (res.ok) {
      const json = await res.json();
      setWs(json.workspace);
      setInvoices(json.invoices);
      setCycle(json.workspace.billingCycle === "YEARLY" ? "YEARLY" : "MONTHLY");
    }
  }

  useEffect(() => {
    load();
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function selectPlan(planId: "STARTER" | "PRO" | "BUSINESS") {
    setUpgrading(planId);
    try {
      const res = await fetch("/api/billing/upgrade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId, billingCycle: cycle }),
      });
      if (res.ok) {
        notify(`Switched workspace to ${planId} (${cycle})`);
        await load();
      }
    } finally {
      setUpgrading(null);
    }
  }

  if (!ws) return null;

  const creditPct = Math.min(100, Math.round((ws.aiCreditsUsed / Math.max(1, ws.aiCreditsLimit)) * 100));
  const runsPct = Math.min(100, Math.round((ws.runsUsed / Math.max(1, ws.runsLimit)) * 100));

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#5b4ce6] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Billing, Usage & Subscriptions</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Monitor live AI credit consumption, switch plans seamlessly, and download invoices.
          </p>
        </div>
        <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] p-1 text-xs font-semibold">
          {(["MONTHLY", "YEARLY"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCycle(c)}
              className={`rounded-lg px-3.5 py-1.5 cursor-pointer ${
                cycle === c ? "bg-[#5e54f0] text-white" : "text-slate-500"
              }`}
            >
              {c === "MONTHLY" ? "Monthly" : "Yearly (Save 15%)"}
            </button>
          ))}
        </div>
      </div>

      {/* Live Usage Meters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { label: "AI Credits Used", used: ws.aiCreditsUsed, limit: ws.aiCreditsLimit, pct: creditPct },
          { label: "Workflow Runs Used", used: ws.runsUsed, limit: ws.runsLimit, pct: runsPct },
        ].map((m) => (
          <div
            key={m.label}
            className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5"
          >
            <div className="flex items-center justify-between text-xs font-bold mb-2">
              <span>{m.label}</span>
              <span className="text-[#5b4ce6] dark:text-[#b8b6ff]">{m.pct}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8b8df8] to-[#5848e8]"
                style={{ width: `${m.pct}%` }}
              />
            </div>
            <div className="mt-2 text-[11px] text-slate-400">
              {m.used.toLocaleString()} / {m.limit.toLocaleString()} included in <strong>{ws.plan}</strong>
            </div>
          </div>
        ))}
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {PLANS.map((p) => {
          const isCurrent = ws.plan === p.id;
          const price = cycle === "MONTHLY" ? p.monthly : p.yearly;
          return (
            <div
              key={p.id}
              className={`rounded-2xl border p-6 flex flex-col justify-between ${
                isCurrent
                  ? "border-[#635bff] bg-indigo-50/40 dark:bg-[#635bff]/15 shadow-lg shadow-[#635bff]/15"
                  : "border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-[#635bff]" /> {p.name}
                  </h2>
                  {isCurrent && (
                    <span className="rounded-full bg-[#5e54f0] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      Current
                    </span>
                  )}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-bold">
                    {price === 0 ? "Free" : `$${price}`}
                  </span>
                  {price > 0 && <span className="text-xs text-slate-400">/month</span>}
                </div>
                <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-[#c7c9e2]">
                  <li>• {p.credits} AI Credits / month</li>
                  <li>• {p.runs} Workflow Runs / month</li>
                  <li>• Scoped REST API v1 & Audit Logs</li>
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || upgrading === p.id}
                onClick={() => selectPlan(p.id)}
                className={`mt-6 w-full rounded-xl py-2.5 text-xs font-semibold transition cursor-pointer ${
                  isCurrent
                    ? "bg-slate-200 dark:bg-white/10 text-slate-500 cursor-default"
                    : "bg-[#5e54f0] text-white hover:brightness-110"
                }`}
              >
                {isCurrent ? "Active Plan" : upgrading === p.id ? "Updating..." : `Switch to ${p.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Invoices Table */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5">
        <div className="flex items-center gap-2 mb-4">
          <CreditCard className="h-4 w-4 text-[#635bff]" />
          <h2 className="text-sm font-bold">Invoice History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-400">
              <tr>
                <th className="py-2.5 px-3">Invoice #</th>
                <th className="py-2.5 px-3">Plan</th>
                <th className="py-2.5 px-3">Amount</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 px-3 font-mono font-bold">{inv.number}</td>
                  <td className="py-3 px-3">{inv.planName}</td>
                  <td className="py-3 px-3 font-bold">${(inv.amountCents / 100).toFixed(2)}</td>
                  <td className="py-3 px-3">
                    <span className="rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => setReceipt(inv)}
                      className="text-[#5b4ce6] dark:text-[#a5a3ff] font-semibold hover:underline cursor-pointer"
                    >
                      View Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable Receipt Modal */}
      {receipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setReceipt(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0d0f20] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Invoice Receipt {receipt.number}</h3>
              <button type="button" onClick={() => setReceipt(null)}><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-2 text-xs border-y border-slate-200 dark:border-white/10 py-4">
              <div className="flex justify-between"><span className="text-slate-400">Workspace</span><strong>{ws.name}</strong></div>
              <div className="flex justify-between"><span className="text-slate-400">Plan</span><strong>{receipt.planName}</strong></div>
              <div className="flex justify-between"><span className="text-slate-400">Status</span><strong className="text-emerald-500">{receipt.status}</strong></div>
              <div className="flex justify-between"><span className="text-slate-400">Amount Paid</span><strong>${(receipt.amountCents / 100).toFixed(2)} USD</strong></div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5e54f0] py-2.5 text-xs font-semibold text-white cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" /> Print Receipt
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
