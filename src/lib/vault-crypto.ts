import crypto from "crypto";

function deriveAesKey(masterKey?: string): Buffer {
  const raw =
    masterKey ||
    process.env.ZIFON_VAULT_MASTER_KEY ||
    process.env.JWT_SECRET ||
    "zifon-enterprise-vault-master-key-2026";
  return crypto.createHash("sha256").update(raw, "utf8").digest();
}

export interface EncryptedSecretBundle {
  ciphertextB64: string;
  ivB64: string;
  authTagB64: string;
  maskedPreview: string;
}

export function maskSecretValue(plaintext: string): string {
  const trimmed = plaintext.trim();
  if (trimmed.length < 10) {
    return "••••••••";
  }
  return `${trimmed.slice(0, 4)}••••••••${trimmed.slice(-4)}`;
}

export function normalizeSecretKeyName(raw: string): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned || "UNNAMED_SECRET";
}

/**
 * Encrypts a secret value using AES-256-GCM authenticated encryption with a unique 96-bit IV.
 */
export function encryptSecretValue(
  plaintext: string,
  masterKey?: string
): EncryptedSecretBundle {
  const key = deriveAesKey(masterKey);
  const iv = crypto.randomBytes(12); // 96-bit NIST recommended GCM nonce
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertextB64: encrypted.toString("base64"),
    ivB64: iv.toString("base64"),
    authTagB64: authTag.toString("base64"),
    maskedPreview: maskSecretValue(plaintext),
  };
}

/**
 * Decrypts and authenticates an AES-256-GCM secret payload. Throws if ciphertext or authTag was tampered.
 */
export function decryptSecretValue(
  payload: { ciphertextB64: string; ivB64: string; authTagB64: string },
  masterKey?: string
): string {
  const key = deriveAesKey(masterKey);
  const iv = Buffer.from(payload.ivB64, "base64");
  const authTag = Buffer.from(payload.authTagB64, "base64");
  const ciphertext = Buffer.from(payload.ciphertextB64, "base64");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}

export function generateRotatedSecretValue(prefix = "zfn_rot"): string {
  return `${prefix}_${crypto.randomBytes(18).toString("hex")}`;
}
