"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HelpCircle, Sparkles, Plus, Minus, MessageSquare } from "lucide-react";
import { EyebrowPill } from "./EyebrowPill";

const FAQS = [
  {
    q: "How can Zifon for Teams save my business time and money?",
    a: "Zifon replaces brittle manual handoffs with autonomous visual AI pipelines. Teams typically reclaim 18–30 hours per week on lead qualification, support triage, anomaly investigation, and executive reporting within their first 14 days.",
  },
  {
    q: "Do you offer a free trial?",
    a: "Yes! Every new workspace starts with a full 7-day Pro Plan trial (no credit card required), plus our Forever-Free Starter Plan so you can explore visual workflows, predictive analytics, and AI Copilot risk-free.",
  },
  {
    q: "Is Zifon for Teams easy to use?",
    a: "Absolutely. Our drag-and-drop Automation Hub ships with one-click templates, natural language AI nodes, and instant integration connectors—so operations, sales, and engineering teams ship workflows in minutes.",
  },
  {
    q: "Is Zifon for Teams available in my country/language?",
    a: "Yes. Zifon supports global teams across 140+ countries with multi-region low-latency webhooks and Natural Language AI models capable of understanding and responding in 40+ languages.",
  },
  {
    q: "How does Zifon protect enterprise data and security?",
    a: "All workspaces include end-to-end encrypted sessions, SHA-256 hashed scoped API keys, role-based access control (RBAC), and immutable audit logs built for SOC 2 Type II and GDPR compliance.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(1);

  return (
    <section id="faq" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <EyebrowPill
            icon={<HelpCircle className="h-3.5 w-3.5" />}
            label="FAQs"
          />
          <h2 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-3xl font-semibold tracking-[-0.03em] text-transparent sm:text-5xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#8f92b2]">
            Everything you need to know before getting started with our AI platform.
          </p>
        </div>

        <div className="mt-12 space-y-3.5">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className={`rounded-2xl border transition ${
                  isOpen
                    ? "border-[#8b8df8]/35 bg-[#0e1022]"
                    : "border-white/[0.08] bg-[#0a0b16] hover:border-white/15"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 sm:px-6 py-5 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-3 text-sm sm:text-base font-medium text-white">
                    {isOpen ? (
                      <MessageSquare className="h-4 w-4 shrink-0 text-[#9c99ff]" />
                    ) : (
                      <Sparkles className="h-4 w-4 shrink-0 text-[#8a8db0]" />
                    )}
                    {item.q}
                  </span>
                  <span className="shrink-0 text-white/70">
                    {isOpen ? (
                      <Minus className="h-4 w-4" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 sm:px-6 pb-5 pl-12 sm:pl-13 text-xs sm:text-sm leading-relaxed text-[#9ca0be]">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
