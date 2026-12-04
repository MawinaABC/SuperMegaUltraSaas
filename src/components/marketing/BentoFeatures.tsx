"use client";

import React from "react";
import { Shield, FileText, Clock, Plus, Sparkles, GitBranch, Zap, Layers, Cpu } from "lucide-react";
import { EyebrowPill } from "./EyebrowPill";

export function BentoFeatures() {
  return (
    <section id="features" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="text-center max-w-2xl mx-auto">
          <EyebrowPill
            icon={<Shield className="h-3.5 w-3.5" />}
            label="Key Features"
          />
          <h2 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-3xl font-semibold tracking-[-0.03em] text-transparent sm:text-5xl leading-[1.12]">
            Everything You Need in
            <br />
            One AI Platform
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#8f92b2] leading-relaxed">
            Unlock automation, insights, and collaboration with powerful AI tools built to help your team move faster and smarter.
          </p>
        </div>

        {/* Asymmetric 5-Card Bento Grid matching Reference */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-6 gap-5">
          {/* Card 1: Automation Hub */}
          <div className="md:col-span-2 group relative overflow-hidden rounded-2xl zifon-card zifon-card-hover p-6 flex flex-col justify-between min-h-[300px]">
            <div
              className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 h-48 w-64 rounded-full opacity-55 blur-3xl transition group-hover:opacity-75"
              style={{
                background:
                  "radial-gradient(circle, rgba(132,126,255,0.85) 0%, rgba(78,66,232,0.18) 65%, transparent 100%)",
              }}
            />

            {/* Visual Stage */}
            <div className="relative flex h-44 items-center justify-center">
              {/* Faint grid */}
              <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                }}
              />
              {/* Connecting line */}
              <div className="absolute h-px w-48 bg-gradient-to-r from-transparent via-[#7e77ff]/60 to-transparent" />

              {/* Left floating icon */}
              <div className="relative z-10 -mr-1 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#121428]/90 text-white/80 shadow-lg">
                <FileText className="h-4 w-4" />
              </div>

              {/* Center Glowing A Orb */}
              <div className="relative z-20 mx-5 flex h-20 w-20 items-center justify-center rounded-full border border-[#c3c0ff]/60 bg-gradient-to-b from-[#8b84ff] via-[#675df6] to-[#4d42db] shadow-[0_0_45px_rgba(116,106,255,0.75)] transition-transform duration-300 group-hover:scale-105">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#5648e8] font-black text-xl shadow-inner">
                  A
                </div>
              </div>

              {/* Right floating icon */}
              <div className="relative z-10 -ml-1 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#121428]/90 text-white/80 shadow-lg">
                <Clock className="h-4 w-4" />
              </div>
            </div>

            <div className="relative z-10 mt-2">
              <h3 className="text-lg font-semibold text-white">Automation Hub</h3>
              <p className="mt-1 text-xs sm:text-sm text-[#8d90ae]">
                Eliminate repetitive tasks and save time.
              </p>
            </div>
          </div>

          {/* Card 2: Predictive Analytics */}
          <div className="md:col-span-2 group relative overflow-hidden rounded-2xl zifon-card zifon-card-hover p-6 flex flex-col justify-between min-h-[300px]">
            <div
              className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 h-48 w-64 rounded-full opacity-50 blur-3xl transition group-hover:opacity-70"
              style={{
                background:
                  "radial-gradient(circle, rgba(132,126,255,0.75) 0%, rgba(78,66,232,0.16) 65%, transparent 100%)",
              }}
            />

            {/* Visual Stage */}
            <div className="relative flex h-44 flex-col items-center justify-center gap-5">
              {/* Top glowing white pill */}
              <div className="relative z-10 rounded-xl bg-white px-5 py-2 text-xs font-bold text-[#14162b] shadow-[0_0_32px_rgba(148,144,255,0.6)]">
                AI Tools
              </div>

              {/* Vertical connector */}
              <div className="h-5 w-px bg-gradient-to-b from-white/70 to-[#7c74ff]/40 -my-3" />

              {/* Bottom Faster + Smarter */}
              <div className="relative z-10 flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1a1c36]/90 px-3.5 py-1.5 text-xs font-medium text-white shadow-md">
                  <span className="h-2 w-2 rounded-full bg-[#8f8cff] shadow-[0_0_8px_#8f8cff]" />
                  Faster
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-[#121328] text-white/80">
                  <Plus className="h-3 w-3" />
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1a1c36]/90 px-3.5 py-1.5 text-xs font-medium text-white shadow-md">
                  <span className="h-2 w-2 rounded-full bg-[#6d66f5] shadow-[0_0_8px_#6d66f5]" />
                  Smarter
                </span>
              </div>
            </div>

            <div className="relative z-10 mt-2">
              <h3 className="text-lg font-semibold text-white">Predictive Analytics</h3>
              <p className="mt-1 text-xs sm:text-sm text-[#8d90ae]">
                Anticipate trends and make smarter decisions.
              </p>
            </div>
          </div>

          {/* Card 3: Natural Language AI */}
          <div className="md:col-span-2 group relative overflow-hidden rounded-2xl zifon-card zifon-card-hover p-6 flex flex-col justify-between min-h-[300px]">
            <div
              className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 h-48 w-64 rounded-full opacity-55 blur-3xl transition group-hover:opacity-80"
              style={{
                background:
                  "radial-gradient(circle, rgba(136,130,255,0.85) 0%, rgba(80,68,232,0.18) 65%, transparent 100%)",
              }}
            />

            {/* Visual Stage */}
            <div className="relative flex h-44 flex-col items-center justify-center">
              <Sparkles className="absolute left-8 top-8 h-3.5 w-3.5 text-white/70 animate-pulse" />
              <Sparkles className="absolute right-8 top-6 h-4 w-4 text-[#b7b4ff]" />
              <span className="mb-1 text-2xl font-bold tracking-tight text-white/95 drop-shadow-[0_0_16px_rgba(165,162,255,0.8)]">
                文A
              </span>
              <div className="relative flex h-20 w-24 items-center justify-center rounded-3xl rounded-bl-md border border-[#c3c0ff]/60 bg-gradient-to-br from-[#9e9aff] via-[#746cf8] to-[#5449e4] shadow-[0_12px_45px_rgba(109,102,245,0.65)] transition-transform duration-300 group-hover:-translate-y-1">
                <div className="flex flex-col items-center gap-1 text-[#13142a]">
                  <span className="h-5 w-5 rounded-full border-[3px] border-[#14162c]" />
                  <span className="h-1.5 w-7 rounded-full bg-[#14162c]" />
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-2">
              <h3 className="text-lg font-semibold text-white">Natural Language AI</h3>
              <p className="mt-1 text-xs sm:text-sm text-[#8d90ae]">
                Chatbots and assistants that speak human.
              </p>
            </div>
          </div>

          {/* Card 4: Seamless Integrations (Bottom Left Wide) */}
          <div className="md:col-span-3 group relative overflow-hidden rounded-2xl zifon-card zifon-card-hover p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
            <div
              className="pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2 h-56 w-80 rounded-full opacity-55 blur-3xl transition group-hover:opacity-75"
              style={{
                background:
                  "radial-gradient(circle, rgba(132,126,255,0.85) 0%, rgba(78,66,232,0.18) 65%, transparent 100%)",
              }}
            />

            {/* Visual Stage */}
            <div className="relative flex h-52 flex-col items-center justify-center">
              {/* Row of app badges converging into center + orb */}
              <div className="relative flex items-center justify-center gap-3 sm:gap-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#15172e] text-[#9b9dff] shadow-lg">
                  <GitBranch className="h-4 w-4" />
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#15172e] text-sky-400 shadow-lg">
                  <Layers className="h-4 w-4" />
                </div>

                {/* Central giant luminous + orb */}
                <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-[#d0ceff]/70 bg-gradient-to-b from-[#9c98ff] via-[#6e66f6] to-[#4f44de] shadow-[0_0_55px_rgba(124,116,255,0.8)] transition-transform duration-300 group-hover:scale-105">
                  <Plus className="h-10 w-10 text-white stroke-[3.5]" />
                </div>

                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#15172e] text-cyan-400 shadow-lg">
                  <Cpu className="h-4 w-4" />
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#15172e] text-amber-300 shadow-lg">
                  <Zap className="h-4 w-4" />
                </div>
              </div>

              {/* Vertical beam down to glowing white Integration pill */}
              <div className="h-6 w-px bg-gradient-to-b from-[#9c98ff] to-white" />
              <div className="relative flex items-center justify-center w-full">
                <div className="h-px w-full max-w-xs bg-gradient-to-r from-transparent via-white/60 to-transparent" />
                <div className="absolute rounded-full bg-white px-8 py-2.5 text-sm font-semibold text-[#13152a] shadow-[0_0_35px_rgba(165,162,255,0.65)]">
                  Integration
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-3">
              <h3 className="text-lg font-semibold text-white">Seamless Integrations</h3>
              <p className="mt-1 text-xs sm:text-sm text-[#8d90ae]">
                Connect with 100+ business tools.
              </p>
            </div>
          </div>

          {/* Card 5: Enterprise-Grade Security (Bottom Right Wide) */}
          <div className="md:col-span-3 group relative overflow-hidden rounded-2xl zifon-card zifon-card-hover p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
            <div
              className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 h-60 w-60 rounded-full opacity-75 blur-3xl transition group-hover:opacity-95"
              style={{
                background:
                  "radial-gradient(circle, rgba(145,140,255,0.92) 0%, rgba(86,74,238,0.3) 55%, transparent 80%)",
              }}
            />

            {/* Visual Stage */}
            <div className="relative flex h-52 items-center justify-center">
              {/* Top-left password **** badge */}
              <div className="absolute left-2 top-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm font-bold tracking-[0.28em] text-white backdrop-blur-md">
                ****
              </div>

              {/* Concentric luminous purple rings */}
              <div className="relative flex items-center justify-center">
                <div className="absolute h-48 w-48 rounded-full border border-[#a8a4ff]/25 bg-[#766eff]/10" />
                <div className="absolute h-36 w-36 rounded-full border border-[#b9b6ff]/40 bg-[#7c74ff]/20 shadow-[0_0_40px_rgba(124,116,255,0.4)]" />
                <div className="absolute h-24 w-24 rounded-full border border-[#d6d4ff]/60 bg-[#8d86ff]/30" />
                <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border border-white/60 bg-gradient-to-b from-[#a7a3ff] via-[#756df8] to-[#5449e4] shadow-[0_0_45px_rgba(148,144,255,0.95)] transition-transform duration-300 group-hover:scale-105">
                  <Shield className="h-8 w-8 text-white fill-white/90" />
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-3">
              <h3 className="text-lg font-semibold text-white">Enterprise-Grade Security</h3>
              <p className="mt-1 text-xs sm:text-sm text-[#8d90ae]">
                Built with compliance and safety in mind.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
