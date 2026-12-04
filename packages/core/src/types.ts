/**
 * Core types for SignLex — the Signature Principle as code.
 *
 * "No judicial act issues unless a judge has read it, verified its
 * authorities, and adopted its reasons as the judge's own."
 * — A Naturalistic Jurisprudence, Vol. I, Ch. 13
 */

/** Identity of the human who signs off on AI-assisted output. */
export interface SignerIdentity {
  /** Unique identifier for the signer (e.g. bar number, employee ID). */
  id: string;
  /** Display name of the signer. */
  name: string;
  /** Role or title (e.g. "Judge", "Attorney", "Counsel"). */
  role: string;
  /** Jurisdiction the signer operates in (e.g. "us-ca", "uk"). */
  jurisdiction?: string;
  /** Additional metadata about the signer. */
  metadata?: Record<string, unknown>;
}

/** A specific authority that the signer verified. */
export interface VerificationClaim {
  /** Type of authority (e.g. "statute", "case", "regulation", "treatise"). */
  authorityType: string;
  /** Citation or reference to the authority. */
  citation: string;
  /** Whether the signer confirmed this authority is valid. */
  verified: boolean;
  /** Optional notes about the verification. */
  notes?: string;
}

/** Hash of the document that was signed. */
export interface DocumentHash {
  /** The hash algorithm used (e.g. "sha256"). */
  algorithm: string;
  /** The hex-encoded hash value. */
  value: string;
}

/** The complete signature record — the atomic unit of SignLex. */
export interface SignatureRecord {
  /** Unique identifier for this signature record. */
  id: string;
  /** Version of the SignLex protocol used. */
  version: string;

  // WHAT was produced
  /** Hash of the AI-generated document. */
  documentHash: DocumentHash;
  /** Human-readable label for the document (e.g. "Motion to Dismiss"). */
  documentLabel?: string;

  // WHO signed it
  /** Identity of the human reviewer. */
  signer: SignerIdentity;

  // WHEN they signed
  /** ISO 8601 timestamp of the sign-off. */
  timestamp: string;

  // WHAT THEY VERIFIED
  /** List of authorities the signer verified. */
  verifications: VerificationClaim[];

  // CRYPTOGRAPHIC PROOF
  /** Ed25519 signature over the canonical record (hex-encoded). */
  signature?: string;
  /** Public key of the signer (hex-encoded). */
  publicKey?: string;

  /** Previous record ID in the hash chain (null for first record). */
  previousId?: string | null;
  /** Hash of the previous record for chain integrity. */
  previousHash?: string | null;
}

/** Options for creating a signature record. */
export interface SignOptions {
  /** The document content (string or Buffer) to hash. */
  document: string | Uint8Array;
  /** Human-readable label for the document. */
  documentLabel?: string;
  /** Identity of the human signing off. */
  signer: SignerIdentity;
  /** Authorities the signer verified. */
  verifications: VerificationClaim[];
  /** Previous record for hash chain linking. */
  previous?: { id: string; hash: string } | null;
}

/** Result of verifying a signature record. */
export interface VerificationResult {
  /** Whether the overall verification passed. */
  valid: boolean;
  /** Individual check results. */
  checks: VerificationCheck[];
}

/** A single verification check. */
export interface VerificationCheck {
  /** Name of the check. */
  name: string;
  /** Whether this check passed. */
  passed: boolean;
  /** Human-readable message. */
  message: string;
}

/** Configuration for the SignLex engine. */
export interface SignLexConfig {
  /** Protocol version. Defaults to "1.0". */
  version?: string;
  /** Hash algorithm for documents. Defaults to "sha256". */
  hashAlgorithm?: string;
  /** Whether to require cryptographic signatures. Defaults to false. */
  requireCryptoSignature?: boolean;
  /** Whether to require at least one verification claim. Defaults to true. */
  requireVerifications?: boolean;
}
