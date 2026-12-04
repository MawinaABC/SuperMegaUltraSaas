"use client";

import React, { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  LayoutGrid,
  PhoneCall,
  FileText,
  BarChart3,
  Bot,
  User,
  Bell,
  Settings,
  Search,
  Mail,
  ChevronDown,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Activity,
} from "lucide-react";
import { ZifonLogo } from "@/components/brand/ZifonLogo";

type TimeRange = "1D" | "5D" | "1M" | "ALL";
type PreviewTab = "Dashboard" | "Calls" | "Reports" | "Analytics" | "Training AI";

const CHART_DATASETS: Record<
  TimeRange,
  {
    stats: Array<{
      value: string;
      label: string;
      delta: string;
      positive: boolean;
      tint: string;
      iconColor: string;
    }>;
    points: Array<{ label: string; value: number; ops: number }>;
    activeCount: number;
  }
> = {
  "1D": {
    activeCount: 40,
    stats: [
      { value: "256k", label: "Incoming Calls", delta: "+2.5%", positive: true, tint: "bg-amber-50", iconColor: "text-amber-500" },
      { value: "136k", label: "Answered Calls", delta: "+4.10%", positive: true, tint: "bg-indigo-50", iconColor: "text-indigo-500" },
      { value: "120k", label: "Automated Runs", delta: "+5.1%", positive: true, tint: "bg-blue-50", iconColor: "text-blue-500" },
      { value: "93", label: "Failed Ops", delta: "-25.5%", positive: false, tint: "bg-emerald-50", iconColor: "text-emerald-500" },
    ],
    points: [
      { label: "09:00", value: 1.008, ops: 18400 },
      { label: "10:30", value: 1.024, ops: 21200 },
      { label: "12:00", value: 1.019, ops: 19900 },
      { label: "13:30", value: 1.041, ops: 24500 },
      { label: "15:00", value: 1.036, ops: 23800 },
      { label: "Sep 28", value: 1.065, ops: 29400 },
      { label: "18:00", value: 1.052, ops: 26100 },
      { label: "19:30", value: 1.046, ops: 25300 },
      { label: "21:00", value: 1.028, ops: 22100 },
      { label: "22:30", value: 1.058, ops: 27900 },
    ],
  },
  "5D": {
    activeCount: 54,
    stats: [
      { value: "1.24M", label: "Incoming Calls", delta: "+8.4%", positive: true, tint: "bg-amber-50", iconColor: "text-amber-500" },
      { value: "692k", label: "Answered Calls", delta: "+11.2%", positive: true, tint: "bg-indigo-50", iconColor: "text-indigo-500" },
      { value: "548k", label: "Automated Runs", delta: "+9.7%", positive: true, tint: "bg-blue-50", iconColor: "text-blue-500" },
      { value: "41", label: "Failed Ops", delta: "-34.0%", positive: false, tint: "bg-emerald-50", iconColor: "text-emerald-500" },
    ],
    points: [
      { label: "Mon", value: 1.015, ops: 210000 },
      { label: "Tue", value: 1.038, ops: 234000 },
      { label: "Wed", value: 1.055, ops: 251000 },
      { label: "Thu", value: 1.049, ops: 246000 },
      { label: "Fri", value: 1.078, ops: 299000 },
    ],
  },
  "1M": {
    activeCount: 48,
    stats: [
      { value: "4.82M", label: "Incoming Calls", delta: "+18.6%", positive: true, tint: "bg-amber-50", iconColor: "text-amber-500" },
      { value: "2.94M", label: "Answered Calls", delta: "+21.4%", positive: true, tint: "bg-indigo-50", iconColor: "text-indigo-500" },
      { value: "1.88M", label: "Automated Runs", delta: "+16.2%", positive: true, tint: "bg-blue-50", iconColor: "text-blue-500" },
      { value: "18", label: "Failed Ops", delta: "-41.2%", positive: false, tint: "bg-emerald-50", iconColor: "text-emerald-500" },
    ],
    points: [
      { label: "Wk 1", value: 1.012, ops: 980000 },
      { label: "Wk 2", value: 1.034, ops: 1120000 },
      { label: "Wk 3", value: 1.061, ops: 1290000 },
      { label: "Wk 4", value: 1.084, ops: 1430000 },
    ],
  },
  ALL: {
    activeCount: 62,
    stats: [
      { value: "28.4M", label: "Incoming Calls", delta: "+64.2%", positive: true, tint: "bg-amber-50", iconColor: "text-amber-500" },
      { value: "19.1M", label: "Answered Calls", delta: "+58.9%", positive: true, tint: "bg-indigo-50", iconColor: "text-indigo-500" },
      { value: "14.6M", label: "Automated Runs", delta: "+72.4%", positive: true, tint: "bg-blue-50", iconColor: "text-blue-500" },
      { value: "0.02%", label: "Error Rate", delta: "-68.0%", positive: false, tint: "bg-emerald-50", iconColor: "text-emerald-500" },
    ],
    points: [
      { label: "Q1", value: 1.005, ops: 4200000 },
      { label: "Q2", value: 1.029, ops: 6100000 },
      { label: "Q3", value: 1.058, ops: 8300000 },
      { label: "Q4", value: 1.089, ops: 9800000 },
    ],
  },
};

