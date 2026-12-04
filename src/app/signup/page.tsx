"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2, Sparkles, CheckCircle2 } from "lucide-react";
import { ZifonLogo } from "@/components/brand/ZifonLogo";

function SignupFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPlan = (searchParams.get("plan")?.toUpperCase() as "STARTER" | "PRO" | "BUSINESS") || "PRO";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [password, setPassword] = useState("");
  const [plan, setPlan] = useState<"STARTER" | "PRO" | "BUSINESS">(
    ["STARTER", "PRO", "BUSINESS"].includes(initialPlan) ? initialPlan : "PRO"
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, workspaceName, plan }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create account");
        setLoading(false);
        return;
      }
      router.push("/onboarding");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  async function handleDemo() {
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (res.ok) {
        router.push("/app");
        router.refresh();
      } else {
        setError("Demo unavailable");
        setDemoLoading(false);
      }
    } catch {
      setError("Network error");
      setDemoLoading(false);
    }
  }

  return (
    <div className="relative z-10 w-full max-w-md rounded-3xl p-1.5 bg-gradient-to-br from-[#9c9eff] via-[#7470ff] to-[#534ae6] shadow-[0_24px_80px_rgba(99,91,255,0.38)]">
      <div className="rounded-[20px] bg-white px-7 py-8 sm:px-9 sm:py-9 text-[#111327]">
        <div className="text-center mb-6">
          <ZifonLogo size="md" variant="light" showDot className="justify-center mb-2.5" />
          <h1 className="text-2xl font-bold tracking-tight text-[#0d0f22]">
            Create your workspace
          </h1>
          <p className="mt-1 text-sm text-[#5c607a]">
            Get started in minutes — zero credit card required
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#555873] mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              className="w-full rounded-full border border-[#d8daee] bg-[#f8f9fe] px-4 py-2.5 text-sm outline-none focus:border-[#635bff] focus:bg-white focus:ring-4 focus:ring-[#635bff]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#555873] mb-1">
              Work Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Hello@Zifon.com"
              className="w-full rounded-full border border-[#c7c9e6] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#635bff] focus:ring-4 focus:ring-[#635bff]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#555873] mb-1">
              Workspace Name
            </label>
            <input
              type="text"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              placeholder="Acme AI Labs"
              className="w-full rounded-full border border-[#d8daee] bg-[#f8f9fe] px-4 py-2.5 text-sm outline-none focus:border-[#635bff] focus:bg-white focus:ring-4 focus:ring-[#635bff]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#555873] mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 6 characters"
              className="w-full rounded-full border border-[#d8daee] bg-[#f8f9fe] px-4 py-2.5 text-sm outline-none focus:border-[#635bff] focus:bg-white focus:ring-4 focus:ring-[#635bff]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#555873] mb-1.5">
              Select Plan
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["STARTER", "PRO", "BUSINESS"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setPlan(tier)}
                  className={`rounded-xl border px-2 py-2 text-xs font-semibold transition cursor-pointer ${
                    plan === tier
                      ? "border-[#5848e8] bg-[#f2f1ff] text-[#4c3ee0]"
                      : "border-[#e2e4f3] bg-white text-[#5d617a] hover:border-[#b9bceb]"
                  }`}
                >
                  {tier === "STARTER" ? "Starter (Free)" : tier === "PRO" ? "Pro ($49)" : "Business"}
                </button>
              ))}
            </div>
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
                Sign up <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <button
          type="button"
          onClick={handleDemo}
          disabled={demoLoading}
          className="mt-3.5 w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#635bff]/30 bg-[#f3f2ff] px-5 py-2.5 text-xs font-semibold text-[#4d42d8] transition hover:bg-[#eae8ff] cursor-pointer"
        >
          {demoLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          Or explore pre-loaded Enterprise Demo instantly
        </button>

        <div className="mt-5 flex items-center justify-center gap-4 text-[11px] text-[#6d718d]">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#5848e8]" /> 7-day Pro trial
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#5848e8]" /> Cancel anytime
          </span>
        </div>

        <p className="mt-5 text-center text-sm text-[#606480]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#5848e8] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-[#05060f] px-4 py-12 overflow-hidden">
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[540px] rounded-full opacity-45 blur-[130px]"
        style={{
          background:
            "radial-gradient(circle, rgba(124,116,255,0.6) 0%, rgba(88,72,232,0.22) 55%, transparent 80%)",
        }}
      />

      <Link href="/" className="relative z-10 mb-7">
        <ZifonLogo size="lg" />
      </Link>

      <Suspense fallback={<div className="text-white/60 text-sm">Loading...</div>}>
        <SignupFormInner />
      </Suspense>
    </div>
  );
}
