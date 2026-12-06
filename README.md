<p align="center">
  <img src=".github/SignLex.png" alt="SignLex" />
</p>

<p align="center">
  <strong>Cryptographic proof that a human signed off on AI-generated legal output.</strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/org/signlex"><img src="https://img.shields.io/npm/v/@signlex/core?label=npm&color=teal" alt="npm" /></a>
  <a href="https://doi.org/10.5281/zenodo.24882717"><img src="https://zenodo.org/badge/DOI/10.5281/zenodo.24882717.svg" alt="DOI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License" /></a>
  <img src="https://img.shields.io/badge/typescript-strict-blue" alt="TypeScript" />
  <img src="https://img.shields.io/badge/tests-65%20passing-brightgreen" alt="Tests" />
</p>

<p align="center">
  <a href="https://naturalisticjurisprudence.com/projects/signlex" rel="noopener">Website</a> &middot;
  <a href="#install">Install</a> &middot;
  <a href="#quick-start">Quick Start</a> &middot;
  <a href="#examples">Examples</a> &middot;
  <a href="./paper/paper.md">Paper</a>
</p>

---

SignLex implements the **Signature Principle** from [*A Naturalistic Jurisprudence*](https://naturalisticjurisprudence.com) (Vol. I, Ch. 13):

> *"No judicial act issues unless a judge has read it, verified its authorities, and adopted its reasons as the judge's own."*

As AI-assisted legal drafting becomes prevalent, the gap between generation and accountability widens. SignLex closes that gap. For any AI-generated legal document — brief, order, memo, contract — SignLex records:

1. **WHAT** was produced (SHA-256 hash of the document)
2. **WHO** signed it (identity of the human reviewer)
3. **WHEN** they signed (ISO 8601 timestamp)
4. **WHAT THEY VERIFIED** (enumerated authority checks)

All bound together by **Ed25519 digital signatures** and an **append-only hash chain**.

## Install

```bash
npm install @signlex/core @signlex/crypto @signlex/log
```

For React applications:

```bash
npm install @signlex/react
```

## Quick Start

```typescript
import { AuditLog } from "@signlex/log";
import { generateKeyPair } from "@signlex/crypto";

// 1. Generate a keypair for the signer
const keyPair = generateKeyPair();

// 2. Create an audit log
const log = new AuditLog();

// 3. Sign an AI-generated document
const record = log.sign(
  {
    document: aiGeneratedBrief,
    documentLabel: "Motion to Dismiss",
    signer: {
      id: "bar-NY-287431",
      name: "Sarah Chen",
      role: "Attorney",
      jurisdiction: "us-ny",
    },
    verifications: [
      {
        authorityType: "case",
        citation: "Ashcroft v. Iqbal, 556 U.S. 662 (2009)",
        verified: true,
      },
      {
        authorityType: "rule",
        citation: "Fed. R. Civ. P. 12(b)(6)",
        verified: true,
      },
    ],
  },
  keyPair,
);

// 4. Verify the record
const result = log.verify(record.id);
console.log(result.valid);       // true
console.log(result.cryptoValid); // true

// 5. Verify the chain
console.log(log.verifyChain()); // -1 (valid)
```

## Packages

| Package | Description |
|---------|-------------|
| [`@signlex/core`](./packages/core) | Types, signature record creation, and structural verification |
| [`@signlex/crypto`](./packages/crypto) | Ed25519 signing, SHA-256 hashing, tamper-evident hash chains |
| [`@signlex/log`](./packages/log) | Append-only audit log with query, filter, and chain verification |
| [`@signlex/react`](./packages/react) | React hooks (`useSign`, `useVerify`, `useAuditLog`) for sign-off workflows |

### Architecture

```
@signlex/core          zero dependencies — runs anywhere
    ↓
@signlex/crypto        depends on core — Node.js crypto
    ↓
@signlex/log           depends on core + crypto
    ↓
@signlex/react         depends on all — peer dep on React 18+/19+
```

## Examples

### CLI Demos

```bash
# Quick SDK overview
npx tsx demo.ts

# Use case: Law firm AI brief review (associate + partner sign-off)
npx tsx examples/01-law-firm.ts

# Use case: Court e-filing system (judge attestation required)
npx tsx examples/02-court-filing.ts

# Use case: Corporate AI contract risk analysis
npx tsx examples/03-contract-review.ts
```

### React Demo

A full interactive sign-off experience with four steps: **Review → Verify Authorities → Attestation & Signature → Certificate**.

```bash
cd examples/react-demo
npm install
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173).

## How It Works

### Sign

```typescript
import { AuditLog } from "@signlex/log";
import { generateKeyPair } from "@signlex/crypto";

const log = new AuditLog();
const keyPair = generateKeyPair();

const record = log.sign({ document, signer, verifications }, keyPair);
// → SignatureRecord with Ed25519 signature, document hash, chain link
```

### Verify

```typescript
const result = log.verify(record.id);
// → { valid: true, cryptoValid: true, checks: [...] }
```

### Tamper Detection

```typescript
import { hashDocument, verifyDocumentHash } from "@signlex/crypto";

const hash = hashDocument(originalDocument);
verifyDocumentHash(originalDocument, hash); // true
verifyDocumentHash(tamperedDocument, hash); // false
```

### Hash Chain

Every record links to the previous one. Altering or removing any record breaks the chain.

```typescript
const r1 = log.sign(doc1Options, keyPair);
const r2 = log.sign(doc2Options, keyPair); // auto-chains to r1
const r3 = log.sign(doc3Options, keyPair); // auto-chains to r2

log.verifyChain(); // -1 (valid)
```

### React

```tsx
import { SignLexProvider, useSign, useVerify } from "@signlex/react";

function App() {
  return (
    <SignLexProvider keyPair={keyPair}>
      <SignOffWorkflow />
    </SignLexProvider>
  );
}

function SignOffWorkflow() {
  const { sign, record } = useSign({
    document: aiDraft,
    signer: judge,
    verifications: checkedAuthorities,
  });

  return <button onClick={sign}>Sign Off</button>;
}
```

## Use Cases

**Law Firms** — Attorney reviews AI-drafted brief, verifies every cited authority, signs off. The firm can prove to the court that a human checked the cites.

**Courts** — E-filing system requires a SignLex attestation before docketing any AI-assisted order. The judge's verification record proves they read it, checked the citations, and adopted the reasoning.

**Corporate Legal** — In-house counsel reviews AI contract analysis, verifies risk ratings against internal policy, makes an independent legal judgment. The board gets a tamper-proof audit trail.

## The Signature Principle

SignLex is the reference implementation of a philosophical framework published in *A Naturalistic Jurisprudence*, an 8-volume book series on AI, law, and human judgment by [Ahmed Allem](https://kingallem.com) and [Freedom Cheteni, PhD](https://orcid.org/0009-0006-3507-0094).

The central claim: **judgment requires a human who can answer for it.** A judge's order carries force because a specific person — identifiable, accountable, and jurisdictionally empowered — has adopted its reasoning. SignLex makes this enforceable in code.

The research paper is available in [`paper/paper.md`](./paper/paper.md) (JOSS format).

## Development

```bash
git clone https://github.com/kingofmit/signlex.git
cd signlex
pnpm install
pnpm build
pnpm test
```

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## Security

See [SECURITY.md](./SECURITY.md).

## License

[MIT](./LICENSE) &copy; 2026 Ahmed Allem
