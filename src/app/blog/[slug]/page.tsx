import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Calendar } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { CtaBanner } from "@/components/marketing/CtaBanner";

export const dynamic = "force-dynamic";

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post) {
    notFound();
  }

  const paragraphs = post.content.split("\n\n");

  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <Navbar />
      <article className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#a5a3ff] hover:text-white mb-8"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to all articles
        </Link>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#8d90ad] mb-4">
          <span className="rounded-full bg-[#635bff]/20 border border-[#8b8df8]/30 px-3 py-1 font-semibold text-[#c5c4ff]">
            {post.category}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {new Intl.DateTimeFormat("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            }).format(new Date(post.publishedAt))}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> {post.readMinutes} min read
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-white leading-tight">
          {post.title}
        </h1>
        <p className="mt-4 text-base sm:text-lg text-[#9da0be] leading-relaxed">
          {post.excerpt}
        </p>

        <div className="mt-6 pb-8 border-b border-white/10 text-sm">
          <span className="font-semibold text-white">{post.authorName}</span>{" "}
          <span className="text-[#8a8dab]">— {post.authorRole}</span>
        </div>

        <div className="mt-8 space-y-5 text-[15px] leading-relaxed text-[#cfd2ea]">
          {paragraphs.map((block, idx) => {
            if (block.startsWith("## ")) {
              return (
                <h2 key={idx} className="text-2xl font-semibold text-white pt-4">
                  {block.replace("## ", "")}
                </h2>
              );
            }
            if (block.startsWith("### ")) {
              return (
                <h3 key={idx} className="text-lg font-semibold text-[#d2d1ff] pt-2">
                  {block.replace("### ", "")}
                </h3>
              );
            }
            if (block.startsWith("> ")) {
              return (
                <blockquote
                  key={idx}
                  className="rounded-2xl border-l-4 border-[#7c74ff] bg-[#0e1024] px-5 py-4 italic text-[#e5e7fa]"
                >
                  {block.replace("> ", "")}
                </blockquote>
              );
            }
            return (
              <p key={idx} className="whitespace-pre-line">
                {block}
              </p>
            );
          })}
        </div>
      </article>
      <CtaBanner />
      <Footer />
    </div>
  );
}
