"use client";

import React, { useEffect, useState } from "react";
import { UserPlus, Trash2, Shield, CheckCircle2 } from "lucide-react";

interface MemberItem {
  id: string;
  role: string;
  status: string;
  invitedEmail: string | null;
  joinedAt: string;
  user: { id: string; name: string; email: string } | null;
}

export function TeamClient() {
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"ADMIN" | "MEMBER" | "VIEWER">("MEMBER");
  const [inviting, setInviting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/team");
    if (res.ok) setMembers((await res.json()).members);
  }

  useEffect(() => {
    load();
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setInviting(true);
    try {
      const res = await fetch("/api/team/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      if (res.ok) {
        setEmail("");
        notify(`Invitation sent to ${email}`);
        await load();
      }
    } finally {
      setInviting(false);
    }
  }

  async function updateRole(id: string, nextRole: string) {
    const res = await fetch(`/api/team/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    if (res.ok) {
      notify(`Role updated to ${nextRole}`);
      await load();
    }
  }

  async function removeMember(id: string) {
    const res = await fetch(`/api/team/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Member removed");
      await load();
    }
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#5b4ce6] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Team & Role-Based Access Control</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
          Manage workspace seats, invite collaborators, and enforce least-privilege RBAC roles.
        </p>
      </div>

      <form
        onSubmit={invite}
        className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="colleague@company.com"
          className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2 text-xs sm:text-sm outline-none focus:border-[#635bff]"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as "ADMIN" | "MEMBER" | "VIEWER")}
          className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#121428] px-3 py-2 text-xs font-semibold outline-none"
        >
          <option value="ADMIN">ADMIN</option>
          <option value="MEMBER">MEMBER</option>
          <option value="VIEWER">VIEWER</option>
        </select>
        <button
          type="submit"
          disabled={inviting}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5e54f0] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          <UserPlus className="h-4 w-4" /> {inviting ? "Inviting..." : "Invite Member"}
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-400">
            <tr>
              <th className="py-3.5 px-4">Member</th>
              <th className="py-3.5 px-3">Status</th>
              <th className="py-3.5 px-3">Role</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="py-3.5 px-4">
                  <div className="font-bold">{m.user?.name || "Pending Invite"}</div>
                  <div className="text-slate-400">{m.user?.email || m.invitedEmail}</div>
                </td>
                <td className="py-3.5 px-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      m.status === "ACTIVE"
                        ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                        : "bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300"
                    }`}
                  >
                    {m.status}
                  </span>
                </td>
                <td className="py-3.5 px-3">
                  <select
                    value={m.role}
                    onChange={(e) => updateRole(m.id, e.target.value)}
                    className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#121428] px-2.5 py-1 text-xs font-semibold outline-none"
                  >
                    <option value="OWNER">OWNER</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="MEMBER">MEMBER</option>
                    <option value="VIEWER">VIEWER</option>
                  </select>
                </td>
                <td className="py-3.5 px-4 text-right">
                  {m.role !== "OWNER" && (
                    <button
                      type="button"
                      onClick={() => removeMember(m.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        {[
          { role: "OWNER", desc: "Full billing, workspace deletion, security & RBAC control." },
          { role: "ADMIN", desc: "Manage workflows, integrations, API keys, and team invites." },
          { role: "MEMBER", desc: "Build & run AI workflows, manage leads, and query Copilot." },
          { role: "VIEWER", desc: "Read-only access to dashboards, analytics, and reports." },
        ].map((r) => (
          <div key={r.role} className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4">
            <div className="flex items-center gap-1.5 font-bold text-[#5b4ce6] dark:text-[#b8b6ff]">
              <Shield className="h-3.5 w-3.5" /> {r.role}
            </div>
            <p className="mt-1.5 text-slate-500 dark:text-[#8f92b2]">{r.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
