/**
 * @module @signlex/react
 * React hooks and components for SignLex sign-off workflows.
 *
 * Part of A Naturalistic Jurisprudence.
 * https://naturalisticjurisprudence.com/projects/signlex
 */

export { SignLexProvider, useSignLex } from "./hooks/useSignLex";
export type { SignLexProviderProps, SignLexContextValue } from "./hooks/useSignLex";

export { useSign } from "./hooks/useSign";
export type { UseSignOptions, UseSignResult } from "./hooks/useSign";

export { useVerify } from "./hooks/useVerify";
export type { UseVerifyResult } from "./hooks/useVerify";

export { useAuditLog } from "./hooks/useAuditLog";
export type { UseAuditLogResult } from "./hooks/useAuditLog";

export { SignOffButton } from "./components/SignOffButton";
export type { SignOffButtonProps } from "./components/SignOffButton";
