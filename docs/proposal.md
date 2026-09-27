# Fältkedja: technical documentation and project proposal

Prepared by Eylül Balcılar, Product Owner, for Melanie Rideout, Innovation lead, Swedish Red Cross. Written 2026-09-27 at the end of the Phase 1 build of the Blockchain Exploration and Validation Stream (October 2026 to March 2027, Terms of Reference of September 2026).

## How to read this document

The document does two things. Its first half (executive summary, what was built, technical architecture, evidence, data protection and humanitarian principles) describes what was built, how it works and what evidence it has produced, in enough detail that an engineer can take the work over and a manager can defend a decision built on it. Its second half (teams and resources, roadmap, risks) sets out what the stream needs if SRC takes it forward.

Some conventions:

- The Terms of Reference (ToR) are the agreement between the Product Owner and the Innovation lead that defines the stream. This document refers to everything in it by name, never by number, so a reader who has not seen the ToR can follow.
- Effort is given in bands, for example "0.5 FTE, 3 months", where FTE is a full-time equivalent: 0.5 FTE means half of one person's working time. Roles are described as a role and a responsibility, not as a person.
- Everything the ToR already asks for is marked "ToR". Everything the ToR does not name, and this document adds on the evidence of the build, is marked "new ask".
- No costs in money are given. They depend on sourcing decisions that are SRC's.
- Technical terms are explained in one sentence the first time they appear, and collected in the glossary at the end. A reader who is not an engineer can skip the technical architecture section and lose nothing needed for the sections that follow it.

The six problems the ToR works on, as this document refers to them:

| Problem | What it is |
| --- | --- |
| Verified crisis communication | People cannot tell whether a message that claims to come from the Red Cross is real, and a spoofed message cannot be withdrawn |
| Cash and voucher assistance | Money distributed through several intermediaries is reconciled afterwards from separate systems, slowly and partially |
| Protection of sites and personnel | A hospital, shelter or convoy under protection has no shared, tamper-proof record that a third party can check |
| Supply distribution | Kits, boxes and medical supplies are tracked in spreadsheets, paper and partner systems that arrive late and disagree |
| Enclave's proposals | Blockchain use cases proposed by the partner Enclave, to be assessed with the same criteria and merged into the problems above where they overlap |
| Joint SRC and UNICEF problems | Candidate problems for Phase 2 with the UNICEF Office of Innovation: verified field data, cross-organisation aid tracking, beneficiary-safe digital identity |

Companion documents in the repository: `docs/product.md` (product definition), `docs/mvp-report.md` (decisions and criteria evidence), `docs/comparison.md` (comparison with conventional alternatives), `docs/field-test.md` (usability test protocol), `docs/handover.md` (operations), `docs/progress.md` (log). The ToR is held by the Product Owner outside the repository.

## Executive summary

The ToR asks one question: should blockchain become a work stream that SRC offers, and if so, where, how and with whom. Phase 1 (the first three months) was scoped as one MVP for verified crisis communication, plus a written assessment or a lightweight prototype of the second-ranked problem. An MVP, a minimum viable product, is the smallest working version of a product that can be tested with real users.

What exists at the end of the build is more than that scope, by Product Owner decision: one platform, Fältkedja, with four modules for field work that write to a public ledger (Verified Messages, Cash Trail, Supply Trail, White Flag Register), three modules for the programme office that do not (Problem Portfolio, Pro Bono Board, Reporting), an admin dashboard with the seven evaluation criteria and a live environmental counter, and one public verifier that anyone can use to check a record without contacting SRC. A ledger, here, is a shared public record that nobody can alter afterwards; the platform runs on a test network, a copy of a real blockchain where nothing has monetary value.

Three product rules hold everywhere. Every write to the ledger is signed by the person holding the role, and a relayer run by SRC pays the network fee so no user needs cryptocurrency. Every write is confirmed by that person in one dialog that shows what will be recorded. Every output from the AI features is labelled as a suggestion; a person decides. No personal data is on the ledger.

The evidence so far, against the ToR's seven criteria:

- Problem fit and technical feasibility are demonstrated for all four operational problems, on the test network: a message published, verified, caught when one word was changed, and withdrawn; a cash distribution with a provider step and a recipient step whose record lives in protected storage off the ledger; a supply item moved through two custody transfers accepted by two different parties; a protection notification signed with a verified legal identity and checked by a third party.
- The environmental cost question, a blocker for blockchain in the organisation, has a measured answer for this platform: 36 transactions since deployment used 4.9 million gas and an estimated 5.5 Wh in total, about 0.15 Wh per transaction, the order of magnitude of a few emails. Gas is the unit in which a blockchain charges for work; the energy figure is an estimate built on named public sources.
- Data protection and humanitarian principles decisions were taken and written down as each module was built. The design keeps identity, content and locations of people off the ledger, and keeps verification independent of SRC and of whoever runs the infrastructure.
- Comparison with conventional alternatives is written per problem, and one alternative platform (the Neuro sandbox) was measured on the same cash flow. Operational readiness and the organisation's side of the comparison (how long today's processes take) remain open, because they need named problem owners and field tests that have not yet happened.

What this evidence is and is not. It was produced by one person, the Product Owner, who built the platform and also played every role in the demonstrations. The 140 automated tests were written by the same person. The scores against the seven criteria are the Product Owner's preliminary scores. No colleague from the crisis communication group, logistics, programme or finance has used the platform yet, and no partner organisation has. The evidence shows that the approach works technically and answers the problem statements as the ToR wrote them. It does not yet show that the organisation would use it or that it beats today's process, because those measurements need people who have not been named.

The recommendation of this document is therefore not a go or a no-go on blockchain as a work stream; the ToR places that decision at month 6, after Phase 2. The recommendation is narrower and can be acted on now: name the problem owners, run the two field tests, fill in the organisation's own numbers in the comparison, take the AI hosting and key management decisions, and take the Phase 1 go or no-go at month 3 on that basis. The section on teams, roles and resources lists what that needs. The roadmap section shows the path from there to Phase 2 with UNICEF and, if the case is proven, to production with professional partners without restarting.

## What was built

### Against the ToR deliverables

The ToR lists seven deliverables. Their status:

