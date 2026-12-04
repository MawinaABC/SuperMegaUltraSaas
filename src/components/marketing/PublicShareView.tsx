"use client";

import React from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Activity, ShieldCheck, CheckCircle2, Eye, ArrowRight, AlertTriangle, Wrench } from "lucide-react";
import { ZifonLogo } from "@/components/brand/ZifonLogo";
import { formatCompactNumber, formatCurrency } from "@/lib/utils";

interface PublicIncident {
  id: string;
  title: string;
  severity: string;
  status: string;
  component: string;
  message: string;
  createdAt: string;
}

interface PublicShareProps {
  title: string;
  workspaceName: string;
  viewCount: number;
  showRevenue: boolean;
  showWorkflows: boolean;
  kpis: {
    totalIncoming: number;
    totalAutomated: number;
    totalRevenue: number;
    totalHoursSaved: number;
    avgLatencyMs: number;
  };
  series: Array<{ label: string; incomingOps: number; revenue: number }>;
  workflows: Array<{ id: string; name: string; status: string; runCount: number; successRate: number }>;
  incidents?: PublicIncident[];
}

export function PublicShareView({
  title,
  workspaceName,
  viewCount,
  showRevenue,
  showWorkflows,
  kpis,
  series,
  workflows,
  incidents = [],
}: PublicShareProps) {
  const activeIncident = incidents.find(
    (inc) => inc.status !== "RESOLVED" && inc.severity !== "MAINTENANCE"
  );

  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <header className="border-b border-white/[0.07] bg-[#070814]/85 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/">
            <ZifonLogo size="md" />
          </Link>
          <div className="flex items-center gap-3 text-xs">
            {activeIncident ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/35 px-3 py-1 font-semibold text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                Active Incident — {activeIncident.status}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                All Systems Operational
              </span>
            )}
            <Link
              href="/signup"
              className="zifon-btn-primary hidden sm:inline-flex items-center gap-1 rounded-xl px-4 py-2 font-semibold text-white"
            >
              Launch Zifon <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#a5a3ff] mb-2">
              <ShieldCheck className="h-4 w-4" /> Live Public Executive Status · {workspaceName}
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">{title}</h1>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs text-[#9c9fbe]">
            <Eye className="h-3.5 w-3.5 text-[#8b8df8]" /> {viewCount.toLocaleString()} live views
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="zifon-card rounded-2xl p-5">
            <div className="text-xs text-[#8d90ad]">30d Incoming Ops</div>
            <div className="mt-1 text-3xl font-bold">{formatCompactNumber(kpis.totalIncoming)}</div>
          </div>
          <div className="zifon-card rounded-2xl p-5">
            <div className="text-xs text-[#8d90ad]">Automated Runs</div>
            <div className="mt-1 text-3xl font-bold text-[#a5a3ff]">
              {formatCompactNumber(kpis.totalAutomated)}
            </div>
          </div>
          <div className="zifon-card rounded-2xl p-5">
            <div className="text-xs text-[#8d90ad]">
              {showRevenue ? "30d Revenue Tracked" : "Median Latency"}
            </div>
            <div className="mt-1 text-3xl font-bold text-emerald-400">
              {showRevenue ? formatCurrency(kpis.totalRevenue) : `${kpis.avgLatencyMs}ms`}
            </div>
          </div>
          <div className="zifon-card rounded-2xl p-5">
            <div className="text-xs text-[#8d90ad]">Team Hours Reclaimed</div>
            <div className="mt-1 text-3xl font-bold">{kpis.totalHoursSaved.toLocaleString()}h</div>
          </div>
        </div>

        {/* Live Telemetry AreaChart */}
        <div className="zifon-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#8b8df8]" /> 30-Day AI Operations Velocity
            </h2>
            <span className="text-xs text-[#8a8dab]">Median Latency: {kpis.avgLatencyMs}ms</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="shareGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b8df8" stopOpacity={0.42} />
                    <stop offset="100%" stopColor="#8b8df8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.07)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#8d90ad" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#8d90ad" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0e1022",
                    border: "1px solid rgba(139,141,248,0.3)",
                    borderRadius: "12px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Area type="monotone" dataKey="incomingOps" stroke="#8b8df8" strokeWidth={2.5} fill="url(#shareGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Active Workflows SLA */}
        {showWorkflows && (
          <div className="zifon-card rounded-2xl p-6">
            <h2 className="text-sm font-semibold mb-4">Active AI Pipeline Reliability</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {workflows.map((wf) => (
                <div
                  key={wf.id}
                  className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-white">{wf.name}</div>
                      <div className="text-[11px] text-[#8a8dab]">
                        {wf.runCount.toLocaleString()} executions
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                    {wf.successRate}% SLA
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live Incident & Maintenance Timeline */}
        {incidents.length > 0 && (
          <div className="zifon-card rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold">Live Incident & Maintenance Timeline</h2>
              <span className="text-xs text-[#8a8dab]">{incidents.length} recent notices</span>
            </div>
            <div className="space-y-3">
              {incidents.map((inc) => {
                const isResolved = inc.status === "RESOLVED";
                const isMaint = inc.severity === "MAINTENANCE";
                return (
                  <div
                    key={inc.id}
                    className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isMaint ? (
                          <Wrench className="h-4 w-4 text-sky-400 shrink-0" />
                        ) : isResolved ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
                        )}
                        <span className="text-sm font-semibold text-white">{inc.title}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[#a8abcc]">
                          {inc.component}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-bold ${
                            isResolved
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {inc.status}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-[#9c9fbe] leading-relaxed">{inc.message}</p>
                    <div className="text-[11px] text-[#737697]">
                      {new Date(inc.createdAt).toLocaleString()}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
