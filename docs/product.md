# Fältkedja

SRC blockchain prototype platform. Phase 1 of the Blockchain Exploration and Validation Stream at the Swedish Red Cross (SRC), October 2026 to March 2027. Product Owner: Eylül Balcılar. Innovation lead: Melanie Rideout.

Source of truth for scope, problems, wording and claims: the Terms of Reference, held by the Product Owner outside this repository (a local copy at `docs/tor.md` is ignored by git). Never add problems, benefits, names or claims that are not in it. Anything that goes beyond the ToR is a Product Owner decision and must be listed under "Beyond the ToR" in `docs/mvp-report.md`.

## Goal

One working prototype platform that tests blockchain against SRC's own problems (the problems the ToR lists), so that SRC can say yes or no to blockchain as a work stream with evidence. Phase 2 (joint SRC and UNICEF Office of Innovation) is out of scope for this repo.

## Conventions

* No em dashes anywhere: files, comments, commits, docs or UI text. Use commas, colons, parentheses or separate sentences.
* No personal data on-chain. Recipient identity, names, contact details and locations of individuals stay off-chain.
* Every design decision touching data protection or humanitarian principles is written down in `docs/mvp-report.md` at the time it is made.
* Testnet only (Base Sepolia). No production systems, no beneficiary data.
* Every AI output in the product is labelled as a suggestion. Nothing is written on-chain without human confirmation.
* `docs/progress.md` is updated after every step: done, next, open questions. It is the source for the weekly update to Melanie.
* Every contract, function, endpoint and component gets a short comment saying what it does and why it exists, written for a reader who is learning the stack.
* Commit messages: imperative, one line. One commit per step in the order of work.

## Product

Shared infrastructure:

