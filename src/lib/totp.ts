import crypto from "crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/**
 * RFC-4648 Base32 encode (uppercase, without padding).
 */
export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";

  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

/**
 * RFC-4648 Base32 decode (case-insensitive, ignores spaces/hyphens/padding).
 */
export function base32Decode(str: string): Buffer {
  const cleaned = str.toUpperCase().replace(/[\s=-]+/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) {
      throw new Error(`Invalid Base32 character: ${cleaned[i]}`);
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

/**
 * Generates a cryptographically strong Base32 TOTP secret (default 20 bytes / 160 bits).
 */
export function generateBase32Secret(byteLength = 20): string {
  return base32Encode(crypto.randomBytes(byteLength));
}

/**
 * Generates an RFC-6238 SHA-1 TOTP code for a Base32 secret and Unix timestamp (ms).
 */
export function generateTotpCode(
  secret: string,
  timestampMs = Date.now(),
  stepSec = 30,
  digits = 6
): string {
  const key = base32Decode(secret);
  const counter = BigInt(Math.floor(timestampMs / 1000 / stepSec));

  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(counter, 0);

  const hmac = crypto.createHmac("sha1", key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;

  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const mod = 10 ** digits;
  return (binary % mod).toString().padStart(digits, "0");
}

/**
 * Verifies a TOTP token within +/- `window` time steps using timing-safe comparison.
 */
export function verifyTotpCode(
  secret: string,
  token: string,
  timestampMs = Date.now(),
  window = 1,
  stepSec = 30,
  digits = 6
): boolean {
  const normalized = token.replace(/\s+/g, "");
  if (!new RegExp(`^\\d{${digits}}$`).test(normalized)) {
    return false;
  }

  const candidateBuf = Buffer.from(normalized, "utf8");
  for (let delta = -window; delta <= window; delta++) {
    const checkTs = timestampMs + delta * stepSec * 1000;
    const expected = generateTotpCode(secret, checkTs, stepSec, digits);
    const expectedBuf = Buffer.from(expected, "utf8");
    if (
      candidateBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(candidateBuf, expectedBuf)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Builds an RFC-compliant otpauth:// URI for authenticator apps.
 */
export function buildOtpAuthUri(
  issuer: string,
  accountEmail: string,
  secret: string
): string {
  const encodedIssuer = encodeURIComponent(issuer);
  const encodedLabel = encodeURIComponent(`${issuer}:${accountEmail}`);
  return `otpauth://totp/${encodedLabel}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
}

/**
 * Returns remaining seconds in the current TOTP 30-second window.
 */
export function getTotpSecondsRemaining(timestampMs = Date.now(), stepSec = 30): number {
  const elapsed = Math.floor(timestampMs / 1000) % stepSec;
  return stepSec - elapsed;
}
