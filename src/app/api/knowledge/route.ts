import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/auth";
import { chunkDocument, computeTermFrequency, tokenize } from "@/lib/rag-engine";
import { recordAuditLog } from "@/lib/audit";

const createSchema = z.object({
  title: z.string().min(2).max(160),
  category: z.string().max(60).optional(),
  content: z.string().min(20, "Document content must be at least 20 characters").max(40000),
});

export async function GET() {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const docs = await prisma.knowledgeDoc.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
    include: {
      chunks: {
        orderBy: { chunkIndex: "asc" },
        select: { id: true, chunkIndex: true, content: true },
      },
    },
  });

  return NextResponse.json({
    docs,
    totals: {
      docCount: docs.length,
      chunkCount: docs.reduce((s, d) => s + d.chunkCount, 0),
      tokenCount: docs.reduce((s, d) => s + d.tokenCount, 0),
    },
  });
}

export async function POST(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid document" },
      { status: 400 }
    );
  }

  const pieces = chunkDocument(parsed.data.content, 420, 70);
  const tokenCount = tokenize(parsed.data.content).length;

  const doc = await prisma.knowledgeDoc.create({
    data: {
      workspaceId: ctx.workspace.id,
      title: parsed.data.title.trim(),
      category: parsed.data.category?.trim() || "Knowledge",
      content: parsed.data.content.trim(),
      chunkCount: pieces.length,
      tokenCount,
      status: "INDEXED",
      chunks: {
        create: pieces.map((piece, idx) => ({
          workspaceId: ctx.workspace.id,
          chunkIndex: idx,
          content: piece,
          tokensJson: JSON.stringify(computeTermFrequency(piece)),
        })),
      },
    },
    include: { chunks: true },
  });

  await recordAuditLog({
    workspaceId: ctx.workspace.id,
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "knowledge.doc_indexed",
    resourceType: "KnowledgeDoc",
    resourceId: doc.id,
    metadata: { title: doc.title, chunks: doc.chunkCount, tokens: doc.tokenCount },
  });

  return NextResponse.json({ doc }, { status: 201 });
}
