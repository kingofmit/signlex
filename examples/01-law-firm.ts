/**
 * USE CASE 1: Law Firm — AI Brief Review Workflow
 *
 * Scenario: A law firm uses an AI tool (like CoCounsel, Harvey, etc.)
 * to draft legal briefs. Before any brief leaves the firm, an attorney
 * must review it, verify every cited authority, and sign off.
 *
 * Without SignLex: The firm has no proof that a human reviewed the AI output.
 * With SignLex:    Every brief carries a cryptographic attestation that a
 *                  specific attorney verified specific authorities.
 *
 * Run: pnpm tsx examples/01-law-firm.ts
 */

import { AuditLog } from "@signlex/log";
import { generateKeyPair } from "@signlex/crypto";
import type { SignerIdentity, VerificationClaim } from "@signlex/core";

console.log("╔═══════════════════════════════════════════════════╗");
console.log("║  USE CASE: Law Firm AI Brief Review              ║");
console.log("╚═══════════════════════════════════════════════════╝\n");

// ─── The Firm's Setup ────────────────────────────────────────
// Each attorney gets a keypair when they join. The firm's audit log
// records every sign-off across all matters.

const firmLog = new AuditLog();

const sarah = {
  identity: {
    id: "bar-NY-287431",
    name: "Sarah Chen",
    role: "Senior Associate",
    jurisdiction: "us-ny",
  } satisfies SignerIdentity,
  keyPair: generateKeyPair(),
};

const james = {
  identity: {
    id: "bar-NY-195822",
    name: "James Williams",
    role: "Partner",
    jurisdiction: "us-ny",
  } satisfies SignerIdentity,
  keyPair: generateKeyPair(),
};

console.log("👥 Firm attorneys registered:");
console.log(`   ${sarah.identity.name} (${sarah.identity.role})`);
console.log(`   ${james.identity.name} (${james.identity.role})\n`);

// ─── Step 1: AI Generates a Brief ────────────────────────────

const aiBrief = `
MEMORANDUM OF LAW IN SUPPORT OF MOTION FOR SUMMARY JUDGMENT

I. STATEMENT OF FACTS

Plaintiff TechCorp, Inc. ("Plaintiff") entered into a Software License
Agreement ("SLA") with Defendant DataFlow LLC ("Defendant") on March 15,
2025. Under the SLA, Defendant was granted a non-exclusive license to use
Plaintiff's proprietary data analytics software for a period of three years.

II. ARGUMENT

A. Standard for Summary Judgment

Summary judgment is appropriate where "there is no genuine dispute as to
any material fact and the movant is entitled to judgment as a matter of
law." Fed. R. Civ. P. 56(a). The moving party bears the initial burden
of demonstrating the absence of a genuine issue of material fact.
Celotex Corp. v. Catrett, 477 U.S. 317, 323 (1986).

B. Defendant Breached the SLA

The undisputed evidence establishes that Defendant exceeded the licensed
user count by 340%, in direct violation of Section 4.2 of the SLA.
Material breach of a software license agreement entitles the licensor to
damages. Oracle USA, Inc. v. Rimini Street, Inc., 879 F.3d 948 (9th Cir. 2018).
`.trim();

console.log("📄 AI drafted: Memorandum of Law in Support of Motion for Summary Judgment");
console.log(`   (${aiBrief.length} characters)\n`);

// ─── Step 2: Sarah Reviews and Verifies Authorities ──────────

console.log("── Sarah Chen reviews the brief ──────────────────\n");

const sarahVerifications: VerificationClaim[] = [
  {
    authorityType: "rule",
    citation: "Fed. R. Civ. P. 56(a)",
    verified: true,
    notes: "Verified — current rule text matches quotation",
  },
  {
    authorityType: "case",
    citation: "Celotex Corp. v. Catrett, 477 U.S. 317, 323 (1986)",
    verified: true,
    notes: "Verified on Westlaw — holding and page cite correct",
  },
  {
    authorityType: "case",
    citation: "Oracle USA, Inc. v. Rimini Street, Inc., 879 F.3d 948 (9th Cir. 2018)",
    verified: true,
    notes: "Verified — but noted: this is 9th Circuit, our case is in SDNY (2nd Circuit). Adding 2nd Circuit authority.",
  },
  {
    authorityType: "contract",
    citation: "Software License Agreement, Section 4.2 (User Count Limitation)",
    verified: true,
    notes: "Reviewed against executed SLA in matter file — section and terms match",
  },
];

