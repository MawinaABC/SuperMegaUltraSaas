import { describe, it, expect } from "vitest";
import {
  base32Encode,
  base32Decode,
  generateBase32Secret,
  generateTotpCode,
  verifyTotpCode,
  buildOtpAuthUri,
} from "../src/lib/totp";

describe("RFC-6238 TOTP & Base32 Zero-Trust Engine", () => {
  it("round-trips RFC-4648 Base32 encode and decode accurately", () => {
    const raw = Buffer.from("12345678901234567890", "ascii");
    const encoded = base32Encode(raw);
    expect(encoded).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    expect(base32Decode(encoded).toString("ascii")).toBe("12345678901234567890");
  });

  it("matches official RFC-6238 SHA-1 test vectors", () => {
    const rfcSecret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
    // Official RFC-6238 Appendix B SHA-1 test vectors:
    // T=59s -> 8 digits: 94287082, 6 digits: 287082
    expect(generateTotpCode(rfcSecret, 59_000, 30, 8)).toBe("94287082");
    expect(generateTotpCode(rfcSecret, 59_000, 30, 6)).toBe("287082");

    // T=1111111109s -> 8 digits: 07081804, 6 digits: 081804
    expect(generateTotpCode(rfcSecret, 1_111_111_109_000, 30, 8)).toBe("07081804");
    expect(generateTotpCode(rfcSecret, 1_111_111_109_000, 30, 6)).toBe("081804");
  });

  it("verifies tokens within +/-1 time window and rejects invalid or expired codes", () => {
    const secret = generateBase32Secret(20);
    const nowMs = 1_760_000_000_000;
    const currentCode = generateTotpCode(secret, nowMs);
    const prevStepCode = generateTotpCode(secret, nowMs - 30_000);
    const expiredCode = generateTotpCode(secret, nowMs - 120_000);

    expect(verifyTotpCode(secret, currentCode, nowMs, 1)).toBe(true);
    expect(verifyTotpCode(secret, prevStepCode, nowMs, 1)).toBe(true);
    expect(verifyTotpCode(secret, expiredCode, nowMs, 1)).toBe(false);
    expect(verifyTotpCode(secret, "abcdef", nowMs, 1)).toBe(false);
  });

  it("builds standard otpauth URI for authenticator apps", () => {
    const uri = buildOtpAuthUri("Zifon AI", "demo@zifon.ai", "JBSWY3DPEHPK3PXP");
    expect(uri).toContain("otpauth://totp/");
    expect(uri).toContain("secret=JBSWY3DPEHPK3PXP");
    expect(uri).toContain("issuer=Zifon%20AI");
    expect(uri).toContain("digits=6");
  });
});