* One contract set with role management: SRC admin, communicator, logistics, programme, partner society.
* One relayer (users never pay gas).
* One web app; modules are tabs.
* One public verifier: anyone can verify a message, a cash distribution step, a supply item custody transfer or a protection notification from the same screen without contacting SRC.
* One AI service with a swappable provider. Prototype uses the Anthropic API. Documented target: Swedish sovereign cloud or self-hosted model, in line with SRC's AI strategy.
* Environmental counter: measured footprint per transaction (network, gas, estimated energy), shown live in the admin dashboard.
* Identity and signature layer with a swappable provider (`packages/identity`): Neuro implementation (verified legal identities, legally binding signatures, KYC/KYB for partner societies and financial service providers) and a local mock. Anchoring stays on Base Sepolia; Neuro is the identity and signature layer, never the ledger. Neuro is named in the ToR as technical mentor and bench capacity (as technical mentor and bench capacity).
* Support network field on Problem Portfolio entries and Pro Bono Board assignments (the ToR's assignment structure: problem, owner, support network, feedback loop). Values from the FIRSTBLOCK-ATHON ecosystem: Neuro, Enclave, FIRSTBLOCK-ATHON mentors, AI Institutet, BloXcel, Blockchain Sweden, Kaupr, Netlight.

Modules (the ToR problem each one serves in brackets):

* Verified Messages (verified crisis communication): sign, publish, revoke; proof anchored on-chain; public verifier returns authentic / revoked / not found with signing role and time; low-bandwidth short code; AI fake message detection, draft and multilingual suggestions.
* Cash Trail (cash and voucher assistance): allocation, financial service provider, partner, recipient steps as tamper-proof time-stamped events for authorised parties; recipient identity off-chain; AI anomaly detection (duplicates, unusual routing, delays), donor-ready report, natural language queries.
* Supply Trail (supply distribution), code name supplyTrail: custody transfers from warehouse through partners to distribution points as a shared append-only record; AI flags planned vs actual inconsistencies and forecasts shortages.
* White Flag Register (protection of sites and personnel): protected status and notifications for sites, teams and convoys on a shared ledger, independently verifiable; entry point compatible with the Japanese Red Cross White Flag Protocol, not a reimplementation; AI notification text check against the requirements in the ToR.
* Problem Portfolio: living registry of the ToR's problems plus new ones. Fields: title, description, owner, hypothesis, MVP scope, priority, status (assessed / building / testing / validated / invalidated). The seven criteria scores attach to portfolio entries. AI preliminary scoring and similar-entry lookup.
* Pro Bono Board: assignment entry (context, expected outcome, skills required, estimated hours, deadline, submitting colleague); professional pool (skills, availability, source: Netlight bench, Neuro bench, independent; onboarding status); matching and status tracking; impact counter. This stream is seeded as the first assignment. AI matching and assignment text normalisation.
* Reporting: weekly update and monthly management summary from the progress file and dashboard data, markdown and PDF. AI summaries.
* Admin dashboard: per portfolio entry, score against the seven ToR criteria (problem fit, technical feasibility, comparison with conventional alternatives, environmental footprint, data protection, humanitarian principles, operational readiness) and go/no-go status. RAG over the ToR, portfolio entries and progress file.

## Beyond the ToR (Product Owner decisions, to be stated in the MVP report)

* Four modules built, where the ToR scopes Phase 1 as one MVP (verified crisis communication) plus a written assessment or lightweight prototype of the second-ranked problem.
* Pro Bono Board: the ToR lists pro bono programme coordination as out of scope and only defines the assignment structure (context, expected outcome, skills required, effort, deadline). Professional pool, matching, onboarding status and impact counter are additions.
* RAG in the admin dashboard: the ToR lists internal RAGs as out of scope and covered by the AI placements. This RAG is limited to this stream's own documents.
* Portfolio status values (assessed / building / testing / validated / invalidated) are the PO's; the ToR says built, tested or dropped.
* AI features not named in the ToR: draft and multilingual suggestions, natural language queries, White Flag text check, portfolio scoring and similar-entry lookup, pro bono matching and normalisation, PDF export.
* Neuro sandbox used as the comparison track: the Cash Trail distribution flow is also run on Neuro (state machines, tokens, wallet) so the comparison with conventional alternatives is measured with real data, same flow on Base Sepolia and on Neuro, footprint and duration side by side.
* Ecosystem partners beyond Neuro and Enclave (AI Institutet, BloXcel, Blockchain Sweden, Kaupr, HyperMind Network, Sullis) appear only in the support network field and in the MVP report (responsible AI review, production roadmap, showcase), never as product claims.

## Neuro integration rules

* Neuro Agent API endpoints in scope: accounts, authentication, legal identities, contracts, tokens, state machines, wallet, storage, messaging, cryptography. Use only what a module needs.
* Recipient identity and any personal data stay in Neuro storage or the off-chain database, never on Base Sepolia.
* Every Neuro call goes through the provider interface so the platform runs with the local mock when the sandbox is unavailable.
* Sandbox access and credentials are the Product Owner's. Calls that create identities, tokens or contracts are made only with her go-ahead.

## Stack

Solidity 0.8.x, Foundry, OpenZeppelin AccessControl, Base Sepolia. viem. Relayer: Node, Express. Web: Next.js App Router, TypeScript, Tailwind v4. AI service: Node, provider interface with an Anthropic implementation. pnpm workspaces.

## Layout

```
faltkedja/
  README.md
  docs/product.md
  docs/progress.md
  docs/mvp-report.md
  packages/contracts/
  packages/relayer/
  packages/ai/
  packages/identity/
  apps/web/
```

## Order of work

1. Repo setup: structure, this file, ToR in markdown, progress file.
2. Contracts: shared roles, then one registry per module, Foundry tests, deploy scripts, Base Sepolia deploy.
3. Relayer: signature verification, on-chain writes, endpoints per module. 3b. Identity layer: provider interface, local mock, Neuro implementation against the sandbox.
4. Web app shell: auth by role, module tabs, shared components.
5. Verified Messages end to end, including public verifier and AI flag.
6. Cash Trail.
7. Supply Trail.
8. White Flag Register.
9. Problem Portfolio, Pro Bono Board, Reporting.
10. Environmental counter and admin dashboard with criteria scores.
11. MVP report, README with demo script (publish a message, verify it, catch a fake, revoke; run a cash distribution; move a supply item; register a protection notification), handover package.

Work proceeds in this order, one commit per step.
