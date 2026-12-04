import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#05060f] text-white antialiased selection:bg-[#6d66f5]/40 selection:text-white">
        {children}
      </body>
    </html>
  );
}
