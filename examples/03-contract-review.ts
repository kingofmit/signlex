/**
 * USE CASE 3: Corporate Legal — AI Contract Review
 *
 * Scenario: A company's legal team uses AI to review vendor contracts.
 * Before any contract is signed, in-house counsel must verify the AI's
 * analysis and sign off on the risk assessment.
 *
 * This creates an audit trail for compliance: the board, auditors, and
 * regulators can verify that a human lawyer reviewed every AI-analyzed
 * contract before execution.
 *
 * Run: pnpm tsx examples/03-contract-review.ts
 */

import { AuditLog } from "@signlex/log";
import { generateKeyPair } from "@signlex/crypto";
import type { SignerIdentity, VerificationClaim } from "@signlex/core";

console.log("╔═══════════════════════════════════════════════════╗");
console.log("║  USE CASE: Corporate AI Contract Review          ║");
console.log("╚═══════════════════════════════════════════════════╝\n");

// ─── Company Setup ───────────────────────────────────────────

const contractLog = new AuditLog();

const paralegal = {
  identity: {
    id: "emp-4421",
    name: "Alex Rivera",
    role: "Senior Paralegal",
    jurisdiction: "us-de",
  } satisfies SignerIdentity,
  keyPair: generateKeyPair(),
};

const counsel = {
  identity: {
    id: "bar-DE-88712",
    name: "Dr. Nina Okafor",
    role: "VP & Associate General Counsel",
    jurisdiction: "us-de",
    metadata: { department: "Commercial Contracts", company: "Acme Corp" },
  } satisfies SignerIdentity,
  keyPair: generateKeyPair(),
};

console.log("🏢 Acme Corp — Legal Department");
console.log(`   ${paralegal.identity.name} (${paralegal.identity.role})`);
console.log(`   ${counsel.identity.name} (${counsel.identity.role})\n`);

// ─── Step 1: AI Analyzes the Contract ────────────────────────

const vendorContract = `
MASTER SERVICES AGREEMENT

Between: Acme Corp ("Client") and CloudScale Inc. ("Vendor")
Effective Date: January 15, 2027

1. SERVICES
   Vendor shall provide cloud infrastructure services as described in
   each Statement of Work executed under this Agreement.

2. TERM
   Initial term of 36 months, auto-renewing for successive 12-month
   periods unless either party provides 90 days written notice.

3. FEES AND PAYMENT
   Client shall pay fees as set forth in each SOW. Vendor may increase
   fees by up to 8% annually upon 60 days notice.

4. DATA PROTECTION
   Vendor shall comply with all applicable data protection laws and
   shall process Client data only as instructed by Client.

5. LIABILITY
   Vendor's total aggregate liability shall not exceed the fees paid
   in the 12 months preceding the claim. NEITHER PARTY SHALL BE LIABLE
   FOR INDIRECT, CONSEQUENTIAL, OR PUNITIVE DAMAGES.

6. INDEMNIFICATION
   Vendor shall indemnify Client against third-party IP infringement
   claims. Client shall indemnify Vendor against claims arising from
   Client's use of the services.

7. TERMINATION
   Either party may terminate for material breach with 30 days cure
   period. Client may terminate for convenience with 90 days notice,
   subject to payment of remaining fees for the current term.

8. GOVERNING LAW
   This Agreement shall be governed by the laws of the State of Delaware.
`.trim();

const aiRiskAnalysis = `
AI RISK ANALYSIS — CloudScale MSA

HIGH RISK:
- Section 3: 8% annual fee increase cap is above market (typically 3-5%)
- Section 5: Liability cap at 12 months' fees is aggressive for cloud infra
- Section 7: Termination for convenience requires paying remaining term fees

MEDIUM RISK:
- Section 2: 36-month initial term with auto-renewal — standard but long
- Section 4: Data protection clause lacks specific security standards (SOC 2, ISO 27001)

LOW RISK:
- Section 6: Mutual indemnification is balanced
- Section 8: Delaware law — favorable for corporate disputes

RECOMMENDATION: Negotiate Sections 3, 5, and 7 before execution.
`.trim();

console.log("📄 Vendor contract: CloudScale Master Services Agreement");
console.log("🤖 AI generated risk analysis\n");
console.log("   AI flagged 3 HIGH RISK, 2 MEDIUM RISK, 2 LOW RISK items\n");

// ─── Step 2: Paralegal Verifies Facts ────────────────────────

console.log("── Step 2: Paralegal verifies factual claims ───────\n");

