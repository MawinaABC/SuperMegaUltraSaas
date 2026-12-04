"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ShieldCheck, ChevronRight, Sparkles, Loader2 } from "lucide-react";
import { EyebrowPill } from "./EyebrowPill";
import { HeroDashboardPreview } from "./HeroDashboardPreview";

export function HeroSection() {
  const router = useRouter();
  const [launchingDemo, setLaunchingDemo] = useState(false);

  async function launchDemo() {
    setLaunchingDemo(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (res.ok) {
        router.push("/app");
        router.refresh();
      } else {
        router.push("/login");
      }
    } catch {
      router.push("/login");
    }
  }

  return (
    <section className="relative overflow-hidden pt-16 pb-20 sm:pt-20 sm:pb-28">
      {/* Deep vertical subtle spotlight behind hero */}
      <div
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] opacity-40 blur-[140px]"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(110, 102, 255, 0.45) 0%, rgba(72, 62, 210, 0.14) 55%, transparent 80%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <EyebrowPill
            icon={<ShieldCheck className="h-3.5 w-3.5" />}
            label="Trusted by 200K startups all over the world"
          />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.06 }}
          className="mx-auto mt-7 max-w-3xl bg-gradient-to-b from-white via-white to-[#c3c5df] bg-clip-text text-4xl font-semibold tracking-[-0.035em] text-transparent sm:text-6xl lg:text-[64px] leading-[1.08]"
        >
          Enhance Productivity
          <br />
          with Smart AI Solutions
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12 }}
          className="mx-auto mt-5 max-w-xl text-sm sm:text-base text-[#989bb8] leading-relaxed"
        >
          Track the growth and engagement of your entire operation with predictive AI analytics, visual workflow automation, and realtime team intelligence.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.18 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3.5"
        >
          <Link
            href="/signup"
            className="zifon-btn-primary inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold text-white"
          >
            Get Started
            <ChevronRight className="h-4 w-4" />
          </Link>

          <button
            type="button"
            onClick={launchDemo}
            disabled={launchingDemo}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-medium text-[#d5d7ee] transition hover:border-[#8b8df8]/45 hover:bg-white/[0.08] cursor-pointer disabled:opacity-60"
          >
            {launchingDemo ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#9a9cff]" />
            ) : (
              <Sparkles className="h-4 w-4 text-[#9a9cff]" />
            )}
            Launch Live Demo
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.24 }}
        >
          <HeroDashboardPreview />
        </motion.div>
      </div>
    </section>
  );
}
