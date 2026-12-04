const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "of",
  "with", "by", "from", "is", "are", "was", "were", "be", "been", "being",
  "this", "that", "these", "those", "it", "its", "as", "we", "our", "your",
  "you", "they", "their", "will", "can", "all", "not", "into", "about", "what",
  "how", "when", "where", "which", "who", "has", "have", "had",
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

export function chunkDocument(
  text: string,
  maxChars = 420,
  overlap = 70
): string[] {
  const cleaned = text.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxChars) return [cleaned];

  const chunks: string[] = [];
  let start = 0;
  while (start < cleaned.length) {
    let end = Math.min(cleaned.length, start + maxChars);
    if (end < cleaned.length) {
      const lastPeriod = cleaned.lastIndexOf(".", end);
      const lastNewline = cleaned.lastIndexOf("\n", end);
      const breakAt = Math.max(lastPeriod, lastNewline);
      if (breakAt > start + Math.floor(maxChars * 0.45)) {
        end = breakAt + 1;
      }
    }
    const piece = cleaned.slice(start, end).trim();
    if (piece) chunks.push(piece);
    if (end >= cleaned.length) break;
    let nextStart = Math.max(start + 1, end - overlap);
    // Snap overlap start forward to nearest word boundary so chunks never begin mid-word
    const nextSpace = cleaned.indexOf(" ", nextStart);
    if (nextSpace !== -1 && nextSpace < end) {
      nextStart = nextSpace + 1;
    }
    start = nextStart;
  }
  return chunks;
}

export function computeTermFrequency(text: string): Record<string, number> {
  const tokens = tokenize(text);
  const tf: Record<string, number> = {};
  if (tokens.length === 0) return tf;
  for (const t of tokens) {
    tf[t] = (tf[t] ?? 0) + 1;
  }
  for (const k of Object.keys(tf)) {
    tf[k] = Math.round((tf[k] / tokens.length) * 10000) / 10000;
  }
  return tf;
}

export function cosineSimilarity(
  vecA: Record<string, number>,
  vecB: Record<string, number>
): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const [k, v] of Object.entries(vecA)) {
    magA += v * v;
    if (vecB[k] !== undefined) {
      dot += v * vecB[k];
    }
  }
  for (const v of Object.values(vecB)) {
    magB += v * v;
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export interface IndexableChunk {
  id: string;
  docId: string;
  docTitle: string;
  category: string;
  content: string;
  tokens: Record<string, number>;
}

export interface RankedChunkHit {
  id: string;
  docId: string;
  docTitle: string;
  category: string;
  content: string;
  score: number;
  matchedKeywords: string[];
}

export function rankChunks(
  query: string,
  chunks: IndexableChunk[],
  topK = 4
): RankedChunkHit[] {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0 || chunks.length === 0) return [];

  // Compute IDF across workspace chunks for sharper semantic weighting
  const docCount = chunks.length;
  const df: Record<string, number> = {};
  for (const c of chunks) {
    for (const term of Object.keys(c.tokens)) {
      df[term] = (df[term] ?? 0) + 1;
    }
  }

  const queryTf = computeTermFrequency(query);
  const queryVec: Record<string, number> = {};
  for (const [term, tf] of Object.entries(queryTf)) {
    const idf = Math.log((docCount + 1) / ((df[term] ?? 0) + 1)) + 1;
    queryVec[term] = tf * idf;
  }

  const hits: RankedChunkHit[] = [];
  for (const c of chunks) {
    const chunkVec: Record<string, number> = {};
    for (const [term, tf] of Object.entries(c.tokens)) {
      const idf = Math.log((docCount + 1) / ((df[term] ?? 0) + 1)) + 1;
      chunkVec[term] = tf * idf;
    }

    const baseSim = cosineSimilarity(queryVec, chunkVec);
    // Boost slightly if title contains query terms
    const titleTokens = new Set(tokenize(c.docTitle));
    const matchedKeywords = Array.from(
      new Set(queryTokens.filter((t) => c.tokens[t] !== undefined || titleTokens.has(t)))
    );
    const titleOverlap = queryTokens.filter((t) => titleTokens.has(t)).length / queryTokens.length;
    const recall = matchedKeywords.length / Math.max(1, new Set(queryTokens).size);
    const score = Math.min(
      0.99,
      Math.round((baseSim * 0.65 + recall * 0.25 + titleOverlap * 0.2) * 1000) / 1000
    );

    if (score > 0.04) {
      hits.push({
        id: c.id,
        docId: c.docId,
        docTitle: c.docTitle,
        category: c.category,
        content: c.content,
        score,
        matchedKeywords,
      });
    }
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, topK);
}
