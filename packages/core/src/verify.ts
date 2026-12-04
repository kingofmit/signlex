/**
 * Verification engine — validates that a SignatureRecord meets
 * the requirements of the Signature Principle.
 */

import type {
  SignatureRecord,
  VerificationResult,
  VerificationCheck,
  SignLexConfig,
} from "./types";
import { resolveConfig } from "./signature";

function check(
  name: string,
  passed: boolean,
  message: string,
): VerificationCheck {
  return { name, passed, message };
}

/**
 * Verify that a signature record is structurally valid.
 * This checks the record's fields — cryptographic verification
 * is handled by `@signlex/crypto`.
 */
export function verifyRecord(
  record: SignatureRecord,
  config?: SignLexConfig,
): VerificationResult {
  const resolved = resolveConfig(config);
  const checks: VerificationCheck[] = [];

  // Check: record has an ID
  checks.push(
    check("has-id", !!record.id, record.id ? "Record has an ID" : "Missing record ID"),
  );

  // Check: version is present
  checks.push(
    check(
      "has-version",
      !!record.version,
      record.version ? `Version: ${record.version}` : "Missing version",
    ),
  );

  // Check: document hash is present and valid
  const hasHash =
    !!record.documentHash?.algorithm && !!record.documentHash?.value;
  checks.push(
    check(
      "has-document-hash",
      hasHash,
      hasHash ? "Document hash present" : "Missing or incomplete document hash",
    ),
  );

  // Check: signer identity is complete
  const hasSigner =
    !!record.signer?.id && !!record.signer?.name && !!record.signer?.role;
  checks.push(
    check(
      "has-signer",
      hasSigner,
      hasSigner
        ? `Signed by: ${record.signer.name} (${record.signer.role})`
        : "Incomplete signer identity",
    ),
  );

  // Check: timestamp is valid ISO 8601
  // Strict: must match YYYY-MM-DDTHH:mm:ss format with optional ms and timezone
  const ISO_8601 =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
  let validTimestamp = false;
  if (record.timestamp && ISO_8601.test(record.timestamp)) {
    const parsed = Date.parse(record.timestamp);
    validTimestamp = !isNaN(parsed);
  }
  checks.push(
    check(
      "has-timestamp",
      validTimestamp,
      validTimestamp
        ? `Timestamp: ${record.timestamp}`
        : "Missing or invalid timestamp",
    ),
  );

  // Check: verifications present (if required)
  const hasVerifications =
    Array.isArray(record.verifications) && record.verifications.length > 0;
  if (resolved.requireVerifications) {
    checks.push(
      check(
        "has-verifications",
        hasVerifications,
        hasVerifications
          ? `${record.verifications.length} verification(s) recorded`
          : "No verification claims — the Signature Principle requires the signer to verify authorities",
      ),
    );
  }

  // Check: each verification claim has required fields
  if (hasVerifications) {
    for (let i = 0; i < record.verifications.length; i++) {
      const v = record.verifications[i];
      const validClaim = !!v.authorityType && !!v.citation && typeof v.verified === "boolean";
      checks.push(
        check(
          `verification-${i}`,
          validClaim,
          validClaim
            ? `[${v.authorityType}] ${v.citation}: ${v.verified ? "verified" : "NOT verified"}`
            : `Verification claim ${i} is incomplete`,
        ),
      );
    }
  }

  // Check: cryptographic signature (if required)
  if (resolved.requireCryptoSignature) {
    const hasCrypto = !!record.signature && !!record.publicKey;
    checks.push(
      check(
        "has-crypto-signature",
        hasCrypto,
        hasCrypto
          ? "Cryptographic signature present"
          : "Missing cryptographic signature or public key",
      ),
    );
  }

  return {
    valid: checks.every((c) => c.passed),
    checks,
  };
}
