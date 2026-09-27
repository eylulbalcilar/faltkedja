# Fältkedja

A platform built for the Swedish Red Cross: official messages, cash assistance, supply logistics and protected sites as records that anyone can verify without asking SRC. Public test network only, no production systems, no beneficiary data.

Design decisions and evidence: [docs/mvp-report.md](docs/mvp-report.md). Comparison with conventional alternatives: [docs/comparison.md](docs/comparison.md). Field test protocol: [docs/field-test.md](docs/field-test.md). Progress log: [docs/progress.md](docs/progress.md). Running and continuing the work: [docs/handover.md](docs/handover.md). Product definition and conventions: [docs/product.md](docs/product.md). Technical documentation and project proposal: [docs/proposal.md](docs/proposal.md). Scope, problems and wording follow the Terms of Reference, which the Product Owner holds outside this repository.

## Layout

```
faltkedja/
  README.md
  docs/                 product definition, progress, MVP report, handover
  packages/contracts/   Solidity contracts (Foundry), Base Sepolia
  packages/relayer/     Node and Express relayer, users never pay gas
  packages/ai/          AI service with a swappable provider
  packages/identity/    identity and signature layer, Neuro and local mock
  apps/web/             Next.js web app, modules as tabs, public verifier, admin dashboard
```

## Stack

Solidity 0.8.28, Foundry, OpenZeppelin (AccessControl, ERC2771 meta transactions), Base Sepolia. viem. Relayer: Node, Express. Web: Next.js App Router, TypeScript, Tailwind v4. AI service: provider interface with an Anthropic implementation and a mock. Identity: Neuro Agent API with a local mock. pnpm workspaces.

## Quick start

See [docs/handover.md](docs/handover.md) for the environment files. Then, in two terminals:

```bash
cd packages/relayer && corepack pnpm dev
```

```bash
cd apps/web && corepack pnpm dev --port 3100
```

Open `http://localhost:3100`.

## Demo script

About twenty minutes, in this order (rehearsed on 2026-09-24; each AI call takes ten to twenty seconds, each ledger write ten to twenty seconds to confirm). One browser key holding all five roles is enough for a demonstration; in use, each role sits with a different person. The key is created from the wallet button in the header and granted roles by the admin (see the handover).

### 1. Verified Messages (five minutes)

1. Messages tab. Write a short official message, for example "Shelter opens 18:00 at Storgatan school, bring ID." Optionally press Draft with AI on a brief and note the suggestion label.
2. Press Publish, read the confirm dialog (hash, short code, role), confirm. Watch the three steps: signed in browser, sent to relayer, recorded on-chain. Note the short code.
3. Public verifier, in a private window or on a phone. Paste the exact text: Authentic, with role and time. Change one character, paste again: Not found. Type the short code instead: Found, with the official text.
4. Back on the Messages tab, press Revoke on the message, confirm. On the verifier the same text now returns Revoked, with both times. The record stays.

### 2. Cash Trail (six minutes)

1. Cash tab. Open a distribution: reference, currency, allocated amount. Confirm. The allocation is on the ledger; the reference and currency are off-chain.
2. Record a financial service provider step with a provider name and transfer reference. Confirm.
3. Record a recipient step: amount, batch label, and the recipient reference in the box marked off-chain. Point out that the confirm dialog shows a payload hash and no recipient data; the record goes to the identity vault.
4. Press Check for anomalies with AI. Read the verdict as a suggestion for a reviewer. Ask a question in the box, for example how much has reached recipients.
5. Public verifier, cash section: enter the reference. The steps appear with amounts and times, never with a person.

### 3. Supply Trail (four minutes)

1. Supply tab. Register an item: reference, description, quantity, planned route with two stops. Confirm.
2. Hand over to a second address (a partner society or logistics holder) at the first stop. The transfer shows as pending until the receiver accepts; a hand over is never one party's word.
3. As the receiver, accept. Hand onward to the distribution point and accept again. The custody timeline shows two accepted transfers with locations.
4. Press Compare plan and actual with AI: consistent, or which stop is missing or out of order.

### 4. White Flag Register (four minutes)

1. White Flag tab. Draft a protection notification for a site with a deliberately weak text (a person's name, a loaded phrase). Press Check text with AI: the check names the problems against the requirements and suggests a neutral text. Use it.
2. Register. The confirm dialog shows the legal identity signature made by the identity layer. Confirm.
3. Check the status at a moment before the validity period (not yet valid) and now (active). On the public verifier the signature is verified locally with the identity's public key.
4. Withdraw. Status now: withdrawn; status at a moment during validity: still active. History is kept.

### 5. Admin dashboard (one minute)

Admin tab: the criteria matrix from the portfolio, the environmental counter with its assumptions and the transactions just made, the system status, who holds which role, and a question over the programme documents with its sources beside the answer.

## Tests

`forge test` in `packages/contracts`; `corepack pnpm test` in `packages/relayer`, `packages/ai`, `packages/identity` and `apps/web`; `corepack pnpm exec next build` in `apps/web`.
