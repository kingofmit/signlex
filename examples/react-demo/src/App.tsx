import { useState, useEffect, useCallback } from "react";
import type {
  SignerIdentity,
  VerificationClaim,
  SignatureRecord,
} from "@signlex/core";
import { verifyRecord } from "@signlex/core";
import {
  generateKeyPair,
  signRecord,
  hashRecord,
  type BrowserKeyPair,
} from "./browser-crypto";

// ─── Data ────────────────────────────────────────────────────

const AI_DOCUMENT = `MEMORANDUM OPINION AND ORDER

Case No. 1:26-cv-08842

Before this Court is Plaintiff's Motion for Preliminary Injunction pursuant to Federal Rule of Civil Procedure 65. Having considered the motion, the supporting memorandum, Defendant's opposition, and the evidence presented at the hearing held on November 28, 2026, the Court rules as follows.

I. LEGAL STANDARD

A preliminary injunction is "an extraordinary remedy never awarded as of right." Winter v. Natural Resources Defense Council, Inc., 555 U.S. 7, 24 (2008). To obtain a preliminary injunction, the movant must demonstrate: (1) a likelihood of success on the merits; (2) irreparable harm absent injunctive relief; (3) the balance of hardships tips in the movant's favor; and (4) an injunction is in the public interest. Id. at 20.

II. ANALYSIS

The Court finds that Plaintiff has established all four Winter factors. The proprietary algorithms at issue constitute trade secrets under the Defend Trade Secrets Act, 18 U.S.C. § 1836. Plaintiff has demonstrated a likelihood of success, irreparable harm through ongoing misappropriation, and that the balance of equities and public interest favor injunctive relief.

III. CONCLUSION

Plaintiff's Motion for Preliminary Injunction is GRANTED. Defendant is hereby ENJOINED from continuing to use Plaintiff's proprietary trade secrets pending resolution of this action.

SO ORDERED.`;

const AUTHORITIES: VerificationClaim[] = [
  {
    authorityType: "rule",
    citation: "Fed. R. Civ. P. 65",
    verified: false,
    notes: "Preliminary Injunction standard",
  },
  {
    authorityType: "case",
    citation: "Winter v. NRDC, 555 U.S. 7 (2008)",
    verified: false,
    notes: "Four-factor test for preliminary injunctions",
  },
  {
    authorityType: "statute",
    citation: "18 U.S.C. § 1836 (Defend Trade Secrets Act)",
    verified: false,
    notes: "Trade secret protection and civil remedies",
  },
  {
    authorityType: "facts",
    citation: "Hearing transcript — November 28, 2026",
    verified: false,
    notes: "Hearing date and testimony",
  },
];

const SIGNER: SignerIdentity = {
  id: "fed-judge-0099",
  name: "Hon. Patricia Langford",
  role: "United States District Judge",
  jurisdiction: "us-ny-sdny",
};

type Step = "review" | "verify" | "attest" | "certificate";

// ─── App ─────────────────────────────────────────────────────

