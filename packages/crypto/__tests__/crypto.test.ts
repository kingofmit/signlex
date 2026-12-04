import { describe, it, expect } from "vitest";
import {
  hashDocument,
  verifyDocumentHash,
  generateKeyPair,
  publicKeyFromHex,
  privateKeyFromHex,
  signRecord,
  verifySignature,
  canonicalize,
  hashRecord,
  chainLink,
  verifyChainLink,
  verifyChain,
} from "../src/index";
import type { SignerIdentity, VerificationClaim, SignOptions } from "@signlex/core";

const SIGNER: SignerIdentity = {
  id: "bar-99999",
  name: "Justice Byron Babbage",
  role: "Justice",
  jurisdiction: "us-ny",
};

const VERIFICATION: VerificationClaim = {
  authorityType: "case",
  citation: "Marbury v. Madison, 5 U.S. 137 (1803)",
  verified: true,
};

function makeSignOptions(doc = "AI-generated legal brief content"): SignOptions {
  return {
    document: doc,
    documentLabel: "Brief in Support of Motion",
    signer: SIGNER,
    verifications: [VERIFICATION],
  };
}

describe("hashDocument", () => {
  it("produces a SHA-256 hash", () => {
    const hash = hashDocument("hello world");
    expect(hash.algorithm).toBe("sha256");
    expect(hash.value).toHaveLength(64); // 32 bytes hex
  });

  it("is deterministic", () => {
    const a = hashDocument("same content");
    const b = hashDocument("same content");
    expect(a.value).toBe(b.value);
  });

  it("differs for different content", () => {
    const a = hashDocument("content A");
    const b = hashDocument("content B");
    expect(a.value).not.toBe(b.value);
  });

  it("works with Uint8Array", () => {
    const bytes = new TextEncoder().encode("hello world");
    const hash = hashDocument(bytes);
    expect(hash.algorithm).toBe("sha256");
    expect(hash.value).toHaveLength(64);
  });
});

describe("verifyDocumentHash", () => {
  it("returns true for matching content", () => {
    const hash = hashDocument("test document");
    expect(verifyDocumentHash("test document", hash)).toBe(true);
  });

  it("returns false for mismatched content", () => {
    const hash = hashDocument("original");
    expect(verifyDocumentHash("tampered", hash)).toBe(false);
  });
});

describe("generateKeyPair", () => {
  it("generates hex-encoded Ed25519 keys", () => {
    const kp = generateKeyPair();
    expect(kp.publicKey).toHaveLength(64);  // 32 bytes hex
    expect(kp.privateKey).toHaveLength(64); // 32 bytes hex
  });

  it("generates unique keypairs", () => {
    const a = generateKeyPair();
    const b = generateKeyPair();
    expect(a.publicKey).not.toBe(b.publicKey);
    expect(a.privateKey).not.toBe(b.privateKey);
  });
});

describe("key validation", () => {
  it("rejects invalid hex for publicKeyFromHex", () => {
    expect(() => publicKeyFromHex("not-hex")).toThrow("Invalid public key");
    expect(() => publicKeyFromHex("abcd")).toThrow("expected 64 hex characters");
  });

  it("rejects invalid hex for privateKeyFromHex", () => {
    expect(() => privateKeyFromHex("xyz")).toThrow("Invalid private key");
  });
});

describe("signRecord / verifySignature", () => {
  it("creates a signed record that verifies", () => {
    const kp = generateKeyPair();
    const record = signRecord(makeSignOptions(), kp);

    expect(record.signature).toBeTruthy();
    expect(record.publicKey).toBe(kp.publicKey);
    expect(verifySignature(record)).toBe(true);
  });

  it("fails verification if content is tampered", () => {
    const kp = generateKeyPair();
    const record = signRecord(makeSignOptions(), kp);

    // Tamper with the document hash
    const tampered = {
      ...record,
      documentHash: { ...record.documentHash, value: "tampered" },
    };
    expect(verifySignature(tampered)).toBe(false);
  });

  it("fails verification with wrong key", () => {
    const kp1 = generateKeyPair();
    const kp2 = generateKeyPair();
    const record = signRecord(makeSignOptions(), kp1);

    // Replace public key with a different one
    const wrongKey = { ...record, publicKey: kp2.publicKey };
    expect(verifySignature(wrongKey)).toBe(false);
  });

  it("returns false for unsigned records", () => {
    expect(verifySignature({
      id: "test",
      version: "1.0",
      documentHash: { algorithm: "sha256", value: "abc" },
      signer: SIGNER,
      timestamp: new Date().toISOString(),
      verifications: [],
    })).toBe(false);
  });
});

describe("canonicalize", () => {
  it("produces deterministic JSON", () => {
    const kp = generateKeyPair();
    const record = signRecord(makeSignOptions(), kp);
    const a = canonicalize(record);
    const b = canonicalize(record);
    expect(a).toBe(b);
  });
});

describe("hash chain", () => {
  it("chainLink returns id and hash", () => {
    const kp = generateKeyPair();
    const record = signRecord(makeSignOptions(), kp);
    const link = chainLink(record);
    expect(link.id).toBe(record.id);
    expect(link.hash).toHaveLength(64);
  });

  it("verifyChainLink validates consecutive records", () => {
    const kp = generateKeyPair();
    const first = signRecord(makeSignOptions("doc 1"), kp);
    const second = signRecord(
      { ...makeSignOptions("doc 2"), previous: chainLink(first) },
      kp,
    );
    expect(verifyChainLink(first, second)).toBe(true);
  });

  it("verifyChainLink detects tampering", () => {
    const kp = generateKeyPair();
    const first = signRecord(makeSignOptions("doc 1"), kp);
    const second = signRecord(
      { ...makeSignOptions("doc 2"), previous: chainLink(first) },
      kp,
    );

    // Tamper: wrong previous hash
    const tampered = { ...second, previousHash: "wrong" };
    expect(verifyChainLink(first, tampered)).toBe(false);
  });

  it("verifyChain validates a full chain", () => {
    const kp = generateKeyPair();
    const records = [];

    const r1 = signRecord(makeSignOptions("doc 1"), kp);
    records.push(r1);

    const r2 = signRecord(
      { ...makeSignOptions("doc 2"), previous: chainLink(r1) },
      kp,
    );
    records.push(r2);

    const r3 = signRecord(
      { ...makeSignOptions("doc 3"), previous: chainLink(r2) },
      kp,
    );
    records.push(r3);

    expect(verifyChain(records)).toBe(-1); // -1 means valid
  });

  it("verifyChain detects a broken link", () => {
    const kp = generateKeyPair();
    const r1 = signRecord(makeSignOptions("doc 1"), kp);
    const r2 = signRecord(
      { ...makeSignOptions("doc 2"), previous: chainLink(r1) },
      kp,
    );
    const r3 = signRecord(
      { ...makeSignOptions("doc 3"), previous: chainLink(r2) },
      kp,
    );

    // Break the chain at index 2
    const broken = { ...r3, previousHash: "broken" };
    expect(verifyChain([r1, r2, broken])).toBe(2);
  });

  it("verifyChain returns -1 for empty array", () => {
    expect(verifyChain([])).toBe(-1);
  });
});
