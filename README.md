# Fältkedja

SRC blockchain prototype platform. Phase 1 of the Blockchain Exploration and Validation Stream at the Swedish Red Cross (SRC), October 2026 to March 2027.

## Purpose

This placement establishes a six-month blockchain exploration and validation stream within the humanitarian impact area of the technology strategy. It is designed to answer one question with evidence built on SRC's own operational problems: should blockchain become a work stream that SRC offers, and if so, where, how and with whom? Phase 1 tests blockchain against SRC's own problems (ToR section 2). Phase 2 is out of scope for this repo.

Source of truth for scope, problems and wording: [docs/tor.md](docs/tor.md). Design decisions and evidence: [docs/mvp-report.md](docs/mvp-report.md). Weekly status: [docs/progress.md](docs/progress.md).

## Layout

```
faltkedja/
  README.md
  docs/product.md       product definition, conventions, order of work
  docs/tor.md           Terms of Reference, source of truth
  docs/progress.md      done, next, open questions
  docs/mvp-report.md    decisions, criteria, beyond the ToR
  packages/contracts/   Solidity contracts (Foundry), Base Sepolia
  packages/relayer/     Node and Express relayer, users never pay gas
  packages/ai/          AI service with a swappable provider
  packages/identity/    identity and signature layer, Neuro and local mock
  apps/web/             Next.js web app, modules as tabs, public verifier
```

## Stack

Solidity 0.8.x, Foundry, OpenZeppelin AccessControl, Base Sepolia (testnet only). viem. Relayer: Node, Express. Web: Next.js App Router, TypeScript, Tailwind v4. AI service: Node, provider interface with an Anthropic implementation. pnpm workspaces.

## Demo script

(to be written in step 11)

1. Publish a message, verify it, catch a fake, revoke.
2. Run a cash distribution.
3. Move a supply item.
4. Register a protection notification.