export function App() {
  const [keyPair, setKeyPair] = useState<BrowserKeyPair | null>(null);
  const [step, setStep] = useState<Step>("review");
  const [verifications, setVerifications] = useState(AUTHORITIES);
  const [typedName, setTypedName] = useState("");
  const [attestChecked, setAttestChecked] = useState(false);
  const [signedRecord, setSignedRecord] = useState<SignatureRecord | null>(null);
  const [signing, setSigning] = useState(false);

  useEffect(() => {
    generateKeyPair().then(setKeyPair);
  }, []);

  const allVerified = verifications.every((v) => v.verified);
  const nameMatches = typedName.trim() === SIGNER.name;
  const canSign = allVerified && nameMatches && attestChecked && !signing;

  const toggleVerification = useCallback((index: number) => {
    setVerifications((prev) =>
      prev.map((v, i) => (i === index ? { ...v, verified: !v.verified } : v)),
    );
  }, []);

  const handleSign = useCallback(async () => {
    if (!keyPair || !canSign) return;
    setSigning(true);
    try {
      const record = await signRecord(
        {
          document: AI_DOCUMENT,
          documentLabel: "Order — Preliminary Injunction (Case No. 1:26-cv-08842)",
          signer: SIGNER,
          verifications: verifications.filter((v) => v.verified),
        },
        keyPair,
      );
      setSignedRecord(record);
      setStep("certificate");
    } finally {
      setSigning(false);
    }
  }, [keyPair, canSign, verifications]);

  if (!keyPair) {
    return (
      <div style={S.loading}>
        <div style={S.spinner} />
        <p>Generating Ed25519 keypair...</p>
      </div>
    );
  }

  return (
    <div style={S.root}>
      {/* Top Bar */}
      <header style={S.topBar}>
        <div style={S.topBarInner}>
          <div style={S.logoGroup}>
            <span style={S.logo}>SignLex</span>
            <span style={S.logoDivider} />
            <span style={S.logoSub}>Document Sign-Off</span>
          </div>
          <StepIndicator current={step} />
        </div>
      </header>

      <main style={S.main}>
        {/* ───── STEP 1: REVIEW ─────────────────────────── */}
        {step === "review" && (
          <div style={S.stepContainer}>
            <div style={S.stepHeader}>
              <span style={S.stepNumber}>1</span>
              <div>
                <h1 style={S.stepTitle}>Review Document</h1>
                <p style={S.stepDesc}>
                  This document was generated with AI assistance. Read it carefully before proceeding.
                </p>
              </div>
            </div>

            <div style={S.aiWarning}>
              <span style={S.aiWarningIcon}>!</span>
              <div>
                <strong>AI-Generated Content</strong>
                <p style={{ margin: "4px 0 0", fontSize: 13 }}>
                  This document was drafted by an AI assistant and requires human review,
                  authority verification, and sign-off before it can be issued.
                </p>
              </div>
            </div>

            <div style={S.documentFrame}>
              <div style={S.documentHeader}>
                <span style={S.documentHeaderLeft}>DRAFT — PENDING SIGN-OFF</span>
                <span style={S.documentHeaderRight}>Case No. 1:26-cv-08842</span>
              </div>
              <pre style={S.documentBody}>{AI_DOCUMENT}</pre>
            </div>

            <button style={S.primaryBtn} onClick={() => setStep("verify")}>
              I Have Read This Document — Proceed to Verification
            </button>
          </div>
        )}

        {/* ───── STEP 2: VERIFY AUTHORITIES ─────────────── */}
        {step === "verify" && (
          <div style={S.stepContainer}>
            <div style={S.stepHeader}>
              <span style={S.stepNumber}>2</span>
              <div>
                <h1 style={S.stepTitle}>Verify Authorities</h1>
                <p style={S.stepDesc}>
                  Confirm that each cited authority is valid, correctly quoted, and applicable.
                  You must verify every authority before signing.
                </p>
              </div>
            </div>

            <div style={S.verifyList}>
              {verifications.map((v, i) => {
                const checked = v.verified;
                return (
                  <div
                    key={i}
                    style={{
                      ...S.verifyCard,
                      borderColor: checked ? "#22c55e" : "#e5e7eb",
                      background: checked ? "#f0fdf4" : "#fff",
                    }}
                    onClick={() => toggleVerification(i)}
                  >
                    <div style={{ ...S.verifyCheck, ...(checked ? S.verifyCheckActive : {}) }}>
                      {checked && "✓"}
                    </div>
                    <div style={S.verifyContent}>
                      <span style={S.verifyType}>{v.authorityType}</span>
                      <span style={S.verifyCitation}>{v.citation}</span>
                      <span style={S.verifyNotes}>{v.notes}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={S.verifyProgress}>
              <div
                style={{
                  ...S.verifyProgressBar,
                  width: `${(verifications.filter((v) => v.verified).length / verifications.length) * 100}%`,
                }}
              />
            </div>
            <p style={S.verifyProgressText}>
              {verifications.filter((v) => v.verified).length} of {verifications.length} authorities verified
            </p>

            <div style={S.btnRow}>
              <button style={S.secondaryBtn} onClick={() => setStep("review")}>
                Back
              </button>
              <button
                style={{ ...S.primaryBtn, opacity: allVerified ? 1 : 0.4, cursor: allVerified ? "pointer" : "not-allowed" }}
                onClick={() => allVerified && setStep("attest")}
                disabled={!allVerified}
              >
                All Authorities Verified — Proceed to Sign
              </button>
            </div>
          </div>
        )}

        {/* ───── STEP 3: ATTEST & SIGN ─────────────────── */}
        {step === "attest" && (
          <div style={S.stepContainer}>
            <div style={S.stepHeader}>
              <span style={S.stepNumber}>3</span>
              <div>
                <h1 style={S.stepTitle}>Sign Off</h1>
                <p style={S.stepDesc}>
                  Read the attestation below, type your full name to sign, and confirm.
                </p>
              </div>
            </div>

            <div style={S.attestBox}>
              <h2 style={S.attestTitle}>Attestation</h2>
              <div style={S.attestText}>
                <p>
                  I, <strong>{SIGNER.name}</strong>, {SIGNER.role}, {SIGNER.jurisdiction?.toUpperCase()},
                  hereby attest that:
                </p>
                <ol style={S.attestList}>
                  <li>I have <strong>read this document in its entirety</strong>.</li>
                  <li>
                    I have <strong>independently verified</strong> the following {verifications.length} cited authorities:
                    <ul style={S.attestSubList}>
                      {verifications.map((v, i) => (
                        <li key={i}>{v.citation}</li>
                      ))}
                    </ul>
                  </li>
                  <li>I <strong>adopt the reasoning</strong> in this document as my own.</li>
                  <li>I understand that this attestation is <strong>cryptographically signed</strong> and creates a tamper-evident record.</li>
                </ol>
              </div>
            </div>

            <div style={S.signatureArea}>
              <label style={S.signatureLabel}>Type your full legal name to sign</label>
              <input
                type="text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder={SIGNER.name}
                style={{
                  ...S.signatureInput,
                  borderColor: typedName.length > 0 ? (nameMatches ? "#22c55e" : "#f59e0b") : "#d1d5db",
                }}
                autoFocus
              />
              {typedName.length > 0 && !nameMatches && (
                <p style={S.signatureHint}>
                  Please type exactly: <strong>{SIGNER.name}</strong>
                </p>
              )}
              {nameMatches && (
                <div style={S.signaturePreview}>
                  <span style={S.signatureScript}>{typedName}</span>
                </div>
              )}
            </div>

            <label style={S.attestConfirm}>
              <input
                type="checkbox"
                checked={attestChecked}
                onChange={() => setAttestChecked(!attestChecked)}
                style={S.attestCheckbox}
              />
              <span>
                I confirm that the above attestation is true and that I am signing this document
                of my own free will and professional judgment.
              </span>
            </label>

            <div style={S.btnRow}>
              <button style={S.secondaryBtn} onClick={() => setStep("verify")}>
                Back
              </button>
              <button
                style={{
                  ...S.signBtn,
                  opacity: canSign ? 1 : 0.4,
                  cursor: canSign ? "pointer" : "not-allowed",
                }}
                onClick={handleSign}
                disabled={!canSign}
              >
                {signing ? "Signing..." : "Sign & Attest"}
              </button>
            </div>
          </div>
        )}

        {/* ───── STEP 4: CERTIFICATE ───────────────────── */}
        {step === "certificate" && signedRecord && (
          <div style={S.stepContainer}>
            <div style={S.certBanner}>
              <div style={S.certBannerIcon}>✓</div>
              <div>
                <h1 style={S.certBannerTitle}>Document Signed</h1>
                <p style={S.certBannerSub}>
                  This attestation has been cryptographically recorded and cannot be altered.
                </p>
              </div>
            </div>

            <div style={S.certificate}>
              <div style={S.certHeader}>
                <div style={S.certSeal}>
                  <div style={S.certSealInner}>SIGNED</div>
                </div>
                <h2 style={S.certTitle}>Certificate of Attestation</h2>
                <p style={S.certSubtitle}>SignLex Signature Record</p>
              </div>

              <div style={S.certDivider} />

              <div style={S.certSection}>
                <h3 style={S.certSectionTitle}>Document</h3>
                <p style={S.certSectionValue}>{signedRecord.documentLabel}</p>
              </div>

              <div style={S.certSection}>
                <h3 style={S.certSectionTitle}>Signed By</h3>
                <p style={S.certSignerName}>{signedRecord.signer.name}</p>
                <p style={S.certSignerRole}>{signedRecord.signer.role}</p>
                <p style={S.certSignerJurisdiction}>{signedRecord.signer.jurisdiction?.toUpperCase()}</p>
              </div>

              <div style={S.certSection}>
                <h3 style={S.certSectionTitle}>Signature</h3>
                <div style={S.certSignatureBox}>
                  <span style={S.certSignatureScript}>{signedRecord.signer.name}</span>
                </div>
              </div>

              <div style={S.certSection}>
                <h3 style={S.certSectionTitle}>Date & Time</h3>
                <p style={S.certSectionValue}>
                  {new Date(signedRecord.timestamp).toLocaleString("en-US", {
                    dateStyle: "full",
                    timeStyle: "long",
                  })}
                </p>
              </div>

              <div style={S.certSection}>
                <h3 style={S.certSectionTitle}>Authorities Verified</h3>
                <div style={S.certAuthList}>
                  {signedRecord.verifications.map((v, i) => (
                    <div key={i} style={S.certAuthItem}>
                      <span style={S.certAuthCheck}>✓</span>
                      <div>
                        <span style={S.certAuthType}>{v.authorityType}</span>
                        <span style={S.certAuthCite}>{v.citation}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={S.certDivider} />

              <div style={S.certCrypto}>
                <h3 style={S.certCryptoTitle}>Cryptographic Proof</h3>
                <CertRow label="Record ID" value={signedRecord.id} />
                <CertRow label="Document Hash" value={signedRecord.documentHash.value} />
                <CertRow label="Ed25519 Signature" value={signedRecord.signature!} />
                <CertRow label="Public Key" value={signedRecord.publicKey!} />
              </div>

              <div style={S.certFooter}>
                <p>
                  This certificate was generated by <strong>SignLex</strong> — the Signature Principle as code.
                </p>
                <p style={S.certFooterSub}>
                  Part of <em>A Naturalistic Jurisprudence</em> by Ahmed Allem.
                  Cryptographic attestation ensures this record cannot be forged, backdated, or altered.
                </p>
              </div>
            </div>

            <VerificationPanel record={signedRecord} />
          </div>
        )}
      </main>
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────

function StepIndicator({ current }: { current: Step }) {
  const steps: { key: Step; label: string }[] = [
    { key: "review", label: "Review" },
    { key: "verify", label: "Verify" },
    { key: "attest", label: "Sign" },
    { key: "certificate", label: "Certificate" },
  ];
  const currentIdx = steps.findIndex((s) => s.key === current);

  return (
    <div style={S.stepIndicator}>
      {steps.map((s, i) => {
        const done = i < currentIdx;
        const active = i === currentIdx;
        return (
          <div key={s.key} style={S.stepDot}>
            <div
              style={{
                ...S.stepDotCircle,
                background: done ? "#22c55e" : active ? "#1a1a1a" : "#e5e7eb",
                color: done || active ? "#fff" : "#9ca3af",
              }}
            >
              {done ? "✓" : i + 1}
            </div>
            <span
              style={{
                ...S.stepDotLabel,
                color: active ? "#1a1a1a" : "#9ca3af",
                fontWeight: active ? 600 : 400,
              }}
            >
              {s.label}
            </span>
            {i < steps.length - 1 && (
              <div style={{ ...S.stepDotLine, background: done ? "#22c55e" : "#e5e7eb" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function CertRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={S.certRow}>
      <span style={S.certRowLabel}>{label}</span>
      <code style={S.certRowValue}>{value.length > 56 ? value.slice(0, 56) + "..." : value}</code>
    </div>
  );
}

function VerificationPanel({ record }: { record: SignatureRecord }) {
  const [show, setShow] = useState(false);
  const result = show ? verifyRecord(record) : null;

  return (
    <div style={S.verifyPanel}>
      {!show ? (
        <button style={S.verifyPanelBtn} onClick={() => setShow(true)}>
          Run Verification Check
        </button>
      ) : result ? (
        <>
          <div
            style={{
              ...S.verifyPanelResult,
              background: result.valid ? "#f0fdf4" : "#fef2f2",
              borderColor: result.valid ? "#22c55e" : "#ef4444",
            }}
          >
            <span style={{ fontSize: 20, marginRight: 8 }}>{result.valid ? "✓" : "✗"}</span>
            <span style={{ fontWeight: 700, color: result.valid ? "#16a34a" : "#dc2626" }}>
              {result.valid ? "All Structural Checks Passed" : "Verification Failed"}
            </span>
          </div>
          <div style={S.verifyPanelChecks}>
            {result.checks.map((c, i) => (
              <div key={i} style={S.verifyPanelCheck}>
                <span style={{ color: c.passed ? "#22c55e" : "#ef4444", marginRight: 8, flexShrink: 0 }}>
                  {c.passed ? "✓" : "✗"}
                </span>
                <span style={{ fontSize: 13 }}>{c.message}</span>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif";
const MONO = "'SF Mono', 'Fira Code', 'Consolas', monospace";
const SCRIPT = "'Brush Script MT', 'Segoe Script', 'Dancing Script', cursive";

const S: Record<string, React.CSSProperties> = {
  root: { fontFamily: FONT, color: "#1a1a1a", background: "#f8f9fa", minHeight: "100vh" },
  loading: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100vh", gap: 16, color: "#666" },
  spinner: { width: 32, height: 32, border: "3px solid #e5e7eb", borderTopColor: "#1a1a1a", borderRadius: "50%", animation: "spin 0.8s linear infinite" },

  // Top bar
  topBar: { background: "#fff", borderBottom: "1px solid #e5e7eb", position: "sticky" as const, top: 0, zIndex: 10 },
  topBarInner: { maxWidth: 900, margin: "0 auto", padding: "12px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" },
  logoGroup: { display: "flex", alignItems: "center", gap: 12 },
  logo: { fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em" },
  logoDivider: { width: 1, height: 20, background: "#d1d5db" },
  logoSub: { fontSize: 14, color: "#6b7280" },

  // Step indicator
  stepIndicator: { display: "flex", alignItems: "center", gap: 0 },
  stepDot: { display: "flex", alignItems: "center", gap: 6 },
  stepDotCircle: { width: 28, height: 28, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 600 },
  stepDotLabel: { fontSize: 13, marginRight: 8 },
  stepDotLine: { width: 32, height: 2, marginRight: 8 },

  // Main
  main: { maxWidth: 900, margin: "0 auto", padding: "32px 24px 64px" },
  stepContainer: {},

  // Step header
  stepHeader: { display: "flex", gap: 16, marginBottom: 28, alignItems: "flex-start" },
  stepNumber: { width: 40, height: 40, borderRadius: 20, background: "#1a1a1a", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 700, flexShrink: 0 },
  stepTitle: { fontSize: 24, fontWeight: 700, margin: 0, lineHeight: 1.2 },
  stepDesc: { fontSize: 15, color: "#6b7280", margin: "4px 0 0", lineHeight: 1.5 },

  // AI warning
  aiWarning: { display: "flex", gap: 12, padding: "14px 18px", background: "#fef3c7", border: "1px solid #fbbf24", borderRadius: 10, marginBottom: 20, alignItems: "flex-start" },
  aiWarningIcon: { width: 24, height: 24, borderRadius: 12, background: "#f59e0b", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14, flexShrink: 0 },

  // Document
  documentFrame: { border: "1px solid #d1d5db", borderRadius: 10, overflow: "hidden", marginBottom: 24 },
  documentHeader: { background: "#f3f4f6", padding: "10px 20px", display: "flex", justifyContent: "space-between", borderBottom: "1px solid #d1d5db", fontSize: 12, fontWeight: 600, color: "#6b7280", letterSpacing: "0.04em" },
  documentHeaderLeft: {},
  documentHeaderRight: {},
  documentBody: { padding: "24px 28px", margin: 0, fontFamily: "'Georgia', 'Times New Roman', serif", fontSize: 14.5, lineHeight: 1.8, whiteSpace: "pre-wrap", maxHeight: 440, overflow: "auto", background: "#fff" },

  // Buttons
  primaryBtn: { display: "block", width: "100%", padding: "16px 24px", fontSize: 15, fontWeight: 600, color: "#fff", background: "#1a1a1a", border: "none", borderRadius: 10, cursor: "pointer", transition: "opacity 0.15s" },
  secondaryBtn: { padding: "14px 28px", fontSize: 14, fontWeight: 500, color: "#6b7280", background: "#fff", border: "1px solid #d1d5db", borderRadius: 10, cursor: "pointer" },
  signBtn: { flex: 1, padding: "16px 24px", fontSize: 16, fontWeight: 700, color: "#fff", background: "#16a34a", border: "none", borderRadius: 10, cursor: "pointer", transition: "opacity 0.15s" },
  btnRow: { display: "flex", gap: 12, marginTop: 24 },

  // Verify step
  verifyList: { display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 },
  verifyCard: { display: "flex", gap: 14, padding: "16px 18px", border: "2px solid", borderRadius: 10, cursor: "pointer", transition: "all 0.15s", alignItems: "flex-start" },
  verifyCheck: { width: 28, height: 28, borderRadius: 8, border: "2px solid #d1d5db", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 700, flexShrink: 0, color: "#fff", transition: "all 0.15s" },
  verifyCheckActive: { background: "#22c55e", borderColor: "#22c55e" },
  verifyContent: { display: "flex", flexDirection: "column", gap: 2 },
  verifyType: { fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#6b7280" },
  verifyCitation: { fontSize: 15, fontWeight: 600 },
  verifyNotes: { fontSize: 13, color: "#9ca3af" },
  verifyProgress: { height: 6, background: "#e5e7eb", borderRadius: 3, overflow: "hidden" },
  verifyProgressBar: { height: "100%", background: "#22c55e", borderRadius: 3, transition: "width 0.3s" },
  verifyProgressText: { fontSize: 13, color: "#6b7280", marginTop: 6 },

  // Attest step
  attestBox: { background: "#fff", border: "1px solid #d1d5db", borderRadius: 10, padding: "28px 32px", marginBottom: 28 },
  attestTitle: { fontSize: 18, fontWeight: 700, margin: "0 0 16px", textAlign: "center" },
  attestText: { fontSize: 15, lineHeight: 1.7 },
  attestList: { paddingLeft: 24, marginTop: 12 },
  attestSubList: { paddingLeft: 20, marginTop: 6, fontSize: 14, color: "#4b5563" },
  signatureArea: { marginBottom: 20 },
  signatureLabel: { display: "block", fontSize: 14, fontWeight: 600, marginBottom: 8, color: "#374151" },
  signatureInput: { width: "100%", padding: "14px 18px", fontSize: 22, fontFamily: SCRIPT, border: "2px solid", borderRadius: 10, outline: "none", boxSizing: "border-box", transition: "border-color 0.15s" },
  signatureHint: { fontSize: 13, color: "#f59e0b", marginTop: 6 },
  signaturePreview: { marginTop: 12, padding: "16px 24px", background: "#f9fafb", borderRadius: 8, borderBottom: "2px solid #1a1a1a", textAlign: "center" },
  signatureScript: { fontFamily: SCRIPT, fontSize: 36, color: "#1a1a1a" },
  attestConfirm: { display: "flex", gap: 12, alignItems: "flex-start", padding: "16px 18px", background: "#f9fafb", borderRadius: 10, cursor: "pointer", fontSize: 14, lineHeight: 1.5 },
  attestCheckbox: { width: 20, height: 20, marginTop: 2, accentColor: "#16a34a", cursor: "pointer", flexShrink: 0 },

  // Certificate
  certBanner: { display: "flex", gap: 16, padding: "20px 24px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12, marginBottom: 28, alignItems: "center" },
  certBannerIcon: { width: 48, height: 48, borderRadius: 24, background: "#22c55e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 700, flexShrink: 0 },
  certBannerTitle: { fontSize: 22, fontWeight: 700, margin: 0, color: "#16a34a" },
  certBannerSub: { fontSize: 14, color: "#4ade80", margin: "2px 0 0" },

  certificate: { background: "#fff", border: "1px solid #d1d5db", borderRadius: 12, padding: "40px 48px", marginBottom: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.04)" },
  certHeader: { textAlign: "center", marginBottom: 24 },
  certSeal: { display: "inline-flex", width: 72, height: 72, borderRadius: 36, border: "3px solid #1a1a1a", alignItems: "center", justifyContent: "center", marginBottom: 16 },
  certSealInner: { fontSize: 11, fontWeight: 800, letterSpacing: "0.1em", color: "#1a1a1a" },
  certTitle: { fontSize: 22, fontWeight: 700, margin: "0 0 4px" },
  certSubtitle: { fontSize: 14, color: "#9ca3af", margin: 0 },
  certDivider: { height: 1, background: "#e5e7eb", margin: "24px 0" },

  certSection: { marginBottom: 20 },
  certSectionTitle: { fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#9ca3af", margin: "0 0 6px" },
  certSectionValue: { fontSize: 15, margin: 0 },
  certSignerName: { fontSize: 20, fontWeight: 700, margin: 0 },
  certSignerRole: { fontSize: 15, color: "#4b5563", margin: "2px 0 0" },
  certSignerJurisdiction: { fontSize: 13, color: "#9ca3af", margin: "2px 0 0" },

  certSignatureBox: { padding: "16px 24px", borderBottom: "2px solid #1a1a1a", display: "inline-block" },
  certSignatureScript: { fontFamily: SCRIPT, fontSize: 36, color: "#1a1a1a" },

  certAuthList: { display: "flex", flexDirection: "column", gap: 8 },
  certAuthItem: { display: "flex", gap: 10, alignItems: "flex-start" },
  certAuthCheck: { color: "#22c55e", fontWeight: 700, fontSize: 16, marginTop: 1 },
  certAuthType: { fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#6b7280", marginRight: 8 },
  certAuthCite: { fontSize: 14, fontWeight: 500 },

  certCrypto: { background: "#f9fafb", borderRadius: 8, padding: "20px 24px", marginBottom: 24 },
  certCryptoTitle: { fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#9ca3af", margin: "0 0 12px" },
  certRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid #f3f4f6", gap: 16 },
  certRowLabel: { fontSize: 13, color: "#6b7280", flexShrink: 0 },
  certRowValue: { fontSize: 11, fontFamily: MONO, color: "#374151", textAlign: "right", wordBreak: "break-all" },

  certFooter: { textAlign: "center", fontSize: 13, color: "#9ca3af", lineHeight: 1.6 },
  certFooterSub: { marginTop: 4 },

  // Verification panel
  verifyPanel: { marginBottom: 32 },
  verifyPanelBtn: { width: "100%", padding: "14px", fontSize: 14, fontWeight: 600, color: "#1a1a1a", background: "#fff", border: "2px solid #1a1a1a", borderRadius: 10, cursor: "pointer" },
  verifyPanelResult: { display: "flex", alignItems: "center", padding: "14px 18px", border: "2px solid", borderRadius: 10, marginBottom: 12 },
  verifyPanelChecks: { display: "flex", flexDirection: "column", gap: 4 },
  verifyPanelCheck: { display: "flex", alignItems: "center", padding: "6px 0", borderBottom: "1px solid #f3f4f6" },
};