for (const v of sarahVerifications) {
  const icon = v.verified ? "✓" : "✗";
  console.log(`   ${icon} [${v.authorityType}] ${v.citation}`);
  if (v.notes) console.log(`     → ${v.notes}`);
}

// Sarah signs off
const sarahRecord = firmLog.sign(
  {
    document: aiBrief,
    documentLabel: "TechCorp v. DataFlow — MSJ Brief (Associate Review)",
    signer: sarah.identity,
    verifications: sarahVerifications,
  },
  sarah.keyPair,
);

console.log(`\n   🖊️  Sarah signed: ${sarahRecord.id}\n`);

// ─── Step 3: Partner Review ──────────────────────────────────

console.log("── James Williams (Partner) reviews ────────────────\n");

const jamesVerifications: VerificationClaim[] = [
  {
    authorityType: "review",
    citation: "Associate work product — Sarah Chen's verification record",
    verified: true,
    notes: "Reviewed Sarah's verification notes. Agree with 9th Circuit flag — added Graham v. James, 144 F.3d 229 (2d Cir. 1998) as 2nd Circuit authority in revised draft.",
  },
  {
    authorityType: "case",
    citation: "Graham v. James, 144 F.3d 229 (2d Cir. 1998)",
    verified: true,
    notes: "Added to brief — 2nd Circuit authority on software license breach damages",
  },
  {
    authorityType: "facts",
    citation: "Usage logs — Exhibit B to Chen Declaration",
    verified: true,
    notes: "Confirmed 340% overage figure matches the usage analytics export",
  },
];

for (const v of jamesVerifications) {
  console.log(`   ✓ [${v.authorityType}] ${v.citation}`);
  if (v.notes) console.log(`     → ${v.notes}`);
}

// James signs off — auto-chains to Sarah's record
const jamesRecord = firmLog.sign(
  {
    document: aiBrief,
    documentLabel: "TechCorp v. DataFlow — MSJ Brief (Partner Approval)",
    signer: james.identity,
    verifications: jamesVerifications,
  },
  james.keyPair,
);

console.log(`\n   🖊️  James signed: ${jamesRecord.id}`);
console.log(`   📎 Chains to Sarah's record: ${jamesRecord.previousId}\n`);

// ─── Step 4: The Audit Trail ─────────────────────────────────

console.log("── Firm Audit Trail ──────────────────────────────\n");

const all = firmLog.all();
for (const r of all) {
  const result = firmLog.verify(r.id);
  const icon = result.valid ? "✓" : "✗";
  console.log(`   ${icon} ${r.documentLabel}`);
  console.log(`     By: ${r.signer.name} (${r.signer.role})`);
  console.log(`     At: ${r.timestamp}`);
  console.log(`     Verifications: ${r.verifications.length}`);
  console.log(`     Crypto valid: ${result.cryptoValid}`);
  console.log();
}

console.log(`   Chain integrity: ${firmLog.verifyChain() === -1 ? "VALID" : "BROKEN"}`);

// ─── The Point ───────────────────────────────────────────────

console.log("\n── Why This Matters ──────────────────────────────\n");
console.log("   If opposing counsel or the court asks:");
console.log('   "Was this brief written by AI? Did anyone actually check the cites?"');
console.log();
console.log("   The firm can produce a cryptographic proof showing:");
console.log(`   • Sarah Chen verified ${sarahVerifications.length} authorities at ${sarahRecord.timestamp}`);
console.log(`   • James Williams approved at ${jamesRecord.timestamp}`);
console.log("   • Both records are tamper-evident and chained");
console.log("   • No one can forge, backdate, or alter these attestations\n");
