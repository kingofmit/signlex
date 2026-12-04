/**
 * Hook for signing documents within a SignLex context.
 */

import { useCallback, useRef, useState } from "react";
import type { SignatureRecord, SignOptions, SignerIdentity, VerificationClaim } from "@signlex/core";
import { useSignLex } from "./useSignLex";

export interface UseSignOptions {
  /** The document content to sign. */
  document: string | Uint8Array;
  /** Human-readable label for the document. */
  documentLabel?: string;
  /** Identity of the human signing off. */
  signer: SignerIdentity;
  /** Authorities the signer verified. */
  verifications: VerificationClaim[];
}

export interface UseSignResult {
  /** Execute the sign-off. */
  sign: () => SignatureRecord;
  /** The last signed record, if any. */
  record: SignatureRecord | null;
  /** Error from the last sign attempt. */
  error: Error | null;
}

/**
 * Hook that signs a document and appends it to the audit log.
 *
 * Uses a ref to track the latest options, so the returned `sign` callback
 * is stable across re-renders and always reads the current values.
 */
export function useSign(options: UseSignOptions): UseSignResult {
  const { log, keyPair } = useSignLex();
  const [record, setRecord] = useState<SignatureRecord | null>(null);
  const [error, setError] = useState<Error | null>(null);

  // Keep a ref to always read the latest options without re-creating the callback
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const sign = useCallback(() => {
    try {
      const opts = optionsRef.current;
      const signOptions: SignOptions = {
        document: opts.document,
        documentLabel: opts.documentLabel,
        signer: opts.signer,
        verifications: opts.verifications,
      };
      const result = log.sign(signOptions, keyPair);
      setRecord(result);
      setError(null);
      return result;
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e));
      setError(err);
      throw err;
    }
  }, [log, keyPair]);

  return { sign, record, error };
}