| Deliverable, in plain words | Status | Where to find it |
| --- | --- | --- |
| A detailed problem portfolio: the six problems in the table above, prioritised, with the framework and criteria used to validate each | Done as a living module. Six entries; the four built ones carry scores on the seven criteria; each has a status | Problem Portfolio tab of the web app; seed data in `apps/web/seed/portfolio.json` |
| The verified crisis communication MVP with source code, architecture documentation and test results | Done and demonstrated on the test network | Verified Messages module; the technical architecture section of this document; `docs/mvp-report.md` |
| An interim validation report at month 3 | This document, together with the MVP report and the comparison document | `docs/` |
| A Phase 2 plan agreed with the UNICEF Office of Innovation | Not started. It sits outside this platform and depends on the partnership being formalised | The roadmap section gives the plan on SRC's side |
| A reusable assignment structure for the pro bono professional model: problem, owner, support network, feedback loop | Done. An assignment entry with context, expected outcome, skills required, effort and deadline; this stream is recorded as the first assignment | Pro Bono Board tab |
| Weekly written progress update and monthly review with the Innovation lead | The progress log was kept after every step of the build; drafting of both reports is built into the Reporting tab | `docs/progress.md`; Reporting tab |
| Final recommendation report at month 6 | Not due yet; this document is the input to it | The roadmap section |

Beyond the ToR, by Product Owner decision and listed as such in the MVP report: four modules were built instead of one plus an assessment; the Pro Bono Board has a professional pool, matching and an impact counter that the ToR does not ask for; the admin dashboard has a question box over the stream's own documents; several AI features are additions; the Neuro comparison track is an addition. These add to the evidence base. They do not add to the claims: nothing in this document says blockchain solves a problem the ToR does not name.

### The modules

Field operations. Each of these writes to the ledger.

- Verified Messages, for the problem of verified crisis communication. A communicator writes an official message, confirms, and signs it. Only a fingerprint of the message (a hash, explained in the technical architecture section) goes on the ledger, never the text. Anyone can paste the text, or type an eight-character short code that can be read out over the radio, on the public verifier, and gets one of three answers: authentic, revoked or not found, with the role that signed and the time. A revoked message stays visible as revoked, so history is never erased. The AI features suggest a draft, a translation and a check of whether a suspicious message looks like a Red Cross message without proof; none of them decide anything.
- Cash Trail, for the problem of cash and voucher assistance. A distribution is opened with an allocation. The steps that follow (money to the financial service provider, to the partner society, to the recipient) are recorded as time-stamped events, each signed by the party that performed that step. The recipient's record goes to protected storage off the ledger, and only a scrambled reference to it is anchored, so nobody can work back from the ledger to a person. The AI features suggest anomalies (duplicates, unusual routing, delays), a donor-ready report and answers to plain language questions, using only the public view of the data.
- Supply Trail, for the problem of supply distribution. Logistics registers an item (for example 200 hygiene kits) with its planned route. Custody moves in two steps: the holder hands over, the receiver accepts. Until the receiver accepts, the transfer is pending, so no party can move custody alone and the two organisations cannot end up with disagreeing records. Anyone can follow the custody on the verifier. The AI features compare the plan with what actually happened and forecast shortages, as suggestions.
- White Flag Register, for the problem of protection of sites and personnel. Programme staff register a protection notification for a site, team or convoy with a validity period. The notification is signed twice: once with the organisation's verified legal identity in the identity layer, and once with the programme role's key on the ledger. The verifier answers whether the entity was under registered protection at any given moment, past or future. The registry is an entry point compatible with the White Flag Protocol that the Japanese Red Cross is developing, carrying that protocol's reference number, not a reimplementation of it. The AI feature checks the notification text against the requirements before registration: does it identify the entity, state the period and the basis, stay neutral, avoid personal data and stay clear.

Programme office. These keep their data in the web app, off the ledger, and only the admin role can write to them.

- Problem Portfolio: the six problems and any new ones, each with owner, hypothesis, MVP scope, priority, status and the seven criteria scores. The AI features suggest preliminary scores and find similar entries, which is how Enclave's proposals can be merged into existing problems as the ToR asks.
- Pro Bono Board: assignments in the ToR's structure, a pool of professionals recorded by alias with skills, availability, source (Netlight bench, Neuro bench, independent) and onboarding status, matching suggestions and an impact counter. Bench capacity means consultants between paid assignments whose employer makes their time available.
- Reporting: the weekly update and the monthly management summary, drafted from the progress log and dashboard data, edited by a person, exported as text or PDF.
- Admin dashboard: the criteria matrix and the go or no-go status per entry, the environmental counter with its assumptions and sources, recent transactions with links to the public explorer, system status, the list of who holds which role (read from the ledger), and a question box that answers only from the stream's own documents and shows the passages it used.

### The public verifier

One screen, no login, no contact with SRC, for four kinds of record: a message (by text or short code), a cash distribution (by reference), a supply item (by reference) and a protection notification (by reference). The verifier computes the fingerprint of anything the reader pastes inside the reader's own browser and looks up only that fingerprint, so nothing a reader types is ever sent to or stored by SRC. This is the product's answer to the ToR's core requirement: a third party can confirm a Red Cross record in seconds without trusting SRC's systems or reaching SRC.

## Technical architecture

This section is for the engineer who takes the work over, and for a manager who wants to know what the organisation would be running. A reader without a technical background can read the overview and the table of what is on the ledger, and skip the rest.

### Overview

Five layers, each a package in one code repository:

| Layer | Package | Runs where | What it does |
| --- | --- | --- | --- |
| Ledger | `packages/contracts` | Base Sepolia, a public test network | The programs (smart contracts) that hold roles, check signatures and store the records. The only place records are anchored. |
| Relayer | `packages/relayer` | A server SRC runs | Checks signed requests, pays the network fee, stores the readable half of each record, serves the read endpoints the verifier uses, keeps the environmental counter. |
| Identity and signature | `packages/identity` | Inside the relayer | Connects to Neuro for legal identity signatures and protected storage; has a local stand-in for running without Neuro. |
| AI service | `packages/ai` | Inside the web server | Connects to the AI provider; one task per module feature; every output typed and labelled as a suggestion. |
| Web app | `apps/web` | A web server SRC runs, and the user's browser | The module tabs, the public verifier, the admin dashboard, the programme office data, and the user's key. |

