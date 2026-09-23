# MVP Report

Phase 1 of the Blockchain Exploration and Validation Stream at the Swedish Red Cross. Product Owner: Eylül Balcılar. Innovation lead: Melanie Rideout.

This report collects, at the time each decision is made, every design decision that touches data protection or humanitarian principles, the evidence gathered against the seven criteria in the ToR (section 5), and everything built beyond the ToR. Scope, wording and claims follow `docs/tor.md`.

## Shared infrastructure

Contract set with role management, relayer, web app, public verifier, AI service, identity and signature layer, environmental counter.

### Data protection decisions

- 2026-09-23, roles on-chain are wallet addresses only. The roles contract stores which address holds which role (admin, communicator, logistics, programme, partner society). Names, emails and any link between an address and a person stay off-chain.
- 2026-09-23, meta transactions carry the signer's address on-chain. The relayer pays gas, but the forwarder verifies the user's signature and the registry records the signing address, not the relayer. This is needed so a record proves which authorised role acted. It means an SRC staff address is visible on a public ledger; the address is pseudonymous and the mapping to a person is kept off-chain.

### Humanitarian principles decisions

- 2026-09-23, the relayer is not a trusted party. Because the forwarder checks signatures on-chain, SRC (or whoever runs the relayer) cannot write a record in a communicator's name without that communicator's signature. Independence of each role's record from the operator of the infrastructure is a precondition for the public verifier to be trusted by third parties.

## Verified Messages (ToR 2.1)

### Data protection decisions

(none yet)

### Humanitarian principles decisions

(none yet)

## Cash Trail (ToR 2.2)

### Data protection decisions

(none yet)

### Humanitarian principles decisions

(none yet)

## Supply Trail (ToR 2.4)

### Data protection decisions

(none yet)

### Humanitarian principles decisions

(none yet)

## White Flag Register (ToR 2.3)

### Data protection decisions

(none yet)

### Humanitarian principles decisions

(none yet)

## Problem Portfolio

### Data protection decisions

(none yet)

### Humanitarian principles decisions

(none yet)

## Pro Bono Board

### Data protection decisions

(none yet)

### Humanitarian principles decisions

(none yet)

## Reporting

### Data protection decisions

(none yet)

### Humanitarian principles decisions

(none yet)

## Admin dashboard

### Data protection decisions

(none yet)

### Humanitarian principles decisions

(none yet)

## Beyond the ToR

Product Owner decisions that go beyond the ToR scope. Copied from `docs/product.md`.

* Four modules built, where the ToR scopes Phase 1 as one MVP (2.1) plus a written assessment or lightweight prototype of the second-ranked problem.
* Pro Bono Board: the ToR lists pro bono programme coordination as out of scope and only defines the assignment structure (context, expected outcome, skills required, effort, deadline). Professional pool, matching, onboarding status and impact counter are additions.
* RAG in the admin dashboard: the ToR lists internal RAGs as out of scope and covered by the AI placements. This RAG is limited to this stream's own documents.
* Portfolio status values (assessed / building / testing / validated / invalidated) are the PO's; the ToR says built, tested or dropped.
* AI features not named in the ToR: draft and multilingual suggestions, natural language queries, White Flag text check, portfolio scoring and similar-entry lookup, pro bono matching and normalisation, PDF export.
* Neuro sandbox used as the comparison track: the Cash Trail distribution flow is also run on Neuro (state machines, tokens, wallet) so criterion 3 (comparison with conventional alternatives) is measured with real data, same flow on Base Sepolia and on Neuro, footprint and duration side by side.
* Ecosystem partners beyond Neuro and Enclave (AI Institutet, BloXcel, Blockchain Sweden, Kaupr, HyperMind Network, Sullis) appear only in the support network field and in the MVP report (responsible AI review, production roadmap, showcase), never as product claims.

## Seven criteria

Each MVP is evaluated against the criteria in ToR section 5. Scores and evidence are recorded here per module once testing starts.

| Criterion | Evidence |
| --- | --- |
| 1. Problem fit | (pending) |
| 2. Technical feasibility | (pending) |
| 3. Comparison with conventional alternatives | (pending) |
| 4. Environmental footprint | (pending) |
| 5. Data protection | (pending) |
| 6. Alignment with humanitarian principles | (pending) |
| 7. Operational readiness of the organisation to adopt it | (pending) |

## AI hosting

Prototype: the AI service calls the Anthropic API through a provider interface, so the provider can be swapped without touching the modules.

Target: a Swedish sovereign cloud or a self-hosted model, in line with SRC's AI strategy (ToR 8.1 and section 9, tools and environment). The decision on Nibo, sovereign cloud or self-hosted is pending at SRC.

Every AI output in the product is labelled as a suggestion. Nothing is written on-chain without human confirmation.
