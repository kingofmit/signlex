import { describe, it, expect } from "vitest";
import {
  VERSION,
  createSignatureRecord,
  verifyRecord,
  resolveConfig,
} from "../src/index";
import type {
  SignerIdentity,
  VerificationClaim,
  DocumentHash,
  SignatureRecord,
} from "../src/index";

const SIGNER: SignerIdentity = {
  id: "bar-12345",
  name: "Judge Ada Lovelace",
  role: "Judge",
  jurisdiction: "us-ca",
};

const VERIFICATION: VerificationClaim = {
  authorityType: "statute",
  citation: "42 U.S.C. § 1983",
  verified: true,
  notes: "Confirmed current as of 2026",
};

const DOC_HASH: DocumentHash = {
  algorithm: "sha256",
  value: "abc123def456",
};

describe("@signlex/core", () => {
  it("exports a version", () => {
    expect(VERSION).toBe("0.1.0");
  });
});

describe("createSignatureRecord", () => {
  it("creates a valid record with all required fields", () => {
    const record = createSignatureRecord(
      {
        document: "test document",
        documentLabel: "Motion to Dismiss",
        signer: SIGNER,
        verifications: [VERIFICATION],
      },
      DOC_HASH,
    );

    expect(record.id).toMatch(/^sig_[0-9a-f-]{36}$/);
    expect(record.version).toBe("1.0");
    expect(record.documentHash).toEqual(DOC_HASH);
    expect(record.documentLabel).toBe("Motion to Dismiss");
    expect(record.signer).toEqual(SIGNER);
    expect(record.timestamp).toBeTruthy();
    expect(record.verifications).toHaveLength(1);
    expect(record.verifications[0].citation).toBe("42 U.S.C. § 1983");
    expect(record.previousId).toBeNull();
    expect(record.previousHash).toBeNull();
  });

  it("throws when verifications are required but empty", () => {
    expect(() =>
      createSignatureRecord(
        {
          document: "test",
          signer: SIGNER,
          verifications: [],
        },
        DOC_HASH,
      ),
    ).toThrow("at least one verification claim");
  });

  it("allows empty verifications when not required", () => {
    const record = createSignatureRecord(
      {
        document: "test",
        signer: SIGNER,
        verifications: [],
      },
      DOC_HASH,
      { requireVerifications: false },
    );
    expect(record.verifications).toHaveLength(0);
  });

  it("links to a previous record", () => {
    const record = createSignatureRecord(
      {
        document: "test",
        signer: SIGNER,
        verifications: [VERIFICATION],
        previous: { id: "sig_prev", hash: "prevhash" },
      },
      DOC_HASH,
    );
    expect(record.previousId).toBe("sig_prev");
    expect(record.previousHash).toBe("prevhash");
  });

  it("generates unique IDs", () => {
    const ids = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const record = createSignatureRecord(
        { document: "test", signer: SIGNER, verifications: [VERIFICATION] },
        DOC_HASH,
      );
      ids.add(record.id);
    }
    expect(ids.size).toBe(100);
  });
});

describe("verifyRecord", () => {
  it("passes for a valid record", () => {
    const record = createSignatureRecord(
      {
        document: "test",
        signer: SIGNER,
        verifications: [VERIFICATION],
      },
      DOC_HASH,
    );
    const result = verifyRecord(record);
    expect(result.valid).toBe(true);
    expect(result.checks.every((c) => c.passed)).toBe(true);
  });

  it("fails for missing signer", () => {
    const record: SignatureRecord = {
      id: "sig_test",
      version: "1.0",
      documentHash: DOC_HASH,
      signer: { id: "", name: "", role: "" },
      timestamp: new Date().toISOString(),
      verifications: [VERIFICATION],
    };
    const result = verifyRecord(record);
    expect(result.valid).toBe(false);
    expect(result.checks.find((c) => c.name === "has-signer")?.passed).toBe(false);
  });

  it("fails for invalid timestamp", () => {
    const record: SignatureRecord = {
      id: "sig_test",
      version: "1.0",
      documentHash: DOC_HASH,
      signer: SIGNER,
      timestamp: "not-a-date",
      verifications: [VERIFICATION],
    };
    const result = verifyRecord(record);
    expect(result.valid).toBe(false);
  });

  it("fails for empty verifications when required", () => {
    const record: SignatureRecord = {
      id: "sig_test",
      version: "1.0",
      documentHash: DOC_HASH,
      signer: SIGNER,
      timestamp: new Date().toISOString(),
      verifications: [],
    };
    const result = verifyRecord(record);
    expect(result.valid).toBe(false);
  });

  it("validates individual verification claims", () => {
    const record = createSignatureRecord(
      {
        document: "test",
        signer: SIGNER,
        verifications: [
          VERIFICATION,
          { authorityType: "", citation: "", verified: true },
        ],
      },
      DOC_HASH,
    );
    const result = verifyRecord(record);
    expect(result.valid).toBe(false);
    expect(result.checks.find((c) => c.name === "verification-1")?.passed).toBe(false);
  });

  it("checks for crypto signature when required", () => {
    const record = createSignatureRecord(
      {
        document: "test",
        signer: SIGNER,
        verifications: [VERIFICATION],
      },
      DOC_HASH,
    );
    const result = verifyRecord(record, { requireCryptoSignature: true });
    expect(result.valid).toBe(false);
    expect(
      result.checks.find((c) => c.name === "has-crypto-signature")?.passed,
    ).toBe(false);
  });
});

describe("resolveConfig", () => {
  it("provides sensible defaults", () => {
    const config = resolveConfig();
    expect(config.version).toBe("1.0");
    expect(config.hashAlgorithm).toBe("sha256");
    expect(config.requireCryptoSignature).toBe(false);
    expect(config.requireVerifications).toBe(true);
  });

  it("merges user config with defaults", () => {
    const config = resolveConfig({ requireCryptoSignature: true });
    expect(config.requireCryptoSignature).toBe(true);
    expect(config.version).toBe("1.0");
  });
});
