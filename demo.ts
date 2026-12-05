/**
 * SignLex Demo — The Signature Principle in action.
 *
 * Run: pnpm demo
 */

import { generateKeyPair, verifyDocumentHash, hashDocument } from "@signlex/crypto";
import { AuditLog } from "@signlex/log";
import type { SignerIdentity, VerificationClaim } from "@signlex/core";

// ─── 1. Generate a keypair for the judge ─────────────────────

console.log("═══════════════════════════════════════════════════");
console.log("  SignLex — The Signature Principle as Code");
console.log("═══════════════════════════════════════════════════\n");

const keyPair = generateKeyPair();
console.log("🔑 Generated Ed25519 keypair");
console.log(`   Public key:  ${keyPair.publicKey.slice(0, 16)}...`);

// ─── 2. Set up the signer and audit log ──────────────────────

const judge: SignerIdentity = {
  id: "bar-CA-12345",
  name: "Judge Ada Lovelace",
  role: "Judge",
  jurisdiction: "us-ca",
};

const log = new AuditLog();
console.log(`\n👤 Signer: ${judge.name} (${judge.role}, ${judge.jurisdiction})\n`);

// ─── 3. AI generates a legal document ────────────────────────

const aiDraft = `
ORDER GRANTING MOTION TO DISMISS

This Court, having reviewed the motion filed by Defendant pursuant to
Federal Rule of Civil Procedure 12(b)(6), and having considered the
arguments of counsel, hereby ORDERS that the motion is GRANTED.

The Complaint fails to state a claim upon which relief can be granted.
Specifically, Plaintiff has not alleged facts sufficient to establish
standing under Article III of the Constitution.

IT IS SO ORDERED.
`.trim();

console.log("📄 AI-generated document:");
console.log("   " + aiDraft.split("\n")[0]);
console.log(`   (${aiDraft.length} characters)\n`);

// ─── 4. Judge verifies authorities and signs off ─────────────

const verifications: VerificationClaim[] = [
  {
    authorityType: "statute",
    citation: "Fed. R. Civ. P. 12(b)(6)",
    verified: true,
    notes: "Rule confirmed in current Federal Rules",
  },
  {
    authorityType: "constitution",
    citation: "U.S. Const. art. III, § 2",
    verified: true,
    notes: "Standing requirement verified",
  },
  {
    authorityType: "case",
    citation: "Ashcroft v. Iqbal, 556 U.S. 662 (2009)",
    verified: true,
    notes: "Plausibility standard confirmed",
  },
];

console.log("✅ Judge verified 3 authorities:");
for (const v of verifications) {
  console.log(`   [${v.authorityType}] ${v.citation}`);
}

// ─── 5. Sign the document ────────────────────────────────────

const record = log.sign(
  {
    document: aiDraft,
    documentLabel: "Order Granting Motion to Dismiss",
    signer: judge,
    verifications,
  },
  keyPair,
);

console.log(`\n🖊️  Signed! Record ID: ${record.id}`);
console.log(`   Timestamp: ${record.timestamp}`);
console.log(`   Document hash: ${record.documentHash.value.slice(0, 16)}...`);
console.log(`   Signature: ${record.signature!.slice(0, 24)}...`);

// ─── 6. Verify the record ────────────────────────────────────

console.log("\n── Verification ──────────────────────────────────\n");

const result = log.verify(record.id);
for (const check of result.checks) {
  const icon = check.passed ? "✓" : "✗";
  console.log(`   ${icon} ${check.message}`);
}
console.log(`\n   Overall: ${result.valid ? "VALID" : "INVALID"}`);
console.log(`   Crypto:  ${result.cryptoValid ? "VALID" : "INVALID"}`);

// ─── 7. Tamper detection ─────────────────────────────────────

console.log("\n── Tamper Detection ──────────────────────────────\n");

const tampered = aiDraft.replace("GRANTED", "DENIED");
const docHash = hashDocument(aiDraft);
const stillValid = verifyDocumentHash(tampered, docHash);
console.log(`   Original doc matches hash: ${verifyDocumentHash(aiDraft, docHash)}`);
console.log(`   Tampered doc matches hash: ${stillValid}`);

// ─── 8. Sign a second document (auto-chains) ────────────────

console.log("\n── Hash Chain ────────────────────────────────────\n");

const record2 = log.sign(
  {
    document: "Second order — sentencing memorandum reviewed and approved.",
    documentLabel: "Sentencing Memo Approval",
    signer: judge,
    verifications: [
      { authorityType: "statute", citation: "18 U.S.C. § 3553(a)", verified: true },
    ],
  },
  keyPair,
);

console.log(`   Record 1: ${record.id}`);
console.log(`   Record 2: ${record2.id}`);
console.log(`   Record 2 chains to: ${record2.previousId}`);
console.log(`   Chain valid: ${log.verifyChain() === -1}`);

// ─── 9. Query the log ────────────────────────────────────────

console.log("\n── Audit Log Query ───────────────────────────────\n");

const all = log.all();
console.log(`   Total records: ${log.count()}`);
for (const r of all) {
  console.log(`   ${r.id} — ${r.documentLabel} — ${r.signer.name}`);
}

console.log("\n═══════════════════════════════════════════════════");
console.log("  The Signature Principle: judgment requires a");
console.log("  human who can answer for it.");
console.log("═══════════════════════════════════════════════════\n");
