/**
 * Hash chain — links signature records into a tamper-evident sequence.
 *
 * Each record includes the hash of the previous record, creating an
 * append-only chain that makes it impossible to alter or remove records
 * without detection.
 */

import { createHash } from "node:crypto";
import type { SignatureRecord } from "@signlex/core";
import { canonicalize } from "./sign";

/**
 * Compute the chain hash of a signature record.
 * This hash covers the full canonical form including its own signature.
 */
export function hashRecord(record: SignatureRecord): string {
  const data = canonicalize(record) + (record.signature ?? "");
  return createHash("sha256").update(data).digest("hex");
}

/**
 * Get the chain link (id + hash) from a record, suitable for passing
 * as the `previous` option when creating the next record.
 */
export function chainLink(record: SignatureRecord): { id: string; hash: string } {
  return {
    id: record.id,
    hash: hashRecord(record),
  };
}

/**
 * Verify the chain integrity between two consecutive records.
 * Returns true if `current` correctly references `previous`.
 */
export function verifyChainLink(
  previous: SignatureRecord,
  current: SignatureRecord,
): boolean {
  if (current.previousId !== previous.id) {
    return false;
  }
  const expectedHash = hashRecord(previous);
  return current.previousHash === expectedHash;
}

/**
 * Verify an entire chain of signature records (oldest first).
 * Returns the index of the first broken link, or -1 if the chain is valid.
 */
export function verifyChain(records: SignatureRecord[]): number {
  if (records.length === 0) return -1;

  // First record should have no previous
  if (records[0].previousId !== null && records[0].previousId !== undefined) {
    return 0;
  }

  for (let i = 1; i < records.length; i++) {
    if (!verifyChainLink(records[i - 1], records[i])) {
      return i;
    }
  }

  return -1;
}
