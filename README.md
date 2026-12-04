<p align="center">
  <img src=".github/SignLex.png" alt="SignLex" />
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License" /></a>
  <img src="https://img.shields.io/badge/typescript-strict-blue" alt="TypeScript" />
</p>

<p align="center">
  <a href="https://naturalisticjurisprudence.com/projects/signlex">Website</a> &middot;
  <a href="./CONTRIBUTING.md">Contributing</a>
</p>

The Signature Principle as open-source code.

Part of [A Naturalistic Jurisprudence](https://naturalisticjurisprudence.com) by [Ahmed Allem](https://kingallem.com).

## Quick Start

```bash
pnpm install
pnpm build
pnpm test
```

## Packages

| Package | Description |
|---------|-------------|
| [`@signlex/core`](./packages/core) | Signature verification engine — types, record creation, structural validation |
| [`@signlex/crypto`](./packages/crypto) | Cryptographic attestation — Ed25519 signatures, SHA-256 hashing, hash chains |
| [`@signlex/log`](./packages/log) | Append-only audit log with query/filter and chain integrity verification |
| [`@signlex/react`](./packages/react) | React hooks and components for sign-off workflows |

## Paper

The research paper is in `paper/paper.md` (JOSS format).

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

[MIT](./LICENSE) &copy; 2026 Ahmed Allem
