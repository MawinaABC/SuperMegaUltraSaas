"use client";

import React, { useEffect, useState } from "react";
import {
  Plug,
  Webhook,
  Search,
  CheckCircle2,
  Plus,
  Send,
  Copy,
  Check,
  X,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

interface OutboundDeliveryItem {
  id: string;
  eventType: string;
  targetUrl: string;
  signatureHeader: string;
  payloadJson: string;
  status: "DELIVERED" | "FAILED_DLQ" | "RETRIED_OK" | string;
  httpStatus: number;
  attemptCount: number;
  latencyMs: number;
  lastError: string | null;
  createdAt: string;
}

interface IntegrationItem {
  id: string;
  provider: string;
  name: string;
  category: string;
  status: "CONNECTED" | "DISCONNECTED" | "ERROR";
  configJson: string;
  eventsCount: number;
  lastSyncedAt: string | null;
}

interface WebhookEndpointItem {
  id: string;
  name: string;
  token: string;
  targetWorkflowId: string | null;
  isActive: boolean;
  lastTriggeredAt: string | null;
  _count: { events: number };
}

interface WebhookEventItem {
  id: string;
  method: string;
  headersJson: string;
  payloadJson: string;
  statusCode: number;
  processingMs: number;
  createdAt: string;
  endpoint: { name: string; token: string };
}

export function IntegrationsClient() {
  const [tab, setTab] = useState<"connectors" | "webhooks" | "outbound">("connectors");
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([]);
  const [endpoints, setEndpoints] = useState<WebhookEndpointItem[]>([]);
  const [events, setEvents] = useState<WebhookEventItem[]>([]);
  const [outboundDeliveries, setOutboundDeliveries] = useState<OutboundDeliveryItem[]>([]);
  const [outboundStats, setOutboundStats] = useState({ deliveredCount: 0, dlqCount: 0, retriedCount: 0 });
  const [outEventType, setOutEventType] = useState("workflow.completed");
  const [outTargetUrl, setOutTargetUrl] = useState("https://hooks.enterprise-crm.io/v1/zifon");
  const [simulateDlq, setSimulateDlq] = useState(false);
  const [dispatchingOut, setDispatchingOut] = useState(false);
  const [replayingId, setReplayingId] = useState<string | null>(null);
  const [workflows, setWorkflows] = useState<Array<{ id: string; name: string }>>([]);
  const [search, setSearch] = useState("");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [testingToken, setTestingToken] = useState<string | null>(null);
  const [createWhOpen, setCreateWhOpen] = useState(false);
  const [newWhName, setNewWhName] = useState("");
  const [newWhWfId, setNewWhWfId] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  async function loadAll() {
    const [intRes, whRes, outRes] = await Promise.all([
      fetch("/api/integrations"),
      fetch("/api/webhooks"),
      fetch("/api/webhooks/outbound"),
    ]);
    if (intRes.ok) {
      const json = await intRes.json();
      setIntegrations(json.integrations);
    }
    if (whRes.ok) {
      const json = await whRes.json();
      setEndpoints(json.endpoints);
      setEvents(json.events);
      setWorkflows(json.workflows);
    }
    if (outRes.ok) {
      const json = await outRes.json();
      setOutboundDeliveries(json.deliveries ?? []);
      if (json.stats) setOutboundStats(json.stats);
    }
  }

  async function dispatchOutboundWebhook(e: React.FormEvent) {
    e.preventDefault();
    setDispatchingOut(true);
    const res = await fetch("/api/webhooks/outbound", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: outEventType,
        targetUrl: outTargetUrl,
        simulateFailure: simulateDlq,
      }),
    });
    setDispatchingOut(false);
    if (res.ok) {
      const json = await res.json();
      notify(
        json.delivery.status === "FAILED_DLQ"
          ? `Event queued in DLQ (HTTP 503) with HMAC-SHA256 signature`
          : `Signed outbound webhook delivered (HTTP 200)`
      );
      await loadAll();
    }
  }

  async function replayDlqDelivery(id: string) {
    setReplayingId(id);
    const res = await fetch(`/api/webhooks/outbound/${id}/replay`, { method: "POST" });
    setReplayingId(null);
    if (res.ok) {
      notify("DLQ delivery re-signed and replayed successfully (HTTP 200)!");
      await loadAll();
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function toggleIntegration(item: IntegrationItem) {
    const nextStatus = item.status === "CONNECTED" ? "DISCONNECTED" : "CONNECTED";
    const res = await fetch(`/api/integrations/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus,
        config: { syncMode: "realtime", updatedAt: new Date().toISOString() },
      }),
    });
    if (res.ok) {
      notify(`${item.name} ${nextStatus === "CONNECTED" ? "connected" : "disconnected"}`);
      await loadAll();
    }
  }

  async function createWebhook(e: React.FormEvent) {
    e.preventDefault();
    if (!newWhName.trim()) return;
    const res = await fetch("/api/webhooks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newWhName,
        targetWorkflowId: newWhWfId || null,
      }),
    });
    if (res.ok) {
      setNewWhName("");
      setNewWhWfId("");
      setCreateWhOpen(false);
      notify("Live webhook endpoint created!");
      await loadAll();
    }
  }

  async function sendTestWebhook(ep: WebhookEndpointItem) {
    setTestingToken(ep.token);
    try {
      const res = await fetch(`/api/webhooks/${ep.token}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-source": "zifon-live-debugger",
        },
        body: JSON.stringify({
          event: "test.ping",
          endpoint: ep.name,
          seats: 125,
          timestamp: new Date().toISOString(),
        }),
      });
      if (res.ok) {
        const json = await res.json();
        notify(
          `HTTP 200 OK (${json.processingMs}ms)${
            json.runId ? " — linked workflow triggered!" : ""
          }`
        );
        await loadAll();
      }
    } finally {
      setTestingToken(null);
    }
  }

  function copyUrl(token: string) {
    const url = `${window.location.origin}/api/webhooks/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 1800);
  }

  const filteredConnectors = integrations.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.category.toLowerCase().includes(search.toLowerCase())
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
          <h1 className="text-2xl font-bold tracking-tight">Integrations & Live Webhook Debugger</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Connect enterprise tools and inspect live incoming webhook payloads triggering workflows.
          </p>
        </div>

        <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] p-1 text-xs font-semibold shrink-0">
          <button
            type="button"
            onClick={() => setTab("connectors")}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 cursor-pointer ${
              tab === "connectors" ? "bg-[#5e54f0] text-white" : "text-slate-500"
            }`}
          >
            <Plug className="h-3.5 w-3.5 shrink-0" /> App Connectors ({integrations.filter((i) => i.status === "CONNECTED").length})
          </button>
          <button
            type="button"
            onClick={() => setTab("webhooks")}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 cursor-pointer ${
              tab === "webhooks" ? "bg-[#5e54f0] text-white" : "text-slate-500"
            }`}
          >
            <Webhook className="h-3.5 w-3.5 shrink-0" /> Live Webhooks ({endpoints.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("outbound")}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 cursor-pointer ${
              tab === "outbound" ? "bg-[#5e54f0] text-white" : "text-slate-500"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" /> Outbound & DLQ
            {outboundStats.dlqCount > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
                {outboundStats.dlqCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {tab === "connectors" && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search integrations (Slack, Stripe, HubSpot...)"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] pl-10 pr-4 py-2 text-xs sm:text-sm outline-none focus:border-[#635bff]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredConnectors.map((item) => {
              const connected = item.status === "CONNECTED";
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 flex flex-col justify-between hover:border-[#635bff]/40 transition"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-[#635bff]/20 text-xs font-bold text-[#5b4ce6] dark:text-[#b8b6ff]">
                        {item.name.slice(0, 2).toUpperCase()}
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          connected
                            ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                            : "bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {connected ? "Connected" : "Available"}
                      </span>
                    </div>
                    <h2 className="text-sm font-bold">{item.name}</h2>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {item.category}
                      {connected && ` · ${item.eventsCount.toLocaleString()} events synced`}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleIntegration(item)}
                    className={`mt-5 w-full rounded-xl py-2 text-xs font-semibold transition cursor-pointer ${
                      connected
                        ? "border border-slate-200 dark:border-white/10 hover:border-rose-400 hover:text-rose-500"
                        : "bg-[#5e54f0] text-white hover:brightness-110"
                    }`}
                  >
                    {connected ? "Disconnect" : "Connect Integration"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {tab === "webhooks" && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setCreateWhOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#5e54f0] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Create Webhook Endpoint
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {endpoints.map((ep) => {
              const linkedWf = workflows.find((w) => w.id === ep.targetWorkflowId);
              return (
                <div
                  key={ep.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">{ep.name}</h3>
                    <span className="rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                      {ep._count.events} received
                    </span>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#070812] px-3 py-2 font-mono text-[11px]">
                    <span className="truncate flex-1">/api/webhooks/{ep.token}</span>
                    <button
                      type="button"
                      onClick={() => copyUrl(ep.token)}
                      className="text-slate-500 hover:text-[#5b4ce6] cursor-pointer"
                    >
                      {copiedToken === ep.token ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 truncate">
                      Triggers: <strong className="text-slate-700 dark:text-slate-200">{linkedWf?.name || "Log only"}</strong>
                    </span>
                    <button
                      type="button"
                      disabled={testingToken === ep.token}
                      onClick={() => sendTestWebhook(ep)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#5e54f0] px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      <Send className="h-3 w-3" />
                      {testingToken === ep.token ? "Sending..." : "Send Test Event"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Payload Inspector */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5">
            <h2 className="text-sm font-bold mb-4">Incoming Webhook Event Inspector</h2>
            <div className="space-y-2.5">
              {events.map((ev) => (
                <details
                  key={ev.id}
                  className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] p-3"
                >
                  <summary className="flex flex-wrap items-center justify-between gap-2 text-xs cursor-pointer">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                        {ev.method} {ev.statusCode}
                      </span>
                      <span className="font-semibold">{ev.endpoint.name}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {ev.processingMs}ms · {new Date(ev.createdAt).toLocaleString()}
                    </span>
                  </summary>
                  <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-900 text-indigo-100 p-3 text-[11px]">
                    {JSON.stringify(JSON.parse(ev.payloadJson || "{}"), null, 2)}
                  </pre>
                </details>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "outbound" && (
        <div className="space-y-5">
          {/* Dispatch Signed Event Bar */}
          <form
            onSubmit={dispatchOutboundWebhook}
            className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <ShieldCheck className="h-4 w-4 text-[#635bff]" /> Outbound HMAC-SHA256 Signed Dispatcher & DLQ
              </div>
              <div className="flex items-center gap-2 text-[11px] font-semibold">
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-emerald-600 dark:text-emerald-300">
                  Delivered: {outboundStats.deliveredCount}
                </span>
                <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-rose-500">
                  DLQ Failed: {outboundStats.dlqCount}
                </span>
                <span className="rounded-full bg-[#635bff]/15 px-2.5 py-0.5 text-[#5b4ce6] dark:text-[#b4b2ff]">
                  Replayed OK: {outboundStats.retriedCount}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <select
                value={outEventType}
                onChange={(e) => setOutEventType(e.target.value)}
                className="md:col-span-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1022] px-3 pr-7 py-2 text-xs outline-none focus:border-[#635bff]"
              >
                <option value="workflow.completed">workflow.completed</option>
                <option value="lead.qualified">lead.qualified</option>
                <option value="anomaly.triggered">anomaly.triggered</option>
                <option value="billing.invoice_paid">billing.invoice_paid</option>
              </select>
              <input
                value={outTargetUrl}
                onChange={(e) => setOutTargetUrl(e.target.value)}
                placeholder="https://hooks.your-service.com/zifon"
                className="md:col-span-6 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2 font-mono text-xs outline-none focus:border-[#635bff]"
              />
              <button
                type="submit"
                disabled={dispatchingOut}
                className="md:col-span-3 shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5e54f0] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {dispatchingOut ? "Signing..." : "Dispatch Signed Event"}
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-[#9c9fbe] cursor-pointer">
              <input
                type="checkbox"
                checked={simulateDlq}
                onChange={(e) => setSimulateDlq(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#635bff]"
              />
              Simulate downstream HTTP 503 failure to route delivery into Dead-Letter Queue (DLQ)
            </label>
          </form>

          {/* Delivery & DLQ Table */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5">
            <h2 className="text-sm font-bold mb-4">Signed Outbound Deliveries & Dead-Letter Queue</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-400">
                  <tr>
                    <th className="py-2.5 px-2 whitespace-nowrap">Status</th>
                    <th className="py-2.5 px-2 whitespace-nowrap">Event</th>
                    <th className="py-2.5 px-2">Target & Signature</th>
                    <th className="py-2.5 px-2 whitespace-nowrap text-center">Tries</th>
                    <th className="py-2.5 px-2 whitespace-nowrap text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                  {outboundDeliveries.map((d) => (
                    <tr key={d.id}>
                      <td className="py-3 px-2 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            d.status === "FAILED_DLQ"
                              ? "bg-rose-500/15 text-rose-500"
                              : d.status === "RETRIED_OK"
                              ? "bg-[#635bff]/15 text-[#5b4ce6] dark:text-[#b4b2ff]"
                              : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                          }`}
                        >
                          {d.status} ({d.httpStatus})
                        </span>
                      </td>
                      <td className="py-3 px-2 font-mono font-semibold whitespace-nowrap">
                        {d.eventType}
                      </td>
                      <td className="py-3 px-2 max-w-[175px] xl:max-w-[250px]">
                        <div className="truncate font-medium">{d.targetUrl}</div>
                        <div className="truncate font-mono text-[10px] text-slate-400 mt-0.5">
                          X-Zifon-Signature: {d.signatureHeader}
                        </div>
                        {d.lastError && (
                          <div className="truncate text-[10px] text-rose-500 mt-0.5">
                            {d.lastError}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-2 text-center font-mono whitespace-nowrap">
                        #{d.attemptCount} · {d.latencyMs}ms
                      </td>
                      <td className="py-3 px-2 text-right whitespace-nowrap">
                        {d.status === "FAILED_DLQ" ? (
                          <button
                            type="button"
                            disabled={replayingId === d.id}
                            onClick={() => replayDlqDelivery(d.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#635bff] px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                            {replayingId === d.id ? "Replaying..." : "Replay DLQ"}
                          </button>
                        ) : (
                          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                            Verified
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Create Webhook Modal */}
      {createWhOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setCreateWhOpen(false)}
        >
          <form
            onSubmit={createWebhook}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0d0f20] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">New Live Webhook Endpoint</h2>
              <button type="button" onClick={() => setCreateWhOpen(false)}><X className="h-4 w-4" /></button>
            </div>
            <input
              required
              value={newWhName}
              onChange={(e) => setNewWhName(e.target.value)}
              placeholder="e.g. Stripe Subscription Events"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-xs outline-none"
            />
            <select
              value={newWhWfId}
              onChange={(e) => setNewWhWfId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#121428] px-3.5 py-2.5 text-xs outline-none"
            >
              <option value="">Log payload only (no workflow trigger)</option>
              {workflows.map((w) => (
                <option key={w.id} value={w.id}>Trigger: {w.name}</option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCreateWhOpen(false)} className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-semibold cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-xl bg-[#5e54f0] px-5 py-2 text-xs font-semibold text-white cursor-pointer">Create Endpoint</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
