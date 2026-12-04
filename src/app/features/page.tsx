import React from "react";
import Link from "next/link";
import { Workflow, BarChart3, Bot, Plug, ShieldCheck, Users, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { BentoFeatures } from "@/components/marketing/BentoFeatures";
import { CtaBanner } from "@/components/marketing/CtaBanner";
import { EyebrowPill } from "@/components/marketing/EyebrowPill";

const DEEP_MODULES = [
  {
    icon: Workflow,
    title: "Visual DAG Workflow Builder",
    desc: "Drag-and-drop triggers, AI classifiers, conditional branches, and enterprise actions with topological execution engine and step-by-step trace replay.",
    bullets: ["Webhook, Cron, Lead & Metric triggers", "LLM Classifier, Sentiment & Scorer nodes", "Full JSON payload inspection per step"],
  },
  {
    icon: BarChart3,
    title: "Predictive Analytics & Anomaly Studio",
    desc: "Move from rearview charts to forward-looking intelligence with confidence-banded forecasts, cohort retention heatmaps, and an interactive What-If ROI simulator.",
    bullets: ["Automated trend & seasonal forecasting", "One-click anomaly remediation playbooks", "CSV & executive report exports"],
  },
  {
    icon: Bot,
    title: "Natural Language AI Copilot",
    desc: "Ask plain-English questions against your live workspace data. Zifon Copilot calls real tools to inspect KPIs, rank hot leads, diagnose errors, and scaffold workflows.",
    bullets: ["Live workspace database tool-calling", "Inline KPI & chart widgets inside replies", "Works locally or with BYOK OpenAI/Gemini"],
  },
  {
    icon: Plug,
    title: "100+ Integrations & Live Webhook Debugger",
    desc: "Connect Slack, GitHub, Stripe, HubSpot, Notion, and Linear in seconds, plus inspect live incoming webhook payloads and trigger workflows automatically.",
    bullets: ["Unique workspace webhook endpoints", "Real-time payload & latency inspector", "Bi-directional CRM & ticketing sync"],
  },
  {
    icon: ShieldCheck,
    title: "Enterprise Security, API v1 & Audit Logs",
    desc: "Generate SHA-256 hashed scoped API keys (zfn_live_*), enforce role-based access control, and export immutable audit logs for SOC 2 & GDPR reviews.",
    bullets: ["Scoped Bearer REST API v1", "Immutable actor/IP audit timeline", "Role-based access (Owner, Admin, Member, Viewer)"],
  },
  {
    icon: Users,
    title: "AI-Scored Lead & Operations Pipeline",
    desc: "Manage B2B deals across Kanban and Data Table views with automatic neural ICP scoring, activity timelines, and instant Slack escalation.",
    bullets: ["Kanban & filterable table toggle", "Explainable 0–100 AI ICP scores", "Automated nurture & escalation triggers"],
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <Navbar />
      <main>
        <div className="pt-16 pb-4 text-center max-w-3xl mx-auto px-4">
          <EyebrowPill icon={<Workflow className="h-3.5 w-3.5" />} label="Platform Capabilities" />
          <h1 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-4xl sm:text-6xl font-semibold tracking-[-0.03em] text-transparent">
            Built for High-Velocity AI Operations
          </h1>
          <p className="mt-4 text-base text-[#9497b5]">
            Explore every module powering Zifon — from drag-and-drop DAG automation to real-time predictive forecasting.
          </p>
        </div>

        <BentoFeatures />

        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {DEEP_MODULES.map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.title} className="zifon-card zifon-card-hover rounded-2xl p-7 flex flex-col justify-between">
                  <div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#635bff]/20 border border-[#8b8df8]/30 text-[#a5a3ff] mb-5">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-semibold text-white">{m.title}</h3>
                    <p className="mt-2.5 text-sm text-[#9295b3] leading-relaxed">{m.desc}</p>
                    <ul className="mt-5 space-y-2 text-xs text-[#c7c9e2]">
                      {m.bullets.map((b) => (
                        <li key={b} className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#8b8df8]" />
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href="/signup"
                    className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#a5a3ff] hover:text-white transition"
                  >
                    Try this module <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

        <CtaBanner />
      </main>
      <Footer />
    </div>
  );
}
