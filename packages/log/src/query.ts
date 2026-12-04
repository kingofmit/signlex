/**
 * Query and filter capabilities for the audit log.
 */

import type { SignatureRecord } from "@signlex/core";
import type { LogStore } from "./store";

/** Filter criteria for querying the audit log. */
export interface LogQuery {
  /** Filter by signer ID. */
  signerId?: string;
  /** Filter by signer name (case-insensitive substring match). */
  signerName?: string;
  /** Filter by document hash value. */
  documentHash?: string;
  /** Records created after this ISO 8601 timestamp. */
  after?: string;
  /** Records created before this ISO 8601 timestamp. */
  before?: string;
  /** Maximum number of results to return. */
  limit?: number;
  /** Number of results to skip (for pagination). */
  offset?: number;
}

/**
 * Query the audit log with filters.
 */
export function queryLog(
  store: LogStore,
  query: LogQuery,
): SignatureRecord[] {
  let results = store.all();

  if (query.signerId) {
    results = results.filter((r) => r.signer.id === query.signerId);
  }

  if (query.signerName) {
    const needle = query.signerName.toLowerCase();
    results = results.filter((r) =>
      r.signer.name.toLowerCase().includes(needle),
    );
  }

  if (query.documentHash) {
    results = results.filter(
      (r) => r.documentHash.value === query.documentHash,
    );
  }

  if (query.after) {
    const afterMs = Date.parse(query.after);
    results = results.filter((r) => Date.parse(r.timestamp) > afterMs);
  }

  if (query.before) {
    const beforeMs = Date.parse(query.before);
    results = results.filter((r) => Date.parse(r.timestamp) < beforeMs);
  }

  const offset = query.offset ?? 0;
  const limit = query.limit ?? results.length;
  return results.slice(offset, offset + limit);
}
