"use client";

import React, { useRef } from "react";
import { Star, ChevronLeft, ChevronRight } from "lucide-react";
import { EyebrowPill } from "./EyebrowPill";

const TESTIMONIALS = [
  {
    quote:
      "Our sales team uses Zifon daily for lead scoring and forecasting. We've seen a 35% increase in closed deals since adopting it across our revenue ops.",
    author: "Sarah M.",
    role: "VP of Sales",
    initials: "SM",
    grad: "from-[#8c8aff] to-[#5848e8]",
  },
  {
    quote:
      "The setup was unbelievably easy. Within a day, we were running AI-powered workflows that saved our operations team dozens of hours each week.",
    author: "Daniel P.",
    role: "Operations Manager",
    initials: "DP",
    grad: "from-[#67e8f9] to-[#4f46e5]",
  },
  {
    quote:
      "As a startup founder, I was scaling too fast without the headcount. This platform gave us autonomous pipelines and insights that let us grow confidently.",
    author: "Priya S.",
    role: "Head of Product at Creatify",
    initials: "PS",
    grad: "from-[#f472b6] to-[#635bff]",
  },
  {
    quote:
      "Anomaly detection and automated triage used to take days of manual log digging. Now it takes seconds. Zifon gave our engineering team back 18 hours every week.",
    author: "Marcus V.",
    role: "VP of Engineering",
    initials: "MV",
    grad: "from-[#a78bfa] to-[#3b82f6]",
  },
];

export function TestimonialsSection() {
  const scrollerRef = useRef<HTMLDivElement>(null);

  function scrollBy(offset: number) {
    scrollerRef.current?.scrollBy({ left: offset, behavior: "smooth" });
  }

  return (
    <section className="relative py-20 sm:py-28 overflow-hidden">
      {/* Subtle signature double-arch / heart aura behind heading */}
      <div className="pointer-events-none absolute top-6 left-1/2 -translate-x-1/2 flex items-center justify-center opacity-45">
        <div
          className="h-72 w-72 -mr-16 rounded-full blur-2xl"
          style={{
            background:
              "radial-gradient(circle, rgba(105,98,255,0.28) 0%, rgba(25,24,54,0.12) 60%, transparent 100%)",
          }}
        />
        <div
          className="h-72 w-72 -ml-16 rounded-full blur-2xl"
          style={{
            background:
              "radial-gradient(circle, rgba(105,98,255,0.28) 0%, rgba(25,24,54,0.12) 60%, transparent 100%)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <EyebrowPill
            icon={<Star className="h-3.5 w-3.5 fill-current" />}
            label="Testimonials"
          />
          <h2 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-3xl font-semibold tracking-[-0.03em] text-transparent sm:text-5xl">
            Loved by Teams Everywhere
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#8f92b2]">
            From startups to enterprises, teams trust us to power their growth.
          </p>
        </div>

        {/* Carousel Controls */}
        <div className="mt-10 flex justify-end gap-2">
          <button
            type="button"
            aria-label="Scroll testimonials left"
            onClick={() => scrollBy(-360)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-white/75 transition hover:border-[#8b8df8]/50 hover:text-white cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Scroll testimonials right"
            onClick={() => scrollBy(360)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-white/75 transition hover:border-[#8b8df8]/50 hover:text-white cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Horizontal Cards matching Reference */}
        <div
          ref={scrollerRef}
          className="mt-5 flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TESTIMONIALS.map((item) => (
            <article
              key={item.author}
              className="snap-start shrink-0 w-[300px] sm:w-[350px] zifon-card zifon-card-hover rounded-2xl p-7 flex flex-col justify-between min-h-[320px]"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="text-4xl font-serif leading-none text-white/15 select-none">
                    &ldquo;
                  </span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="h-3.5 w-3.5 text-amber-400 fill-amber-400"
                      />
                    ))}
                  </div>
                </div>
                <p className="text-sm sm:text-[15px] leading-relaxed text-[#d7d9ef]">
                  {item.quote}
                </p>
              </div>

              <div className="mt-10 pt-5 border-t border-white/[0.06] flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-white">
                    {item.author}
                  </div>
                  <div className="text-xs text-[#7c809e] mt-0.5">{item.role}</div>
                </div>
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br ${item.grad} text-xs font-bold text-white ring-2 ring-white/15`}
                >
                  {item.initials}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