const paralegalVerifications: VerificationClaim[] = [
  {
    authorityType: "market-data",
    citation: "Gartner 2026 Cloud Pricing Report — avg annual increase 3.2%",
    verified: true,
    notes: "AI's claim that 8% is above market is correct — industry avg is 3-5%",
  },
  {
    authorityType: "contract",
    citation: "CloudScale MSA Section 3 (Fees) — exact text verified",
    verified: true,
    notes: "8% cap and 60-day notice period confirmed in redline",
  },
  {
    authorityType: "contract",
    citation: "CloudScale MSA Section 5 (Liability) — exact text verified",
    verified: true,
    notes: "12-month cap and consequential damages exclusion confirmed",
  },
  {
    authorityType: "contract",
    citation: "CloudScale MSA Section 7 (Termination) — exact text verified",
    verified: true,
    notes: "Remaining-term payment on convenience termination confirmed",
  },
  {
    authorityType: "internal-policy",
    citation: "Acme Corp Vendor Management Policy v4.1, Section 6.2",
    verified: true,
    notes: "Policy requires liability cap of at least 24 months' fees for critical infra",
  },
];

for (const v of paralegalVerifications) {
  console.log(`   ✓ [${v.authorityType}] ${v.citation}`);
}

const paralegalRecord = contractLog.sign(
  {
    document: aiRiskAnalysis + "\n---\n" + vendorContract,
    documentLabel: "CloudScale MSA — Risk Analysis (Paralegal Verification)",
    signer: paralegal.identity,
    verifications: paralegalVerifications,
  },
  paralegal.keyPair,
);

console.log(`\n   🖊️  Alex signed: ${paralegalRecord.id}\n`);

// ─── Step 3: Counsel Reviews and Decides ─────────────────────

console.log("── Step 3: Associate GC reviews and decides ────────\n");

const counselVerifications: VerificationClaim[] = [
  {
    authorityType: "review",
    citation: "Paralegal Alex Rivera's factual verification — complete and accurate",
    verified: true,
  },
  {
    authorityType: "legal-analysis",
    citation: "AI risk analysis — Sections 3, 5, 7 risk ratings",
    verified: true,
    notes: "Agree with HIGH risk ratings. The liability cap violates our internal policy (requires 24mo, contract offers 12mo). Fee escalation is unacceptable.",
  },
  {
    authorityType: "statute",
    citation: "Del. Code tit. 6, § 2708 (Delaware UCC — limitation of remedies)",
    verified: true,
    notes: "Confirmed consequential damages waiver is enforceable under Delaware law",
  },
  {
    authorityType: "decision",
    citation: "Recommendation to business: DO NOT EXECUTE without amendments",
    verified: true,
    notes: "Sending back to procurement with required changes: (1) Cap fee increases at 4%, (2) Increase liability to 24 months' fees, (3) Remove remaining-term payment on convenience termination",
  },
];

for (const v of counselVerifications) {
  console.log(`   ✓ [${v.authorityType}] ${v.citation}`);
  if (v.notes) console.log(`     → ${v.notes}`);
  console.log();
}

const counselRecord = contractLog.sign(
  {
    document: aiRiskAnalysis + "\n---\n" + vendorContract,
    documentLabel: "CloudScale MSA — Legal Review (Associate GC Decision)",
    signer: counsel.identity,
    verifications: counselVerifications,
  },
  counsel.keyPair,
);

console.log(`   🖊️  Dr. Okafor signed: ${counselRecord.id}`);
console.log(`   📎 Chains to paralegal's record\n`);

// ─── Step 4: Compliance Dashboard ────────────────────────────

console.log("── Compliance Dashboard ─────────────────────────────\n");

const all = contractLog.all();
console.log(`   Total reviews: ${contractLog.count()}`);
console.log(`   Chain integrity: ${contractLog.verifyChain() === -1 ? "VALID" : "BROKEN"}\n`);

for (const r of all) {
  const result = contractLog.verify(r.id);
  console.log(`   ${result.valid ? "✓" : "✗"} ${r.documentLabel}`);
  console.log(`     ${r.signer.name} — ${r.verifications.length} verifications — ${r.timestamp}`);
}

// ─── The Point ───────────────────────────────────────────────

console.log("\n── Why This Matters for Corporate Legal ──────────\n");
console.log('   When the board asks: "Did legal actually review the');
console.log('   CloudScale contract, or did they just rubber-stamp the AI?"\n');
console.log("   The SignLex audit log proves:");
console.log("   • A paralegal verified factual claims against source data");
console.log("   • Counsel reviewed the AI analysis against internal policy");
console.log("   • Counsel checked the Delaware statute on damages waivers");
console.log("   • Counsel made an independent legal judgment (do not execute)");
console.log("   • Every step is cryptographically signed and chained\n");
