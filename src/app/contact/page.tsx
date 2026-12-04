"use client";

import React, { useState } from "react";
import { Mail, CheckCircle2, Loader2, ShieldCheck, Clock, Building2 } from "lucide-react";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { EyebrowPill } from "@/components/marketing/EyebrowPill";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setFeedback("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, company, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setFeedback(data.error || "Please check your inputs.");
        return;
      }
      setStatus("success");
      setFeedback(data.message || "Message received!");
      setName("");
      setEmail("");
      setCompany("");
      setMessage("");
    } catch {
      setStatus("error");
      setFeedback("Network error. Please try again.");
    }
  }

  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-20 pb-24">
        <div className="text-center max-w-2xl mx-auto">
          <EyebrowPill icon={<Mail className="h-3.5 w-3.5" />} label="Contact Us" />
          <h1 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-transparent">
            Talk to Our AI Solutions Team
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#9093b2]">
            Need a custom enterprise deployment, SOC 2 security briefing, or tailored workflow architecture? We&apos;re here.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-8">
          <div className="space-y-4">
            {[
              { icon: Clock, title: "< 2 Hour Response SLA", desc: "Dedicated solutions architects respond promptly during business hours." },
              { icon: ShieldCheck, title: "Enterprise Compliance", desc: "SOC 2 Type II, GDPR, HIPAA BAA, and custom SSO/SAML reviews." },
              { icon: Building2, title: "Global Hubs", desc: "San Francisco · London · Singapore · Remote-First Worldwide." },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="zifon-card rounded-2xl p-6">
                  <Icon className="h-5 w-5 text-[#9a9cff] mb-3" />
                  <h2 className="text-base font-semibold text-white">{card.title}</h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#8e91af]">{card.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="zifon-card rounded-3xl p-7 sm:p-9">
            {status === "success" ? (
              <div className="py-12 text-center">
                <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto mb-4" />
                <h2 className="text-2xl font-semibold text-white">Message Sent!</h2>
                <p className="mt-2 text-sm text-[#9ca0be]">{feedback}</p>
                <button
                  type="button"
                  onClick={() => setStatus("idle")}
                  className="mt-6 zifon-btn-primary rounded-xl px-6 py-2.5 text-sm font-semibold text-white cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#b4b7d4] mb-1.5">Your Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full rounded-xl border border-white/15 bg-[#080915] px-4 py-3 text-sm text-white outline-none focus:border-[#7c74ff]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#b4b7d4] mb-1.5">Work Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@company.com"
                      className="w-full rounded-xl border border-white/15 bg-[#080915] px-4 py-3 text-sm text-white outline-none focus:border-[#7c74ff]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#b4b7d4] mb-1.5">Company</label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Acme Corp"
                    className="w-full rounded-xl border border-white/15 bg-[#080915] px-4 py-3 text-sm text-white outline-none focus:border-[#7c74ff]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#b4b7d4] mb-1.5">How can we help?</label>
                  <textarea
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your team size, workflows, or security requirements..."
                    className="w-full rounded-xl border border-white/15 bg-[#080915] px-4 py-3 text-sm text-white outline-none focus:border-[#7c74ff]"
                  />
                </div>

                {status === "error" && (
                  <p className="text-xs text-rose-400">{feedback}</p>
                )}

                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="zifon-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
                >
                  {status === "loading" && <Loader2 className="h-4 w-4 animate-spin" />}
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
