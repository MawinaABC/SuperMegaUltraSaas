import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { rankChunks } from "@/lib/rag-engine";

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const query = String(body?.query ?? "").trim();
  const topK = Math.min(10, Math.max(1, Number(body?.topK ?? 4)));
  if (!query) return NextResponse.json({ hits: [], latencyMs: 0 });

  const t0 = Date.now();
  const chunks = await prisma.knowledgeChunk.findMany({
    where: { workspaceId: ctx.workspace.id },
    include: { doc: { select: { title: true, category: true } } },
  });

  const indexable = chunks.map((c) => ({
    id: c.id,
    docId: c.docId,
    docTitle: c.doc.title,
    category: c.doc.category,
    content: c.content,
    tokens: JSON.parse(c.tokensJson || "{}") as Record<string, number>,
  }));

  const hits = rankChunks(query, indexable, topK);
  const latencyMs = Math.max(6, Date.now() - t0);

  return NextResponse.json({ query, hits, totalChunksSearched: chunks.length, latencyMs });
}
