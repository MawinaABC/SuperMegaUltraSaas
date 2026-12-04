import React from "react";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pt-20 pb-24 space-y-6">
        <h1 className="text-3xl sm:text-4xl font-semibold">Terms of Service</h1>
        <p className="text-xs text-[#8a8dab]">Last updated: December 2026</p>
        <div className="space-y-4 text-sm text-[#c4c7e0] leading-relaxed">
          <p>
            Welcome to Zifon AI. By creating a workspace or accessing our APIs, visual workflow engine, or analytics services, you agree to these Terms of Service.
          </p>
          <h2 className="text-lg font-semibold text-white pt-2">1. Workspace Accounts & Security</h2>
          <p>
            You are responsible for safeguarding your workspace credentials and scoped API keys. Zifon hashes API keys using SHA-256 and logs administrative actions in your workspace Audit Log.
          </p>
          <h2 className="text-lg font-semibold text-white pt-2">2. Acceptable Use & Data Ownership</h2>
          <p>
            You retain 100% ownership of all workflow graphs, lead data, telemetry metrics, and generated reports stored within your Zifon workspace.
          </p>
          <h2 className="text-lg font-semibold text-white pt-2">3. Billing & Plan Flexibility</h2>
          <p>
            Paid subscriptions renew monthly or annually according to your chosen billing cycle. You may upgrade, downgrade, or cancel at any time inside your Workspace Billing page.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
