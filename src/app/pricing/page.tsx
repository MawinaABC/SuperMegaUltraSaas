"use client";

import React, { useState } from "react";
import { Check, Minus, Calculator } from "lucide-react";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { PricingSection } from "@/components/marketing/PricingSection";
import { FaqSection } from "@/components/marketing/FaqSection";
import { CtaBanner } from "@/components/marketing/CtaBanner";

const MATRIX = [
  { feature: "Visual Workflow Automations", starter: "5 / mo", pro: "Unlimited", business: "Unlimited" },
  { feature: "AI Credits Included", starter: "2,500", pro: "25,000", business: "100,000+" },
  { feature: "Predictive Forecasting Studio", starter: false, pro: true, business: true },
  { feature: "Natural Language AI Copilot", starter: true, pro: true, business: true },
  { feature: "Live Webhook Endpoints & Debugger", starter: "1", pro: "15", business: "Unlimited" },
  { feature: "Scoped REST API v1 Keys", starter: "2", pro: "20", business: "Unlimited" },
  { feature: "Role-Based Access Control (RBAC)", starter: false, pro: true, business: true },
  { feature: "Immutable Audit Logs & SOC 2 Exports", starter: false, pro: "30 days", business: "365 days" },
  { feature: "Dedicated Onboarding & 24/7 SLA", starter: false, pro: false, business: true },
];

export default function PricingPage() {
  const [teamSize, setTeamSize] = useState(12);
  const [hoursSavedPerMember, setHoursSavedPerMember] = useState(6);
  const [hourlyCost, setHourlyCost] = useState(75);

  const monthlyHoursSaved = teamSize * hoursSavedPerMember * 4;
  const monthlySavings = monthlyHoursSaved * hourlyCost;
  const planCost = teamSize > 20 ? 149 : 49;
  const roiMultiple = Math.max(1, Math.round(monthlySavings / planCost));

  function renderCell(val: string | boolean) {
    if (val === true) return <Check className="h-4 w-4 text-[#8b8df8] mx-auto" />;
    if (val === false) return <Minus className="h-4 w-4 text-white/20 mx-auto" />;
    return <span className="text-xs sm:text-sm font-medium text-[#d4d6ed]">{val}</span>;
  }

  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <Navbar />
      <main>
        <PricingSection />

        {/* Interactive ROI Calculator */}
        <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="zifon-card rounded-3xl p-7 sm:p-10">
            <div className="flex items-center gap-3 mb-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#635bff]/20 text-[#a5a3ff]">
                <Calculator className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold text-white">
                  Interactive AI Automation ROI Calculator
                </h2>
                <p className="text-xs sm:text-sm text-[#8e91af]">
                  Estimate how much time and budget your team saves with Zifon every month.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="space-y-5">
                <div>
                  <div className="flex justify-between text-xs sm:text-sm mb-2">
                    <span className="text-[#c5c7de]">Team Members</span>
                    <span className="font-bold text-[#a5a3ff]">{teamSize} people</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={100}
                    value={teamSize}
                    onChange={(e) => setTeamSize(Number(e.target.value))}
                    className="w-full accent-[#7c74ff]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs sm:text-sm mb-2">
                    <span className="text-[#c5c7de]">Hours Automated / Week / Person</span>
                    <span className="font-bold text-[#a5a3ff]">{hoursSavedPerMember} hrs</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={20}
                    value={hoursSavedPerMember}
                    onChange={(e) => setHoursSavedPerMember(Number(e.target.value))}
                    className="w-full accent-[#7c74ff]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs sm:text-sm mb-2">
                    <span className="text-[#c5c7de]">Average Blended Hourly Rate</span>
                    <span className="font-bold text-[#a5a3ff]">${hourlyCost}/hr</span>
                  </div>
                  <input
                    type="range"
                    min={25}
                    max={200}
                    step={5}
                    value={hourlyCost}
                    onChange={(e) => setHourlyCost(Number(e.target.value))}
                    className="w-full accent-[#7c74ff]"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-[#8b8df8]/30 bg-gradient-to-br from-[#171936] via-[#0e1024] to-[#090a17] p-6 sm:p-8 text-center">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#9b9dff]">
                  Estimated Monthly Value Reclaimed
                </div>
                <div className="mt-2 text-4xl sm:text-5xl font-bold text-white">
                  ${monthlySavings.toLocaleString()}
                </div>
                <div className="mt-5 grid grid-cols-2 gap-4 pt-5 border-t border-white/10">
                  <div>
                    <div className="text-xl font-bold text-[#c7c5ff]">
                      {monthlyHoursSaved.toLocaleString()} hrs
                    </div>
                    <div className="text-xs text-[#8d90ae]">Saved per month</div>
                  </div>
                  <div>
                    <div className="text-xl font-bold text-emerald-400">
                      {roiMultiple}x ROI
                    </div>
                    <div className="text-xs text-[#8d90ae]">vs. ${planCost}/mo plan</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Full Feature Matrix */}
        <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="text-2xl sm:text-3xl font-semibold text-center mb-8">
            Compare Every Capability
          </h2>
          <div className="zifon-card rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-[#9598b8]">
                  <th className="py-4 px-6">Capability</th>
                  <th className="py-4 px-4 text-center">Starter</th>
                  <th className="py-4 px-4 text-center text-[#a5a3ff]">Pro</th>
                  <th className="py-4 px-4 text-center">Business</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {MATRIX.map((row) => (
                  <tr key={row.feature} className="hover:bg-white/[0.02]">
                    <td className="py-4 px-6 text-sm text-[#e1e3f5]">{row.feature}</td>
                    <td className="py-4 px-4 text-center">{renderCell(row.starter)}</td>
                    <td className="py-4 px-4 text-center bg-[#635bff]/[0.05]">{renderCell(row.pro)}</td>
                    <td className="py-4 px-4 text-center">{renderCell(row.business)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <FaqSection />
        <CtaBanner />
      </main>
      <Footer />
    </div>
  );
}
