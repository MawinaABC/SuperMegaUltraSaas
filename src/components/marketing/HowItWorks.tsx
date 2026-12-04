"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, Workflow, Check, Activity, Sparkles } from "lucide-react";
import { EyebrowPill } from "./EyebrowPill";
import { ZifonLogo } from "@/components/brand/ZifonLogo";

const STEPS = [
  {
    num: "01",
    title: "Sign Up & Get Started",
    subtitle: "Get started in minutes—no complex setup, no steep learning curve.",
    body: "Create your account in just a few clicks. No installation required, no complicated onboarding. Our intuitive dashboard makes it easy to start exploring right away.",
  },
  {
    num: "02",
    title: "Connect Your Tools",
    subtitle: "Unify your CRM, Slack, GitHub, and billing stack effortlessly.",
    body: "Integrate with your existing workflow—CRM, marketing automation, analytics, or support platforms. Our platform supports 100+ integrations so you can unify your data in one place.",
  },
  {
    num: "03",
    title: "Let AI Do the Work",
    subtitle: "Watch autonomous workflows score leads, detect anomalies, and ship insights.",
    body: "Launch visual AI pipelines with one click. Zifon executes multi-step automations, monitors live telemetry, and delivers executive insights 24/7.",
  },
];

export function HowItWorks() {
  const router = useRouter();
  const [activeStep, setActiveStep] = useState(0);
  const [previewEmail, setPreviewEmail] = useState("Hello@Zifon.com");
  const [connectedTools, setConnectedTools] = useState<string[]>(["Slack", "HubSpot", "Stripe"]);

  function toggleTool(name: string) {
    setConnectedTools((prev) =>
      prev.includes(name) ? prev.filter((t) => t !== name) : [...prev, name]
    );
  }

  return (
    <section id="process" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <EyebrowPill
            icon={<Workflow className="h-3.5 w-3.5" />}
            label="Process"
          />
          <h2 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-3xl font-semibold tracking-[-0.03em] text-transparent sm:text-5xl">
            How it works
          </h2>
        </div>

        <div className="mt-16 grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
          {/* Left Vertical Timeline Rail */}
          <div className="space-y-8">
            <div className="relative pl-4 sm:pl-6">
              {/* Vertical rail line */}
              <div className="absolute left-6 sm:left-8 top-4 bottom-4 w-px bg-gradient-to-b from-[#7c74ff] via-[#5848e8]/50 to-transparent" />

              <div className="space-y-9">
                {STEPS.map((step, idx) => {
                  const isActive = activeStep === idx;
                  return (
                    <button
                      key={step.num}
                      type="button"
                      onClick={() => setActiveStep(idx)}
                      className="group relative flex items-start gap-5 text-left w-full cursor-pointer"
                    >
                      <span
                        className={`relative z-10 text-2xl sm:text-3xl font-semibold tabular-nums transition ${
                          isActive
                            ? "text-[#9c99ff] drop-shadow-[0_0_16px_rgba(139,141,248,0.6)]"
                            : "text-white/25 group-hover:text-white/55"
                        }`}
                      >
                        {step.num}
                      </span>

                      <div className="flex-1 pt-0.5">
                        <div className="flex flex-wrap items-center gap-3">
                          <span
                            className={`text-base sm:text-lg font-semibold transition ${
                              isActive
                                ? "text-white"
                                : "text-white/45 group-hover:text-white/80"
                            }`}
                          >
                            {step.title}
                          </span>
                          {isActive && (
                            <span className="rounded-full bg-[#635bff]/20 border border-[#8b8df8]/35 px-2.5 py-0.5 text-[11px] font-medium text-[#b8b6ff]">
                              Active Step
                            </span>
                          )}
                        </div>
                        <p
                          className={`mt-2 text-xs sm:text-sm leading-relaxed transition ${
                            isActive ? "text-[#a4a7c4]" : "text-[#5c5f7b]"
                          }`}
                        >
                          {step.body}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pl-4 sm:pl-6 pt-2">
              <Link
                href="/signup"
                className="zifon-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white"
              >
                Get Started
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right Luminous Lavender Framed Interactive Showcase */}
          <div className="relative">
            <div className="rounded-[28px] bg-gradient-to-br from-[#a3a4ff] via-[#7c78ff] to-[#5a51ea] p-6 sm:p-8 shadow-[0_24px_90px_rgba(99,91,255,0.42)]">
              <div className="rounded-2xl bg-white/95 p-6 sm:p-8 text-[#13152a] shadow-xl backdrop-blur-md min-h-[310px] flex flex-col justify-center">
                <AnimatePresence mode="wait">
                  {activeStep === 0 && (
                    <motion.div
                      key="step-0"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.25 }}
                      className="space-y-4"
                    >
                      <div className="text-center mb-5">
                        <ZifonLogo size="md" variant="light" showDot className="justify-center" />
                      </div>
                      <input
                        type="email"
                        value={previewEmail}
                        onChange={(e) => setPreviewEmail(e.target.value)}
                        aria-label="Preview email"
                        className="w-full rounded-full border-2 border-[#7f79f9] bg-white px-5 py-3 text-sm text-[#14162b] outline-none"
                      />
                      <input
                        type="password"
                        readOnly
                        value="••••••••••••"
                        aria-label="Preview password"
                        className="w-full rounded-full border border-slate-200 bg-slate-50 px-5 py-3 text-sm text-slate-400 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => router.push("/signup")}
                        className="w-full rounded-full bg-gradient-to-r from-[#5a4ee6] to-[#4b3ec9] py-3 text-sm font-semibold text-white shadow-lg shadow-[#5848e8]/30 transition hover:brightness-110 cursor-pointer"
                      >
                        Sign up
                      </button>
                    </motion.div>
                  )}

                  {activeStep === 1 && (
                    <motion.div
                      key="step-1"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.25 }}
                      className="space-y-3"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-bold text-[#14162b]">
                          One-Click Stack Sync
                        </span>
                        <span className="rounded-full bg-[#efeeff] px-2.5 py-0.5 text-[11px] font-semibold text-[#5848e8]">
                          {connectedTools.length} Connected
                        </span>
                      </div>
                      {["Slack", "HubSpot", "Stripe", "GitHub"].map((tool) => {
                        const on = connectedTools.includes(tool);
                        return (
                          <button
                            key={tool}
                            type="button"
                            onClick={() => toggleTool(tool)}
                            className="w-full flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium hover:border-[#7c74ff] transition cursor-pointer"
                          >
                            <span className="text-slate-800">{tool}</span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                on
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {on && <Check className="h-3 w-3" />}
                              {on ? "Synced" : "Connect"}
                            </span>
                          </button>
                        );
                      })}
                    </motion.div>
                  )}

                  {activeStep === 2 && (
                    <motion.div
                      key="step-2"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.25 }}
                      className="space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center gap-2 text-sm font-bold text-[#14162b]">
                          <Sparkles className="h-4 w-4 text-[#5848e8]" />
                          Autonomous AI Runner
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                          <Activity className="h-3.5 w-3.5" /> 99.6% SLA
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {[
                          { name: "AI Lead Qualification", stat: "340ms · Score 94/100" },
                          { name: "Anomaly Auto-Remediation", stat: "EU-West P95 stabilized" },
                          { name: "Executive KPI Briefing", stat: "Dispatched to #leadership" },
                        ].map((row) => (
                          <div
                            key={row.name}
                            className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 flex items-center justify-between"
                          >
                            <div>
                              <div className="text-xs font-bold text-slate-800">{row.name}</div>
                              <div className="text-[11px] text-slate-500">{row.stat}</div>
                            </div>
                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
