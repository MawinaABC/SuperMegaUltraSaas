"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Flame, Trophy, Sparkles, Award } from "lucide-react";
import { EyebrowPill } from "./EyebrowPill";

const PLANS = [
  {
    id: "STARTER",
    name: "Starter Plan",
    desc: "Perfect for individuals or small teams exploring AI for the first time.",
    monthlyPrice: 0,
    yearlyPrice: 0,
    cta: "Get Started Free",
    popular: false,
    icon: Trophy,
    features: [
      "Access to core AI features",
      "5 automations per month",
      "Basic analytics dashboard",
      "Free trial of Pro plan (7 days)",
    ],
  },
  {
    id: "PRO",
    name: "Pro Plan",
    desc: "Best for growing teams who want advanced automation and AI insights.",
    monthlyPrice: 49,
    yearlyPrice: 41,
    cta: "Upgrade to Pro",
    popular: true,
    icon: Sparkles,
    features: [
      "Unlimited automations",
      "Predictive analytics & insights",
      "Integrations with 50+ tools",
      "Team collaboration features",
      "Priority email & chat support",
    ],
  },
  {
    id: "BUSINESS",
    name: "Business Plan",
    desc: "Ideal for scaling teams that need advanced features and integrations.",
    monthlyPrice: 149,
    yearlyPrice: 126,
    cta: "Start Business Plan",
    popular: false,
    icon: Award,
    features: [
      "Everything in Pro",
      "Integrations with 100+ tools",
      "Role-based access controls",
      "Advanced reporting & forecasting",
      "Dedicated onboarding manager",
      "24/7 priority support",
    ],
  },
];

export function PricingSection() {
  const [billing, setBilling] = useState<"MONTHLY" | "YEARLY">("MONTHLY");

  return (
    <section id="pricing" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <EyebrowPill
            icon={<Flame className="h-3.5 w-3.5" />}
            label="Pricing Plan"
          />
          <h2 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-3xl font-semibold tracking-[-0.03em] text-transparent sm:text-5xl">
            Simple, Transparent Pricing
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#8f92b2]">
            Choose the plan that fits your team. Start free—upgrade anytime.
          </p>

          {/* Monthly / Yearly Toggle matching Reference */}
          <div className="mt-8 inline-flex items-center rounded-xl border border-white/10 bg-[#0c0d1b] p-1">
            <button
              type="button"
              onClick={() => setBilling("MONTHLY")}
              className={`rounded-lg px-5 py-2 text-xs font-semibold transition cursor-pointer ${
                billing === "MONTHLY"
                  ? "bg-gradient-to-r from-[#8f8eff] to-[#6e68f7] text-white shadow-md shadow-[#6d66f5]/35"
                  : "text-[#a4a7c4] hover:text-white"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBilling("YEARLY")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-5 py-2 text-xs font-semibold transition cursor-pointer ${
                billing === "YEARLY"
                  ? "bg-gradient-to-r from-[#8f8eff] to-[#6e68f7] text-white shadow-md shadow-[#6d66f5]/35"
                  : "text-[#a4a7c4] hover:text-white"
              }`}
            >
              Yearly
              <span
                className={
                  billing === "YEARLY" ? "text-white/90" : "text-[#8e90ff]"
                }
              >
                Save 15%
              </span>
            </button>
          </div>
        </div>

        {/* 3 Pricing Cards */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {PLANS.map((plan) => {
            const Icon = plan.icon;
            const price =
              billing === "MONTHLY" ? plan.monthlyPrice : plan.yearlyPrice;

            return (
              <div
                key={plan.id}
                className={`relative overflow-hidden rounded-2xl p-7 sm:p-8 flex flex-col justify-between transition ${
                  plan.popular
                    ? "border border-[#9c99ff]/45 bg-[#0e1022] shadow-[0_0_70px_rgba(110,102,255,0.28)]"
                    : "zifon-card zifon-card-hover"
                }`}
              >
                {/* Signature Pro Plan Top-Right & Bottom-Center Violet Light Blooms */}
                {plan.popular && (
                  <>
                    <div
                      className="pointer-events-none absolute -top-14 -right-10 h-44 w-56 rounded-full opacity-75 blur-3xl"
                      style={{
                        background:
                          "radial-gradient(circle, rgba(168,165,255,0.85) 0%, rgba(99,91,255,0.25) 60%, transparent 100%)",
                      }}
                    />
                    <div
                      className="pointer-events-none absolute -bottom-16 left-1/2 -translate-x-1/2 h-52 w-64 rounded-full opacity-80 blur-3xl"
                      style={{
                        background:
                          "radial-gradient(circle, rgba(145,140,255,0.9) 0%, rgba(92,82,242,0.32) 55%, transparent 100%)",
                      }}
                    />
                  </>
                )}

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#9d9aff] to-[#5c50e6] text-white shadow-md">
                        <Icon className="h-4 w-4" />
                      </span>
                      <h3 className="text-lg font-semibold text-[#c9cbff]">
                        {plan.name}
                      </h3>
                    </div>
                    {plan.popular && (
                      <span className="rounded-lg border border-white/25 bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                        Most Popular
                      </span>
                    )}
                  </div>

                  <p className="mt-4 text-xs sm:text-sm text-[#8d90ad] leading-relaxed min-h-[42px]">
                    {plan.desc}
                  </p>

                  <div className="mt-7 flex items-baseline gap-1.5">
                    <span className="text-4xl font-semibold tracking-tight text-white">
                      {price === 0 ? "Free" : `$${price}`}
                    </span>
                    <span className="text-xs text-[#8d90ad]">
                      {price === 0 ? "(forever)" : "/month"}
                    </span>
                  </div>

                  <Link
                    href={`/signup?plan=${plan.id}`}
                    className={`mt-7 flex w-full items-center justify-center rounded-xl py-3 text-sm font-semibold transition ${
                      plan.popular
                        ? "zifon-btn-primary text-white"
                        : "border border-white/15 bg-white/[0.04] text-white hover:border-[#8b8df8]/45 hover:bg-white/[0.08]"
                    }`}
                  >
                    {plan.cta}
                  </Link>

                  <ul className="mt-7 space-y-3.5 text-xs sm:text-sm text-[#c7c9e2]">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#8688ff]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
