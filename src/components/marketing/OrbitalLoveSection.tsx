"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";

const ORBIT_USERS = [
  {
    id: "u1",
    name: "Liam K.",
    role: "Staff Engineer",
    quote: "Visual DAG workflows cut our incident triage time by 70%.",
    initials: "LK",
    grad: "from-[#9896ff] to-[#4f46e5]",
    pos: "left-[2%] sm:left-[6%] top-[24%]",
    size: "h-16 w-16 sm:h-24 sm:w-24 text-lg",
  },
  {
    id: "u2",
    name: "Claire W.",
    role: "Growth Lead",
    quote: "Zero code needed to sync HubSpot, Slack, and Stripe.",
    initials: "CW",
    grad: "from-[#f472b6] to-[#635bff]",
    pos: "left-[10%] md:left-[15%] lg:left-[21%] top-[14%] sm:top-[18%]",
    size: "h-12 w-12 sm:h-16 sm:w-16 text-sm",
  },
  {
    id: "u3",
    name: "Mateo R.",
    role: "Ops Director",
    quote: "The predictive forecasting cone nailed our Q4 revenue within 2%.",
    initials: "MR",
    grad: "from-[#38bdf8] to-[#4f46e5]",
    pos: "left-[10%] sm:left-[16%] bottom-[16%]",
    size: "h-14 w-14 sm:h-20 sm:w-20 text-base",
  },
  {
    id: "u4",
    name: "Devon T.",
    role: "Founder",
    quote: "Onboarded the entire team in 10 minutes flat.",
    initials: "DT",
    grad: "from-[#c084fc] to-[#5848e8]",
    pos: "right-[8%] sm:right-[16%] top-[20%]",
    size: "h-16 w-16 sm:h-22 sm:w-22 text-lg",
  },
  {
    id: "u5",
    name: "Aisha N.",
    role: "Head of Data",
    quote: "Scoped API keys and immutable audit logs made SOC 2 effortless.",
    initials: "AN",
    grad: "from-[#34d399] to-[#4f46e5]",
    pos: "right-[14%] sm:right-[20%] bottom-[14%]",
    size: "h-12 w-12 sm:h-16 sm:w-16 text-sm",
  },
  {
    id: "u6",
    name: "Kenji S.",
    role: "VP Product",
    quote: "AI Copilot answers live workspace KPI questions in seconds.",
    initials: "KS",
    grad: "from-[#fbbf24] to-[#635bff]",
    pos: "right-[2%] sm:right-[5%] top-[48%]",
    size: "h-14 w-14 sm:h-20 sm:w-20 text-base",
  },
];

export function OrbitalLoveSection() {
  const [selected, setSelected] = useState(ORBIT_USERS[0]);

  return (
    <section className="relative py-24 sm:py-32 overflow-hidden">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="relative mx-auto flex h-[430px] sm:h-[520px] items-center justify-center">
          {/* Concentric Orbital Rings */}
          <div className="pointer-events-none absolute h-[280px] w-[280px] sm:h-[340px] sm:w-[340px] rounded-full border border-[#8b8df8]/15" />
          <div className="pointer-events-none absolute h-[380px] w-[380px] sm:h-[470px] sm:w-[470px] rounded-full border border-[#8b8df8]/10" />
          <div className="pointer-events-none absolute h-[480px] w-[480px] sm:h-[600px] sm:w-[600px] rounded-full border border-white/[0.05]" />

          {/* Deep violet inner radial glow */}
          <div
            className="pointer-events-none absolute h-[320px] w-[320px] rounded-full opacity-55 blur-[95px]"
            style={{
              background:
                "radial-gradient(circle, rgba(110,102,255,0.68) 0%, rgba(72,62,216,0.22) 60%, transparent 100%)",
            }}
          />

          {/* Center Emblem + Copy */}
          <div className="relative z-20 max-w-sm text-center px-4">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#d1cfff]/70 bg-gradient-to-b from-[#9c99ff] via-[#7068f7] to-[#5146df] shadow-[0_0_50px_rgba(124,116,255,0.85)]">
              <Plus className="h-8 w-8 text-white stroke-[3.5]" />
            </div>

            <h2 className="bg-gradient-to-b from-white via-white to-[#c3c5df] bg-clip-text text-2xl sm:text-4xl font-semibold tracking-[-0.03em] text-transparent leading-tight">
              Things users love
              <br />
              about Zifon
            </h2>

            <p className="mt-4 text-xs sm:text-sm text-[#9598b6] leading-relaxed">
              Get started in minutes, not hours. Our intuitive interface requires zero technical expertise.
            </p>

            {/* Interactive Quote Pill for selected orbital user */}
            <div className="mt-6 rounded-2xl border border-[#8b8df8]/25 bg-[#0c0e1f]/90 px-4 py-3 text-left backdrop-blur-md shadow-xl">
              <p className="text-xs text-[#e1e3f8] leading-relaxed">
                &ldquo;{selected.quote}&rdquo;
              </p>
              <div className="mt-1.5 text-[11px] font-semibold text-[#a5a3ff]">
                — {selected.name}, <span className="text-[#8286a6] font-normal">{selected.role}</span>
              </div>
            </div>
          </div>

          {/* Floating Orbital Avatars */}
          {ORBIT_USERS.map((u) => {
            const active = selected.id === u.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => setSelected(u)}
                onMouseEnter={() => setSelected(u)}
                title={`${u.name} — ${u.role}`}
                className={`absolute ${u.pos} ${u.size} z-20 rounded-full p-1 transition-all duration-300 cursor-pointer ${
                  active
                    ? "scale-110 ring-2 ring-[#a5a3ff] shadow-[0_0_32px_rgba(139,141,248,0.85)]"
                    : "ring-1 ring-white/20 opacity-85 hover:opacity-100 hover:scale-105"
                }`}
              >
                <div
                  className={`flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br ${u.grad} font-bold text-white shadow-inner`}
                >
                  {u.initials}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
