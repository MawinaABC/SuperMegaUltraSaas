import React from "react";
import Link from "next/link";
import { FileText, Clock, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { EyebrowPill } from "@/components/marketing/EyebrowPill";

export const dynamic = "force-dynamic";

export default async function BlogIndexPage() {
  const posts = await prisma.blogPost.findMany({
    orderBy: { publishedAt: "desc" },
  });

  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-20 pb-24">
        <div className="text-center max-w-2xl mx-auto">
          <EyebrowPill icon={<FileText className="h-3.5 w-3.5" />} label="Zifon Insights" />
          <h1 className="mt-6 bg-gradient-to-b from-white via-white to-[#bfc2df] bg-clip-text text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-transparent">
            Engineering & AI Operations Blog
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#9093b2]">
            Playbooks, architectures, and benchmarks from the Zifon AI engineering team.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-6">
          {posts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group zifon-card zifon-card-hover rounded-2xl p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#8a8dab] mb-4">
                  <span className="rounded-full bg-[#635bff]/15 border border-[#8b8df8]/30 px-3 py-0.5 font-medium text-[#b8b6ff]">
                    {post.category}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {post.readMinutes} min read
                  </span>
                </div>
                <h2 className="text-xl font-semibold text-white group-hover:text-[#b8b6ff] transition">
                  {post.title}
                </h2>
                <p className="mt-3 text-sm text-[#9497b5] leading-relaxed">
                  {post.excerpt}
                </p>
              </div>

              <div className="mt-6 pt-5 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#8b8eae]">
                <div>
                  <span className="font-semibold text-white">{post.authorName}</span> · {post.authorRole}
                </div>
                <span className="inline-flex items-center gap-1 font-semibold text-[#a5a3ff]">
                  Read <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
