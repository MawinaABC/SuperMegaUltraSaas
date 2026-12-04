import crypto from "crypto";

export interface SignedWebhookResult {
  timestampSec: number;
  signature: string;
  header: string;
}

/**
 * Signs an outbound webhook JSON payload using HMAC-SHA256 in Stripe-compatible format:
 *   X-Zifon-Signature: t=<unix_sec>,v1=<hex_hmac_sha256>
 */
export function signWebhookPayload(
  payload: string,
  secret: string,
  timestampSec = Math.floor(Date.now() / 1000)
): SignedWebhookResult {
  const signedContent = `${timestampSec}.${payload}`;
  const signature = crypto
    .createHmac("sha256", secret)
    .update(signedContent, "utf8")
    .digest("hex");

  return {
    timestampSec,
    signature,
    header: `t=${timestampSec},v1=${signature}`,
  };
}

/**
 * Verifies an X-Zifon-Signature header with constant-time comparison and replay-window tolerance.
 */
export function verifyWebhookSignature(
  payload: string,
  header: string,
  secret: string,
  toleranceSec = 300,
  nowSec = Math.floor(Date.now() / 1000)
): { valid: boolean; reason?: string; timestampSec?: number } {
  const parts = header.split(",").map((p) => p.trim());
  let timestampStr = "";
  let sigHex = "";

  for (const part of parts) {
    if (part.startsWith("t=")) timestampStr = part.slice(2);
    if (part.startsWith("v1=")) sigHex = part.slice(3);
  }

  const timestampSec = Number(timestampStr);
  if (!timestampStr || !Number.isFinite(timestampSec) || !sigHex) {
    return { valid: false, reason: "Malformed signature header" };
  }

  if (Math.abs(nowSec - timestampSec) > toleranceSec) {
    return {
      valid: false,
      reason: `Timestamp outside +/-${toleranceSec}s replay tolerance window`,
      timestampSec,
    };
  }

  const expected = signWebhookPayload(payload, secret, timestampSec).signature;
  const sigBuf = Buffer.from(sigHex, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");

  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false, reason: "HMAC-SHA256 signature mismatch", timestampSec };
  }

  return { valid: true, timestampSec };
}

/**
 * Exponential backoff delay for outbound webhook retry scheduling (ms).
 */
export function computeExponentialBackoffMs(
  attemptCount: number,
  baseMs = 5_000,
  maxMs = 3_600_000
): number {
  const safeAttempt = Math.max(1, Math.round(attemptCount));
  const delay = baseMs * 2 ** (safeAttempt - 1);
  return Math.min(maxMs, delay);
}
