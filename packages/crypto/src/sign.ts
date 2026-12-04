/**
 * Ed25519 signing and verification of SignatureRecords.
 */

import { sign, verify } from "node:crypto";
import type { SignatureRecord, SignOptions, SignLexConfig } from "@signlex/core";
import { createSignatureRecord } from "@signlex/core";
import { hashDocument } from "./hash";
import type { SignLexKeyPair } from "./keys";
import { publicKeyFromHex, privateKeyFromHex } from "./keys";

/**
 * Deterministic JSON serialization with sorted keys.
 * Ensures canonical form is identical regardless of property insertion order.
 */
function stableStringify(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    return "[" + value.map(stableStringify).join(",") + "]";
  }
  if (typeof value === "object") {
    const keys = Object.keys(value as Record<string, unknown>).sort();
    const pairs = keys.map(
      (k) => JSON.stringify(k) + ":" + stableStringify((value as Record<string, unknown>)[k]),
    );
    return "{" + pairs.join(",") + "}";
  }
  return JSON.stringify(value);
}

/**
 * Canonicalize a SignatureRecord for signing.
 * Produces a deterministic string with sorted keys at every level.
 */
export function canonicalize(record: SignatureRecord): string {
  const canonical = {
    id: record.id,
    version: record.version,
    documentHash: record.documentHash,
    documentLabel: record.documentLabel ?? null,
    signer: record.signer,
    timestamp: record.timestamp,
    verifications: record.verifications,
    previousId: record.previousId ?? null,
    previousHash: record.previousHash ?? null,
  };
  return stableStringify(canonical);
}

/**
 * Create a signature record AND apply an Ed25519 cryptographic signature.
 * This is the primary API for creating attested records.
 */
export function signRecord(
  options: SignOptions,
  keyPair: SignLexKeyPair,
  config?: SignLexConfig,
): SignatureRecord {
  const docHash = hashDocument(options.document);
  const record = createSignatureRecord(options, docHash, config);

  // Sign the canonical form
  const payload = Buffer.from(canonicalize(record));
  const privKey = privateKeyFromHex(keyPair.privateKey);
  const sig = sign(null, payload, privKey);

  record.signature = sig.toString("hex");
  record.publicKey = keyPair.publicKey;

  return record;
}

/**
 * Verify the Ed25519 signature on a SignatureRecord.
 * Returns true if the signature is valid for the record's contents.
 */
export function verifySignature(record: SignatureRecord): boolean {
  if (!record.signature || !record.publicKey) {
    return false;
  }

  const payload = Buffer.from(canonicalize(record));
  const sig = Buffer.from(record.signature, "hex");
  const pubKey = publicKeyFromHex(record.publicKey);

  return verify(null, payload, pubKey, sig);
}
