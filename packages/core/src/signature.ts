/**
 * Signature record creation — the core of the Signature Principle.
 */

import { randomUUID } from "node:crypto";
import type {
  SignatureRecord,
  SignOptions,
  SignLexConfig,
  DocumentHash,
} from "./types";

const DEFAULT_CONFIG: Required<SignLexConfig> = {
  version: "1.0",
  hashAlgorithm: "sha256",
  requireCryptoSignature: false,
  requireVerifications: true,
};

/** Generate a cryptographically unique ID for a signature record. */
function generateId(): string {
  return `sig_${randomUUID()}`;
}

/** Resolve config with defaults. */
export function resolveConfig(
  config?: SignLexConfig,
): Required<SignLexConfig> {
  return { ...DEFAULT_CONFIG, ...config };
}

/**
 * Create a signature record from sign-off options.
 *
 * This does NOT apply a cryptographic signature — that's handled by
 * `@signlex/crypto`. This creates the structured record that captures
 * WHAT was produced, WHO signed it, WHEN, and WHAT THEY VERIFIED.
 */
export function createSignatureRecord(
  options: SignOptions,
  documentHash: DocumentHash,
  config?: SignLexConfig,
): SignatureRecord {
  const resolved = resolveConfig(config);

  if (resolved.requireVerifications && options.verifications.length === 0) {
    throw new Error(
      "SignLex requires at least one verification claim. " +
        "The Signature Principle demands that the signer verify authorities.",
    );
  }

  const record: SignatureRecord = {
    id: generateId(),
    version: resolved.version,
    documentHash,
    documentLabel: options.documentLabel,
    signer: options.signer,
    timestamp: new Date().toISOString(),
    verifications: options.verifications,
    previousId: options.previous?.id ?? null,
    previousHash: options.previous?.hash ?? null,
  };

  return record;
}
