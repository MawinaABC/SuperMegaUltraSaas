"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Loader2 } from "lucide-react";
import { ZifonLogo } from "@/components/brand/ZifonLogo";

export function Footer() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    setFeedback("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setFeedback(data.error || "Please enter a valid email.");
        return;
      }
      setStatus("success");
      setFeedback(data.message || "Subscribed!");
      setEmail("");
    } catch {
      setStatus("error");
      setFeedback("Network error. Please try again.");
    }
  }

  return (
    <footer className="relative overflow-hidden border-t border-white/[0.06] bg-[#060711] pt-16 pb-10">
      {/* Subtle bottom lavender ambient glow matching Reference */}
      <div
        className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 h-56 w-[760px] rounded-full opacity-40 blur-[110px]"
        style={{
          background:
            "radial-gradient(circle, rgba(132,126,255,0.65) 0%, rgba(84,74,232,0.18) 65%, transparent 100%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr_1fr_0.8fr] gap-10 pb-14">
          {/* Brand + Newsletter */}
          <div className="max-w-sm">
            <Link href="/">
              <ZifonLogo size="md" />
            </Link>
            <p className="mt-4 text-xs sm:text-sm text-[#8a8da8] leading-relaxed">
              Our AI SaaS platform is designed for businesses that don&apos;t have time to slow down.
            </p>

            <div className="mt-7">
              <h4 className="text-sm font-semibold text-white">
                Subscribe to our newsletter
              </h4>
              <p className="mt-1 text-xs text-[#7d809c]">
                The latest news, articles, and resources, sent to your inbox.
              </p>

              <form onSubmit={handleSubscribe} className="mt-4 flex items-center gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="flex-1 rounded-xl bg-white px-4 py-2.5 text-xs sm:text-sm text-[#14162b] placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#7c74ff]"
                />
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="zifon-btn-primary shrink-0 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
                >
                  {status === "loading" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : status === "success" ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    "Subscribe"
                  )}
                </button>
              </form>

              {feedback && (
                <p
                  className={`mt-2 text-xs ${
                    status === "error" ? "text-rose-400" : "text-emerald-400"
                  }`}
                >
                  {feedback}
                </p>
              )}
            </div>
          </div>

          {/* Pages */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Pages</h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#8c8faa]">
              <li><Link href="/" className="text-[#9496ff] hover:text-white transition">Home</Link></li>
              <li><Link href="/about" className="hover:text-white transition">About us</Link></li>
              <li><Link href="/features" className="hover:text-white transition">Features</Link></li>
              <li><Link href="/pricing" className="hover:text-white transition">Pricing</Link></li>
              <li><Link href="/integrations" className="hover:text-white transition">Integrations</Link></li>
              <li><Link href="/contact" className="hover:text-white transition">Contact Us</Link></li>
            </ul>
          </div>

          {/* Inner Pages */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Inner Pages</h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#8c8faa]">
              <li><Link href="/app" className="hover:text-white transition">Live Dashboard</Link></li>
              <li><Link href="/docs" className="hover:text-white transition">API Docs</Link></li>
              <li><Link href="/blog" className="hover:text-white transition">Blog</Link></li>
              <li><Link href="/changelog" className="hover:text-white transition">Changelog</Link></li>
              <li><Link href="/terms" className="hover:text-white transition">Terms of Conditions</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link></li>
            </ul>
          </div>

          {/* Social */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Social</h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#8c8faa]">
              <li><a href="https://github.com/MawinaABC/SuperMegaUltraSaas" target="_blank" rel="noreferrer" className="hover:text-white transition">GitHub</a></li>
              <li><Link href="/contact" className="hover:text-white transition">Twitter (X)</Link></li>
              <li><Link href="/contact" className="hover:text-white transition">LinkedIn</Link></li>
              <li><Link href="/contact" className="hover:text-white transition">Discord</Link></li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.06] pt-6 text-xs text-[#6e718d]">
          <span>© 2026 Zifon AI Inc. All rights reserved.</span>
          <span>Built with Zifon Neural Engine · SOC 2 Type II Ready</span>
        </div>
      </div>
    </footer>
  );
}
