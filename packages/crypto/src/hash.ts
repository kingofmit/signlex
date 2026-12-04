/**
 * Document hashing — SHA-256 by default.
 */

import { createHash, timingSafeEqual } from "node:crypto";
import type { DocumentHash } from "@signlex/core";

/**
 * Hash a document using SHA-256 (or another algorithm).
 * Returns a DocumentHash suitable for inclusion in a SignatureRecord.
 */
export function hashDocument(
  content: string | Uint8Array,
  algorithm = "sha256",
): DocumentHash {
  const hash = createHash(algorithm);
  hash.update(
    typeof content === "string" ? content : Buffer.from(content),
  );
  return {
    algorithm,
    value: hash.digest("hex"),
  };
}

/**
 * Verify that content matches an expected document hash.
 * Uses constant-time comparison to prevent timing attacks.
 */
export function verifyDocumentHash(
  content: string | Uint8Array,
  expected: DocumentHash,
): boolean {
  const actual = hashDocument(content, expected.algorithm);
  const a = Buffer.from(actual.value, "hex");
  const b = Buffer.from(expected.value, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
