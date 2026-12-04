import { describe, it, expect } from "vitest";
import { AuditLog, MemoryStore, queryLog } from "../src/index";
import { generateKeyPair, hashDocument } from "@signlex/crypto";
import { createSignatureRecord } from "@signlex/core";
import type { SignOptions, SignerIdentity, VerificationClaim } from "@signlex/core";

const JUDGE: SignerIdentity = {
  id: "judge-001",
  name: "Judge Clara Cardozo",
  role: "Judge",
  jurisdiction: "us-dc",
};

const ATTORNEY: SignerIdentity = {
  id: "atty-002",
  name: "Attorney Ben Brandeis",
  role: "Attorney",
  jurisdiction: "us-dc",
};

const VERIFICATION: VerificationClaim = {
  authorityType: "statute",
  citation: "28 U.S.C. § 1331",
  verified: true,
};

function makeOptions(
  doc: string,
  signer: SignerIdentity = JUDGE,
): SignOptions {
  return {
    document: doc,
    documentLabel: `Document: ${doc.slice(0, 20)}`,
    signer,
    verifications: [VERIFICATION],
  };
}

describe("MemoryStore", () => {
  it("appends and retrieves records", () => {
    const store = new MemoryStore();
    const record = {
      id: "sig_test",
      version: "1.0",
      documentHash: { algorithm: "sha256", value: "abc" },
      signer: JUDGE,
      timestamp: new Date().toISOString(),
      verifications: [VERIFICATION],
    };
    store.append(record);
    expect(store.get("sig_test")).toBeDefined();
    expect(store.count()).toBe(1);
  });

  it("prevents duplicate IDs", () => {
    const store = new MemoryStore();
    const record = {
      id: "sig_dup",
      version: "1.0",
      documentHash: { algorithm: "sha256", value: "abc" },
      signer: JUDGE,
      timestamp: new Date().toISOString(),
      verifications: [],
    };
    store.append(record);
    expect(() => store.append(record)).toThrow("Duplicate record ID");
  });

  it("returns records in insertion order", () => {
    const store = new MemoryStore();
    for (let i = 0; i < 5; i++) {
      store.append({
        id: `sig_${i}`,
        version: "1.0",
        documentHash: { algorithm: "sha256", value: `hash_${i}` },
        signer: JUDGE,
        timestamp: new Date().toISOString(),
        verifications: [],
      });
    }
    const all = store.all();
    expect(all).toHaveLength(5);
    expect(all[0].id).toBe("sig_0");
    expect(all[4].id).toBe("sig_4");
  });

  it("deep freezes stored records", () => {
    const store = new MemoryStore();
    const record = {
      id: "sig_freeze",
      version: "1.0",
      documentHash: { algorithm: "sha256", value: "abc" },
      signer: { ...JUDGE },
      timestamp: new Date().toISOString(),
      verifications: [{ ...VERIFICATION }],
    };
    store.append(record);

    const retrieved = store.get("sig_freeze")!;
    // Top-level frozen
    expect(Object.isFrozen(retrieved)).toBe(true);
    // Nested objects frozen
    expect(Object.isFrozen(retrieved.signer)).toBe(true);
    expect(Object.isFrozen(retrieved.documentHash)).toBe(true);
    expect(Object.isFrozen(retrieved.verifications)).toBe(true);
    expect(Object.isFrozen(retrieved.verifications[0])).toBe(true);
  });

  it("latest() returns the most recent record", () => {
    const store = new MemoryStore();
    expect(store.latest()).toBeUndefined();
    store.append({
      id: "sig_a",
      version: "1.0",
      documentHash: { algorithm: "sha256", value: "a" },
      signer: JUDGE,
      timestamp: new Date().toISOString(),
      verifications: [],
    });
    store.append({
      id: "sig_b",
      version: "1.0",
      documentHash: { algorithm: "sha256", value: "b" },
      signer: JUDGE,
      timestamp: new Date().toISOString(),
      verifications: [],
    });
    expect(store.latest()?.id).toBe("sig_b");
  });
});

