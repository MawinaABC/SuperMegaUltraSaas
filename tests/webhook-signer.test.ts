import { describe, it, expect } from "vitest";
import {
  signWebhookPayload,
  verifyWebhookSignature,
  computeExponentialBackoffMs,
} from "../src/lib/webhook-signer";

describe("Outbound HMAC-SHA256 Webhook Signer & Backoff Engine", () => {
  const secret = "whsec_zifon_test_secret_12345";
  const payload = JSON.stringify({ event: "workflow.completed", runId: "run_99" });

  it("signs payloads in Stripe-compatible t=<ts>,v1=<64-hex> format", () => {
    const signed = signWebhookPayload(payload, secret, 1_760_000_000);
    expect(signed.timestampSec).toBe(1_760_000_000);
    expect(signed.signature).toMatch(/^[a-f0-9]{64}$/);
    expect(signed.header).toBe(`t=1760000000,v1=${signed.signature}`);
  });

  it("verifies authentic HMAC-SHA256 signatures within tolerance window", () => {
    const ts = 1_760_000_000;
    const signed = signWebhookPayload(payload, secret, ts);
    const check = verifyWebhookSignature(payload, signed.header, secret, 300, ts + 45);
    expect(check.valid).toBe(true);
    expect(check.timestampSec).toBe(ts);
  });

  it("rejects tampered payloads immediately", () => {
    const ts = 1_760_000_000;
    const signed = signWebhookPayload(payload, secret, ts);
    const tampered = JSON.stringify({ event: "workflow.completed", runId: "run_HACKED" });
    const check = verifyWebhookSignature(tampered, signed.header, secret, 300, ts + 5);
    expect(check.valid).toBe(false);
    expect(check.reason).toContain("mismatch");
  });

  it("rejects stale signatures outside replay tolerance window", () => {
    const ts = 1_760_000_000;
    const signed = signWebhookPayload(payload, secret, ts);
    const check = verifyWebhookSignature(payload, signed.header, secret, 300, ts + 600);
    expect(check.valid).toBe(false);
    expect(check.reason).toContain("tolerance");
  });

  it("computes exponential retry backoff and respects max ceiling", () => {
    expect(computeExponentialBackoffMs(1, 5000, 60_000)).toBe(5000);
    expect(computeExponentialBackoffMs(2, 5000, 60_000)).toBe(10_000);
    expect(computeExponentialBackoffMs(3, 5000, 60_000)).toBe(20_000);
    expect(computeExponentialBackoffMs(10, 5000, 60_000)).toBe(60_000);
  });
});
