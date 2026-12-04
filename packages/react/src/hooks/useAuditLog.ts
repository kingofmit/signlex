/**
 * Hook for querying the audit log.
 */

import { useCallback } from "react";
import type { SignatureRecord } from "@signlex/core";
import type { LogQuery } from "@signlex/log";
import { useSignLex } from "./useSignLex";

export interface UseAuditLogResult {
  /** Query the audit log with filters. */
  query: (q: LogQuery) => SignatureRecord[];
  /** Get all records. */
  all: () => SignatureRecord[];
  /** Get the total record count. */
  count: () => number;
  /** Verify the entire hash chain. Returns -1 if valid. */
  verifyChain: () => number;
}

/**
 * Hook for reading and querying the audit log.
 */
export function useAuditLog(): UseAuditLogResult {
  const { log } = useSignLex();

  const query = useCallback((q: LogQuery) => log.query(q), [log]);
  const all = useCallback(() => log.all(), [log]);
  const count = useCallback(() => log.count(), [log]);
  const verifyChain = useCallback(() => log.verifyChain(), [log]);

  return { query, all, count, verifyChain };
}
