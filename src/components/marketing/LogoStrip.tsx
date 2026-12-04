import React from "react";

const ENTERPRISE_LOGOS = [
  { name: "VeloxCloud", glyph: "◆" },
  { name: "QuantumPay", glyph: "❖" },
  { name: "NovaGrid", glyph: "✦" },
  { name: "HelixLabs", glyph: "◈" },
  { name: "StratosAI", glyph: "⬡" },
  { name: "PolarisOps", glyph: "✺" },
  { name: "Kinetix", glyph: "▲" },
];

export function LogoStrip() {
  const repeated = [...ENTERPRISE_LOGOS, ...ENTERPRISE_LOGOS];

  return (
    <section className="relative py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 text-center">
        <p className="text-xs sm:text-sm font-medium tracking-wide text-[#c8cae0] mb-8">
          Our top global enterprise
        </p>

        <div className="relative overflow-hidden">
          {/* Left & Right fade masks */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-[#05060f] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-[#05060f] to-transparent" />

          <div className="flex w-max items-center gap-12 sm:gap-16 animate-zifon-marquee">
            {repeated.map((brand, idx) => (
              <div
                key={`${brand.name}-${idx}`}
                className="flex items-center gap-2.5 text-[#7d809d] transition hover:text-[#d7d9f2] select-none"
              >
                <span className="text-lg opacity-80">{brand.glyph}</span>
                <span className="text-sm sm:text-base font-semibold tracking-tight">
                  {brand.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
