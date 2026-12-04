import React from "react";
import { Shield, Users, Zap, Globe2 } from "lucide-react";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { CtaBanner } from "@/components/marketing/CtaBanner";
import { EyebrowPill } from "@/components/marketing/EyebrowPill";

const STATS = [
  { value: "200K+", label: "Teams & Startups Powered" },
  { value: "4.8B+", label: "AI Automations Executed" },
  { value: "99.98%", label: "Enterprise SLA Uptime" },
  { value: "142ms", label: "Median Neural Inference" },
];

const VALUES = [
  {
    icon: Zap,
    title: "Speed as a Default",
    desc: "Every workflow, query, and AI insight is engineered for sub-second feedback so teams never lose momentum.",
  },
  {
    icon: Shield,
    title: "Enterprise Governance Built In",
    desc: "Scoped API credentials, immutable audit logs, and granular RBAC come standard—never gated behind months of consulting.",
  },
  {
    icon: Users,
    title: "Human-Centered AI",
    desc: "We build AI copilots and visual pipelines that amplify human decision-making with complete transparency and trace replay.",
  },
  {
    icon: Globe2,
    title: "Global Scale, Zero Friction",
    desc: "From 3-person seed teams to 10,000-seat enterprises across 140+ countries, Zifon scales seamlessly.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-20 pb-10">
        <div className="text-center max-w-3xl mx-auto">
          <EyebrowPill icon={<Users className="h-3.5 w-3.5" />} label="About Zifon" />
          <h1 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-4xl sm:text-6xl font-semibold tracking-[-0.03em] text-transparent leading-tight">
            Building the Autonomous Operating System for Modern Teams
          </h1>
          <p className="mt-5 text-base sm:text-lg text-[#9295b3] leading-relaxed">
            Zifon unifies visual AI workflow automation, predictive analytics, and natural language team intelligence into one cohesive platform—replacing fragmented tools and brittle scripts.
          </p>
        </div>

        <div className="mt-16 grid grid-cols-2 lg:grid-cols-4 gap-5">
          {STATS.map((s) => (
            <div key={s.label} className="zifon-card rounded-2xl p-6 text-center">
              <div className="text-3xl sm:text-4xl font-bold bg-gradient-to-b from-white to-[#a5a3ff] bg-clip-text text-transparent">
                {s.value}
              </div>
              <div className="mt-2 text-xs sm:text-sm text-[#8d90ad]">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="mt-20 grid grid-cols-1 md:grid-cols-2 gap-6">
          {VALUES.map((v) => {
            const Icon = v.icon;
            return (
              <div key={v.title} className="zifon-card zifon-card-hover rounded-2xl p-7">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#635bff]/20 border border-[#8b8df8]/30 text-[#a8a6ff] mb-5">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-xl font-semibold text-white">{v.title}</h2>
                <p className="mt-2.5 text-sm text-[#9598b6] leading-relaxed">{v.desc}</p>
              </div>
            );
          })}
        </div>
      </main>
      <CtaBanner />
      <Footer />
    </div>
  );
}
