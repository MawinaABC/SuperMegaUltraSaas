import crypto from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "./prisma";
import { checkWorkspaceRateLimit } from "./rate-limiter";

export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

export function generateRawApiKey(): { rawKey: string; prefix: string; keyHash: string } {
  const randomPart = crypto.randomBytes(20).toString("hex");
  const rawKey = `zfn_live_${randomPart}`;
  const prefix = `${rawKey.slice(0, 14)}...`;
  const keyHash = hashApiKey(rawKey);
  return { rawKey, prefix, keyHash };
}

export async function authenticateApiKey(req: NextRequest, requiredScope: string) {
  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(zfn_live_[a-zA-Z0-9_]+)$/i);
  if (!match) {
    return { ok: false as const, status: 401, error: "Missing or malformed Authorization: Bearer zfn_live_* header" };
  }

  const rawKey = match[1];
  const keyHash = hashApiKey(rawKey);

  const keyRecord = await prisma.apiKey.findUnique({
    where: { keyHash },
    include: { workspace: true },
  });

  if (!keyRecord || keyRecord.revokedAt) {
    return { ok: false as const, status: 401, error: "Invalid or revoked API key" };
  }

  let scopes: string[] = [];
  try {
    scopes = JSON.parse(keyRecord.scopesJson) as string[];
  } catch {
    scopes = [];
  }

  if (!scopes.includes(requiredScope) && !scopes.includes("*")) {
    return {
      ok: false as const,
      status: 403,
      error: `API key missing required scope: ${requiredScope}`,
    };
  }

  // Enforce workspace Token-Bucket Rate Limit Policy
  const rlPolicy = await prisma.rateLimitPolicy.findFirst({
    where: { workspaceId: keyRecord.workspaceId, enabled: true },
    orderBy: { requestsPerMinute: "asc" },
  });
  const rl = checkWorkspaceRateLimit(
    `${keyRecord.workspaceId}:${keyRecord.id}`,
    rlPolicy?.requestsPerMinute ?? 120,
    rlPolicy?.burstCapacity ?? 30
  );
  if (!rl.allowed) {
    if (rlPolicy) {
      await prisma.rateLimitPolicy
        .update({
          where: { id: rlPolicy.id },
          data: { blockedCount: { increment: 1 } },
        })
        .catch(() => {});
    }
    return {
      ok: false as const,
      status: 429,
      error: `Rate limit exceeded. Retry after ${rl.retryAfterSec}s.`,
    };
  }

  await prisma.apiKey.update({
    where: { id: keyRecord.id },
    data: { lastUsedAt: new Date() },
  });

  return {
    ok: true as const,
    apiKey: keyRecord,
    workspace: keyRecord.workspace,
    scopes,
  };
}