Base Sepolia is the test network of Base, which is a layer 2 on Ethereum: a network that processes transactions cheaply and periodically writes a compressed summary of them to Ethereum. Nothing on a test network has monetary value, and it can be reset by its operators; it is for testing exactly what was done here.

Two things are deliberately absent. There is no user database: a user's identity is a key in their browser, and the role that key holds is read from the ledger. There is no trusted middle: the relayer cannot write in anyone's name because the ledger checks the user's signature itself.

### The ledger layer

Written in Solidity, the language of Ethereum smart contracts, with Foundry as the test toolkit and OpenZeppelin, a widely used and audited library, for roles and signatures. Six contracts, all with their source code published and verified on the public explorer, so anyone can read what they do.

- `FaltkedjaRoles` holds who is allowed to do what: five roles, admin, communicator, logistics, programme and partner society. A role is granted to an address (the public half of a key), by the admin, with a command line tool; the web app never grants roles. The ledger knows addresses; who is behind an address is an organisational record kept off the ledger.
- `ERC2771Forwarder` makes it possible for users to act without paying fees. The user signs a request in the browser; the relayer submits it and pays; the forwarder checks the user's signature on the ledger and passes the call on marked as coming from the user. This pattern is called a meta transaction. The registries therefore see the user, not the relayer, as the actor.
- `FaltkedjaModule` is the common base the four registries inherit: it knows the roles contract and the forwarder, so each registry has one line of access control per function and the same trust model.
- `MessageRegistry`: publish a message fingerprint, revoke it, verify it. Any communicator may revoke, not only the original signer, because in a crisis the signer may be unreachable and a spoofed message must be withdrawn at once.
- `CashTrailRegistry`: open a distribution (programme role), record a step (programme for the provider step, partner society for the partner and recipient steps), read everything. Amounts are on the ledger in minor units (öre, cents); the currency, the programme and every recipient detail are off the ledger.
- `SupplyTrailRegistry`: register an item, hand over, accept, cancel a hand over. The contract itself checks that the receiver holds the logistics or partner society role, and custody moves only when the receiver accepts.
- `WhiteFlagRegistry`: register a notification with its validity period, the White Flag Protocol reference and the legal identity signature; withdraw it; and answer, for any moment in time, whether the entity was under registered protection then.

All records are append-only: nothing is ever deleted; a revocation, withdrawal or cancellation adds a time and an actor. Every state change emits an event, so the complete history can be rebuilt from the ledger alone if SRC's own servers were lost.

Tests: 46 automated tests covering role checks, the meta transaction path, state transitions and the failure cases (wrong role, publishing the same message twice, accepting without a pending hand over, withdrawing with the wrong role).

### The write path, end to end

What happens when a communicator publishes a message, in order:

