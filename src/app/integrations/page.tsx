"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plug, Search, ArrowUpRight } from "lucide-react";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { CtaBanner } from "@/components/marketing/CtaBanner";
import { EyebrowPill } from "@/components/marketing/EyebrowPill";

const INTEGRATIONS = [
  { name: "Slack", category: "Communication", desc: "Real-time AI alerts, interactive approval buttons, and slash command copilot." },
  { name: "GitHub", category: "Engineering", desc: "Trigger workflows on PRs, releases, issues, and CI regressions automatically." },
  { name: "Stripe", category: "Billing", desc: "Sync subscription upgrades, churn risks, and invoice events straight to analytics." },
  { name: "HubSpot", category: "CRM", desc: "Bi-directional lead scoring, deal stage enrichment, and instant sales routing." },
  { name: "Notion", category: "Knowledge", desc: "Auto-publish executive briefs and index workspace docs for Natural Language AI." },
  { name: "Linear", category: "Engineering", desc: "Convert customer escalations and anomaly alerts into prioritized engineering issues." },
  { name: "Salesforce", category: "CRM", desc: "Enterprise opportunity forecasting and automated account health updates." },
  { name: "PostgreSQL", category: "Database", desc: "Read-only analytics connectors and real-time operational triggers." },
  { name: "Discord", category: "Communication", desc: "Community triage bots and live deployment notifications." },
  { name: "Jira Cloud", category: "Engineering", desc: "Automated bug deduplication, urgency classification, and sprint routing." },
  { name: "Zendesk", category: "Support", desc: "AI sentiment scoring, multilingual reply drafting, and SLA escalation." },
  { name: "Intercom", category: "Support", desc: "Instant conversation classification and lead-to-CRM qualification." },
  { name: "Snowflake", category: "Data Warehouse", desc: "Warehouse-native metric ingestion for predictive forecasting models." },
  { name: "Datadog", category: "Observability", desc: "Stream latency and error anomalies straight into self-healing workflows." },
  { name: "OpenAI", category: "AI Models", desc: "BYOK GPT model routing alongside Zifon's native neural classifiers." },
  { name: "Segment", category: "Analytics", desc: "Unified customer event ingestion for real-time cohort retention tracking." },
  { name: "Twilio", category: "Communication", desc: "Voice & SMS operational triggers with real-time call analytics." },
  { name: "Google Workspace", category: "Productivity", desc: "Automated executive email digests, calendar scheduling, and Sheets sync." },
];

const CATEGORIES = ["All", "Communication", "Engineering", "CRM", "Billing", "Support", "Analytics", "Database", "AI Models"];

export default function IntegrationsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const filtered = INTEGRATIONS.filter((item) => {
    const matchCat = category === "All" || item.category === category;
    const matchQ =
      item.name.toLowerCase().includes(query.toLowerCase()) ||
      item.desc.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQ;
  });

  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-20 pb-12">
        <div className="text-center max-w-3xl mx-auto">
          <EyebrowPill icon={<Plug className="h-3.5 w-3.5" />} label="100+ Integrations" />
          <h1 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-4xl sm:text-6xl font-semibold tracking-[-0.03em] text-transparent">
            Connect Your Entire Stack in One Click
          </h1>
          <p className="mt-4 text-base text-[#9295b3]">
            Unify CRM, engineering, billing, support, and data warehouses inside Zifon with real-time webhooks and bi-directional sync.
          </p>

          <div className="mt-8 relative max-w-md mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7c809f]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search integrations (Slack, Stripe, HubSpot...)"
              className="w-full rounded-2xl border border-white/15 bg-[#0c0e1d] pl-11 pr-4 py-3 text-sm text-white placeholder:text-[#747896] outline-none focus:border-[#7c74ff]"
            />
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  category === cat
                    ? "bg-[#635bff] text-white"
                    : "border border-white/10 bg-white/[0.03] text-[#9c9fbe] hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div key={item.name} className="zifon-card zifon-card-hover rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8c89ff]/30 to-[#5848e8]/20 border border-[#8b8df8]/30 text-sm font-bold text-[#c6c5ff]">
                    {item.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[11px] text-[#9b9fbe]">
                    {item.category}
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-white">{item.name}</h2>
                <p className="mt-2 text-xs sm:text-sm text-[#8f92b0] leading-relaxed">{item.desc}</p>
              </div>
              <Link
                href="/signup"
                className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#a5a3ff] hover:text-white transition"
              >
                Connect in workspace <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </main>
      <CtaBanner />
      <Footer />
    </div>
  );
}