const SIDEBAR_ITEMS: Array<{ label: PreviewTab; icon: React.ComponentType<{ className?: string }> }> = [
  { label: "Dashboard", icon: LayoutGrid },
  { label: "Calls", icon: PhoneCall },
  { label: "Reports", icon: FileText },
  { label: "Analytics", icon: BarChart3 },
  { label: "Training AI", icon: Bot },
];

const REALTIME_EVENTS = [
  { title: "AI Lead Scorer", detail: "QuantumPay scored 93/100", time: "2s ago" },
  { title: "Slack Escalation", detail: "#enterprise-sales notified", time: "14s ago" },
  { title: "Anomaly Guard", detail: "EU-West P95 stabilized", time: "41s ago" },
];

export function HeroDashboardPreview() {
  const [range, setRange] = useState<TimeRange>("1D");
  const [activeTab, setActiveTab] = useState<PreviewTab>("Dashboard");
  const dataset = CHART_DATASETS[range];

  return (
    <div className="relative mx-auto mt-14 max-w-5xl">
      {/* Dramatic purple dot-matrix halo behind bezel (matches Reference) */}
      <div
        className="pointer-events-none absolute -inset-x-10 -top-8 -bottom-10 rounded-[36px] opacity-85"
        style={{
          background:
            "radial-gradient(ellipse 75% 65% at 50% 48%, rgba(126,120,255,0.44) 0%, rgba(92,80,242,0.22) 48%, transparent 78%)",
        }}
      />
      <div
        className="pointer-events-none absolute -inset-x-12 -top-4 bottom-0 zifon-dot-matrix opacity-70"
        style={{
          maskImage:
            "radial-gradient(ellipse 85% 78% at 50% 55%, black 35%, transparent 82%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 85% 78% at 50% 55%, black 35%, transparent 82%)",
        }}
      />

      {/* Rounded Chrome Glass Bezel */}
      <div className="relative rounded-[26px] border border-white/25 bg-white/[0.08] p-2 sm:p-2.5 shadow-[0_32px_100px_rgba(78,68,235,0.42)] backdrop-blur-md">
        <div className="overflow-hidden rounded-[20px] bg-[#f8f9fd] text-[#14162b] shadow-inner">
          <div className="grid grid-cols-1 md:grid-cols-[205px_1fr] min-h-[450px]">
            {/* Left White Sidebar */}
            <aside className="hidden md:flex flex-col border-r border-slate-200/80 bg-white px-4 py-5">
              <div className="px-2 mb-6">
                <ZifonLogo size="sm" variant="light" showDot />
              </div>

              <div className="space-y-1 flex-1">
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.label;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setActiveTab(item.label)}
                      className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition cursor-pointer ${
                        isActive
                          ? "bg-gradient-to-r from-[#685ef7] to-[#5648e6] text-white shadow-md shadow-[#5d50ee]/30"
                          : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="h-3.5 w-3.5" />
                        {item.label}
                      </span>
                      {!isActive && <ChevronDown className="h-3 w-3 opacity-45" />}
                    </button>
                  );
                })}

                <div className="pt-3 mt-3 border-t border-slate-100 space-y-1">
                  {[
                    { label: "Profile", icon: User },
                    { label: "Updates", icon: Bell },
                    { label: "Settings", icon: Settings },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-400"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Icon className="h-3.5 w-3.5" />
                          {item.label}
                        </span>
                        <ChevronDown className="h-3 w-3 opacity-35" />
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* Right Main Panel */}
            <div className="flex flex-col bg-[#f8f9fd]">
              {/* Top Search & User Bar */}
              <div className="flex items-center justify-between border-b border-slate-200/70 bg-white px-5 py-3.5">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-[#f8f9fc] px-3 py-1.5 w-52 sm:w-64">
                  <Search className="h-3.5 w-3.5 text-slate-400" />
                  <span className="text-xs text-slate-400 flex-1 text-left">
                    Search anything...
                  </span>
                  <kbd className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 border border-slate-200">
                    ⌘ K
                  </kbd>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {activeTab} Live
                  </span>
                  <Mail className="h-4 w-4 text-slate-400" />
                  <div className="relative">
                    <Bell className="h-4 w-4 text-slate-400" />
                    <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-rose-500" />
                  </div>
                  <div className="h-7 w-7 rounded-full bg-gradient-to-br from-[#7871ff] to-[#4c40d8] text-white text-[11px] font-bold flex items-center justify-center">
                    AR
                  </div>
                </div>
              </div>

              {/* Dashboard Content */}
              <div className="p-4 sm:p-5 space-y-4">
                {/* 4 KPI Cards Row */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {dataset.stats.map((stat, idx) => (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-slate-200/75 bg-white p-3.5 text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                    >
                      <div className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${stat.tint} ${stat.iconColor} mb-2.5`}>
                        {idx === 0 ? (
                          <PhoneCall className="h-3.5 w-3.5" />
                        ) : idx === 1 ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : idx === 2 ? (
                          <Activity className="h-3.5 w-3.5" />
                        ) : (
                          <Bot className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-xl font-bold tracking-tight text-[#12142a]">
                          {stat.value}
                        </span>
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                            stat.positive
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-rose-50 text-rose-500"
                          }`}
                        >
                          {stat.positive ? (
                            <TrendingUp className="h-2.5 w-2.5" />
                          ) : (
                            <TrendingDown className="h-2.5 w-2.5" />
                          )}
                          {stat.delta}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                        {stat.label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Lower Chart + Realtime Panel */}
                <div className="grid grid-cols-1 lg:grid-cols-[1.7fr_1fr] gap-4">
                  {/* Call Management Chart */}
                  <div className="rounded-2xl border border-slate-200/75 bg-white p-4 text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="text-sm font-bold text-[#14162b]">
                          {activeTab === "Dashboard"
                            ? "Call Management"
                            : `${activeTab} Velocity`}
                        </h3>
                      </div>
                      <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-[10px] font-semibold">
                        {(["1D", "5D", "1M", "ALL"] as TimeRange[]).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setRange(r)}
                            className={`rounded-md px-2 py-1 transition cursor-pointer ${
                              range === r
                                ? "bg-white text-[#5848e8] shadow-xs"
                                : "text-slate-400 hover:text-slate-700"
                            }`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={dataset.points}
                          margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="heroChartGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#635bff" stopOpacity={0.28} />
                              <stop offset="100%" stopColor="#635bff" stopOpacity={0.01} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eceff7" />
                          <XAxis
                            dataKey="label"
                            tick={{ fontSize: 10, fill: "#94a3b8" }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            domain={[0.995, 1.095]}
                            tick={{ fontSize: 10, fill: "#94a3b8" }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(v: number) => v.toFixed(3)}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#ffffff",
                              border: "1px solid #e2e8f0",
                              borderRadius: "10px",
                              fontSize: "11px",
                              boxShadow: "0 10px 25px rgba(15,23,42,0.08)",
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="value"
                            stroke="#5f55f3"
                            strokeWidth={2}
                            fill="url(#heroChartGrad)"
                            activeDot={{ r: 5, fill: "#5f55f3", stroke: "#ffffff", strokeWidth: 2 }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Realtime Stream */}
                  <div className="rounded-2xl border border-slate-200/75 bg-white p-4 text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold text-[#14162b]">Realtime</h3>
                      <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                        Streaming
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#f9fafe] px-3 py-2.5 mb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-600">
                          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                        </span>
                        <span className="text-xs font-semibold text-slate-700">Active</span>
                      </div>
                      <span className="text-sm font-bold text-[#14162b]">
                        {dataset.activeCount}
                      </span>
                    </div>

                    <div className="space-y-2 flex-1">
                      {REALTIME_EVENTS.map((ev) => (
                        <div
                          key={ev.title}
                          className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-slate-50 transition"
                        >
                          <div>
                            <div className="text-[11px] font-semibold text-slate-800">
                              {ev.title}
                            </div>
                            <div className="text-[10px] text-slate-400">{ev.detail}</div>
                          </div>
                          <span className="text-[10px] font-medium text-slate-400">
                            {ev.time}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
