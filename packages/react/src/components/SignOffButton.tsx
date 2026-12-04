/**
 * A ready-made button component for sign-off workflows.
 */

import { useCallback, useState } from "react";
import type { SignatureRecord, SignerIdentity, VerificationClaim } from "@signlex/core";
import { useSignLex } from "../hooks/useSignLex";

export interface SignOffButtonProps {
  /** The document content to sign. */
  document: string | Uint8Array;
  /** Human-readable label for the document. */
  documentLabel?: string;
  /** Identity of the human signing off. */
  signer: SignerIdentity;
  /** Authorities the signer verified. */
  verifications: VerificationClaim[];
  /** Called after a successful sign-off. */
  onSign?: (record: SignatureRecord) => void;
  /** Called if signing fails. */
  onError?: (error: Error) => void;
  /** Button label. Defaults to "Sign Off". */
  label?: string;
  /** Whether the button is disabled. */
  disabled?: boolean;
  /** Additional className for styling. */
  className?: string;
}

/**
 * A button that signs a document when clicked.
 * Disables itself after signing to prevent double sign-off.
 */
export function SignOffButton({
  document,
  documentLabel,
  signer,
  verifications,
  onSign,
  onError,
  label = "Sign Off",
  disabled = false,
  className,
}: SignOffButtonProps) {
  const { log, keyPair } = useSignLex();
  const [signed, setSigned] = useState(false);

  const handleClick = useCallback(() => {
    try {
      const record = log.sign(
        { document, documentLabel, signer, verifications },
        keyPair,
      );
      setSigned(true);
      onSign?.(record);
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e));
      onError?.(err);
    }
  }, [log, keyPair, document, documentLabel, signer, verifications, onSign, onError]);

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || signed}
      className={className}
    >
      {signed ? "Signed" : label}
    </button>
  );
}
