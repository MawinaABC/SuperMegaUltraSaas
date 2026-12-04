import React from "react";
import Link from "next/link";
import { FileText, TrendingUp, Cpu, BookOpen } from "lucide-react";
import { EyebrowPill } from "./EyebrowPill";

export interface BlogCardItem {
  slug: string;
  title: string;
  category: string;
  publishedAt: Date;
}

export function BlogSection({ posts }: { posts: BlogCardItem[] }) {
  const topTwo = posts.slice(0, 2);

  return (
    <section id="blog" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <EyebrowPill
            icon={<FileText className="h-3.5 w-3.5" />}
            label="Blog"
          />
          <h2 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-3xl font-semibold tracking-[-0.03em] text-transparent sm:text-5xl">
            Read our latest blogs
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#8f92b2]">
            Get started in minutes, not hours. Our intuitive interface requires zero technical expertise.
          </p>
        </div>

        {/* 3-column grid: 2 dark editorial cards + 1 luminous periwinkle CTA card */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6">
          {topTwo.map((post, idx) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group zifon-card zifon-card-hover rounded-2xl overflow-hidden flex flex-col"
            >
              {/* Stylized Indigo-Duotone Editorial Artwork */}
              <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-[#1d1f44] via-[#12132e] to-[#0a0b1a] p-5 flex items-center justify-center">
                <div
                  className="pointer-events-none absolute inset-0 opacity-60"
                  style={{
                    background:
                      idx === 0
                        ? "radial-gradient(circle at 70% 35%, rgba(145,142,255,0.55), transparent 65%)"
                        : "radial-gradient(circle at 30% 45%, rgba(110,104,255,0.55), transparent 65%)",
                  }}
                />
                <div className="relative z-10 flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white backdrop-blur-md shadow-xl transition-transform duration-300 group-hover:scale-105">
                    {idx === 0 ? (
                      <TrendingUp className="h-7 w-7 text-[#c7c5ff]" />
                    ) : (
                      <Cpu className="h-7 w-7 text-[#c7c5ff]" />
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2.5 w-28 rounded-full bg-white/25" />
                    <div className="h-2 w-20 rounded-full bg-[#8e8dff]/45" />
                    <div className="h-2 w-24 rounded-full bg-white/15" />
                  </div>
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#8084a4] mb-3">
                    <span>{post.category}</span>
                    <span>
                      {new Intl.DateTimeFormat("en-GB", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      }).format(new Date(post.publishedAt))}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-white leading-snug group-hover:text-[#b8b6ff] transition">
                    {post.title}
                  </h3>
                </div>
              </div>
            </Link>
          ))}

          {/* Signature 3rd Solid Periwinkle-Violet Gradient Card */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#9e9fff] via-[#7c7bff] to-[#5552f7] p-7 flex flex-col justify-between min-h-[300px] shadow-[0_20px_70px_rgba(99,91,255,0.42)]">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/30 bg-white/15 text-white backdrop-blur-sm">
              <BookOpen className="h-5 w-5" />
            </div>

            <div className="mt-10">
              <h3 className="text-xl font-semibold text-white">
                Explore more insights
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-white/85 leading-relaxed">
                Deep dives on AI automation architecture, predictive analytics, and enterprise governance.
              </p>

              <Link
                href="/blog"
                className="mt-6 flex w-full items-center justify-center rounded-xl bg-white py-3 text-sm font-semibold text-[#15172d] shadow-md transition hover:bg-slate-50"
              >
                Read All Blogs
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
