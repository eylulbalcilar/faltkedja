# Fältkedja: technical documentation and project proposal

Prepared by Eylül Balcılar, Product Owner, for Melanie Rideout, Innovation lead, Swedish Red Cross. Written 2026-09-27 at the end of the Phase 1 build of the Blockchain Exploration and Validation Stream (October 2026 to March 2027, Terms of Reference of September 2026).

This document does two things. Sections 1 to 5 describe what was built, how it works and what evidence it has produced, in enough technical detail that an engineer can take it over and a manager can defend a decision built on it. Sections 6 to 8 set out what the stream needs if SRC takes it forward: teams, roles, resources, roadmap, gates and risks. Effort is given in bands, roles as a role and a responsibility. Everything in the ToR is marked as such; everything the ToR does not name is marked as a new ask. No costs in money are given; those depend on sourcing decisions that are SRC's.

Companion documents in the repository: `docs/product.md` (product definition), `docs/mvp-report.md` (decisions and criteria evidence), `docs/comparison.md` (criterion 3), `docs/field-test.md` (usability protocol), `docs/handover.md` (operations), `docs/progress.md` (log). The Terms of Reference are held by the Product Owner outside the repository.

## 1. Executive summary

The ToR asks one question: should blockchain become a work stream that SRC offers, and if so, where, how and with whom. Phase 1 was scoped as one MVP for verified crisis communication plus a written assessment or lightweight prototype of the second-ranked problem.

What exists at the end of the build is one platform, Fältkedja, with four field modules working end to end on a public test network (Verified Messages, Cash Trail, Supply Trail, White Flag Register), three programme office modules (Problem Portfolio, Pro Bono Board, Reporting), an admin dashboard with the seven criteria and a live environmental counter, and one public verifier that anyone can use without contacting SRC. Every write is signed by the person holding the role, relayed so nobody pays for gas, and confirmed in one dialog. Every AI output is labelled as a suggestion. No personal data is on the ledger.

The evidence so far, against the ToR's seven criteria:

- Problem fit and technical feasibility are demonstrated for all four ToR problems: publish, verify, catch a changed word, revoke; a cash distribution with a provider step and a recipient step whose record lives in protected storage; a supply item through two custody transfers accepted by two different parties; a protection notification signed with a verified legal identity and checked by a third party.
- The environmental cost question, a blocker for blockchain in the organisation, has a measured answer: 36 transactions since deployment used 4.9 million gas and an estimated 5.5 Wh in total under sourced assumptions, about 0.15 Wh per transaction, the order of magnitude of a few emails.
- Data protection and humanitarian principles decisions were taken and written down as each module was built; the design keeps identity, content and locations of people off the ledger and keeps verification independent of SRC and of whoever runs the infrastructure.
- Comparison with conventional alternatives is written per module and one alternative ledger (the Neuro sandbox) was measured on the same cash flow. Operational readiness and the organisation's side of the comparison (how long today's processes take) remain open, because they need named problem owners and field tests.

The recommendation of this document is not yet a go or a no-go on blockchain as a work stream; the ToR places that decision at month 6, after Phase 2. The recommendation is narrower and can be acted on now: name the problem owners, run the two field tests, fill the comparison blanks, take the AI hosting and key management decisions, and take the Phase 1 go or no-go at month 3 on that basis. Section 6 lists what that needs. Section 7 shows the path from there to Phase 2 with UNICEF and, if the case is proven, to production with professional partners without restarting.

## 2. What was built

### 2.1 Against the ToR deliverables

| ToR deliverable (section 6) | Status | Where |
| --- | --- | --- |
| Detailed problem portfolio 2.1 to 2.6 with prioritisation and validation framework | Done as a living module: six entries, seven criteria scores on four, status per entry | Problem Portfolio tab; `apps/web/seed/portfolio.json` |
| Verified crisis communication MVP with source code, architecture documentation and test results | Done and demonstrated on Base Sepolia | Verified Messages module; this document; `docs/mvp-report.md` |
| Interim validation report | This document together with `docs/mvp-report.md` and `docs/comparison.md` | `docs/` |
| Phase 2 plan agreed with UNICEF | Not started; outside this platform, depends on the partnership being formalised | Section 7 below gives the plan on SRC's side |
| Reusable assignment structure for the pro bono professional model | Done: assignment entry with context, expected outcome, skills, effort, deadline; this stream seeded as the first assignment | Pro Bono Board tab |
| Weekly written progress update and monthly review | Progress log kept after every step; drafting of both reports built into the Reporting tab | `docs/progress.md`; Reporting tab |

Beyond the ToR, by Product Owner decision and listed as such in the MVP report: four modules built instead of one plus an assessment; the Pro Bono Board's professional pool, matching and impact counter; a question box over the stream's own documents; additional AI features; the Neuro comparison track. These are additions to the evidence base, not to the claims.

### 2.2 The modules

Field operations, each anchored on the ledger:

