/**
 * USE CASE 2: Court E-Filing System Integration
 *
 * Scenario: A court's electronic filing system (like PACER/CM-ECF)
 * integrates SignLex to require judges to attest that they personally
 * reviewed any AI-assisted orders before they issue.
 *
 * This prevents the "Mata v. Avianca" problem at the judicial level:
 * a judge cannot issue an AI-drafted order without a verifiable record
 * that they read it and checked the authorities.
 *
 * Run: pnpm tsx examples/02-court-filing.ts
 */

import { AuditLog } from "@signlex/log";
import { generateKeyPair, verifyDocumentHash, hashDocument } from "@signlex/crypto";
import type { SignerIdentity, VerificationClaim } from "@signlex/core";

console.log("╔═══════════════════════════════════════════════════╗");
console.log("║  USE CASE: Court E-Filing System                 ║");
console.log("╚═══════════════════════════════════════════════════╝\n");

// ─── Court Setup ─────────────────────────────────────────────
// The court maintains a SignLex audit log for all AI-assisted orders.

const courtLog = new AuditLog({
  config: {
    requireCryptoSignature: true,  // Court REQUIRES crypto signatures
    requireVerifications: true,     // Must verify at least one authority
  },
});

const judgeKP = generateKeyPair();
const judge: SignerIdentity = {
  id: "fed-judge-SDNY-0042",
  name: "Hon. Maria Torres",
  role: "United States District Judge",
  jurisdiction: "us-ny-sdny",
  metadata: {
    court: "Southern District of New York",
    appointedBy: "Presidential appointment, Senate confirmed",
    chambers: "500 Pearl Street, New York, NY 10007",
  },
};

const clerkKP = generateKeyPair();
const clerk: SignerIdentity = {
  id: "clerk-SDNY-1187",
  name: "David Park",
  role: "Law Clerk",
  jurisdiction: "us-ny-sdny",
};

console.log(`⚖️  Court: Southern District of New York`);
console.log(`👤 Judge: ${judge.name}`);
console.log(`👤 Clerk: ${clerk.name}\n`);

// ─── Step 1: AI Assists with Draft Order ─────────────────────

console.log("── Step 1: AI generates draft order ────────────────\n");

const aiOrder = `
UNITED STATES DISTRICT COURT
SOUTHERN DISTRICT OF NEW YORK

MEMORANDUM OPINION AND ORDER

Case No. 1:26-cv-04521-MT

GLOBAL HEALTH INITIATIVE, INC., Plaintiff,
v.
MEDTECH INNOVATIONS LLC, Defendant.

TORRES, J.:

Before this Court is Defendant's motion to compel arbitration pursuant
to the Federal Arbitration Act, 9 U.S.C. § 2, and to dismiss or stay
this action pending arbitration.

For the reasons set forth below, Defendant's motion is GRANTED.

I. BACKGROUND

The parties entered into a Technology Development Agreement ("TDA") on
January 8, 2025, which contains a mandatory arbitration clause at
Section 12.3.

II. LEGAL STANDARD

The Federal Arbitration Act establishes "a liberal federal policy favoring
arbitration." Moses H. Cone Memorial Hospital v. Mercury Construction Corp.,
460 U.S. 1, 24 (1983). Courts must "rigorously enforce" arbitration
agreements. Dean Witter Reynolds, Inc. v. Byrd, 470 U.S. 213, 221 (1985).

A party seeking to compel arbitration must demonstrate: (1) a valid
agreement to arbitrate exists; (2) the dispute falls within the scope
of that agreement; and (3) the opposing party has failed to comply with
the agreement. Nicosia v. Amazon.com, Inc., 834 F.3d 220, 229 (2d Cir. 2016).

III. ANALYSIS

[Analysis sections omitted for brevity]

IV. CONCLUSION

For the foregoing reasons, Defendant's motion to compel arbitration is
GRANTED. This action is STAYED pending completion of arbitration.

SO ORDERED.
`.trim();

console.log(`   📄 "${aiOrder.split("\n")[0].trim()}"`);
console.log(`   ${aiOrder.length} characters\n`);

// ─── Step 2: Clerk Does Initial Authority Check ──────────────

console.log("── Step 2: Law Clerk verifies citations ────────────\n");

