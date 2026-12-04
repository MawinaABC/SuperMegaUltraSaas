import { redirect } from "next/navigation";
import Link from "next/link";
import { requireWorkspaceContext } from "@/lib/auth";
import { ZifonLogo } from "@/components/brand/ZifonLogo";

export default async function AppIndexPlaceholderPage() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-[#111327] p-8">
      <div className="max-w-5xl mx-auto rounded-2xl bg-white border border-slate-200 p-8 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <ZifonLogo variant="light" showDot />
          <Link href="/" className="text-sm font-medium text-[#5848e8] hover:underline">
            Back to Marketing Site
          </Link>
        </div>
        <h1 className="text-2xl font-bold mb-2">
          Welcome, {ctx.user.name} — {ctx.workspace.name}
        </h1>
        <p className="text-slate-600">
          Plan: <strong>{ctx.workspace.plan}</strong> · Role: <strong>{ctx.role}</strong>. Full SaaS workspace launches in Wave 3.
        </p>
      </div>
    </div>
  );
}
