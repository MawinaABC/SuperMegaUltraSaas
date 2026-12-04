import React from "react";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/marketing/Navbar";
import { HeroSection } from "@/components/marketing/HeroSection";
import { LogoStrip } from "@/components/marketing/LogoStrip";
import { BentoFeatures } from "@/components/marketing/BentoFeatures";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { TestimonialsSection } from "@/components/marketing/TestimonialsSection";
import { OrbitalLoveSection } from "@/components/marketing/OrbitalLoveSection";
import { PricingSection } from "@/components/marketing/PricingSection";
import { FaqSection } from "@/components/marketing/FaqSection";
import { BlogSection } from "@/components/marketing/BlogSection";
import { CtaBanner } from "@/components/marketing/CtaBanner";
import { Footer } from "@/components/marketing/Footer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const featuredPosts = await prisma.blogPost.findMany({
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
    take: 2,
    select: {
      slug: true,
      title: true,
      category: true,
      publishedAt: true,
    },
  });

  return (
    <div className="min-h-screen bg-[#05060f] text-white">
      <Navbar />
      <main>
        <HeroSection />
        <LogoStrip />
        <BentoFeatures />
        <HowItWorks />
        <TestimonialsSection />
        <OrbitalLoveSection />
        <PricingSection />
        <FaqSection />
        <BlogSection posts={featuredPosts} />
        <CtaBanner />
      </main>
      <Footer />
    </div>
  );
}
