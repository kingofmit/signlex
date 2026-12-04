/**
 * Ed25519 key management.
 */

import { generateKeyPairSync, createPublicKey } from "node:crypto";

/** A keypair for signing SignLex records. */
export interface SignLexKeyPair {
  /** Hex-encoded Ed25519 public key (raw 32 bytes). */
  publicKey: string;
  /** Hex-encoded Ed25519 private key (raw 32 bytes). */
  privateKey: string;
}

/**
 * Generate a new Ed25519 keypair for signing SignLex records.
 */
export function generateKeyPair(): SignLexKeyPair {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");

  const pubRaw = publicKey.export({ type: "spki", format: "der" });
  const privRaw = privateKey.export({ type: "pkcs8", format: "der" });

  // Ed25519 SPKI DER: last 32 bytes are the raw public key
  const pubHex = Buffer.from(pubRaw.subarray(pubRaw.length - 32)).toString("hex");
  // Ed25519 PKCS8 DER: last 32 bytes are the raw private key
  const privHex = Buffer.from(privRaw.subarray(privRaw.length - 32)).toString("hex");

  return { publicKey: pubHex, privateKey: privHex };
}

/**
 * Reconstruct a Node.js KeyObject from a hex-encoded raw Ed25519 public key.
 */
export function publicKeyFromHex(hex: string) {
  const raw = Buffer.from(hex, "hex");
  // Build SPKI DER for Ed25519: 12-byte prefix + 32-byte key
  const spkiPrefix = Buffer.from("302a300506032b6570032100", "hex");
  const spki = Buffer.concat([spkiPrefix, raw]);
  return createPublicKey({ key: spki, format: "der", type: "spki" });
}

/**
 * Reconstruct a Node.js KeyObject from a hex-encoded raw Ed25519 private key.
 */
export function privateKeyFromHex(hex: string) {
  const { createPrivateKey } = require("node:crypto");
  const raw = Buffer.from(hex, "hex");
  // Build PKCS8 DER for Ed25519: 16-byte prefix + 34-byte wrapped key
  const pkcs8Prefix = Buffer.from(
    "302e020100300506032b657004220420",
    "hex",
  );
  const pkcs8 = Buffer.concat([pkcs8Prefix, raw]);
  return createPrivateKey({ key: pkcs8, format: "der", type: "pkcs8" });
}