- Verified Messages (ToR 2.1). A communicator signs and publishes a message; only its hash goes on the ledger. Anyone pastes the text or types an eight-character short code on the public verifier and gets authentic, revoked or not found, with the signing role and the time. Revocation keeps the record. AI suggests a draft, a translation and a fake message check; none of them decide anything.
- Cash Trail (ToR 2.2). A distribution is opened with an allocation; the financial service provider, partner and recipient steps are recorded as time-stamped events, each signed by the party that performed it. The recipient record goes to protected off-chain storage and only a salted hash of its reference is anchored. AI suggests anomalies, a donor-ready report and answers to natural language questions from the public view only.
- Supply Trail (ToR 2.4). Logistics registers an item with a planned route; custody moves in two steps, hand over and accept, so no party can move custody alone. Anyone follows the custody on the verifier. AI compares plan and actual and forecasts shortages, as suggestions.
- White Flag Register (ToR 2.3). Programme staff register a protection notification for a site, team or convoy with a validity period. The notification hash is signed with the organisation's legal identity in the identity layer and anchored with a programme role's key, two independent proofs. The verifier answers whether the entity was under registered protection at any given moment. The registry is an entry point compatible with the Japanese Red Cross White Flag Protocol, carrying its external reference, not a reimplementation. AI checks the text against the requirements (identification, period, basis, neutrality, personal data, clarity).

Programme office, off-chain, admin-signed:

- Problem Portfolio: the six ToR problems and new ones, with owner, hypothesis, MVP scope, priority, status and the seven criteria scores; AI preliminary scoring and similar-entry lookup for merging Enclave proposals into existing problems.
- Pro Bono Board: assignments in the ToR structure, a professional pool by alias with skills, availability, source and onboarding status, matching suggestions and an impact counter.
- Reporting: weekly update and monthly management summary drafted from the progress log and dashboard data, edited by a person, exported as markdown or PDF.
- Admin dashboard: criteria matrix and go or no-go per entry, environmental counter with its assumptions and sources, recent transactions with explorer links, system status, role holders read from the ledger, and a question box that answers only from the stream's own documents and shows its sources.

### 2.3 The public verifier

One screen, no login, no contact with SRC, for four kinds of record: a message (by text or short code), a cash distribution (by reference), a supply item (by reference) and a protection notification (by reference). The verifier reads the ledger through the relayer's read-only endpoints and hashes anything the reader pastes in the browser, so nothing a reader types is stored. It is the product's answer to the ToR's core requirement: a third party can confirm a Red Cross record in seconds without trusting SRC's systems or reaching SRC.

## 3. Technical architecture

### 3.1 Overview

Five layers, each a package in one repository:

| Layer | Package | Runs where | What it does |
| --- | --- | --- | --- |
| Ledger | `packages/contracts` | Base Sepolia (public test network, chain 84532) | Roles, meta transaction forwarder, four registries. The only place records are anchored. |
| Relayer | `packages/relayer` | A Node server SRC runs | Checks signed requests, pays gas, indexes the off-chain half of each record, serves read endpoints, keeps the footprint. |
| Identity and signature | `packages/identity` | Inside the relayer | Provider interface with a Neuro implementation (legal identity signing, protected storage) and a local mock. |
| AI service | `packages/ai` | Inside the web server | Provider interface with an Anthropic implementation and a mock; one task per module feature; every output typed and labelled. |
| Web app | `apps/web` | A Next.js server SRC runs, and the browser | Module tabs, public verifier, admin dashboard, off-chain stores, browser-held keys. |

Two things are deliberately absent. There is no user database: the identity a user has is a key in their browser, and the role that key holds is read from the ledger. There is no trusted middle: the relayer cannot write in anyone's name because the ledger checks the user's signature itself.

### 3.2 The ledger layer

Solidity 0.8.28 with Foundry and OpenZeppelin. Six contracts, all source verified on the public explorer.

- `FaltkedjaRoles`: OpenZeppelin AccessControl with five roles, admin (the default admin role), communicator, logistics, programme and partner society. The admin grants and revokes with a command line tool; the app never does. Role holders are addresses; the mapping to people stays off-chain.
- `ERC2771Forwarder`: OpenZeppelin's meta transaction forwarder. A user signs a typed request (target contract, call data, nonce, deadline) in the browser; the relayer submits it and pays gas; the forwarder verifies the signature on-chain and calls the target with the user's address appended. The registry sees the user as the caller, not the relayer.
- `FaltkedjaModule`: the abstract base every registry inherits. It knows the shared roles contract and the forwarder and provides the `onlyRole` check, so each registry has one line of access control per function and the same trust model.
- `MessageRegistry`: `publish(contentHash)` and `revoke(contentHash)` for communicators, `verify(contentHash)` for anyone. Stores signer, publish time, revoker and revoke time per hash. Any communicator may revoke, because in a crisis the original signer may be unreachable.
- `CashTrailRegistry`: `openDistribution(id, allocationHash, amount)` for the programme role, `recordStep(id, stepType, payloadHash, amount)` for programme (provider step) and partner society (partner and recipient steps), read functions for anyone. Amounts are on-chain in minor units; currency, programme and every recipient detail are off-chain.
- `SupplyTrailRegistry`: `registerItem`, `handOver(itemId, to, locationHash)`, `accept(itemId)`, `cancelHandOver(itemId)`. The contract checks that the receiver holds the logistics or partner society role, and custody moves only when the receiver accepts. Cancelled hand overs stay in the history.
- `WhiteFlagRegistry`: `register(...)` with entity hash, notification hash, validity period, external protocol reference and the legal identity signature; `withdraw`; `verify` and `statusAt(id, time)` for anyone, so "was this site protected at time t" is answered from the same record for any t.

