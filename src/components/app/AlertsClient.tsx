"use client";

import React, { useEffect, useState } from "react";
import {
  BellRing,
  Play,
  Plus,
  Zap,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Activity,
} from "lucide-react";
import { METRIC_LABELS, evaluateComparator } from "@/lib/alert-rules";

interface AlertRuleItem {
  id: string;
  name: string;
  metricKey: string;
  operator: string;
  threshold: number;
  channel: string;
  target: string;
  cooldownMinutes: number;
  enabled: boolean;
  lastTriggeredAt: string | null;
  triggerCount: number;
}

interface AlertEventItem {
  id: string;
  observedValue: number;
  threshold: number;
  status: string;
  channel: string;
  message: string;
  createdAt: string;
  rule: { name: string; metricKey: string };
}

export function AlertsClient() {
  const [rules, setRules] = useState<AlertRuleItem[]>([]);
  const [events, setEvents] = useState<AlertEventItem[]>([]);
  const [liveMetrics, setLiveMetrics] = useState<Record<string, number>>({});
  const [evaluating, setEvaluating] = useState(false);
  const [firingId, setFiringId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [metricKey, setMetricKey] = useState("finops_spend_usd");
  const [operator, setOperator] = useState("GT");
  const [threshold, setThreshold] = useState(1500);
  const [channel, setChannel] = useState("SLACK");
  const [target, setTarget] = useState("#sre-alerts");
  const [cooldownMinutes, setCooldownMinutes] = useState(30);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function loadAll() {
    const res = await fetch("/api/alerts");
    if (res.ok) {
      const json = await res.json();
      setRules(json.rules ?? []);
      setEvents(json.events ?? []);
      setLiveMetrics(json.liveMetrics ?? {});
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function createRule(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        metricKey,
        operator,
        threshold: Number(threshold),
        channel,
        target,
        cooldownMinutes: Number(cooldownMinutes),
      }),
    });
    if (res.ok) {
      setName("");
      notify("SLA alert rule created");
      await loadAll();
    }
  }

  async function evaluateAll() {
    setEvaluating(true);
    const res = await fetch("/api/alerts/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    setEvaluating(false);
    if (res.ok) {
      const json = await res.json();
      notify(`Evaluated all active rules — ${json.firedCount} alert(s) fired`);
      await loadAll();
    }
  }

  async function testFireRule(ruleId: string) {
    setFiringId(ruleId);
    const res = await fetch("/api/alerts/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ruleId, forceTestFire: true }),
    });
    setFiringId(null);
    if (res.ok) {
      notify("Test alert dispatched and logged in Alert History!");
      await loadAll();
    }
  }

  async function toggleRule(rule: AlertRuleItem) {
    const res = await fetch(`/api/alerts/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: !rule.enabled }),
    });
    if (res.ok) {
      await loadAll();
    }
  }

  async function deleteRule(id: string) {
    const res = await fetch(`/api/alerts/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Alert rule deleted");
      await loadAll();
    }
  }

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
            <BellRing className="h-6 w-6 text-[#635bff]" /> Custom SLA & Alert Routing Rules
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Continuous threshold evaluation with cooldown suppression across FinOps burn, DLQ spikes, latency SLAs, and AI eval gates.
          </p>
        </div>

        <button
          type="button"
          disabled={evaluating}
          onClick={evaluateAll}
          className="shrink-0 whitespace-nowrap inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-[#5d50ee]/25 hover:opacity-95 disabled:opacity-60 cursor-pointer"
        >
          <Play className="h-3.5 w-3.5" />
          {evaluating ? "Evaluating Live Signals..." : "Evaluate All Rules Now"}
        </button>
      </div>

      {/* Live DB Signal Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {Object.entries(METRIC_LABELS).map(([k, meta]) => (
          <div
            key={k}
            className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-3.5"
          >
            <div className="text-[10px] font-semibold text-slate-400 truncate">{meta.label}</div>
            <div className="mt-1 text-lg font-bold flex items-baseline gap-1">
              <span>{liveMetrics[k] ?? 0}</span>
              <span className="text-[10px] font-normal text-slate-400">{meta.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Create Rule Form */}
      <form
        onSubmit={createRule}
        className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-3.5"
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <Plus className="h-4 w-4 text-[#635bff]" /> Create SLA Alert Rule
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Rule name (e.g., FinOps Hard Cap Warning)"
            className="md:col-span-5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2 text-xs outline-none focus:border-[#635bff]"
          />
          <select
            value={metricKey}
            onChange={(e) => setMetricKey(e.target.value)}
            className="md:col-span-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-3 pr-7 py-2 text-xs outline-none focus:border-[#635bff]"
          >
            {Object.entries(METRIC_LABELS).map(([k, meta]) => (
              <option key={k} value={k}>
                {meta.label}
              </option>
            ))}
          </select>
          <select
            value={operator}
            onChange={(e) => setOperator(e.target.value)}
            className="md:col-span-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-2.5 py-2 font-mono text-xs outline-none focus:border-[#635bff]"
          >
            <option value="GT">&gt;</option>
            <option value="GTE">&gt;=</option>
            <option value="LT">&lt;</option>
            <option value="LTE">&lt;=</option>
          </select>
          <input
            type="number"
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="md:col-span-2 min-w-[96px] rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 font-mono text-xs outline-none focus:border-[#635bff]"
          />
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-3 pr-7 py-2 text-xs outline-none focus:border-[#635bff]"
            >
              <option value="SLACK">Slack</option>
              <option value="PAGERDUTY">PagerDuty</option>
              <option value="EMAIL">Email</option>
              <option value="WEBHOOK">Webhook</option>
            </select>
            <input
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="#channel or email"
              className="w-52 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 text-xs outline-none focus:border-[#635bff]"
            />
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Cooldown (min):</span>
              <input
                type="number"
                min={1}
                max={1440}
                value={cooldownMinutes}
                onChange={(e) => setCooldownMinutes(Number(e.target.value))}
                className="w-20 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
          </div>
          <button
            type="submit"
            className="shrink-0 whitespace-nowrap rounded-xl bg-[#635bff] px-5 py-2 text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
          >
            Save Alert Rule
          </button>
        </div>
      </form>

      {/* Active Rules + Event History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 space-y-3">
          <h2 className="text-sm font-bold">Configured SLA Rules ({rules.length})</h2>
          {rules.map((r) => {
            const observed = liveMetrics[r.metricKey] ?? 0;
            const breaching = r.enabled && evaluateComparator(observed, r.operator, r.threshold);
            return (
              <div
                key={r.id}
                className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold">{r.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        !r.enabled
                          ? "bg-slate-200 dark:bg-white/10 text-slate-500"
                          : breaching
                          ? "bg-rose-500/15 text-rose-500"
                          : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      }`}
                    >
                      {!r.enabled ? "PAUSED" : breaching ? "BREACHING" : "OK"}
                    </span>
                    <span className="rounded-md bg-[#635bff]/10 px-2 py-0.5 text-[10px] font-bold text-[#5b4ce6] dark:text-[#b4b2ff]">
                      {r.channel} → {r.target}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-slate-500 dark:text-[#9699b8]">
                    {METRIC_LABELS[r.metricKey]?.label ?? r.metricKey}:{" "}
                    <strong className="text-slate-900 dark:text-white">{observed}</strong>{" "}
                    (trigger if {r.operator} {r.threshold}) · cooldown {r.cooldownMinutes}m
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={firingId === r.id}
                    onClick={() => testFireRule(r.id)}
                    className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                  >
                    <Zap className="h-3 w-3" /> Test Fire
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleRule(r)}
                    className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-[11px] font-semibold hover:border-[#635bff] cursor-pointer"
                  >
                    {r.enabled ? "Pause" : "Enable"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteRule(r.id)}
                    className="rounded-lg border border-slate-200 dark:border-white/10 p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Fired Alert Events */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-3">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#635bff]" /> Fired & Suppressed Alert History
          </h2>
          <div className="space-y-2.5 max-h-[460px] overflow-y-auto">
            {events.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No alert dispatches yet. Click Evaluate All Rules or Test Fire.
              </div>
            ) : (
              events.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold flex items-center gap-1.5 truncate">
                      {ev.status === "FIRED" ? (
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      )}
                      {ev.rule?.name ?? "Alert Rule"}
                    </span>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        ev.status === "FIRED"
                          ? "bg-rose-500/15 text-rose-500"
                          : ev.status === "SUPPRESSED_COOLDOWN"
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                          : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      }`}
                    >
                      {ev.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-[#9c9fbe] leading-relaxed">
                    {ev.message}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>Channel: {ev.channel}</span>
                    <span>{new Date(ev.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
