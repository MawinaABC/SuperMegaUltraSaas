import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Zifon — Enhance Productivity with Smart AI Solutions",
  description:
    "All-in-one AI Operations, Visual Workflow Automation, Predictive Analytics, and Natural Language Intelligence SaaS platform trusted by 200K+ startups and enterprises.",
  keywords: [
    "AI SaaS",
    "Workflow Automation",
    "Predictive Analytics",
    "Enterprise AI",
    "Zifon",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-[#05060f] text-white antialiased selection:bg-[#6d66f5]/40 selection:text-white">
        {children}
      </body>
    </html>
  );
}