Every registry is append-only in effect: nothing is deleted, revocations and withdrawals add a time and an actor. Events are emitted for every state change so the history can be rebuilt from the chain alone.

Tests: 46 Foundry tests covering role checks, meta transaction paths, state transitions and the negative cases (wrong role, double publish, accept without a pending hand over, withdraw by the wrong role).

### 3.3 The write path, end to end

1. The user fills a form in a module tab. The app builds the exact call and shows a confirm dialog listing what will be recorded and which role signs. Nothing leaves the browser before this confirmation.
2. The browser key signs an EIP-712 typed request for the forwarder (domain and nonce fetched from the relayer).
3. The relayer receives the signed request, checks the target is one of the four registries (it refuses any other target so the gas wallet cannot be spent outside the platform), submits the transaction and pays the gas.
4. The forwarder verifies the signature on-chain and calls the registry as the user.
5. The relayer records the transaction hash, gas used, fee and the L1 data share from the receipt into the footprint, and, where the module has an off-chain half (message text, distribution detail, item record, notification text), accepts it into its index only once the ledger reports the hash as anchored. This order means no text can be attached to a hash SRC never signed.
6. The tab polls the transaction status and shows pending, then done with the explorer link.

Signing to confirmation takes 10 to 20 seconds on the test network, 15 to 30 seconds when a legal identity signature is included.

### 3.4 The relayer

Express 5 with viem and zod. Endpoints, all under one process:

| Path | Purpose |
| --- | --- |
| `POST /relay`, `GET /relay/domain`, `GET /relay/nonce/:address` | Meta transaction submission and the data the browser needs to sign |
| `GET /verify/message/:hash`, `/verify/cash/:id`, `/verify/supply/:id`, `/verify/whiteflag/:id` | Public, read-only, no login: the verifier's backend |
| `/messages`, `/cash`, `/supply`, `/whiteflag` | Module indexes: the off-chain half of each record, listing and lookup, step preparation (hashing and vault storage for recipient records) |
| `GET /footprint` | Totals, per-module totals, energy estimate with assumptions and sources |
| `GET /status`, `GET /status/roles` | Chain, wallet balance, identity provider, contract addresses; role holders replayed from RoleGranted and RoleRevoked events |
| `GET /health` | Liveness |

Indexes are JSON files on disk in the prototype; they hold no personal data (message texts are public by nature, cash detail is limited to eight short labelled strings, supply locations are site labels, notification texts are public and checked for personal data). Recipient records themselves are in the identity layer's protected storage, and the relayer keeps only the pair of vault id and salt that produced the on-chain hash, never returning it.

The footprint module records every transaction's gas including the L1 data share Base reports, turns gas into an energy and CO2 estimate with sourced assumptions (see 4.4), persists to disk and can rescan the chain for transactions sent outside the relayer (deployments, role grants). The public RPC caps log queries at 1,000 blocks and rate limits bursts; the relayer chunks and parallelises accordingly.

Tests: 37, including integration tests that start a local chain, deploy the contracts and run the write path.

### 3.5 The identity and signature layer

An `IdentityProvider` interface with five operations: who am I, get identity, sign data, store private, load private. Two implementations:

- Neuro: HMAC login and JWT, legal identity lookup, `SignData` with the organisation's legal identity (Ed448), public key lookup, and vault storage for recipient records. The provider never creates accounts, keys or identities; it uses what the operator has set up. Credentials stay in the server's environment; the browser never calls Neuro.
- Mock: the same interface with local keys and in-memory storage, the default, so the platform runs without the sandbox.

Signatures made by the legal identity are verifiable by anyone with the published public key, locally, without Neuro or SRC. This was confirmed on the sandbox and is what makes the White Flag proof independent of any single intermediary. Anchoring stays on Base Sepolia; Neuro is the identity and signature layer, never the ledger.

Known sandbox limit: vault items above roughly 100 characters of tag content cannot be read back. The provider reads every item back before its id is used, and recipient records are kept to four short fields. Tests: 15.

### 3.6 The AI service

An `AiProvider` interface with one method per task and structured, typed outputs. The Anthropic implementation calls the Anthropic API from the server with the key in the server's environment; the browser calls the platform's own route, never the vendor. A mock returns fixed answers for tests and for running without a key.

Tasks: fake message flag, draft, translate; cash anomalies, donor report, natural language query; supply inconsistencies, shortage forecast; White Flag text check; portfolio score and similar entries; pro bono match and normalise; weekly and monthly report drafts; questions over the stream's documents (retrieval by BM25 over the ToR, progress log and portfolio, with the passages shown beside the answer and every citation checked against them).

