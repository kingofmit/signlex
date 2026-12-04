/**
 * SignLex React provider and context hook.
 *
 * SECURITY NOTE: The keypair (including the private key) is stored in React
 * context and accessible to any component in the provider's subtree. In
 * production, consider wrapping key operations in a secure service layer
 * rather than passing raw private keys through the component tree.
 */

import { createContext, useContext, useRef, useMemo } from "react";
import type { ReactNode } from "react";
import type { SignLexConfig } from "@signlex/core";
import type { SignLexKeyPair } from "@signlex/crypto";
import { AuditLog } from "@signlex/log";
import type { AuditLogOptions } from "@signlex/log";

export interface SignLexProviderProps {
  /** Ed25519 keypair for signing records. */
  keyPair: SignLexKeyPair;
  /** SignLex configuration. */
  config?: SignLexConfig;
  /** Audit log options (e.g. custom store). */
  logOptions?: AuditLogOptions;
  children: ReactNode;
}

export interface SignLexContextValue {
  /** The audit log instance. */
  log: AuditLog;
  /** The active keypair. */
  keyPair: SignLexKeyPair;
  /** The active configuration. */
  config: SignLexConfig;
}

const SignLexContext = createContext<SignLexContextValue | null>(null);

/**
 * Provider that initializes SignLex and makes it available to child components.
 *
 * The AuditLog instance is stable across re-renders — it is only recreated
 * when the keypair's public key changes (indicating a truly different identity).
 */
export function SignLexProvider({
  keyPair,
  config = {},
  logOptions,
  children,
}: SignLexProviderProps) {
  // Stabilize: only recreate the AuditLog when the keypair identity changes
  const logRef = useRef<AuditLog | null>(null);
  const keyRef = useRef<string>(keyPair.publicKey);

  if (!logRef.current || keyRef.current !== keyPair.publicKey) {
    logRef.current = new AuditLog({ ...logOptions, config });
    keyRef.current = keyPair.publicKey;
  }

  const value = useMemo<SignLexContextValue>(
    () => ({
      log: logRef.current!,
      keyPair,
      config,
    }),
    [keyPair.publicKey, keyPair.privateKey, config],
  );

  return (
    <SignLexContext.Provider value={value}>{children}</SignLexContext.Provider>
  );
}

/**
 * Access the SignLex context. Must be used within a <SignLexProvider>.
 */
export function useSignLex(): SignLexContextValue {
  const ctx = useContext(SignLexContext);
  if (!ctx) {
    throw new Error("useSignLex must be used within a <SignLexProvider>");
  }
  return ctx;
}
