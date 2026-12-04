import React from "react";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pt-20 pb-24 space-y-6">
        <h1 className="text-3xl sm:text-4xl font-semibold">Privacy Policy</h1>
        <p className="text-xs text-[#8a8dab]">Last updated: December 2026</p>
        <div className="space-y-4 text-sm text-[#c4c7e0] leading-relaxed">
          <p>
            Zifon AI is engineered with privacy-by-design and enterprise compliance at its core. We never sell workspace data or train foundation models on private customer payloads without explicit opt-in.
          </p>
          <h2 className="text-lg font-semibold text-white pt-2">1. Information We Collect</h2>
          <p>
            We store only the account details, workspace configurations, workflow definitions, telemetry metrics, and audit trails strictly necessary to deliver your Zifon workspace.
          </p>
          <h2 className="text-lg font-semibold text-white pt-2">2. Encryption & Isolation</h2>
          <p>
            All sessions use signed HttpOnly cookies, passwords are salted and hashed with bcrypt, and every database query is strictly scoped to your active workspace boundary.
          </p>
          <h2 className="text-lg font-semibold text-white pt-2">3. Data Deletion & Export</h2>
          <p>
            Workspace owners can export reports, leads, and audit logs in CSV/JSON format or permanently delete workspace records on demand.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
