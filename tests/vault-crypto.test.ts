import { describe, it, expect } from "vitest";
import {
  encryptSecretValue,
  decryptSecretValue,
  maskSecretValue,
  normalizeSecretKeyName,
} from "../src/lib/vault-crypto";

describe("AES-256-GCM Secrets Vault Cryptography Engine", () => {
  const master = "test-vault-master-key-2026";

  it("encrypts and decrypts secret plaintext cleanly with AES-256-GCM", () => {
    const plain = "sk-proj-enterprise-super-secret-992817";
    const enc = encryptSecretValue(plain, master);
    expect(enc.ciphertextB64).not.toContain("enterprise");
    expect(Buffer.from(enc.ivB64, "base64").length).toBe(12);
    expect(Buffer.from(enc.authTagB64, "base64").length).toBe(16);

    const decrypted = decryptSecretValue(enc, master);
    expect(decrypted).toBe(plain);
  });

  it("generates unique random 96-bit IVs producing distinct ciphertexts for identical secrets", () => {
    const plain = "whsec_identical_secret_value_01";
    const a = encryptSecretValue(plain, master);
    const b = encryptSecretValue(plain, master);
    expect(a.ivB64).not.toBe(b.ivB64);
    expect(a.ciphertextB64).not.toBe(b.ciphertextB64);
    expect(decryptSecretValue(a, master)).toBe(plain);
    expect(decryptSecretValue(b, master)).toBe(plain);
  });

  it("throws authentication error if ciphertext or GCM authTag is tampered", () => {
    const enc = encryptSecretValue("xoxb-sensitive-slack-token-8821", master);
    const rawCipher = Buffer.from(enc.ciphertextB64, "base64");
    rawCipher[0] ^= 0xff;
    const tampered = { ...enc, ciphertextB64: rawCipher.toString("base64") };

    expect(() => decryptSecretValue(tampered, master)).toThrow();
  });

  it("masks long secrets preserving prefix/suffix and hides short secrets completely", () => {
    expect(maskSecretValue("sk-proj-1234567890abcd")).toBe("sk-p••••••••abcd");
    expect(maskSecretValue("short")).toBe("••••••••");
  });

  it("normalizes arbitrary secret names into UPPER_SNAKE_CASE", () => {
    expect(normalizeSecretKeyName("stripe live webhook secret!")).toBe(
      "STRIPE_LIVE_WEBHOOK_SECRET"
    );
    expect(normalizeSecretKeyName("  openai-key-2 ")).toBe("OPENAI_KEY_2");
  });
});
