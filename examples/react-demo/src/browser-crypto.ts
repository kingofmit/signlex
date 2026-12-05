/**
 * Browser-native crypto implementations for the React demo.
 *
 * Uses the Web Crypto API (SubtleCrypto) instead of Node.js crypto.
 * In production, @signlex/crypto would be used server-side. This module
 * demonstrates that the same SignLex types work with browser-native crypto.
 */

import type {
  SignatureRecord,
  SignOptions,
  SignLexConfig,
  DocumentHash,
} from "@signlex/core";
import { createSignatureRecord } from "@signlex/core";

export interface BrowserKeyPair {
  publicKey: string; // hex
  privateKey: CryptoKeyPair;
  publicKeyHex: string;
}

function bufToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBuf(hex: string): ArrayBuffer {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes.buffer;
}

/** Hash document using Web Crypto SHA-256. */
export async function hashDocument(
  content: string | Uint8Array,
): Promise<DocumentHash> {
  const data =
    typeof content === "string" ? new TextEncoder().encode(content) : content;
  const hash = await crypto.subtle.digest("SHA-256", data);
  return { algorithm: "sha256", value: bufToHex(hash) };
}

/** Generate an Ed25519 keypair using Web Crypto. */
export async function generateKeyPair(): Promise<BrowserKeyPair> {
  const keyPair = await crypto.subtle.generateKey("Ed25519", true, [
    "sign",
    "verify",
  ]);
  const rawPub = await crypto.subtle.exportKey("raw", keyPair.publicKey);
  const publicKeyHex = bufToHex(rawPub);
  return { publicKey: publicKeyHex, privateKey: keyPair, publicKeyHex };
}

/** Stable stringify with sorted keys. */
function stableStringify(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number" || typeof value === "boolean")
    return String(value);
  if (Array.isArray(value)) {
    return "[" + value.map(stableStringify).join(",") + "]";
  }
  if (typeof value === "object") {
    const keys = Object.keys(value as Record<string, unknown>).sort();
    const pairs = keys.map(
      (k) =>
        JSON.stringify(k) +
        ":" +
        stableStringify((value as Record<string, unknown>)[k]),
    );
    return "{" + pairs.join(",") + "}";
  }
  return JSON.stringify(value);
}

function canonicalize(record: SignatureRecord): string {
  return stableStringify({
    id: record.id,
    version: record.version,
    documentHash: record.documentHash,
    documentLabel: record.documentLabel ?? null,
    signer: record.signer,
    timestamp: record.timestamp,
    verifications: record.verifications,
    previousId: record.previousId ?? null,
    previousHash: record.previousHash ?? null,
  });
}

/** Sign a record using Web Crypto Ed25519. */
export async function signRecord(
  options: SignOptions,
  keyPair: BrowserKeyPair,
  config?: SignLexConfig,
): Promise<SignatureRecord> {
  const docHash = await hashDocument(options.document);
  const record = createSignatureRecord(options, docHash, config);

  const payload = new TextEncoder().encode(canonicalize(record));
  const sig = await crypto.subtle.sign("Ed25519", keyPair.privateKey.privateKey, payload);

  record.signature = bufToHex(sig);
  record.publicKey = keyPair.publicKeyHex;

  return record;
}

/** Verify an Ed25519 signature using Web Crypto. */
export async function verifySignature(
  record: SignatureRecord,
  publicKey: CryptoKey,
): Promise<boolean> {
  if (!record.signature) return false;
  const payload = new TextEncoder().encode(canonicalize(record));
  const sig = hexToBuf(record.signature);
  return crypto.subtle.verify("Ed25519", publicKey, sig, payload);
}

/** Hash a record for chain linking. */
export async function hashRecord(record: SignatureRecord): Promise<string> {
  const data = canonicalize(record) + (record.signature ?? "");
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(data),
  );
  return bufToHex(buf);
}
