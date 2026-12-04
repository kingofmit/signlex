# Contributing to SignLex

Thank you for your interest in contributing to SignLex.

## Getting Started

1. Clone the repository: `git clone https://github.com/kingofmit/signlex.git`
2. Install dependencies: `pnpm install`
3. Build all packages: `pnpm build`
4. Run all tests: `pnpm test`

## Project Structure

SignLex is a monorepo with packages in `packages/`:

| Package | Description |
|---------|-------------|
| `@signlex/core` | Signature verification engine for AI-assisted legal output |

## Development

```bash
pnpm dev        # Watch mode
pnpm test       # Run tests
pnpm lint       # Lint
pnpm build      # Production build
```

## Pull Requests

- Fork the repo and create a feature branch
- Write tests for new functionality
- Ensure all tests pass: `pnpm test`
- Submit a PR with a clear description

## Code Style

- TypeScript strict mode
- No `any` types
- Prefer explicit return types on exported functions

## Reporting Issues

Open an issue on GitHub with steps to reproduce.

## Security

Report security vulnerabilities to allem.ahmed@gmail.com. Do not open a public issue.
