import React from "react";
import { History, Sparkles } from "lucide-react";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { EyebrowPill } from "@/components/marketing/EyebrowPill";

const RELEASES = [
  {
    version: "v4.2.0",
    date: "November 2026",
    title: "Visual DAG Workflow Engine & Step Trace Replay",
    highlights: [
      "Drag-and-drop React Flow canvas with 15 categorized Triggers, AI, Logic, and Action nodes.",
      "Topological DAG server-side execution engine recording per-node input/output JSON & latency.",
      "One-click workflow templates for Lead Qualification, Support Triage, and Anomaly Auto-Remediation.",
    ],
  },
  {
    version: "v4.1.0",
    date: "October 2026",
    title: "Predictive Analytics Studio & What-If ROI Simulator",
    highlights: [
      "95% confidence-banded forecasting engine for revenue, volume, and retention.",
      "Interactive What-If scenario sliders computing live projected MRR and hours reclaimed.",
      "Automated anomaly detection with one-click remediation workflow scaffolding.",
    ],
  },
  {
    version: "v4.0.0",
    date: "September 2026",
    title: "Enterprise Security Suite, Scoped API v1 & Dual Theme UI",
    highlights: [
      "SHA-256 hashed zfn_live_* API keys with granular scopes and live Bearer authentication.",
      "Immutable audit logs with actor, resource, IP, and JSON metadata tracking.",
      "Crisp Light Mode & Obsidian Dark Mode workspace themes with Cmd+K Command Palette.",
    ],
  },
];

export default function ChangelogPage() {
  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-20 pb-24">
        <div className="text-center max-w-2xl mx-auto">
          <EyebrowPill icon={<History className="h-3.5 w-3.5" />} label="Changelog" />
          <h1 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-transparent">
            What&apos;s New in Zifon
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#9093b2]">
            Weekly shipping cadence across AI workflows, predictive intelligence, and enterprise governance.
          </p>
        </div>

        <div className="mt-14 space-y-6">
          {RELEASES.map((rel) => (
            <div key={rel.version} className="zifon-card rounded-2xl p-7">
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#635bff]/20 border border-[#8b8df8]/35 px-3 py-0.5 text-xs font-bold text-[#c4c3ff]">
                  <Sparkles className="h-3 w-3" /> {rel.version}
                </span>
                <span className="text-xs text-[#8a8dab]">{rel.date}</span>
              </div>
              <h2 className="text-xl font-semibold text-white">{rel.title}</h2>
              <ul className="mt-4 space-y-2.5 text-sm text-[#c4c7e0]">
                {rel.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#8b8df8] shrink-0" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
