/**
 * Hook for verifying signature records.
 */

import { useCallback, useState } from "react";
import type { VerificationResult } from "@signlex/core";
import { useSignLex } from "./useSignLex";

export interface UseVerifyResult {
  /** Verify a record by ID. */
  verify: (id: string) => VerificationResult & { cryptoValid: boolean };
  /** The last verification result. */
  result: (VerificationResult & { cryptoValid: boolean }) | null;
}

/**
 * Hook that verifies a signature record's structural validity and
 * cryptographic signature.
 */
export function useVerify(): UseVerifyResult {
  const { log } = useSignLex();
  const [result, setResult] = useState<
    (VerificationResult & { cryptoValid: boolean }) | null
  >(null);

  const verify = useCallback(
    (id: string) => {
      const r = log.verify(id);
      setResult(r);
      return r;
    },
    [log],
  );

  return { verify, result };
}