const clerkVerifications: VerificationClaim[] = [
  {
    authorityType: "statute",
    citation: "9 U.S.C. § 2 (Federal Arbitration Act)",
    verified: true,
    notes: "Current text verified on congress.gov",
  },
  {
    authorityType: "case",
    citation: "Moses H. Cone Memorial Hospital v. Mercury Construction Corp., 460 U.S. 1, 24 (1983)",
    verified: true,
    notes: "Quotation accurate — 'liberal federal policy favoring arbitration'",
  },
  {
    authorityType: "case",
    citation: "Dean Witter Reynolds, Inc. v. Byrd, 470 U.S. 213, 221 (1985)",
    verified: true,
    notes: "'Rigorously enforce' language confirmed at cited page",
  },
  {
    authorityType: "case",
    citation: "Nicosia v. Amazon.com, Inc., 834 F.3d 220, 229 (2d Cir. 2016)",
    verified: true,
    notes: "Three-part test confirmed — this is binding 2d Circuit authority",
  },
  {
    authorityType: "contract",
    citation: "Technology Development Agreement, Section 12.3 (Arbitration)",
    verified: true,
    notes: "Reviewed executed TDA from docket — arbitration clause present and mandatory",
  },
];

for (const v of clerkVerifications) {
  console.log(`   ✓ ${v.citation}`);
}

const clerkRecord = courtLog.sign(
  {
    document: aiOrder,
    documentLabel: "Global Health v. MedTech — Order Compelling Arbitration (Clerk Review)",
    signer: clerk,
    verifications: clerkVerifications,
  },
  clerkKP,
);

console.log(`\n   🖊️  Clerk signed: ${clerkRecord.id}\n`);

// ─── Step 3: Judge Reviews and Signs ─────────────────────────

console.log("── Step 3: Judge Torres reviews and signs ──────────\n");

const judgeVerifications: VerificationClaim[] = [
  {
    authorityType: "review",
    citation: "Clerk David Park's authority verification (complete)",
    verified: true,
    notes: "Reviewed clerk's cite-check. All authorities confirmed.",
  },
  {
    authorityType: "reasoning",
    citation: "AI-generated analysis — Sections I through IV",
    verified: true,
    notes: "Read the full draft. The reasoning is sound. The three Nicosia factors are clearly met. I adopt this reasoning as my own.",
  },
  {
    authorityType: "facts",
    citation: "Case record — Docket Nos. 1, 15, 22, 28",
    verified: true,
    notes: "Factual recitations match the record. TDA execution date and arbitration clause confirmed.",
  },
  {
    authorityType: "judgment",
    citation: "Judicial determination — motion to compel arbitration",
    verified: true,
    notes: "I have independently determined that granting the motion is the correct outcome. This is my judgment.",
  },
];

for (const v of judgeVerifications) {
  console.log(`   ✓ [${v.authorityType}] ${v.citation}`);
  if (v.notes) console.log(`     "${v.notes}"`);
  console.log();
}

const judgeRecord = courtLog.sign(
  {
    document: aiOrder,
    documentLabel: "Global Health v. MedTech — Order Compelling Arbitration (Judge Signed)",
    signer: judge,
    verifications: judgeVerifications,
  },
  judgeKP,
);

console.log(`   🖊️  Judge signed: ${judgeRecord.id}`);
console.log(`   📎 Chains to clerk's record: ${judgeRecord.previousId}\n`);

// ─── Step 4: Filing System Validation ────────────────────────

console.log("── Step 4: E-Filing system validates before docketing ──\n");

const judgeResult = courtLog.verify(judgeRecord.id);
console.log("   Filing system checks:");
for (const check of judgeResult.checks) {
  const icon = check.passed ? "✓" : "✗";
  console.log(`   ${icon} ${check.message}`);
}
console.log(`\n   Filing accepted: ${judgeResult.valid ? "YES" : "REJECTED"}`);

// ─── Step 5: Post-Issuance Tamper Check ──────────────────────

console.log("\n── Step 5: Post-issuance integrity check ───────────\n");

// Someone tries to alter the order after it was filed
const tamperedOrder = aiOrder.replace("GRANTED", "DENIED");
const originalHash = hashDocument(aiOrder);

console.log(`   Original order matches filed hash: ${verifyDocumentHash(aiOrder, originalHash)}`);
console.log(`   Altered order matches filed hash:  ${verifyDocumentHash(tamperedOrder, originalHash)}`);
console.log(`   Chain integrity: ${courtLog.verifyChain() === -1 ? "INTACT" : "BROKEN"}`);

// ─── The Point ───────────────────────────────────────────────

console.log("\n── Why This Matters for Courts ───────────────────\n");
console.log("   The Signature Principle (Vol. I, Ch. 13) holds that:");
console.log('   "No judicial act issues unless a judge has read it,');
console.log('    verified its authorities, and adopted its reasons');
console.log('    as the judge\'s own."\n');
console.log("   SignLex makes this enforceable in code:");
console.log("   • The e-filing system REFUSES to docket an AI-assisted");
console.log("     order without a valid SignLex attestation");
console.log("   • The judge's verification record proves they read it,");
console.log("     checked the citations, and adopted the reasoning");
console.log("   • The chain links clerk review → judge approval");
console.log("   • Post-issuance, anyone can verify the order wasn't altered\n");
