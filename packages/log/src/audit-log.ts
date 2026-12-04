/**
 * AuditLog — the high-level API that ties together signing, chaining,
 * and storage into one coherent interface.
 */

import type {
  SignatureRecord,
  SignOptions,
  SignLexConfig,
  VerificationResult,
} from "@signlex/core";
import { verifyRecord } from "@signlex/core";
import { signRecord, verifySignature, chainLink, verifyChain } from "@signlex/crypto";
import type { SignLexKeyPair } from "@signlex/crypto";
import type { LogStore } from "./store";
import { MemoryStore } from "./store";
import type { LogQuery } from "./query";
import { queryLog } from "./query";

/** Options for creating an AuditLog. */
export interface AuditLogOptions {
  /** Storage backend. Defaults to MemoryStore. */
  store?: LogStore;
  /** SignLex configuration. */
  config?: SignLexConfig;
}

/**
 * AuditLog — the primary interface for recording and verifying
 * human sign-off on AI-assisted legal output.
 *
 * Usage:
 * ```ts
 * const log = new AuditLog();
 * const record = log.sign(options, keyPair);
 * const result = log.verify(record.id);
 * ```
 */
export class AuditLog {
  private store: LogStore;
  private config: SignLexConfig;

  constructor(options?: AuditLogOptions) {
    this.store = options?.store ?? new MemoryStore();
    this.config = options?.config ?? {};
  }

  /**
   * Sign a document and append the record to the audit log.
   * Automatically chains to the previous record.
   */
  sign(options: SignOptions, keyPair: SignLexKeyPair): SignatureRecord {
    // Auto-chain to the latest record
    const latest = this.store.latest();
    const signOptions: SignOptions = {
      ...options,
      previous: latest ? chainLink(latest) : null,
    };

    const record = signRecord(signOptions, keyPair, this.config);
    this.store.append(record);
    return record;
  }

  /**
   * Verify a record by ID — checks both structural validity and
   * cryptographic signature.
   */
  verify(id: string): VerificationResult & { cryptoValid: boolean } {
    const record = this.store.get(id);
    if (!record) {
      return {
        valid: false,
        cryptoValid: false,
        checks: [
          { name: "exists", passed: false, message: `Record ${id} not found` },
        ],
      };
    }

    const structural = verifyRecord(record, this.config);
    const cryptoValid = verifySignature(record);

    return {
      valid: structural.valid && cryptoValid,
      cryptoValid,
      checks: [
        ...structural.checks,
        {
          name: "crypto-signature",
          passed: cryptoValid,
          message: cryptoValid
            ? "Cryptographic signature is valid"
            : "Cryptographic signature verification failed",
        },
      ],
    };
  }

  /** Get a record by ID. */
  get(id: string): SignatureRecord | undefined {
    return this.store.get(id);
  }

  /** Query the audit log with filters. */
  query(query: LogQuery): SignatureRecord[] {
    return queryLog(this.store, query);
  }

  /** Get all records in the log. */
  all(): SignatureRecord[] {
    return this.store.all();
  }

  /** Get the number of records in the log. */
  count(): number {
    return this.store.count();
  }

  /**
   * Verify the entire hash chain.
   * Returns -1 if valid, or the index of the first broken link.
   */
  verifyChain(): number {
    return verifyChain(this.store.all());
  }
}