describe("AuditLog", () => {
  it("signs, stores, and verifies a record", () => {
    const kp = generateKeyPair();
    const log = new AuditLog();

    const record = log.sign(makeOptions("AI-generated order"), kp);
    expect(record.id).toBeTruthy();
    expect(record.signature).toBeTruthy();
    expect(log.count()).toBe(1);

    const result = log.verify(record.id);
    expect(result.valid).toBe(true);
    expect(result.cryptoValid).toBe(true);
  });

  it("auto-chains consecutive records", () => {
    const kp = generateKeyPair();
    const log = new AuditLog();

    const r1 = log.sign(makeOptions("first order"), kp);
    const r2 = log.sign(makeOptions("second order"), kp);
    const r3 = log.sign(makeOptions("third order"), kp);

    expect(r1.previousId).toBeNull();
    expect(r2.previousId).toBe(r1.id);
    expect(r3.previousId).toBe(r2.id);

    // Chain should verify
    expect(log.verifyChain()).toBe(-1);
  });

  it("verify returns failure for nonexistent record", () => {
    const log = new AuditLog();
    const result = log.verify("nonexistent");
    expect(result.valid).toBe(false);
  });

  it("verify passes for unsigned record when crypto not required", () => {
    const store = new MemoryStore();
    const docHash = hashDocument("test doc");
    const record = createSignatureRecord(
      { document: "test doc", signer: JUDGE, verifications: [VERIFICATION] },
      docHash,
    );
    store.append(record);

    // No crypto required (default) — unsigned record should pass structural checks
    const log = new AuditLog({ store, config: { requireCryptoSignature: false } });
    const result = log.verify(record.id);
    expect(result.valid).toBe(true);
    expect(result.cryptoValid).toBe(false); // no signature present
  });

  it("verify fails for unsigned record when crypto is required", () => {
    const store = new MemoryStore();
    const docHash = hashDocument("test doc");
    const record = createSignatureRecord(
      { document: "test doc", signer: JUDGE, verifications: [VERIFICATION] },
      docHash,
    );
    store.append(record);

    const log = new AuditLog({ store, config: { requireCryptoSignature: true } });
    const result = log.verify(record.id);
    expect(result.valid).toBe(false);
  });

  it("retrieves records by ID", () => {
    const kp = generateKeyPair();
    const log = new AuditLog();
    const record = log.sign(makeOptions("test doc"), kp);
    expect(log.get(record.id)?.id).toBe(record.id);
    expect(log.get("nope")).toBeUndefined();
  });
});

describe("queryLog", () => {
  it("filters by signer ID", () => {
    const kp = generateKeyPair();
    const log = new AuditLog();

    log.sign(makeOptions("doc 1", JUDGE), kp);
    log.sign(makeOptions("doc 2", ATTORNEY), kp);
    log.sign(makeOptions("doc 3", JUDGE), kp);

    const results = log.query({ signerId: "judge-001" });
    expect(results).toHaveLength(2);
  });

  it("filters by signer name (case-insensitive)", () => {
    const kp = generateKeyPair();
    const log = new AuditLog();

    log.sign(makeOptions("doc 1", JUDGE), kp);
    log.sign(makeOptions("doc 2", ATTORNEY), kp);

    const results = log.query({ signerName: "brandeis" });
    expect(results).toHaveLength(1);
    expect(results[0].signer.name).toContain("Brandeis");
  });

  it("supports limit and offset", () => {
    const kp = generateKeyPair();
    const log = new AuditLog();

    for (let i = 0; i < 10; i++) {
      log.sign(makeOptions(`document ${i}`), kp);
    }

    const page1 = log.query({ limit: 3, offset: 0 });
    const page2 = log.query({ limit: 3, offset: 3 });
    expect(page1).toHaveLength(3);
    expect(page2).toHaveLength(3);
    expect(page1[0].id).not.toBe(page2[0].id);
  });

  it("filters by document hash", () => {
    const kp = generateKeyPair();
    const log = new AuditLog();

    const r1 = log.sign(makeOptions("document alpha"), kp);
    log.sign(makeOptions("document beta"), kp);

    const results = log.query({ documentHash: r1.documentHash.value });
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe(r1.id);
  });

  it("filters by time range", () => {
    const store = new MemoryStore();
    store.append({
      id: "old",
      version: "1.0",
      documentHash: { algorithm: "sha256", value: "a" },
      signer: JUDGE,
      timestamp: "2025-01-01T00:00:00.000Z",
      verifications: [VERIFICATION],
    });
    store.append({
      id: "new",
      version: "1.0",
      documentHash: { algorithm: "sha256", value: "b" },
      signer: JUDGE,
      timestamp: "2026-06-15T00:00:00.000Z",
      verifications: [VERIFICATION],
    });

    const results = queryLog(store, { after: "2026-01-01T00:00:00.000Z" });
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe("new");
  });
});
