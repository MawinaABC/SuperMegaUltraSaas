import { describe, it, expect } from "vitest";
import { generateRawApiKey, hashApiKey } from "@/lib/api-key-auth";
import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
} from "@/lib/auth";

describe("Security, API Keys & Session Auth", () => {
  it("generates prefixed zfn_live_ API keys and deterministic SHA-256 hashes", () => {
    const { rawKey, prefix, keyHash } = generateRawApiKey();
    expect(rawKey.startsWith("zfn_live_")).toBe(true);
    expect(prefix).toBe(`${rawKey.slice(0, 14)}...`);
    expect(keyHash).toHaveLength(64);
    expect(hashApiKey(rawKey)).toBe(keyHash);
  });

  it("hashes and verifies passwords with bcrypt cleanly", async () => {
    const hash = await hashPassword("SuperSecure2026!");
    expect(hash).not.toBe("SuperSecure2026!");
    expect(await verifyPassword("SuperSecure2026!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs, verifies, and rejects tampered JWT session tokens", async () => {
    const token = await createSessionToken({
      userId: "usr_123",
      email: "demo@zifon.ai",
      name: "Alex Rivera",
      workspaceId: "ws_456",
    });
    const decoded = await verifySessionToken(token);
    expect(decoded).toEqual({
      userId: "usr_123",
      email: "demo@zifon.ai",
      name: "Alex Rivera",
      workspaceId: "ws_456",
    });

    const tampered = await verifySessionToken(token + "corrupted");
    expect(tampered).toBeNull();
  });
});
