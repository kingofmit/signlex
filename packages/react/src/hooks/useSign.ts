/**
 * Hook for signing documents within a SignLex context.
 */

import { useCallback, useState } from "react";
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
 */
export function useSign(options: UseSignOptions): UseSignResult {
  const { log, keyPair } = useSignLex();
  const [record, setRecord] = useState<SignatureRecord | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const sign = useCallback(() => {
    try {
      const signOptions: SignOptions = {
        document: options.document,
        documentLabel: options.documentLabel,
        signer: options.signer,
        verifications: options.verifications,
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
  }, [log, keyPair, options.document, options.documentLabel, options.signer, options.verifications]);

  return { sign, record, error };
}
