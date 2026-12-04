import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function CtaBanner() {
  return (
    <section className="relative py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[28px] border border-[#8b8df8]/20 bg-[#070814] px-6 py-20 sm:px-14 sm:py-28 text-center">
          {/* Rising luminous periwinkle halftone dot-matrix wave (Signature Reference CTA) */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%]"
            style={{
              background:
                "linear-gradient(180deg, rgba(7,8,20,0) 0%, rgba(100,96,248,0.42) 52%, rgba(164,162,255,0.88) 100%)",
            }}
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[68%] zifon-dot-matrix-dense opacity-90"
            style={{
              maskImage:
                "linear-gradient(to top, black 0%, black 55%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to top, black 0%, black 55%, transparent 100%)",
            }}
          />

          <div className="relative z-10 mx-auto max-w-2xl">
            <h2 className="bg-gradient-to-b from-white via-white to-[#dcdcf8] bg-clip-text text-3xl font-semibold tracking-[-0.03em] text-transparent sm:text-5xl leading-[1.12]">
              Transform the Way Your
              <br />
              Team Works with AI.
            </h2>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/signup"
                className="zifon-btn-primary inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold text-white"
              >
                Get Started Free
                <ChevronRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center rounded-xl border border-white/25 bg-[#0a0b18]/65 px-6 py-3.5 text-sm font-medium text-white backdrop-blur-md transition hover:bg-[#0a0b18]/85"
              >
                Book Enterprise Demo
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
