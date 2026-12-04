/**
 * Signature record creation — the core of the Signature Principle.
 */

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

let idCounter = 0;

/** Generate a unique ID for a signature record. */
function generateId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 8);
  const counter = (idCounter++).toString(36);
  return `sig_${timestamp}_${random}_${counter}`;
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