1. The communicator fills the form. The app shows a confirm dialog listing exactly what will be recorded and which role will sign. Nothing leaves the browser before this confirmation.
2. The browser key signs a structured request (target contract, call, a counter called a nonce that prevents replay, and a deadline). The signing standard used, EIP-712, means the signer signs readable fields rather than an opaque blob.
3. The relayer receives the signed request, checks that the target is one of the four registries (it refuses any other target, so SRC's fee wallet cannot be used for anything else), submits the transaction and pays the fee.
4. The forwarder on the ledger verifies the signature and calls the registry as the communicator.
5. The relayer records the transaction's fee, gas and the share of Ethereum data cost that Base reports into the environmental counter. Then, and only then, it accepts the message text into its readable index, after checking the ledger already reports that fingerprint as published. This order means no text can ever be attached to a fingerprint SRC did not sign.
6. The tab shows pending, then done, with a link to the transaction on the public explorer.

Signing to confirmation takes 10 to 20 seconds on the test network, 15 to 30 seconds when a legal identity signature from Neuro is included.

### The relayer

A Node server (Express) with the viem library for the ledger and zod for input validation. Its endpoints, all in one process:

| Path | Purpose |
| --- | --- |
| `/relay` | Receives signed requests and submits them; also serves the two values the browser needs to sign (domain and nonce) |
| `/verify/...` | Public, read-only, no login: the verifier's backend for messages, cash distributions, supply items and notifications |
| `/messages`, `/cash`, `/supply`, `/whiteflag` | The readable half of each record: message texts, distribution and step details, item records and routes, notification texts; listing and lookup; for Cash Trail, the step that stores a recipient record in protected storage and returns the scrambled reference to anchor |
| `/footprint` | Totals, per-module totals and the energy estimate with its assumptions and sources |
| `/status` | Chain, wallet balance, identity provider, contract addresses; and the list of role holders rebuilt from the ledger's events |
| `/health` | Is the server up |

The readable indexes are JSON files on disk in the prototype. They hold no personal data: message texts are public by nature; cash step detail is limited to eight short labelled fields such as a provider name or a batch label; supply locations are site names like "Warehouse Stockholm"; notification texts are public and checked for personal data before registration. Recipient records themselves are in the identity layer's protected storage. What the relayer keeps for a recipient step is the storage reference plus a random value (a salt) whose combined fingerprint is on the ledger; it never returns that pair to anyone.

The environmental counter records every transaction's gas including the Ethereum data share, converts it to an energy and CO2 estimate with the sourced assumptions described under the environmental footprint in the evidence section, saves to disk, and can rescan the ledger for transactions sent outside the relayer, such as the deployment itself and the role grants. The free public access point to the network limits how much history can be read per request and slows down bursts; the relayer works around both.

Tests: 37, including integration tests that start a local copy of the ledger, deploy the contracts and run the full write path.

### The identity and signature layer

Neuro is a Swedish company named in the ToR as technical mentor and bench capacity. Its platform provides verified legal identities for people and organisations, legally binding digital signatures and protected storage. In Fältkedja, Neuro is the identity and signature layer, never the ledger: the record is anchored on the public test network, and Neuro proves who signed it.

The layer is a small interface with five operations: who am I, look up an identity, sign data, store a private record, load a private record. Two implementations:

- Neuro: logs in to Neuro's sandbox (their test environment) with the account SRC's Product Owner holds, looks up the organisation's legal identity, signs with it, publishes the key others need to check the signature, and stores recipient records in Neuro's vault. It never creates accounts, keys or identities; it uses what the operator set up. Credentials stay on the server; the browser never talks to Neuro.
- Mock: the same interface with local keys and in-memory storage. It is the default, so the platform runs without Neuro.

A signature made with the legal identity can be checked by anyone who has the published public key, on their own machine, without asking Neuro or SRC. This was confirmed on the sandbox and is what makes the White Flag proof independent of any single intermediary, which the ToR requires for that problem.

Known sandbox limit: stored records above roughly 100 characters cannot be read back. The layer reads every record back before using its reference, and recipient records are kept to four short fields. Whether this is a sandbox limit or a defect is a question for Neuro. Tests: 15.

### The AI service

An interface with one method per task, returning typed and structured answers. The implementation used in the prototype calls the Anthropic API from the server, with the key kept on the server; the browser calls the platform's own route, never the vendor. A mock returns fixed answers for tests and for running without a key.

The tasks: fake message check, draft, translation; cash anomalies, donor report, plain language question; supply plan versus actual, shortage forecast; White Flag text check; portfolio scoring and similar entries; pro bono matching and text normalisation; weekly and monthly report drafts; and questions over the stream's documents, which first finds the relevant passages with a standard text search ranking (BM25) over the ToR, the progress log and the portfolio, then shows those passages beside the answer and checks every citation against them.

Three rules hold for every task. The prompts forbid personal data and invented facts. The inputs are public views only: never a recipient record, and never a reader's pasted text unless the reader presses the separate check button on purpose. The output is shown with a suggestion label and a person decides. Because the provider sits behind an interface, the documented target, a Swedish sovereign cloud or a self-hosted model in line with SRC's AI strategy, replaces the prototype's provider by configuration, without touching the modules. Tests: 19.

### The web app

Next.js with React and TypeScript, styled with Tailwind. One shell with a header, module tabs grouped as Field operations and Programme office, the public verifier and the admin dashboard. Shared components: the confirm dialog, transaction status, suggestion label, role gate (a tab shows which role it needs), timeline, fingerprint display, lookups per module.

Login is a key created or imported from the wallet button and kept in the browser's local storage. Only signatures leave the browser. The role a key holds is read from the ledger, so the app has no accounts, passwords or sessions. The programme office data (portfolio, pro bono, reports) are JSON files on the web server, written only through requests signed by the admin key. Tests: 23, plus a production build.

### What is on the ledger and what is not

The ledger is public. This table is the single most important data protection fact about the platform.

| On the ledger, public | Off the ledger, under SRC's control |
| --- | --- |
| Fingerprints (hashes) of messages, allocation and step details, item descriptions, locations, entities and notification documents | Every text, label, description and document behind those fingerprints |
| Amounts in minor units | Currency, programme, partner and provider names |
| The addresses that signed, and which role they hold | The mapping from an address to a person or organisation unit |
| Times of publish, revoke, step, hand over, accept, cancel, register, withdraw | Planned routes (the plan may change; only what happened is anchored) |
| The legal identity signature and the White Flag Protocol reference | The legal identity record itself, inside Neuro |
| Nothing about any recipient | Recipient records in protected storage, referenced by a scrambled value |

A hash, or fingerprint, is a fixed-length code computed from a text. The same text always gives the same code; a single changed character gives a completely different one; and the text cannot be recovered from the code. Anchoring a hash therefore proves that a specific text existed unchanged at a specific time without revealing the text.

### Security model in brief

- A record proves which role acted, because the ledger checks the user's signature; the relayer operator cannot forge a record.
- The relayer's fee wallet can only pay for calls to the four registries.
- Read endpoints are public and read-only; write endpoints require a valid signature from a key holding the role.
- The admin key governs roles and the programme office data. On the test network today it is one key held by the Product Owner, which is a prototype shortcut, not the design.
- Secrets (network access, the relayer's key, Neuro credentials, the AI key) live in server configuration files that are never in the repository.

What has not been done, and must be before any production use: an external security review of the contracts and the relayer; a decision on how real role holders get and lose keys; rate limiting and abuse protection on the relayer; monitoring and backups run by an operations function.

## Evidence

### Demonstrations on the public test network

Every claim below is backed by a transaction listed in `docs/progress.md` with its identifier and gas, and can be looked up on the public explorer by anyone. All roles in these demonstrations were played by the Product Owner, using separate keys where two parties were needed.

- Verified Messages: a message was published (its short code in the rehearsal was 9EN0-40K2), verified as authentic from its exact text, reported as not found when one word was changed, found again by short code, revoked, and shown as revoked with both times. The AI drafted a Swedish version with editorial notes; the fake message check on the published text returned consistent.
- Cash Trail: distribution CVA-2026-002 was opened for 50,000.00 SEK; a provider step and a recipient step of 2,500.00 SEK were recorded, the recipient's record stored in Neuro's vault. The AI anomaly check returned review and named the missing partner step; a plain language question was answered from the public view; the verifier listed the steps without any person appearing.
- Supply Trail: item KIT-2026-0001 was registered and moved through two custody transfers between two different keys (one holding the logistics role, one the partner society role), each accepted by the receiver. The AI plan versus actual check returned consistent. A cancelled hand over remained visible as cancelled.
- White Flag Register: a deliberately bad draft (a person's name and phone number, partisan wording, a vague period) was rated do not register, with a neutral suggested text. The corrected notification was registered with the legal identity signature, shown as not yet valid at the time and active at a later moment, verified on the public verifier including the signature, then withdrawn.
- The whole demonstration script runs in about twenty minutes. The rehearsal on 2026-09-24 found and fixed four small defects (an output limit in the text check, step numbering, time and amount formatting in AI inputs, a form that did not reset).

### Test coverage

Automated tests are programs that check the platform's behaviour and can be rerun at any time. They were written by the Product Owner alongside the code.

| Package | Tests |
| --- | --- |
| Ledger contracts | 46 |
| Relayer, including integration tests against a local ledger | 37 |
| AI service | 19 |
| Identity layer | 15 |
| Web app, plus a production build | 23 |
| Total | 140 |

### The seven criteria at the end of the build

The ToR names seven criteria for every MVP: problem fit, technical feasibility, comparison with conventional alternatives, environmental footprint, data protection, alignment with humanitarian principles, and operational readiness of the organisation to adopt it. Each is scored 1 to 5 on the Portfolio tab, where 1 means no evidence or a negative finding and 5 means confirmed with real users or real measurements. The scores below are the Product Owner's preliminary scores based on the evidence in the repository, applied on 2026-09-24. They are not an independent assessment. The Enclave entry and the joint SRC and UNICEF entry are left unscored on purpose: there is no proposal list and no confirmed joint problem yet, and a placeholder would read as an assessment.

| Problem | Problem fit | Technical feasibility | Comparison with alternatives | Environmental footprint | Data protection | Humanitarian principles | Operational readiness | Average |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Verified crisis communication | 4 | 4 | 2 | 4 | 4 | 4 | 2 | 3.4 |
| Cash and voucher assistance | 4 | 4 | 2 | 4 | 4 | 3 | 2 | 3.3 |
| Protection of sites and personnel | 3 | 4 | 2 | 4 | 2 | 2 | 2 | 2.7 |
| Supply distribution | 4 | 4 | 2 | 4 | 4 | 3 | 2 | 3.3 |

Why the low scores are low: comparison with alternatives is 2 everywhere because the organisation's own numbers for today's processes are missing; operational readiness is 2 everywhere because no colleague has used the platform and no key management exists for real role holders; protection of sites and personnel scores 2 on data protection and humanitarian principles because a public record of a protected site raises legal and neutrality questions that only the Movement's legal function and the problem owner can settle.

| Criterion | What has been demonstrated | What is missing |
| --- | --- | --- |
| Problem fit | Four modules answer the four problem statements as the ToR wrote them: a third party confirms the record without contacting SRC | Confirmation by the internal problem owners that the flows match how the work is done today; the two field tests |
| Technical feasibility | 140 automated tests, six verified contracts, fee-free writes for users, identity layer working against Neuro's sandbox, public verifier | Behaviour under realistic load; key management for real role holders; the AI hosting decision |
| Comparison with conventional alternatives | Written per problem (`docs/comparison.md`): today's process as the ToR describes it, the prototype's process, what was measured, a conventional alternative set against it point by point; the same cash flow measured on Neuro | The organisation's own numbers: reconciliation days, time to detect and correct a spoofed message, data delays, disagreement shares. Blank tables with units and a named function wait for each |
| Environmental footprint | Live counter with sourced assumptions; see the environmental footprint below | A per-module reading at the end of testing; one assumption has no published source |
| Data protection | Every decision recorded as it was taken; only fingerprints on the ledger; recipient records in protected storage; no user database | A formal review by SRC's data protection function; an owner for the address to person mapping |
| Humanitarian principles | Verification independent of SRC and of the relayer operator; history never deleted; each party attests only to its own step; the AI never decides | Review against the Fundamental Principles by a responsible AI reviewer from the support network |
| Operational readiness | Runs from a browser, no wallet software to install, no fees for users, one confirm per write, short codes readable over the radio | Named role holders; organisational key management; field usability tests; the cost of integrating with the systems the modules would replace |

### The environmental footprint

The ToR asks for a documented answer to the environmental cost question with current data on proof-of-stake and layer 2 networks. Proof of stake is the way Ethereum has secured itself since 2022, replacing the energy-intensive mining that gave blockchain its reputation.

The counter measures gas from every transaction receipt, including the share of Ethereum data cost that Base reports, and converts it to energy with four assumptions that are named on the dashboard and sourced in the MVP report:

- Ethereum's electricity use after the switch to proof of stake: 2,601 MWh a year, the bottom-up estimate by the Crypto Carbon Ratings Institute that ethereum.org cites.
- Ethereum's total gas per year, measured from the network on 2026-09-24 by sampling 40 blocks. Dividing the first by the second gives the energy per unit of gas.
- Base's activity: about 125 operations a second (L2BEAT), and an assumed 1.5 kW for the servers that run Base's sequencer. No published figure exists for that power draw, so it is labelled as the platform's own assumption.
- Carbon intensity: 445 g CO2 per kWh, the global average for 2024 (International Energy Agency), because network operators sit in many countries.

| Since deployment, read on 2026-09-27 | Value |
| --- | --- |
| Transactions (deployments, role grants, every demonstration and rehearsal) | 36 |
| Gas used | 4,923,098 |
| Fees at test network prices (no real value) | 0.0000295 ETH |
| Estimated energy | 5.485 Wh |
| Estimated CO2 | 2.441 g |
| Estimated energy per transaction | 0.152 Wh (an email is about 1 Wh; a card payment about 1.5 Wh) |

Two cautions. The gas figures are measurements; the energy and CO2 figures are estimates and are labelled so everywhere they appear. Thirty-six transactions is a small sample from one prototype; the method is what matters, and it is reproducible: the sources are named with dates and are to be read again before any go or no-go.

### The comparison track on Neuro

To give the comparison criterion a measured alternative rather than an argument, the Cash Trail flow was also run on Neuro's own platform, in its sandbox, with the account the Product Owner holds. Neuro was not asked for help: during the FIRSTBLOCK-ATHON, the Red Cross blockchain hackathon and mentoring programme in which the Product Owner takes part, asking Neuro for support would be a conflict of interest towards other participants.

Neuro's platform records agreements as digital contracts: a template is approved once, then each instance is created from it, signed by the parties and countersigned by Neuro's server (the trust provider), which adds its own time stamp. Two forms were tried:

- Signed record form: one contract per distribution step (allocation, provider, recipient), signed by the organisation's legal identity and countersigned by Neuro. Three steps were recorded in 61 seconds end to end, about 20 seconds per step, against 10 to 20 seconds per step on the public ledger. This form was run with one identity playing all three parties.
- Token and state machine form: the design the product definition originally named, where each distribution is a digital token whose state changes are the steps. The template and the creation contract worked and were countersigned, but creating the token failed every time, because the sandbox account's wallet holds no test funds and the sandbox offers no way to obtain them through its interface. This form stays blocked until Neuro funds the wallet, which can be asked for after the hackathon.

What the side by side shows. The public ledger gives records that anyone with the reference can read and verify independently, on any explorer, with a measured fee and footprint. Neuro gives records signed by a verified legal identity, readable by the parties and by accounts granted access, with no published footprint figure. The two are not competitors in this design: Neuro proves who signed, the public ledger proves what was recorded and when, for everyone. The full table is in `docs/comparison.md`.

### What the evidence does not yet cover

- The organisation's own numbers for today's processes. Blank tables with a unit and a named function exist for each in `docs/comparison.md`.
- Fit with how the crisis communication group and logistics actually work. The two one-hour protocols in `docs/field-test.md` are written and have not been run.
- Real partners in the loop. The financial service provider and partner society steps were performed by the Product Owner's second key, not by a partner.
- Reviews by SRC's data protection function, by a responsible AI reviewer against the Fundamental Principles, and by the Movement's legal function on White Flag texts.
- Load, availability and operations under realistic use.

## Data protection and humanitarian principles

Every decision touching either was written in `docs/mvp-report.md` when it was made. The principles behind them:

Data protection

- No personal data on the ledger, by construction. Fingerprints, amounts, addresses and times only. Recipient records go to protected storage and are referenced through a fingerprint that includes a random value, so even a brute force attempt over a list of names cannot reverse it.
- No user database, no sessions, no names in the app. The identity is a key; the role is on the ledger; the mapping to people is an organisational record outside the platform.
- What a reader pastes on the verifier is fingerprinted in the browser and never stored. The separate AI check is the only action that sends a text to the AI provider, and the reader presses it on purpose.
- AI features receive public views only and their prompts forbid personal data; the White Flag text check flags names of individuals and information that would endanger people before a notification is registered.
- Professionals on the Pro Bono Board are aliases with skills and availability, not a personnel record.

Humanitarian principles

- Independence of verification: a third party checks a record without SRC, without the relayer operator and, for legal identity signatures, without Neuro.
- Nothing deleted: revocations, withdrawals and cancellations add to the history rather than erase it.
- Each party attests only to its own step; custody needs both parties; the relayer cannot act in anyone's name.
- Neutrality is an explicit check in the White Flag text review, and the AI never decides authenticity, anomaly, custody or protection status.
- Every AI output is a suggestion; nothing is written without a person's confirmation in a dialog that shows what will be recorded.

Risks that remain and who should own them

| Risk | Why it matters | Owner to name |
| --- | --- | --- |
| Staff addresses are visible on a public ledger and their pattern of activity could be linked to people over time | An address is pseudonymous, not anonymous | Data protection function, with the key management owner |
| A fingerprint of a notification or message is published, and the text later turns out to contain personal data | The fingerprint stays public forever even if the text is withdrawn; it reveals nothing by itself, but confirms the text to anyone who has it | Programme role holders, with the text check as support and a review step in the procedure |
| The AI provider processes message texts and notification drafts outside Sweden in the prototype | SRC's AI strategy names a sovereign or self-hosted target | Innovation lead, through the AI hosting decision |
| A public record that a site is protected could be read by parties who wish it harm | The ToR's own premise is that notifications are made to parties; the record contains no coordinates of individuals, but the legal review must confirm the approach | Programme owner for protection of sites and personnel, with the Movement's legal function |

## If taken forward: teams, roles and resources

Three horizons are given because they need different things: first, closing Phase 1; second, running Phase 2 as the ToR describes it; third, and only after a positive decision, taking one module towards production. Effort is in bands; roles are a role and a responsibility. "ToR" marks something the ToR already names; "new ask" marks something it does not.

### First horizon: close Phase 1 (now to the end of month 3)

Purpose: turn the built platform into decision material by adding what only the organisation can add, and take the Phase 1 go or no-go.

| Role | Responsibility | Effort band | Source |
| --- | --- | --- | --- |
| Blockchain Product Owner | Runs the field tests, fills the comparison tables with the owners, revises the scores, writes the interim validation report and the Phase 1 recommendation | 1.0 FTE to month 3 | ToR |
| Innovation lead | Steers and reviews; weekly check-in; names the problem owners with management; takes the AI hosting decision to the right forum | About 2 hours a week | ToR (weekly 30 minutes and a monthly review) plus the decisions the ToR asks SRC to take |
| Problem owner for verified crisis communication (the crisis communication group) | Confirms the flow fits live work; supplies today's detection and correction times; takes part in the field test | 1 to 2 days in total | ToR: it asks SRC to name an owner for every problem |
| Problem owner for cash and voucher assistance (programme and finance) | Supplies reconciliation days, proof request time, leakage cases; confirms the step model | 1 to 2 days in total | ToR |
| Problem owner for supply distribution (logistics) | Takes part in the field test with a partner society contact; supplies data delay and disagreement share | 1 to 2 days in total | ToR |
| Problem owner for protection of sites and personnel (programme) | Reviews the notification texts and the record model; brings the Movement's legal function in | 1 to 2 days in total | ToR |
| Partner society contact | Plays the partner in the Supply Trail test with a browser key on their own device | Half a day | New ask: the ToR names Movement partners as testers in general, not a specific contact |
| Technical mentor (Enclave has committed; Neuro and Netlight to confirm) | Reviews the contracts and relayer code; answers architecture questions | 0.1 FTE to month 3 | ToR |
| Data protection function | Reviews the decisions in the MVP report and the on-ledger data model; names the owner of the address to person mapping | 1 to 2 days | New ask |
| Responsible AI reviewer (from the support network) | Reviews the AI features against the Fundamental Principles and SRC's AI strategy | 1 to 2 days | New ask: the support network is in the ToR, this review is not |
| Facilitator for the field tests | Runs the two one-hour protocols and records results, so the Product Owner is not both builder and tester | 2 days | New ask: can be the technical mentor or a colleague |

Resources: the existing test network deployment; the Neuro sandbox account; a small amount of test network currency for the relayer wallet (free from public faucets); the AI provider key until the hosting decision; two laptops or phones per test session. Decisions needed in this horizon, all of which the ToR asks SRC to take: problem owners named, AI hosting direction chosen, FIRSTBLOCK-ATHON support package confirmed.

### Second horizon: Phase 2 as the ToR describes it (months 4 to 6)

Purpose: one joint SRC and UNICEF MVP built with the Phase 1 method, the first MVP refined on feedback, and the final recommendation at month 6. Conditional on the UNICEF partnership being formalised by month 3. If it is not, the ToR's minimum scenario applies: a written assessment and plan for the joint problem instead of a built MVP.

| Role | Responsibility | Effort band | Source |
| --- | --- | --- | --- |
| Blockchain Product Owner | Owns the joint problem selection, builds the joint MVP on the shared contracts and relayer, runs tests with both organisations, writes the final recommendation with conditions and roadmap | 1.0 FTE, 3 months | ToR |
| Innovation lead | Sponsor and line manager; owns the UNICEF relationship; presents the recommendation with the Product Owner | About 2 hours a week plus the month 6 presentation | ToR |
| UNICEF Office of Innovation counterpart | Confirms the joint problem, gives access to the UNICEF channel involved (for verified field data this would be U-Report, UNICEF's messaging platform for young people), names testers on the UNICEF side | 0.2 FTE, 3 months | ToR (partnership to be formalised) |
| Technical mentor | Code review and architecture guidance; alignment with UNICEF's blockchain standards | 0.1 FTE, 3 months | ToR |
| Problem owner on the SRC side for the joint problem | Confirms the SRC half of the flow and takes part in the tests | 2 to 3 days in total | ToR, extended to the joint problem |
| Testers at SRC and UNICEF | One test round each on the joint MVP | Half a day each, 4 to 6 people | ToR (tested with both organisations) |
| Data protection functions of both organisations | Joint review, essential if the beneficiary-safe credential is chosen | 2 to 3 days each | New ask: the ToR asks for assessment against both organisations' rules but names no function |
| Second developer from bench capacity (Netlight or Neuro) | Pairs with the Product Owner on the joint MVP, so one person is no longer the single point of failure and knowledge transfer starts | 0.5 FTE, 3 months | New ask: the ToR names bench capacity for assignments in general, not for this phase |

Resources as in the first horizon, plus: a shared test environment reachable by UNICEF testers (the web app and relayer hosted somewhere other than a laptop); the AI service on the chosen hosting; access to the UNICEF channel the joint problem uses. If the joint problem is verified field data or cross-organisation aid tracking, the existing registries and verifier cover most of it. If it is beneficiary-safe digital identity, the identity layer is the starting point and the data protection review is the gate.

### Third horizon: production track after a go (not in the ToR, conditional)

The ToR states that the stream produces tested MVPs and decision material, not production systems, and that if the case is proven, professional partners can take the MVPs into production without restarting. This horizon is therefore a new ask that only exists after a positive decision, and its shape depends on which module gets that decision. It is written so that management can see what a yes would commit the organisation to. The bands assume one module first, most likely Verified Messages, in a pilot with the crisis communication group.

| Role | Responsibility | Effort band | Source |
| --- | --- | --- | --- |
| Product owner (continuing) | Backlog, pilot design, acceptance, evidence for the pilot review | 0.5 to 1.0 FTE, 6 months | New ask |
| Development team from professional partners (bench capacity or a contract) | Hardening: organisational key management, relayer abuse protection, monitoring, backups, production deployment, accessibility | 2 developers at 1.0 FTE for 3 to 4 months, then 0.5 FTE during the pilot | New ask |
| External security review | Independent audit of the contracts and relayer before a real network is used | One engagement, 2 to 4 weeks | New ask |
| Operations owner (SRC IT or a partner) | Hosts the relayer and web app, holds the fee wallet and the admin key under a written procedure, on call during the pilot | 0.2 FTE ongoing | New ask |
| Identity and key management owner | Decides how role holders get keys (organisational wallets or the identity layer), the onboarding and revocation procedure, the address to person register | 0.2 FTE for set-up, then small | New ask |
| Crisis communication group (pilot users) | Uses the module in exercises and, if agreed, in a real incident; feedback | 2 to 4 people, a few hours a month | The ToR names the group as the problem owner; the pilot is new |
| Communications function | Publishes how the public can verify a message, the short code convention, the verifier's public address | 2 to 3 days | New ask |
| Data protection function | Signs off the production data model and the retention rules | 2 to 3 days | New ask |
| Responsible AI reviewer | Signs off the AI features on the chosen hosting | 1 to 2 days | New ask |
| Legal | Terms for the public verifier, liability for revoked messages, White Flag questions if that module is included | 2 to 3 days | New ask |

Resources: a decision between a public network (which needs a funded fee wallet; the counter gives the expected order of magnitude per message) and a permissioned network run by known parties; hosting for the relayer and web app with monitoring; the sovereign or self-hosted AI service; an incident procedure. The environmental counter continues in production and gives the per-message footprint the organisation can publish.

### What the ToR asks SRC to put in place, with status

| What the ToR asks SRC to put in place | Status at 2026-09-27 |
| --- | --- |
| Management approval of the placement | Given; the stream is running |
| Technical mentor | Enclave committed; Neuro and Netlight to confirm. Neuro cannot be approached during the FIRSTBLOCK-ATHON |
| Problem owners for each problem | Not yet named. This is the single largest blocker for problem fit, comparison and operational readiness |
| Tools and environment: deployment platform and AI hosting | Pending. The prototype uses a public test network, a laptop and the Anthropic API behind a swappable interface |
| Working agreement | In place as the placement runs |
| UNICEF partnership formalised by month 3 | Pending. Determines whether Phase 2 builds a joint MVP or writes an assessment |
| FIRSTBLOCK-ATHON support package | To confirm |

## Roadmap and decision points

| When | What | Decision point |
| --- | --- | --- |
| Now to month 3 | First horizon: problem owners named, two field tests run, comparison tables filled, data protection and responsible AI reviews, scores revised, interim validation report | Phase 1 go or no-go per problem, taken by the Innovation lead with management on the seven criteria. Possible outcomes per problem: continue into Phase 2 or a pilot; park with the conditions to reopen; drop |
| Month 3 | UNICEF partnership formalised or not | Decides between the ToR's ideal scenario (a joint MVP) and its minimum scenario (a written assessment and plan) |
| Months 4 to 5 | Second horizon: joint MVP built on the shared infrastructure and tested with both organisations; the first MVP refined on field test feedback | Test results from both organisations; comparative assessment |
| Month 6 | Evidence consolidated; final recommendation to the Innovation lead, management and the UNICEF counterpart; handover documentation | Final go or no-go on blockchain as an SRC work stream, with conditions |
| After month 6, only on a go | Third horizon: hardening, security review, pilot with the crisis communication group on one module | Pilot review after 3 months of use: keep, extend to a second module, or stop |

Conditions under which this document would recommend a no-go at month 3 for a given problem: the problem owner does not confirm the problem or the fit; the organisation's own numbers show today's process is fast and trusted enough; the data protection or legal review finds a public record unacceptable for that problem; or no owner can be found for key management. Conditions that would reopen a no-go later: a change in any of those four.

## Risks and open decisions

| Risk or decision | Effect if unresolved | Mitigation, or who decides |
| --- | --- | --- |
| Problem owners not named | Problem fit, comparison and operational readiness cannot move; the go or no-go would rest on the builder's evidence alone | Innovation lead with management, in the first horizon |
| AI hosting undecided | The prototype's provider processes texts outside Sweden; this blocks any pilot | Innovation lead; the provider interface makes the switch a configuration change |
| One key holds every role on the test network | Demonstrations, not operations; real separation of roles between real people is untested | Key management owner; the field tests use a separate key per participant |
| Neuro sandbox wallet unfunded; Neuro unreachable during the FIRSTBLOCK-ATHON | The token form of the comparison stays blocked; the storage limit question stays open | Raise both with Neuro after the hackathon |
| Free public network access point is rate limited | Slow role holder scans, occasional retries on the dashboard | A paid access point or SRC's own node in any hosted environment |
| One person built everything | Knowledge concentrated; the handover document exists but no other engineer has followed it | A second developer in the second horizon; walk through the handover with the mentor |
| Sequencer power assumption unsourced | The energy estimate could be challenged on that one figure | Labelled as an assumption; replace when a published figure exists; the gas measurements stand regardless |
| Public protection records could be misused | The core question for protection of sites and personnel | Legal and neutrality review before any test with real sites |
| Test network only | Fees, finality and availability differ on a real network | A network decision only in the third horizon, after the security review |

## Annexes

### Deployed contracts (Base Sepolia test network, chain 84532, deployment block 47211535)

| Contract | Address |
| --- | --- |
| ERC2771Forwarder | `0xE629d63296259EE2e9F5dE8271E8f53e0e9E77cb` |
| FaltkedjaRoles | `0x38350EC9637EaEe7406867FcAad231fA93507b4D` |
| MessageRegistry | `0xBc2CBd4a486589bF47530cF1bDB6b1Fa6289E6E7` |
| CashTrailRegistry | `0x9dEB0010CE05ba138b6a59d49491dd833f19e141` |
| SupplyTrailRegistry | `0x5927ea1D50b682C7De588FA0de59e5E07998B891` |
| WhiteFlagRegistry | `0xE5bb79333aaf3F88cB6BE9178d04AC77940386Fa` |

Admin and relayer address: `0x1572e983a3DB16beA25429BC013b0a4c9E2B1817`. All six contracts have their source code verified on the public explorer.

### Running the platform

From the repository root, once:

```bash
corepack pnpm install
```

Relayer, in `packages/relayer` (identity settings come from `packages/identity/.env`; set `IDENTITY_PROVIDER=neuro` in the shell to use the Neuro sandbox):

```bash
corepack pnpm dev
```

Web app, in `apps/web`:

```bash
corepack pnpm dev --port 3100
```

Then open `http://localhost:3100`. Tests: `forge test` in `packages/contracts`, `corepack pnpm test` in each other package. Environmental counter rescan after transactions sent outside the relayer: `corepack pnpm sync-footprint` in `packages/relayer`. Full operations detail in `docs/handover.md`; the twenty-minute demonstration script in `README.md`.

### Document map

| Document | Answers |
| --- | --- |
| `README.md` | What it is, how to run it, the demonstration script |
| `docs/product.md` | Scope, conventions, modules, what is beyond the ToR |
| `docs/mvp-report.md` | Every data protection and humanitarian principles decision, footprint assumptions, criteria evidence, score table |
| `docs/comparison.md` | Comparison with conventional alternatives per problem, the Neuro comparison, blank tables for the owners |
| `docs/field-test.md` | The two usability tests, observation forms, pass rule |
| `docs/handover.md` | Environment, addresses, roles, data locations, known limits |
| `docs/progress.md` | The log: done, next, open questions, every transaction identifier |
| `docs/proposal.md` | This document |

### Glossary

- Anchoring: writing a fingerprint and a time stamp on the ledger so that anyone can later prove the document existed unchanged at that time.
- Append-only: a record to which entries can only be added, never changed or removed.
- Bench capacity: consultants between paid assignments whose employer (Netlight, Neuro) makes their time available to SRC.
- FIRSTBLOCK-ATHON: the Red Cross blockchain hackathon and mentoring programme that produced the problems the ToR builds on and offers a three-month support package for the first MVP.
- FTE: full-time equivalent; 0.5 FTE is half of one person's working time.
- Gas: the unit in which a blockchain charges for the work a transaction takes; the counter converts it to an energy estimate.
- Go or no-go: the decision, per problem and at the end of each phase, to continue, park or stop.
- Hash, fingerprint: a fixed-length code computed from a text. Same text, same code; one changed character, a different code; the text cannot be recovered from the code.
- Key, address: a pair of a private key (held in the browser, never shared) and a public address derived from it; the address is the identity the ledger knows.
- Layer 2: a network that processes transactions cheaply and periodically writes a compressed summary to Ethereum, inheriting its security. Base is one.
- Ledger, chain: the shared public record where entries are anchored and cannot be altered afterwards.
- Legal identity: a verified identity of a person or organisation in Neuro's platform, able to make legally binding signatures.
- Meta transaction: a transaction signed by the user but submitted and paid for by someone else (the relayer), with the network checking the user's signature.
- MVP: minimum viable product, the smallest working version of a product that can be tested with real users.
- Proof of stake: the way Ethereum has secured itself since 2022, replacing energy-intensive mining.
- Public explorer: a website (Basescan for Base) where anyone can look up any transaction and any contract on the network.
- Public verifier: the screen anyone can use, without login, to check a record.
- Relayer: the server SRC runs that pays fees, keeps the readable half of records and serves the verifier.
- Role: a permission recorded on the ledger against an address; five exist in this platform.
- Sandbox: a provider's test environment; Neuro's sandbox is where the identity layer was tested.
- Smart contract: a program stored on the ledger whose code anyone can read and whose rules the network enforces.
- Suggestion label: the mark on every AI output stating that it is a suggestion and that nothing is recorded until a person confirms.
- Test network: a copy of a real blockchain for testing, where the currency has no value.
