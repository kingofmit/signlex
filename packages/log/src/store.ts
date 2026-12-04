/**
 * Storage interface and in-memory implementation for the audit log.
 *
 * The store is append-only by design — once a record is written, it
 * cannot be modified or deleted. This is a core requirement of the
 * Signature Principle's audit trail.
 */

import type { SignatureRecord } from "@signlex/core";

/** Abstract storage interface for SignLex audit logs. */
export interface LogStore {
  /** Append a record to the log. */
  append(record: SignatureRecord): void;
  /** Get a record by its ID. */
  get(id: string): SignatureRecord | undefined;
  /** Get all records in insertion order. */
  all(): SignatureRecord[];
  /** Get the total number of records. */
  count(): number;
  /** Get the most recently appended record. */
  latest(): SignatureRecord | undefined;
}

/** Deep-freeze an object and all nested objects/arrays. */
function deepFreeze<T>(obj: T): T {
  if (obj === null || typeof obj !== "object") return obj;
  Object.freeze(obj);
  for (const value of Object.values(obj as Record<string, unknown>)) {
    if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }
  return obj;
}

/**
 * In-memory append-only store.
 * Suitable for testing, development, and short-lived processes.
 * For production use, implement LogStore with a persistent backend.
 */
export class MemoryStore implements LogStore {
  private records: SignatureRecord[] = [];
  private index = new Map<string, number>();

  append(record: SignatureRecord): void {
    if (this.index.has(record.id)) {
      throw new Error(`Duplicate record ID: ${record.id}. The audit log is append-only.`);
    }
    const pos = this.records.length;
    // Deep clone and deep freeze to guarantee true immutability
    const frozen = deepFreeze(structuredClone(record));
    this.records.push(frozen);
    this.index.set(record.id, pos);
  }

  get(id: string): SignatureRecord | undefined {
    const pos = this.index.get(id);
    return pos !== undefined ? this.records[pos] : undefined;
  }

  all(): SignatureRecord[] {
    return [...this.records];
  }

  count(): number {
    return this.records.length;
  }

  latest(): SignatureRecord | undefined {
    return this.records.length > 0
      ? this.records[this.records.length - 1]
      : undefined;
  }
}