Three rules hold for every task: prompts forbid personal data and invented facts; inputs are public views only (never a recipient record, never a reader's pasted text unless the reader presses the separate check button on purpose); the output is shown with a suggestion label and a person decides. The provider is swappable so the documented target, a Swedish sovereign cloud or a self-hosted model in line with SRC's AI strategy, replaces the prototype's provider without touching the modules. Tests: 19.

### 3.7 The web app

Next.js App Router, React, TypeScript, Tailwind. One shell with a header, module tabs grouped as Field operations and Programme office, a public verifier and an admin dashboard. Shared components: confirm dialog, transaction status, suggestion label, role gate (a tab shows what role it needs and offers a refresh), timeline, hash display, lookups per module, a page kit for consistent layout.

Login is a key created or imported from the wallet button and kept in the browser's local storage. Only signatures leave the browser. The role a key holds is read from the ledger, so the app has no accounts, passwords or sessions. Off-chain stores for the programme office (portfolio, pro bono, reports) are JSON files written only through admin-signed requests. Tests: 23, plus a production build.

### 3.8 What is on-chain and what is not

| On the ledger | Off the ledger |
| --- | --- |
| Hashes of messages, allocation and step payloads, item descriptions, locations, entities and notification documents | Every text, label, description and document behind those hashes |
| Amounts in minor units | Currency, programme, partner and provider names |
| Signing addresses and roles | The mapping from an address to a person or organisation unit |
| Time stamps of publish, revoke, step, hand over, accept, cancel, register, withdraw | Planned routes (the plan may change; only what happened is anchored) |
| Legal identity signature and the White Flag Protocol reference | The legal identity record itself, in the identity layer |
| Nothing about any recipient | Recipient records in protected storage behind a salted hash |

### 3.9 Security model in brief

- A record proves which role acted because the forwarder checks the user's signature on-chain; the relayer operator cannot forge it.
- The relayer's gas wallet can only pay for calls to the four registries.
- Read endpoints are public and read-only; write endpoints require a valid signature from a key holding the role.
- The admin key governs roles and the off-chain programme office stores; it is one key on the test network today, which is a prototype limit, not a design.
- Secrets (RPC, relayer key, identity credentials, AI key) live in server environment files that are never in the repository.

What has not been done and must be before any production use: an external security review of contracts and relayer, organisational key management, rate limiting and abuse protection on the relayer, monitoring and backups run by an operations function.

## 4. Evidence

### 4.1 Demonstrations on the public test network

Every claim below is backed by a transaction listed in `docs/progress.md` with its hash and gas.

- Verified Messages: message published (short code 9EN0-40K2 in the rehearsal), verified as authentic by exact text, reported not found with one changed word, found by short code, revoked and shown as revoked with both times. AI draft in Swedish with editorial notes; fake message check on the published text returned consistent.
- Cash Trail: distribution CVA-2026-002 opened for 50,000.00 SEK, provider step, recipient step of 2,500.00 SEK with the record in the Neuro vault; AI anomaly check returned review and named the missing partner step; a natural language question was answered from the public view; the verifier listed the steps without any person.
- Supply Trail: item KIT-2026-0001 registered and moved through two custody transfers between two different key holders (logistics and partner society), each accepted by the receiver; AI plan versus actual returned consistent; a cancelled hand over stays in the history.
- White Flag Register: a deliberately bad draft (a person's name and phone number, partisan wording, vague period) rated do not register with a neutral suggested text; the corrected notification registered with the legal identity signature, shown as not yet valid now and active at a later moment, verified on the public verifier including the signature, then withdrawn.
- The whole demo script runs in about twenty minutes; the rehearsal on 2026-09-24 found and fixed four small defects (an output limit, step numbering, time and amount formatting in prompts, a form reset).

### 4.2 Test coverage

| Package | Tests |
| --- | --- |
| Contracts (Foundry) | 46 |
| Relayer (unit and integration against a local chain) | 37 |
| AI service | 19 |
| Identity layer | 15 |
| Web app (plus production build) | 23 |
| Total | 140 |

### 4.3 The seven criteria at the end of the build

Scores are set by the Product Owner on the Portfolio tab (1 to 5) and shown on the admin dashboard. The four built entries are scored on the evidence in the repository; the Enclave entry and the joint SRC and UNICEF entry are unscored on purpose, since a placeholder would read as an assessment.

| Entry | Fit | Tech | Conv | Env | Data | Hum | Ops | Average |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Verified crisis communication | 4 | 4 | 2 | 4 | 4 | 4 | 2 | 3.4 |
| Cash and voucher assistance | 4 | 4 | 2 | 4 | 4 | 3 | 2 | 3.3 |
| Protection of sites and personnel | 3 | 4 | 2 | 4 | 2 | 2 | 2 | 2.7 |
| Supply distribution | 4 | 4 | 2 | 4 | 4 | 3 | 2 | 3.3 |

| Criterion | Demonstrated | Missing |
| --- | --- | --- |
| 1 Problem fit | Four modules answer the four problem statements literally: a third party confirms the record without contacting SRC | Confirmation by the internal problem owners that the flows match today's work; the two field tests |
| 2 Technical feasibility | 140 tests, six verified contracts, meta transactions, identity layer on the sandbox and a mock, public verifier | Behaviour under realistic load, key management for real role holders, the AI hosting decision |
| 3 Comparison with conventional alternatives | Written per module; the same cash flow measured on the Neuro sandbox | The organisation's own numbers (reconciliation days, detection times, data delays, disagreement shares); the Neuro token form, blocked by wallet funding |
| 4 Environmental footprint | Live counter with sourced assumptions; see 4.4 | A per-module reading at the end of testing; one assumption (sequencer power) has no published source |
| 5 Data protection | Every decision recorded as taken; only hashes on-chain; recipient records in protected storage; no user database | A formal review by SRC's data protection function; an owner for the address to person mapping |
| 6 Humanitarian principles | Verification independent of SRC and of the relayer operator; history never deleted; each party attests only to its own step; AI never decides | Review against the Fundamental Principles by a responsible AI reviewer |
| 7 Operational readiness | Runs from a browser, no wallet extension, no gas, one confirm per write, short codes readable over the radio | Named role holders, organisational key management, field usability tests, integration cost with the systems replaced |

### 4.4 The environmental footprint

The counter measures gas from every receipt, including the L1 data share Base reports, and converts to energy with assumptions that are named on the dashboard and sourced in the MVP report: Ethereum's post-Merge electricity use (Crypto Carbon Ratings Institute, cited by ethereum.org), Ethereum's gas throughput measured from the chain on 2026-09-24, Base's activity (L2BEAT), a global carbon intensity (International Energy Agency, Electricity 2025). The one assumption without a published source, the power draw of Base's sequencer, is labelled as the platform's own.

| Figure since deployment (2026-09-27) | Value |
| --- | --- |
| Transactions (deployments, role grants, every demo and rehearsal) | 36 |
| Gas used | 4,923,098 |
| Fees at test network prices | 0.0000295 ETH |
| Estimated energy | 5.485 Wh |
| Estimated CO2 | 2.441 g |
| Estimated energy per transaction | 0.152 Wh (about one email at 1 Wh; a card payment is about 1.5 Wh) |

The gas figures are measurements; the energy figures are estimates and are labelled so everywhere. The ToR's expected result, a documented answer to the environmental cost question with current proof-of-stake and layer 2 data, is met at the level of a stated, reproducible method with named sources; the sources are to be read again before any go or no-go.

### 4.5 The comparison track on Neuro

To give criterion 3 a measured alternative rather than an argument, the Cash Trail flow was also run on the Neuro sandbox, with the platform's own account and without any request to Neuro (the Product Owner cannot ask Neuro for support during the FIRSTBLOCK-ATHON).

- Signed record form: one countersigned contract per step from an approved template. Three steps (allocation, provider, recipient) recorded in 61 seconds end to end, about 20 seconds per step, 20 to 21 API calls per step, against 10 to 20 seconds per step on the ledger.
- Token and state machine form (the design the product definition names): template and creation contract work, countersigned by the sandbox's trust provider; token creation fails because the sandbox wallet holds no test units and offers no way to obtain them through the API. It stays blocked until the operator funds the wallet.

Side by side, the ledger gives public, independently verifiable records readable by anyone with a reference; Neuro gives records signed by a verified legal identity, readable by the parties and accounts granted access, with no published footprint figure. The full table is in `docs/comparison.md`. The conclusion for the architecture stands: Neuro as identity and signature layer, a public ledger for anchoring.

### 4.6 What the evidence does not yet cover

- The organisation's own numbers for today's processes: reconciliation time, time to notice and correct a spoofed message, data delays, disagreement shares. Blank tables with a unit and a named function exist for each in `docs/comparison.md`.
- Fit with how the crisis communication group and logistics actually work: the two one-hour protocols in `docs/field-test.md` are written and not yet run.
- Real partners in the loop: the financial service provider and partner society steps were performed by the Product Owner's second key, not by a partner.
- Review by SRC's data protection function, by a responsible AI reviewer against the Fundamental Principles, and by the Movement's legal function on White Flag texts.
- Load, availability and operations under realistic use.

## 5. Data protection and humanitarian principles

Every decision touching either was written in `docs/mvp-report.md` when it was made. The principles behind them:

Data protection

- No personal data on the ledger, by construction. Hashes, amounts, addresses and times only. Recipient records go to protected storage and are hashed with a salt so even a brute force over a list of names cannot reverse them.
- No user database, no sessions, no names in the app. The identity is a key; the role is on the ledger; the mapping to people is an organisational record outside the platform.
- What a reader pastes on the verifier is hashed in the browser and never stored. The separate AI check is the only action that sends a text to the AI provider, and the reader presses it on purpose.
- AI prompts receive public views only and forbid personal data; the White Flag text check flags names of individuals and information that would endanger people before a notification is registered.
- Professionals on the Pro Bono Board are aliases with skills and availability, not a personnel record.

Humanitarian principles

- Independence of verification: a third party checks a record without SRC, without the relayer operator and, for legal identity signatures, without Neuro.
- Nothing deleted: revocations, withdrawals and cancellations add to the history.
- Each party attests only to its own step; custody needs both parties; the relayer cannot act in anyone's name.
- Neutrality is a check in the White Flag text review, and the AI never decides authenticity, anomaly, custody or protection status.
- Every AI output is a suggestion; nothing is written without a person's confirmation in a dialog that shows what will be recorded.

Risks that remain and who should own them

| Risk | Why it matters | Owner to name |
| --- | --- | --- |
| Staff addresses are visible on a public ledger and could be linked to people over time | Pseudonymous, but a pattern of activity is public | Data protection function, with the key management owner |
| Publishing a hash of a notification or message that later turns out to contain personal data | The hash stays public forever even if the text is withdrawn | Programme role holders, with the text check as support, and a review step in the procedure |
| The AI provider processes message texts and notification drafts outside Sweden in the prototype | SRC's AI strategy names a sovereign or self-hosted target | Innovation lead, AI hosting decision |
| A public record that a site is protected could be read by parties who wish it harm | The ToR's own premise is that notifications are made to parties; the record contains no coordinates of individuals and the legal review must confirm the approach | Programme owner for 2.3, Movement legal function |

## 6. If taken forward: teams, roles and resources

Effort is written in bands (share of a full-time equivalent over a period). Roles are a role and a responsibility, not a person. "ToR" marks something the ToR already names; "new" marks an ask the ToR does not contain and that this document adds on the evidence of the build. Three horizons are given because they need different things.

### 6.1 Horizon A: close Phase 1 (now to the end of month 3)

Purpose: turn the built platform into decision material by adding what only the organisation can add, and take the Phase 1 go or no-go.

| Role | Responsibility | Effort band | Source |
| --- | --- | --- | --- |
| Blockchain Product Owner | Runs the field tests, fills the comparison tables with the owners, revises the scores, writes the interim validation report and the Phase 1 recommendation | 1.0 FTE, to month 3 | ToR |
| Innovation lead | Steers and reviews; weekly check-in; names the problem owners with management; takes the AI hosting decision to the right forum | About 2 hours a week | ToR (weekly 30 minutes and monthly review) plus the decisions in ToR section 9 |
| Problem owner, verified crisis communication (crisis communication group) | Confirms the flow fits live work; supplies today's detection and correction times; takes part in the field test | 1 to 2 days in total | ToR section 9 |
| Problem owner, cash and voucher assistance (programme and finance) | Supplies reconciliation days, proof request time, leakage cases; confirms the step model | 1 to 2 days in total | ToR section 9 |
| Problem owner, supply distribution (logistics) | Takes part in the field test with a partner society contact; supplies data delay and disagreement share | 1 to 2 days in total | ToR section 9 |
| Problem owner, protection of sites and personnel (programme) | Reviews the notification texts and the record model; brings the Movement's legal function in | 1 to 2 days in total | ToR section 9 |
| Partner society contact | Plays the partner in the Supply Trail test with a browser key on their own device | Half a day | New: the ToR names Movement partners as testers in general, not a specific contact |
| Technical mentor (Enclave committed; Neuro and Netlight to confirm) | Code review of contracts and relayer; architecture questions | 0.1 FTE, to month 3 | ToR |
| Data protection function | Reviews the decisions in the MVP report and the on-chain data model; names the owner of the address to person mapping | 1 to 2 days | New |
| Responsible AI reviewer (from the support network) | Reviews the AI tasks against the Fundamental Principles and SRC's AI strategy | 1 to 2 days | New; the support network is in the ToR, the review is not |
| Facilitator for the field tests | Runs the two one-hour protocols and records results, so the Product Owner is not both builder and tester | 2 days | New; can be the technical mentor or a colleague |

Resources: the existing test network deployment, the sandbox account, a small amount of test network ETH for the relayer wallet, the AI provider key until the hosting decision, two laptops or phones per test session. Decisions needed in this horizon: problem owners named, AI hosting direction chosen, FIRSTBLOCK-ATHON support package confirmed (all three in ToR section 9).

### 6.2 Horizon B: Phase 2 as the ToR describes it (months 4 to 6)

Purpose: one joint SRC and UNICEF MVP built with the Phase 1 method, MVP #1 refined on feedback, and the final recommendation at month 6. Conditional on the partnership being formalised by month 3; the ToR's minimum scenario replaces the joint MVP with a written assessment and plan.

| Role | Responsibility | Effort band | Source |
| --- | --- | --- | --- |
| Blockchain Product Owner | Owns the joint problem selection, builds the joint MVP on the shared contract set and relayer, runs tests with both organisations, writes the final recommendation with conditions and roadmap | 1.0 FTE, 3 months | ToR |
| Innovation lead | Sponsor and line manager; UNICEF relationship with the counterpart; presents the recommendation with the Product Owner | About 2 hours a week plus the month 6 presentation | ToR |
| UNICEF Office of Innovation counterpart | Confirms the joint problem from ToR 2.6, gives access to the U-Report or data channel involved, names testers on the UNICEF side | 0.2 FTE, 3 months | ToR (partnership to be formalised) |
| Technical mentor | Code review and architecture guidance; alignment with UNICEF's blockchain standards | 0.1 FTE, 3 months | ToR |
| Problem owner on the SRC side for the joint problem | Confirms the SRC half of the flow and takes part in the tests | 2 to 3 days in total | ToR section 9, extended to the joint problem |
| Testers at SRC and UNICEF | One test round each on the joint MVP | Half a day each, 4 to 6 people | ToR (tested with both organisations) |
| Data protection functions of both organisations | Joint review, especially if the beneficiary-safe credential is chosen | 2 to 3 days each | New; the ToR asks for assessment against both organisations' rules but names no function |
| Second developer from bench capacity (Netlight or Neuro) | Pairs on the joint MVP so the Product Owner is not the single point of failure and knowledge transfer starts | 0.5 FTE, 3 months | New; the ToR names bench capacity for assignments, not for this phase |

Resources as in Horizon A, plus: a shared test environment reachable by UNICEF testers (the web app and relayer hosted somewhere other than a laptop), the AI service on the chosen hosting, and access to the UNICEF channel the joint problem uses. If the joint problem is verified field data or cross-organisation aid tracking, the existing registries and verifier cover most of it; if it is beneficiary-safe digital identity, the identity layer is the starting point and the data protection review is the gate.

### 6.3 Horizon C: production track after a go (not in the ToR, conditional)

The ToR states that the stream produces tested MVPs and decision material, not production systems, and that if the case is proven, professional partners can take the MVPs into production without restarting. This horizon is therefore a new ask that only exists after a go, and its shape depends on which module gets the go. It is written so that management can see what a yes would commit the organisation to. Bands assume one module first, most likely Verified Messages, for a pilot with the crisis communication group.

| Role | Responsibility | Effort band | Source |
| --- | --- | --- | --- |
| Product owner (continuing) | Backlog, pilot design, acceptance, evidence for the pilot review | 0.5 to 1.0 FTE, 6 months | New |
| Development team from professional partners (bench capacity or a contract) | Hardening: organisational key management, relayer abuse protection, monitoring, backups, production deployment, accessibility | 2 developers, 1.0 FTE each, 3 to 4 months, then 0.5 FTE for the pilot | New |
| External security review | Contracts and relayer audit before mainnet or a permissioned network is used | One engagement, 2 to 4 weeks | New |
| Operations owner (SRC IT or a partner) | Hosts the relayer and web app, holds the gas wallet and the admin key under a procedure, on call during the pilot | 0.2 FTE ongoing | New |
| Identity and key management owner | Decides how role holders get keys (organisational wallets or the identity layer), onboarding and revocation procedure, the address to person register | 0.2 FTE for set-up, then small | New |
| Crisis communication group (pilot users) | Uses the module in exercises and, if agreed, in a real incident; feedback | 2 to 4 people, a few hours a month | ToR names the group as the problem owner; the pilot is new |
| Communications function | Publishes how the public can verify a message; the short code convention; the verifier's public address | 2 to 3 days | New |
| Data protection function | Signs off the production data model and the retention rules | 2 to 3 days | New |
| Responsible AI reviewer | Signs off the AI tasks on the chosen hosting | 1 to 2 days | New |
| Legal | Terms for the public verifier, liability for revoked messages, White Flag questions if that module is included | 2 to 3 days | New |

Resources: a production or permissioned network decision (a public layer 2 mainnet needs a funded gas wallet; the footprint counter gives the expected order of magnitude), hosting for the relayer and web app with monitoring, the sovereign or self-hosted AI service, an incident procedure. The environmental counter continues in production and gives the per-message footprint the organisation can publish.

### 6.4 What SRC needs to put in place, from the ToR, with status

| Item (ToR section 9) | Status at 2026-09-27 |
| --- | --- |
| Management approval of the placement | Given; the stream is running |
| Technical mentor | Enclave committed; Neuro and Netlight to confirm. Neuro cannot be approached during the FIRSTBLOCK-ATHON |
| Problem owners for each problem in section 2 | Not yet named; the single largest blocker for criteria 1, 3 and 7 |
| Tools and environment: deployment platform and AI hosting | Pending; the prototype uses a public test network, a laptop and the Anthropic API through a swappable provider |
| Working agreement | In place as the placement runs |
| UNICEF partnership formalised by month 3 | Pending; determines whether Phase 2 builds a joint MVP or writes an assessment |
| FIRSTBLOCK-ATHON support package | To confirm |

## 7. Roadmap and gates

| When | What | Gate |
| --- | --- | --- |
| Now to month 3 | Horizon A: problem owners named, two field tests run, comparison blanks filled, data protection and responsible AI reviews, scores revised, interim validation report | Phase 1 go or no-go per entry, taken by the Innovation lead with management on the seven criteria. Possible outcomes per entry: continue into Phase 2 or a pilot, park with the conditions to reopen, drop |
| Month 3 | UNICEF partnership formalised or not | Decides between the ToR's ideal scenario (joint MVP) and minimum scenario (written assessment and plan) |
| Months 4 to 5 | Horizon B: joint MVP built on the shared infrastructure, tested with both organisations; MVP #1 refined on field test feedback | Test results from both organisations; comparative assessment |
| Month 6 | Evidence consolidated; final recommendation to the Innovation lead, management and the UNICEF counterpart; handover documentation | Final go or no-go on blockchain as an SRC work stream, with conditions |
| After month 6, only on a go | Horizon C: hardening, security review, pilot with the crisis communication group on one module | Pilot review after 3 months of use: keep, extend to a second module, or stop |

Conditions under which this document would recommend a no-go at month 3 for a given entry: the problem owner does not confirm the problem or the fit; the organisation's own numbers show the conventional process is fast and trusted enough; the data protection or legal review finds a public record unacceptable for that problem; or no owner can be found for key management. Conditions that would reopen a no-go later: a change in any of those four.

## 8. Risks and open decisions

| Risk or decision | Effect if unresolved | Mitigation or who decides |
| --- | --- | --- |
| Problem owners not named | Criteria 1, 3 and 7 cannot move; the go or no-go rests on the builder's evidence alone | Innovation lead with management, in Horizon A |
| AI hosting undecided | The prototype's provider processes texts outside Sweden; blocks any pilot | Innovation lead; the provider interface makes the switch a configuration change |
| Single key holds every role on the test network | Demonstrations, not operations; real role separation untested with real people | Key management owner; field tests use separate keys per participant |
| Neuro sandbox wallet unfunded; Neuro unreachable during the FIRSTBLOCK-ATHON | The token form of the comparison track stays blocked; the vault limit question stays open | Raise both with Neuro after the event |
| Public RPC limits | Slow role holder scans, occasional retries | A paid RPC endpoint or SRC's own node in any hosted environment |
| One person built everything | Knowledge concentrated; handover documented but untested by another engineer | A second developer in Horizon B; the handover document to be walked through with the mentor |
| Sequencer power assumption unsourced | The energy estimate could be challenged on that one figure | Labelled as an assumption; replace when a published figure exists; the gas figures stand regardless |
| Public protection records could be misused | Core question for 2.3 | Legal and neutrality review before any test with real sites |
| Test network only | Fees, finality and availability differ from a production network | A production network decision only in Horizon C, after the security review |

## 9. Annexes

### 9.1 Deployed contracts (Base Sepolia, chain 84532, deployment block 47211535)

| Contract | Address |
| --- | --- |
| ERC2771Forwarder | `0xE629d63296259EE2e9F5dE8271E8f53e0e9E77cb` |
| FaltkedjaRoles | `0x38350EC9637EaEe7406867FcAad231fA93507b4D` |
| MessageRegistry | `0xBc2CBd4a486589bF47530cF1bDB6b1Fa6289E6E7` |
| CashTrailRegistry | `0x9dEB0010CE05ba138b6a59d49491dd833f19e141` |
| SupplyTrailRegistry | `0x5927ea1D50b682C7De588FA0de59e5E07998B891` |
| WhiteFlagRegistry | `0xE5bb79333aaf3F88cB6BE9178d04AC77940386Fa` |

Admin and relayer address: `0x1572e983a3DB16beA25429BC013b0a4c9E2B1817`. All six contracts are source verified on the public explorer.

### 9.2 Running the platform

From the repository root, once:

```bash
corepack pnpm install
```

Relayer, in `packages/relayer` (identity settings from `packages/identity/.env`; set `IDENTITY_PROVIDER=neuro` in the shell to use the sandbox):

```bash
corepack pnpm dev
```

Web app, in `apps/web`:

```bash
corepack pnpm dev --port 3100
```

Then open `http://localhost:3100`. Tests: `forge test` in `packages/contracts`, `corepack pnpm test` in each other package. Footprint rescan after transactions sent outside the relayer: `corepack pnpm sync-footprint` in `packages/relayer`. Full operations detail in `docs/handover.md`; the twenty-minute demo script in `README.md`.

### 9.3 Document map

| Document | Answers |
| --- | --- |
| `README.md` | What it is, how to run it, the demo script |
| `docs/product.md` | Scope, conventions, modules, what is beyond the ToR |
| `docs/mvp-report.md` | Every data protection and humanitarian principles decision, footprint assumptions, criteria evidence, score table |
| `docs/comparison.md` | Criterion 3 per module, Neuro comparison track, blank tables for the owners |
| `docs/field-test.md` | The two usability tests, forms, pass rule |
| `docs/handover.md` | Environment, addresses, roles, data locations, known limits |
| `docs/progress.md` | The log: done, next, open questions, every transaction hash |
| `docs/proposal.md` | This document |

### 9.4 Glossary

- Ledger, chain: the public network where records are anchored. Base Sepolia is a test network of Base, a layer 2 on Ethereum; nothing on it has monetary value.
- Hash: a fixed-length fingerprint of a text or document. The same input always gives the same hash; a changed character gives a different one; the input cannot be recovered from it.
- Anchoring: writing a hash and a time stamp on the ledger so that anyone can later prove the document existed unchanged at that time.
- Gas: the unit in which a network charges for a transaction; the footprint counter converts it into an energy estimate.
- Meta transaction: a transaction signed by the user but submitted and paid for by someone else (the relayer), with the network checking the user's signature.
- Role: a permission recorded on the ledger against an address; five exist in this platform.
- Key, address: a key pair held in the browser; the address derived from it is the identity the ledger knows.
- Legal identity: a verified identity of a person or organisation in the identity layer (Neuro), able to make legally binding signatures.
- Relayer: the server SRC runs that pays gas, indexes off-chain data and serves the verifier.
- Public verifier: the screen anyone can use, without login, to check a record.
- Suggestion label: the mark on every AI output stating it is a suggestion and that nothing is recorded until a person confirms.
