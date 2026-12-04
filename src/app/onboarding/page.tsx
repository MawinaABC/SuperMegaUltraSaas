"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Sparkles, Plug, Workflow, ArrowRight } from "lucide-react";
import { ZifonLogo } from "@/components/brand/ZifonLogo";

const GOALS = [
  "Automate inbound lead scoring & routing",
  "Predictive revenue & KPI anomaly detection",
  "Natural language AI support & triage",
  "Unify CRM, Slack, GitHub & Stripe pipelines",
];

const TOOLS = ["Slack", "HubSpot", "GitHub", "Stripe", "Notion", "Linear"];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([GOALS[0], GOALS[1]]);
  const [selectedTools, setSelectedTools] = useState<string[]>(["Slack", "HubSpot"]);
  const [themePref, setThemePref] = useState<"LIGHT" | "DARK">("LIGHT");

  function toggleItem(list: string[], setList: (v: string[]) => void, item: string) {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  }

  return (
    <div className="relative min-h-screen bg-[#05060f] flex flex-col items-center justify-center px-4 py-12 overflow-hidden">
      <div
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[720px] h-[380px] rounded-full opacity-40 blur-[130px]"
        style={{ background: "radial-gradient(circle, rgba(124,116,255,0.65), transparent 72%)" }}
      />

      <div className="relative z-10 mb-8">
        <ZifonLogo size="lg" />
      </div>

      <div className="relative z-10 w-full max-w-xl zifon-card rounded-3xl p-8 sm:p-10">
        {/* Stepper */}
        <div className="flex items-center justify-between mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2.5 flex-1">
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
                  step >= s
                    ? "bg-gradient-to-br from-[#8f8cff] to-[#5848e8] text-white shadow-lg shadow-[#635bff]/40"
                    : "bg-white/5 text-white/40 border border-white/10"
                }`}
              >
                {step > s ? <Check className="h-4 w-4" /> : `0${s}`}
              </div>
              <span className={`text-xs font-medium hidden sm:inline ${step >= s ? "text-white" : "text-white/40"}`}>
                {s === 1 ? "AI Goals" : s === 2 ? "Connect Tools" : "Workspace Theme"}
              </span>
              {s < 3 && <div className="h-px flex-1 bg-white/10 mx-2" />}
            </div>
          ))}
        </div>

        {step === 1 && (
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a8a6fb] mb-2">
              <Sparkles className="h-3.5 w-3.5" /> Step 1 of 3
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">
              What do you want Zifon AI to automate first?
            </h1>
            <p className="text-sm text-[#9497b8] mb-6">
              We&apos;ll tailor your starter templates and command center widgets.
            </p>
            <div className="space-y-3">
              {GOALS.map((goal) => {
                const active = selectedGoals.includes(goal);
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => toggleItem(selectedGoals, setSelectedGoals, goal)}
                    className={`w-full flex items-center justify-between rounded-2xl border px-4 py-3.5 text-left text-sm transition cursor-pointer ${
                      active
                        ? "border-[#7c74ff] bg-[#635bff]/15 text-white"
                        : "border-white/10 bg-white/[0.02] text-[#b4b7d4] hover:border-white/25"
                    }`}
                  >
                    <span>{goal}</span>
                    <span
                      className={`h-5 w-5 rounded-full flex items-center justify-center ${
                        active ? "bg-[#635bff] text-white" : "border border-white/20"
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a8a6fb] mb-2">
              <Plug className="h-3.5 w-3.5" /> Step 2 of 3
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">
              Choose your core integrations
            </h1>
            <p className="text-sm text-[#9497b8] mb-6">
              Connect in one click later or pre-select your primary stack now.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {TOOLS.map((tool) => {
                const active = selectedTools.includes(tool);
                return (
                  <button
                    key={tool}
                    type="button"
                    onClick={() => toggleItem(selectedTools, setSelectedTools, tool)}
                    className={`rounded-2xl border px-4 py-4 text-center text-sm font-medium transition cursor-pointer ${
                      active
                        ? "border-[#7c74ff] bg-[#635bff]/20 text-white shadow-lg shadow-[#635bff]/20"
                        : "border-white/10 bg-white/[0.02] text-[#a5a8c5] hover:border-white/25"
                    }`}
                  >
                    {tool}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a8a6fb] mb-2">
              <Workflow className="h-3.5 w-3.5" /> Step 3 of 3
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">
              Pick your dashboard appearance
            </h1>
            <p className="text-sm text-[#9497b8] mb-6">
              Switch anytime between Zifon Crisp Light and Obsidian Dark mode.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setThemePref("LIGHT")}
                className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                  themePref === "LIGHT"
                    ? "border-[#7c74ff] ring-2 ring-[#7c74ff]/40 bg-white/10"
                    : "border-white/10 bg-white/[0.02]"
                }`}
              >
                <div className="h-20 rounded-xl bg-white border border-slate-200 p-2.5 mb-3">
                  <div className="h-2.5 w-16 rounded bg-[#5848e8] mb-2" />
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="h-8 rounded bg-slate-100" />
                    <div className="h-8 rounded bg-slate-100" />
                  </div>
                </div>
                <div className="text-sm font-semibold text-white">Crisp Light</div>
                <div className="text-xs text-[#9497b8]">Signature Zifon daylight UI</div>
              </button>

              <button
                type="button"
                onClick={() => setThemePref("DARK")}
                className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                  themePref === "DARK"
                    ? "border-[#7c74ff] ring-2 ring-[#7c74ff]/40 bg-white/10"
                    : "border-white/10 bg-white/[0.02]"
                }`}
              >
                <div className="h-20 rounded-xl bg-[#080914] border border-white/10 p-2.5 mb-3">
                  <div className="h-2.5 w-16 rounded bg-[#7c74ff] mb-2" />
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="h-8 rounded bg-white/5" />
                    <div className="h-8 rounded bg-white/5" />
                  </div>
                </div>
                <div className="text-sm font-semibold text-white">Obsidian Dark</div>
                <div className="text-xs text-[#9497b8]">Deep midnight focus mode</div>
              </button>
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-medium text-white/80 hover:bg-white/5 cursor-pointer"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="zifon-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => router.push("/app")}
              className="zifon-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              Launch Command Center <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
