"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Sparkles, ShieldCheck } from "lucide-react";
import { ZifonLogo } from "@/components/brand/ZifonLogo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("demo@zifon.ai");
  const [password, setPassword] = useState("ZifonDemo2026!");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        setLoading(false);
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  async function handleInstantDemo() {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not launch demo workspace");
        setDemoLoading(false);
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Network error launching demo.");
      setDemoLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-[#05060f] px-4 py-12 overflow-hidden">
      {/* Ambient radial glow */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[520px] rounded-full opacity-45 blur-[130px]"
        style={{
          background:
            "radial-gradient(circle, rgba(124,116,255,0.6) 0%, rgba(88,72,232,0.22) 55%, transparent 80%)",
        }}
      />

      <Link href="/" className="relative z-10 mb-8">
        <ZifonLogo size="lg" />
      </Link>

      {/* Luminous Lavender-Framed Card matching Reference Step 01 */}
      <div className="relative z-10 w-full max-w-md rounded-3xl p-1.5 bg-gradient-to-br from-[#9c9eff] via-[#7470ff] to-[#534ae6] shadow-[0_24px_80px_rgba(99,91,255,0.38)]">
        <div className="rounded-[20px] bg-white px-7 py-8 sm:px-9 sm:py-10 text-[#111327]">
          <div className="text-center mb-7">
            <ZifonLogo size="md" variant="light" showDot className="justify-center mb-3" />
            <h1 className="text-2xl font-bold tracking-tight text-[#0d0f22]">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-[#5c607a]">
              Sign in to your Zifon AI workspace
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555873] mb-1.5">
                Work Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Hello@Zifon.com"
                className="w-full rounded-full border border-[#c7c9e6] bg-white px-5 py-3 text-sm text-[#111327] outline-none transition focus:border-[#635bff] focus:ring-4 focus:ring-[#635bff]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555873] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-full border border-[#d8daee] bg-[#f8f9fe] px-5 py-3 text-sm text-[#111327] outline-none transition focus:border-[#635bff] focus:bg-white focus:ring-4 focus:ring-[#635bff]/15"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#594ce6] to-[#4b3ec9] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#594ce6]/30 transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Sign in <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#e7e8f5]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-3 text-[#7a7e9a]">Instant access</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleInstantDemo}
            disabled={demoLoading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#635bff]/30 bg-[#f3f2ff] px-5 py-3 text-sm font-semibold text-[#4d42d8] transition hover:bg-[#eae8ff] disabled:opacity-60 cursor-pointer"
          >
            {demoLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            1-Click Demo Workspace (Zifon Pro)
          </button>

          <p className="mt-6 text-center text-sm text-[#606480]">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-[#5848e8] hover:underline"
            >
              Start free trial
            </Link>
          </p>
        </div>
      </div>

      <div className="relative z-10 mt-6 flex items-center gap-2 text-xs text-[#8d90b0]">
        <ShieldCheck className="h-4 w-4 text-[#8b8df8]" />
        SOC 2 Type II Ready · End-to-End Encrypted Sessions
      </div>
    </div>
  );
}
