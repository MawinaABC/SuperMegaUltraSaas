"use client";

import React, { useEffect, useState } from "react";
import {
  BookOpen,
  Search,
  Plus,
  Trash2,
  Sparkles,
  FileText,
  CheckCircle2,
  X,
  Database,
} from "lucide-react";

interface ChunkItem {
  id: string;
  chunkIndex: number;
  content: string;
}

interface DocItem {
  id: string;
  title: string;
  category: string;
  content: string;
  chunkCount: number;
  tokenCount: number;
  status: string;
  createdAt: string;
  chunks: ChunkItem[];
}

interface SearchHit {
  id: string;
  docId: string;
  docTitle: string;
  category: string;
  content: string;
  score: number;
  matchedKeywords: string[];
}

const SAMPLE_QUERIES = [
  "SOC 2 data retention and audit logs",
  "P95 latency runbook and circuit breaker",
  "Enterprise SLA and volume discounts",
  "How do incoming webhooks trigger DAG workflows?",
];

export function KnowledgeClient() {
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [totals, setTotals] = useState({ docCount: 0, chunkCount: 0, tokenCount: 0 });
  const [query, setQuery] = useState("SOC 2 data retention");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searchMeta, setSearchMeta] = useState<{ latencyMs: number; totalChunksSearched: number } | null>(null);
  const [searching, setSearching] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Policy");
  const [content, setContent] = useState("");
  const [indexing, setIndexing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  async function loadDocs() {
    const res = await fetch("/api/knowledge");
    if (res.ok) {
      const json = await res.json();
      setDocs(json.docs);
      setTotals(json.totals);
    }
  }

  async function runSearch(qText?: string) {
    const q = (qText ?? query).trim();
    if (!q) return;
    setQuery(q);
    setSearching(true);
    try {
      const res = await fetch("/api/knowledge/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, topK: 4 }),
      });
      if (res.ok) {
        const json = await res.json();
        setHits(json.hits);
        setSearchMeta({
          latencyMs: json.latencyMs,
          totalChunksSearched: json.totalChunksSearched,
        });
      }
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    loadDocs();
    runSearch("SOC 2 data retention");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function indexDocument(e: React.FormEvent) {
    e.preventDefault();
    setIndexing(true);
    try {
      const res = await fetch("/api/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, category, content }),
      });
      if (res.ok) {
        const json = await res.json();
        setTitle("");
        setContent("");
        setModalOpen(false);
        notify(`Indexed "${json.doc.title}" into ${json.doc.chunkCount} semantic chunks!`);
        await loadDocs();
      }
    } finally {
      setIndexing(false);
    }
  }

  async function deleteDoc(id: string) {
    const res = await fetch(`/api/knowledge/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Document removed from vector index");
      await loadDocs();
    }
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#5b4ce6] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Knowledge Base & RAG Semantic Studio</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8f92b2] mt-0.5">
            Chunk, embed, and query company SOPs, security policies, and runbooks powering Zifon AI Copilot & Workflows.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6b62f8] to-[#5648e6] px-4 py-2.5 text-xs font-semibold text-white shadow-md cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Index New Document
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Indexed Documents", value: String(totals.docCount) },
          { label: "Vector Chunks", value: String(totals.chunkCount) },
          { label: "Indexed Tokens", value: totals.tokenCount.toLocaleString() },
          { label: "Retrieval Engine", value: "TF-IDF Cosine v2" },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-4"
          >
            <div className="text-[11px] text-slate-400">{k.label}</div>
            <div className="mt-1 text-xl font-bold">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Interactive Live Semantic Search Playground */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#635bff]" /> Live Semantic Search Playground
          </h2>
          {searchMeta && (
            <span className="text-[11px] text-slate-400">
              Searched {searchMeta.totalChunksSearched} chunks in {searchMeta.latencyMs}ms
            </span>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask a semantic query across your indexed knowledge base..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#070812] pl-10 pr-4 py-2.5 text-xs sm:text-sm outline-none focus:border-[#635bff]"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="rounded-xl bg-[#5e54f0] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            {searching ? "Searching..." : "Search"}
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_QUERIES.map((sq) => (
            <button
              key={sq}
              type="button"
              onClick={() => runSearch(sq)}
              className="rounded-full border border-slate-200 dark:border-white/10 px-2.5 py-1 text-[10px] font-medium text-slate-500 dark:text-[#9c9fbe] hover:border-[#635bff] cursor-pointer"
            >
              {sq}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          {hits.length === 0 ? (
            <div className="col-span-full py-6 text-center text-xs text-slate-400">
              No matching passages found. Try a broader query or index more documents.
            </div>
          ) : (
            hits.map((h) => (
              <div
                key={h.id}
                className="rounded-xl border border-indigo-500/25 bg-slate-50/70 dark:bg-[#101225] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#5b4ce6] dark:text-[#c4c3ff]">
                      {h.docTitle}
                    </div>
                    <div className="text-[10px] text-slate-400">{h.category}</div>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                    {Math.round(h.score * 100)}% match
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-[#cfd2ea] leading-relaxed">
                  {h.content}
                </p>
                {h.matchedKeywords.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {h.matchedKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="rounded bg-[#635bff]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#5b4ce6] dark:text-[#b8b6ff]"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Indexed Document Library */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold flex items-center gap-2">
          <Database className="h-4 w-4 text-[#635bff]" /> Indexed Knowledge Library
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0c0d1b] p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-[#635bff]/20 text-[#5b4ce6] dark:text-[#b8b6ff]">
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold">{doc.title}</h3>
                    <div className="text-[11px] text-slate-400">
                      {doc.category} · {doc.chunkCount} chunks · {doc.tokenCount} tokens
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteDoc(doc.id)}
                  className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <details className="rounded-xl border border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02] p-3">
                <summary className="text-xs font-semibold cursor-pointer flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-[#635bff]" /> Inspect {doc.chunks.length} Vector Chunks
                </summary>
                <div className="mt-2.5 space-y-2 max-h-48 overflow-y-auto">
                  {doc.chunks.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg border border-slate-200/70 dark:border-white/10 bg-white dark:bg-[#080914] p-2.5 text-[11px] text-slate-600 dark:text-[#bfc2df]"
                    >
                      <span className="font-mono text-[10px] font-bold text-[#635bff] mr-1.5">
                        #{c.chunkIndex + 1}
                      </span>
                      {c.content}
                    </div>
                  ))}
                </div>
              </details>
            </div>
          ))}
        </div>
      </div>

      {/* Index Document Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={indexDocument}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0d0f20] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Index New Knowledge Document</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document Title (e.g. Q4 Enterprise Onboarding Playbook)"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-xs outline-none focus:border-[#635bff]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#121428] px-3.5 py-2.5 text-xs font-semibold outline-none"
            >
              <option value="Policy">Security & Policy</option>
              <option value="Sales & Pricing">Sales & Pricing</option>
              <option value="DevOps Runbook">DevOps Runbook</option>
              <option value="Architecture">Product & Architecture</option>
            </select>
            <textarea
              required
              rows={7}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste markdown, policy text, or SOP documentation (auto-chunked & vector-indexed immediately)..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#070812] p-3 text-xs leading-relaxed outline-none focus:border-[#635bff]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={indexing}
                className="rounded-xl bg-[#5e54f0] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {indexing ? "Chunking & Indexing..." : "Index Document"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
