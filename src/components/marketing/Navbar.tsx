"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, Menu, X, Sparkles, LayoutDashboard, Plug, BookOpen, History, Mail } from "lucide-react";
import { ZifonLogo } from "@/components/brand/ZifonLogo";

const PAGE_LINKS = [
  { href: "/app", label: "Live SaaS Dashboard", desc: "Launch interactive AI command center", icon: LayoutDashboard },
  { href: "/integrations", label: "Integrations Directory", desc: "100+ native enterprise connectors", icon: Plug },
  { href: "/docs", label: "API & Developer Docs", desc: "REST v1 endpoints & webhooks", icon: BookOpen },
  { href: "/changelog", label: "Product Changelog", desc: "Latest releases & AI upgrades", icon: History },
  { href: "/contact", label: "Contact Sales", desc: "Talk with our solutions engineers", icon: Mail },
];

export function Navbar() {
  const [pagesOpen, setPagesOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/[0.06] bg-[#05060f]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0">
          <ZifonLogo size="md" />
        </Link>

        {/* Center Nav */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#c5c7de]">
          <Link href="/about" className="transition hover:text-white">
            About
          </Link>
          <Link href="/features" className="transition hover:text-white">
            Features
          </Link>
          <Link href="/pricing" className="transition hover:text-white">
            Pricing
          </Link>

          {/* Pages Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setPagesOpen(true)}
            onMouseLeave={() => setPagesOpen(false)}
          >
            <button
              type="button"
              onClick={() => setPagesOpen((v) => !v)}
              className="inline-flex items-center gap-1 transition hover:text-white cursor-pointer py-2"
            >
              Pages
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${pagesOpen ? "rotate-180" : ""}`}
              />
            </button>

            {pagesOpen && (
              <div className="absolute left-1/2 top-full -translate-x-1/2 pt-2 w-72">
                <div className="rounded-2xl border border-[#8b8df8]/20 bg-[#0b0c18]/98 p-2 shadow-2xl shadow-black/70 backdrop-blur-2xl">
                  {PAGE_LINKS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setPagesOpen(false)}
                        className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition hover:bg-white/[0.06]"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#635bff]/15 text-[#9a9cff]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span>
                          <span className="block text-sm font-medium text-white">
                            {item.label}
                          </span>
                          <span className="block text-xs text-[#8a8da8]">
                            {item.desc}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <Link href="/blog" className="transition hover:text-white">
            Blog
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-4">
          <Link
            href="/login"
            className="text-sm font-medium text-[#b9bbd4] transition hover:text-white"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="zifon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
          >
            Get Started
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#070814] px-4 py-5 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {[
              { href: "/about", label: "About" },
              { href: "/features", label: "Features" },
              { href: "/pricing", label: "Pricing" },
              { href: "/integrations", label: "Integrations" },
              { href: "/blog", label: "Blog" },
              { href: "/docs", label: "API Docs" },
              { href: "/changelog", label: "Changelog" },
              { href: "/contact", label: "Contact" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-sm font-medium text-[#d4d6eb] hover:bg-white/[0.06]"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="pt-2 flex flex-col gap-2">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full rounded-xl border border-white/15 py-2.5 text-center text-sm font-medium text-white"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              onClick={() => setMobileOpen(false)}
              className="zifon-btn-primary inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold text-white"
            >
              <Sparkles className="h-4 w-4" /> Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
