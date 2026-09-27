# Fältkedja: technical documentation and project proposal

Prepared by Eylül Balcılar, Product Owner, for Melanie Rideout, Innovation lead, Swedish Red Cross. Written on 27 September 2026, at the end of the Phase 1 build of the Blockchain Exploration and Validation Stream (October 2026 to March 2027).

## How to read this document

The first half describes what was built, how it works and what it has proven. The second half describes what the stream needs if SRC takes it forward: people, roles, resources, timeline and risks.

A few conventions:

- The Terms of Reference (ToR) is the agreement that defines this stream. This document names everything in it in words, never by number.
- Effort is given in bands, for example "0.5 FTE, 3 months". FTE means full-time equivalent. 0.5 FTE is half of one person's time.
- Roles are described as a role and a responsibility, not as a person.
- Anything the ToR already asks for is marked "ToR". Anything new is marked "new ask".
- No money figures are given. They depend on sourcing decisions that belong to SRC.
- Technical terms are explained briefly where they first appear and again in the glossary at the end. Readers who are not engineers can skip the technical architecture section.

The six problems the stream works on:

| Problem | What it is |
| --- | --- |
| Verified crisis communication | People cannot tell if a message that claims to come from the Red Cross is real. A fake message cannot be withdrawn. |
| Cash and voucher assistance | Money passes through several intermediaries. The trail is reconstructed afterwards from separate systems, slowly and with gaps. |
| Protection of sites and personnel | A protected hospital, shelter or convoy has no shared record that a third party can check. |
| Supply distribution | Kits and supplies are tracked in spreadsheets, on paper and in partner systems. The data arrives late and disagrees. |
| Enclave's proposals | Use cases proposed by the partner Enclave, to be assessed with the same criteria and merged with the problems above where they overlap. |
| Joint SRC and UNICEF problems | Candidates for Phase 2 with the UNICEF Office of Innovation: verified field data, cross-organisation aid tracking, beneficiary-safe digital identity. |

Related documents in the repository: product definition, MVP report, comparison with conventional alternatives, field test protocol, handover, progress log. The ToR is held by the Product Owner outside the repository.

## Executive summary

The ToR asks one question: should blockchain become a work stream that SRC offers, and if so, where, how and with whom. Phase 1 was scoped as one MVP for verified crisis communication, plus a written assessment or a light prototype of a second problem. An MVP is the smallest working version of a product that real users can test.

What exists now is more than that. Fältkedja is one platform with four field modules that write to a public ledger: Verified Messages, Cash Trail, Supply Trail and White Flag Register. It has three office modules that do not write to the ledger: Problem Portfolio, Pro Bono Board and Reporting. It has an admin dashboard with the seven evaluation criteria and a live environmental counter. It has one public verifier that anyone can use to check a record without contacting SRC. A ledger is a shared public record that nobody can change afterwards. The platform runs on a test network, a copy of a real blockchain where nothing has monetary value.

Three rules apply everywhere. Every write to the ledger is signed by the person who holds the role. A relayer run by SRC pays the network fee, so users need no cryptocurrency. Every write is confirmed in one dialog that shows what will be recorded. Every AI output is labelled as a suggestion, and a person decides. No personal data is on the ledger.

What the evidence shows so far:

- Problem fit and technical feasibility are demonstrated for all four field problems on the test network. A message was published, verified, caught after one changed word and withdrawn. A cash distribution ran with a provider step and a recipient step. A supply item moved through two custody transfers accepted by two parties. A protection notification was signed with a verified legal identity and checked by a third party.
- The environmental cost has a measured answer for this platform. Since deployment, 36 transactions used 4.9 million gas and an estimated 5.5 Wh in total. That is about 0.15 Wh per transaction, the order of a few emails. Gas is the unit a blockchain charges for work. The energy figure is an estimate built on named public sources.
- Data protection and humanitarian principles decisions were written down as each module was built. Identity, content and locations of people stay off the ledger. Verification does not depend on SRC or on whoever runs the servers.
- The comparison with conventional alternatives is written per problem. One alternative platform, the Neuro sandbox, was measured on the same cash flow. Operational readiness and the organisation's own numbers for today's processes are still open. They need problem owners and field tests that have not happened yet.

What this evidence is not. One person, the Product Owner, built the platform and played every role in the demonstrations. The same person wrote the 140 automated tests. The scores against the seven criteria are the Product Owner's preliminary scores. No colleague and no partner organisation has used the platform yet. The evidence shows that the approach works and answers the problems as the ToR describes them. It does not yet show that the organisation would use it, or that it beats today's process.

The recommendation is therefore not a go or no-go on blockchain as a work stream. The ToR places that decision at month 6. The recommendation is smaller and can be acted on now: name the problem owners, run the two field tests, fill in the organisation's own numbers, decide on AI hosting and key management, and take the Phase 1 go or no-go at month 3 on that basis. The section on people and resources lists what this needs. The roadmap shows the path to Phase 2 with UNICEF and, if the case is proven, to production.

## What was built

### Against the ToR deliverables

| Deliverable | Status |
| --- | --- |
| A detailed problem portfolio with prioritisation and a validation framework | Done as a live module. Six entries; four scored on the seven criteria. |
| The verified crisis communication MVP with source code, documentation and test results | Done and demonstrated on the test network. |
| An interim validation report at month 3 | This document, with the MVP report and the comparison document. |
| A Phase 2 plan agreed with UNICEF | Not started. Depends on the partnership being formalised. The roadmap gives SRC's side. |
| A reusable assignment structure for the pro bono model | Done. This stream is recorded as the first assignment. |
| Weekly update and monthly review | The progress log was kept after every step. Both reports can be drafted in the Reporting tab. |
| Final recommendation at month 6 | Not due yet. This document is its input. |

More was built than the ToR asked for, by Product Owner decision. Four modules instead of one plus an assessment. A professional pool, matching and an impact counter on the Pro Bono Board. A question box over the stream's own documents. Several extra AI features. The Neuro comparison. All of this is listed in the MVP report as beyond the ToR. It adds evidence. It does not add claims.

### The modules

Field operations. These write to the ledger.

- Verified Messages. A communicator writes an official message, confirms and signs it. Only a fingerprint of the text goes on the ledger, never the text itself. Anyone can paste the text, or type a short eight-character code, into the public verifier. The answer is authentic, revoked or not found, with the signing role and time. A revoked message stays visible as revoked. AI can suggest a draft, a translation and a check of a suspicious message. It never decides.
- Cash Trail. A distribution is opened with an allocation. Each following step, to the financial service provider, to the partner and to the recipient, is recorded as a time-stamped event signed by the party that performed it. The recipient's record is stored off the ledger in protected storage. Only a scrambled reference to it is anchored. AI can suggest anomalies, a donor report and answers to plain questions, using only the public view.
- Supply Trail. Logistics registers an item with its planned route. Custody moves in two steps: one party hands over, the other accepts. Until then the transfer is pending. No party can move custody alone, so the two records cannot disagree. Anyone can follow the custody on the verifier. AI can compare the plan with what happened and forecast shortages.
- White Flag Register. Programme staff register a protection notification for a site, team or convoy, with a validity period. It is signed twice: with the organisation's verified legal identity, and with the programme role's key on the ledger. The verifier answers whether the entity was protected at any given moment. The register is compatible with the White Flag Protocol of the Japanese Red Cross and carries its reference. AI checks the text before registration: identification, period, basis, neutrality, personal data, clarity.

Programme office. These keep their data in the web app. Only the admin role can write to them.

- Problem Portfolio: the six problems and new ones, each with owner, hypothesis, scope, priority, status and the seven scores. AI suggests scores and finds similar entries.
- Pro Bono Board: assignments in the ToR's structure, a pool of professionals by alias, matching suggestions and an impact counter.
- Reporting: weekly update and monthly summary, drafted from the progress log and dashboard data, edited by a person.
- Admin dashboard: the criteria matrix, the environmental counter with its sources, recent transactions, system status, role holders and a question box over the stream's documents.

### The public verifier

One screen. No login. No contact with SRC. It checks four kinds of record: a message, a cash distribution, a supply item and a protection notification. The reader's text is fingerprinted inside the reader's browser, so nothing typed is sent to or stored by SRC. This is the product's answer to the ToR's core requirement: a third party can confirm a Red Cross record in seconds.

## Technical architecture

This section is for the engineer who takes the work over. Non-technical readers can read the overview and the table of what is on the ledger, and skip the rest.

### Overview

| Layer | What it does |
| --- | --- |
| Ledger (contracts) | Programs on the public test network that hold roles, check signatures and store records. The only place records are anchored. |
| Relayer | A server run by SRC. Checks signed requests, pays fees, stores the readable half of each record, serves the verifier, keeps the environmental counter. |
| Identity and signature | Connects to Neuro for legal identity signatures and protected storage. Has a local stand-in for running without Neuro. |
| AI service | Connects to the AI provider. One task per feature. Every output is typed and labelled as a suggestion. |
| Web app | The module tabs, the verifier, the dashboard, the office data and the user's key. |

The test network is Base Sepolia. Base is a layer 2 on Ethereum: it processes transactions cheaply and periodically writes a compressed summary to Ethereum. On a test network nothing has monetary value.

Two things are deliberately missing. There is no user database: a user's identity is a key in their browser, and the role that key holds is read from the ledger. There is no trusted middleman: the relayer cannot write in anyone's name, because the ledger checks the user's signature itself.

### The ledger layer

Six contracts, written in Solidity with the OpenZeppelin library and tested with Foundry. All six have their source code published and verified on the public explorer.

- Roles: five roles, admin, communicator, logistics, programme and partner society. A role is granted to an address by the admin, with a command line tool. The app never grants roles. Who is behind an address is an organisational record kept off the ledger.
- Forwarder: lets users act without paying fees. The user signs a request in the browser. The relayer submits it and pays. The forwarder checks the user's signature on the ledger and passes the call on as coming from the user. This pattern is called a meta transaction.
- Module base: the common base of the four registries. It gives each one the same role check and the same trust model.
- Message registry: publish, revoke, verify. Any communicator may revoke, because in a crisis the original signer may be unreachable.
- Cash Trail registry: open a distribution, record a step, read everything. Amounts are on the ledger in minor units. Currency, programme and recipient details are not.
- Supply Trail registry: register, hand over, accept, cancel. The contract checks that the receiver holds the right role. Custody moves only when the receiver accepts.
- White Flag registry: register with period, protocol reference and legal identity signature; withdraw; answer whether an entity was protected at a given time.

Nothing is ever deleted. Revocation, withdrawal and cancellation add a time and an actor. Every change emits an event, so the full history can be rebuilt from the ledger alone. 46 automated tests cover the role checks, the meta transaction path, the state changes and the failure cases.

### The write path

What happens when a communicator publishes a message:

1. The communicator fills in the form. The app shows a confirm dialog with exactly what will be recorded and which role signs. Nothing leaves the browser before this.
2. The browser key signs a structured request: target contract, call, a counter that prevents replay, a deadline.
3. The relayer checks that the target is one of the four registries, submits the transaction and pays the fee. It refuses any other target, so SRC's fee wallet cannot be used for anything else.
4. The forwarder verifies the signature and calls the registry as the communicator.
5. The relayer records the fee and gas in the environmental counter. Only then does it accept the message text into its index, after checking the ledger reports the fingerprint as published. No text can be attached to a fingerprint SRC did not sign.
6. The tab shows pending, then done, with a link to the transaction on the public explorer.

Signing to confirmation takes 10 to 20 seconds. With a legal identity signature from Neuro it takes 15 to 30 seconds.

### The relayer

A Node server. Its endpoints: relay (submit signed requests), verify (public, read-only), one index per module (the readable half of each record), footprint (totals and the energy estimate), status (chain, wallet, role holders) and health.

The indexes are JSON files in the prototype. They hold no personal data. Message texts are public by nature. Cash step details are limited to eight short labelled fields. Supply locations are site names. Notification texts are public and checked before registration. Recipient records are in the identity layer's protected storage. The relayer keeps only the reference and a random value whose combined fingerprint is on the ledger, and never returns them.

The environmental counter records the gas of every transaction, including the Ethereum data share Base reports, and converts it to an energy estimate. It can rescan the ledger for transactions sent outside the relayer, such as the deployment itself. 37 automated tests, including integration tests against a local copy of the ledger.

### The identity and signature layer

Neuro is a Swedish company named in the ToR as technical mentor and bench capacity. Its platform provides verified legal identities, legally binding signatures and protected storage. In Fältkedja, Neuro proves who signed. The public ledger proves what was recorded and when. Neuro is never the ledger.

The layer has five operations: who am I, look up an identity, sign, store a private record, load a private record. The Neuro implementation logs in to Neuro's sandbox with the account the Product Owner holds, signs with the organisation's legal identity and stores recipient records in Neuro's vault. It never creates accounts or identities. Credentials stay on the server. The browser never talks to Neuro. A local mock is the default, so the platform runs without Neuro.

A legal identity signature can be checked by anyone with the published public key, without asking Neuro or SRC. This was confirmed on the sandbox. It is what makes the White Flag proof independent of any single intermediary.

Known sandbox limit: stored records above about 100 characters cannot be read back. Recipient records are kept to four short fields and every record is read back before use. 15 automated tests.

### The AI service

One interface, one method per task, typed answers. The prototype implementation calls the Anthropic API from the server. The key stays on the server. The browser calls the platform's own route, never the vendor. A mock returns fixed answers for tests.

Tasks: fake message check, draft, translation; cash anomalies, donor report, plain questions; supply plan versus actual, shortage forecast; White Flag text check; portfolio scores and similar entries; pro bono matching; weekly and monthly report drafts; questions over the stream's documents, with the passages used shown beside the answer.

Three rules hold for every task. Prompts forbid personal data and invented facts. Inputs are public views only, never a recipient record and never a reader's pasted text unless the reader presses the check button on purpose. Every output carries a suggestion label, and a person decides. The provider sits behind an interface, so the documented target, a Swedish sovereign cloud or a self-hosted model, replaces it by configuration. 19 automated tests.

### The web app

Next.js with React and TypeScript. One shell: header, module tabs in two groups, the verifier and the dashboard. Shared components for the confirm dialog, transaction status, suggestion label and role gate.

Login is a key created or imported from the wallet button and kept in the browser. Only signatures leave the browser. The role is read from the ledger, so there are no accounts, passwords or sessions. The office data are JSON files written only through admin-signed requests. 23 automated tests and a production build.

### What is on the ledger and what is not

The ledger is public. This table is the most important data protection fact about the platform.

| On the ledger, public | Off the ledger, under SRC's control |
| --- | --- |
| Fingerprints of messages, step details, items, locations, entities and notifications | Every text, label and document behind those fingerprints |
| Amounts in minor units | Currency, programme, partner and provider names |
| The addresses that signed and their roles | Who is behind each address |
| Times of every action | Planned routes; only what happened is anchored |
| The legal identity signature and the White Flag reference | The legal identity record itself, inside Neuro |
| Nothing about any recipient | Recipient records in protected storage |

A fingerprint, or hash, is a fixed-length code computed from a text. The same text always gives the same code. One changed character gives a different code. The text cannot be recovered from the code. Anchoring a fingerprint proves that a text existed unchanged at a given time, without revealing it.

### Security in brief

- A record proves which role acted, because the ledger checks the user's signature. The relayer operator cannot forge a record.
- The relayer's fee wallet can only pay for calls to the four registries.
- Read endpoints are public. Write endpoints need a valid signature from a key that holds the role.
- The admin key governs roles and the office data. Today it is one key held by the Product Owner. That is a prototype shortcut.
- Secrets live in server configuration files that are never in the repository.

Before any production use: an external security review, a decision on how real role holders get and lose keys, abuse protection on the relayer, and monitoring and backups run by an operations function.

## Evidence

### Demonstrations on the test network

Every claim below is backed by a transaction listed in the progress log with its identifier. Anyone can look it up on the public explorer. The Product Owner played all roles, with separate keys where two parties were needed.

- Verified Messages: a message was published, verified from its exact text, reported not found after one changed word, found again by short code, and revoked with both times shown.
- Cash Trail: a distribution of 50,000 SEK was opened. A provider step and a recipient step of 2,500 SEK were recorded, with the recipient record in Neuro's vault. The AI anomaly check flagged the missing partner step. The verifier listed the steps without any person appearing.
- Supply Trail: 200 hygiene kits were registered and moved through two custody transfers between a logistics key and a partner society key. Each was accepted by the receiver. A cancelled hand over stayed visible as cancelled.
- White Flag Register: a deliberately bad draft, with a person's name, a phone number and partisan wording, was rated "do not register" with a neutral suggested text. The corrected notification was registered with the legal identity signature, verified on the public verifier and withdrawn.
- The whole demonstration takes about twenty minutes. The rehearsal on 24 September found and fixed four small defects.

### Test coverage

| Package | Automated tests |
| --- | --- |
| Ledger contracts | 46 |
| Relayer | 37 |
| AI service | 19 |
| Identity layer | 15 |
| Web app | 23 |
| Total | 140 |

### The seven criteria

The ToR names seven criteria for every MVP: problem fit, technical feasibility, comparison with conventional alternatives, environmental footprint, data protection, humanitarian principles and operational readiness. Each is scored from 1 to 5. A 1 means no evidence or a negative finding. A 5 means confirmed with real users or real measurements. The scores below are the Product Owner's preliminary scores from 24 September. They are not an independent assessment. The Enclave entry and the joint UNICEF entry are unscored, because there is nothing to score yet.

| Criterion | Crisis communication | Cash assistance | Site protection | Supply distribution |
| --- | --- | --- | --- | --- |
| Problem fit | 4 | 4 | 3 | 4 |
| Technical feasibility | 4 | 4 | 4 | 4 |
| Comparison with alternatives | 2 | 2 | 2 | 2 |
| Environmental footprint | 4 | 4 | 4 | 4 |
| Data protection | 4 | 4 | 2 | 4 |
| Humanitarian principles | 4 | 3 | 2 | 3 |
| Operational readiness | 2 | 2 | 2 | 2 |
| Average | 3.4 | 3.3 | 2.7 | 3.3 |

Why the low scores are low. Comparison is 2 everywhere because the organisation's own numbers for today's processes are missing. Operational readiness is 2 everywhere because no colleague has used the platform and there is no key management for real users. Site protection scores 2 on data protection and humanitarian principles because a public record of a protected site raises legal and neutrality questions that only the legal function and the problem owner can settle.

What is still missing per criterion:

- Problem fit: confirmation by the problem owners that the flows match today's work; the two field tests.
- Technical feasibility: behaviour under real load; key management; the AI hosting decision.
- Comparison: the organisation's numbers, such as reconciliation days and time to correct a fake message. Blank tables wait for them in the comparison document.
- Environmental footprint: a reading per module after testing; one assumption has no published source.
- Data protection: a formal review by SRC's data protection function; an owner for the address to person mapping.
- Humanitarian principles: a review against the Fundamental Principles by a responsible AI reviewer.
- Operational readiness: named role holders; key management; field tests; integration cost with the systems replaced.

### The environmental footprint

The ToR asks for a documented answer to the environmental cost question, with current data on proof-of-stake and layer 2 networks. Proof of stake is how Ethereum has secured itself since 2022. It replaced the energy-heavy mining that gave blockchain its reputation.

The counter measures gas from every transaction and converts it to energy with four assumptions. Each is named on the dashboard and sourced in the MVP report:

- Ethereum's yearly electricity use: 2,601 MWh, the estimate by the Crypto Carbon Ratings Institute that ethereum.org cites.
- Ethereum's yearly gas, measured from the network on 24 September by sampling 40 blocks.
- Base's activity, about 125 operations a second (L2BEAT), and an assumed 1.5 kW for Base's servers. No published figure exists for that power, so it is labelled as the platform's own assumption.
- Carbon intensity of 445 g CO2 per kWh, the 2024 global average (International Energy Agency).

| Since deployment, read on 27 September | Value |
| --- | --- |
| Transactions | 36 |
| Gas used | 4,923,098 |
| Estimated energy | 5.485 Wh |
| Estimated CO2 | 2.441 g |
| Energy per transaction | 0.152 Wh. An email is about 1 Wh, a card payment about 1.5 Wh. |

Two cautions. Gas is measured; energy and CO2 are estimates, and are labelled as such everywhere. Thirty-six transactions is a small sample. The method is what matters, and it can be repeated. The sources are to be read again before any go or no-go.

### The comparison on Neuro

To measure an alternative rather than argue about one, the Cash Trail flow was also run on Neuro's own platform, in its sandbox, with the Product Owner's account. Neuro was not asked for help. During the FIRSTBLOCK-ATHON, the Red Cross blockchain hackathon in which the Product Owner takes part, asking Neuro would be a conflict of interest towards other participants.

Neuro records agreements as digital contracts. A template is approved once. Each instance is created from it, signed by the parties and countersigned by Neuro's server with its time stamp. Two forms were tried:

- Signed records: one contract per step, signed by the legal identity and countersigned by Neuro. Three steps took 61 seconds in total, about 20 seconds per step. The public ledger takes 10 to 20 seconds per step. One identity played all three parties.
- Tokens and state machines: the original design, where each distribution is a digital token and the steps are its state changes. The template and the creation contract worked. Creating the token failed, because the sandbox wallet holds no test funds and offers no way to obtain them. This form stays blocked until Neuro funds the wallet, which can be asked for after the hackathon.

What the comparison shows. The public ledger gives records anyone can read and verify, with a measured fee and footprint. Neuro gives records signed by a verified legal identity, readable by the parties, with no published footprint. The two are not competitors in this design. Neuro proves who signed. The public ledger proves what was recorded and when.

### What the evidence does not yet cover

- The organisation's own numbers for today's processes.
- Whether the flows fit how the crisis communication group and logistics actually work. The two field test protocols are written and not yet run.
- Real partners. The provider and partner steps were performed by the Product Owner's second key.
- Reviews by the data protection function, a responsible AI reviewer and the legal function.
- Load, availability and operations under real use.

## Data protection and humanitarian principles

Every decision touching either was written in the MVP report when it was made. The principles behind them:

Data protection

- No personal data on the ledger. Fingerprints, amounts, addresses and times only. Recipient records are in protected storage behind a fingerprint that includes a random value, so a list of names cannot reverse it.
- No user database, no sessions, no names in the app. The identity is a key. The role is on the ledger. The mapping to people is kept outside the platform.
- What a reader pastes into the verifier is fingerprinted in the browser and never stored.
- AI features receive public views only. The White Flag text check flags names and information that would endanger people.
- Professionals on the Pro Bono Board are aliases with skills and availability, not a personnel record.

Humanitarian principles

- Anyone can verify a record without SRC, without the relayer operator and, for legal identity signatures, without Neuro.
- Nothing is deleted. Revocations, withdrawals and cancellations are added to the history.
- Each party attests only to its own step. Custody needs both parties. The relayer cannot act in anyone's name.
- Neutrality is an explicit check in the White Flag text review. AI never decides authenticity, anomaly, custody or protection status.
- Every AI output is a suggestion. Nothing is written without a person's confirmation.

Remaining risks and who should own them:

| Risk | Owner to name |
| --- | --- |
| Staff addresses are visible on the public ledger and could be linked to people over time | Data protection function, with the key management owner |
| A fingerprint is published for a text that later turns out to contain personal data. The fingerprint stays public forever. | Programme role holders, with a review step in the procedure |
| The AI provider processes texts outside Sweden in the prototype | Innovation lead, through the AI hosting decision |
| A public record that a site is protected could be read by parties who wish it harm | Programme owner for site protection, with the Movement's legal function |

## If taken forward: people, roles and resources

Three horizons are given, because each needs different things. The first closes Phase 1. The second runs Phase 2 as the ToR describes it. The third, only after a positive decision, takes one module towards production.

### First horizon: close Phase 1 (now to the end of month 3)

Purpose: add what only the organisation can add, and take the Phase 1 go or no-go.

| Role | Responsibility | Effort | Source |
| --- | --- | --- | --- |
| Blockchain Product Owner | Runs the field tests, fills the comparison tables with the owners, revises the scores, writes the interim report and the recommendation | 1.0 FTE to month 3 | ToR |
| Innovation lead | Steers and reviews. Names the problem owners with management. Takes the AI hosting decision to the right forum | About 2 hours a week | ToR |
| Problem owner, crisis communication | Confirms the flow fits live work. Supplies today's detection and correction times. Joins the field test | 1 to 2 days | ToR |
| Problem owner, cash assistance | Supplies reconciliation days, proof request time, leakage cases | 1 to 2 days | ToR |
| Problem owner, supply distribution | Joins the field test with a partner society contact. Supplies data delay and disagreement share | 1 to 2 days | ToR |
| Problem owner, site protection | Reviews the notification texts and the record model. Brings in the legal function | 1 to 2 days | ToR |
| Partner society contact | Plays the partner in the Supply Trail test on their own device | Half a day | New ask |
| Technical mentor | Reviews the contracts and relayer code. Answers architecture questions | 0.1 FTE to month 3 | ToR |
| Data protection function | Reviews the decisions and the data model. Names the owner of the address to person mapping | 1 to 2 days | New ask |
| Responsible AI reviewer | Reviews the AI features against the Fundamental Principles and SRC's AI strategy | 1 to 2 days | New ask |
| Field test facilitator | Runs the two one-hour tests, so the builder is not also the tester | 2 days | New ask |

Resources: the existing test network deployment, the Neuro sandbox account, a little test network currency for the relayer wallet, the AI provider key until the hosting decision, two devices per test session. Decisions the ToR already asks SRC to take: problem owners, AI hosting direction, FIRSTBLOCK-ATHON support package.

### Second horizon: Phase 2 as the ToR describes it (months 4 to 6)

Purpose: one joint SRC and UNICEF MVP built with the Phase 1 method, the first MVP refined on feedback, and the final recommendation at month 6. This depends on the UNICEF partnership being formalised by month 3. If it is not, the ToR's minimum scenario applies: a written assessment and plan instead of a built MVP.

| Role | Responsibility | Effort | Source |
| --- | --- | --- | --- |
| Blockchain Product Owner | Selects the joint problem with UNICEF, builds the joint MVP on the shared infrastructure, runs the tests, writes the final recommendation | 1.0 FTE, 3 months | ToR |
| Innovation lead | Sponsor and line manager. Owns the UNICEF relationship. Presents the recommendation | About 2 hours a week, plus the month 6 presentation | ToR |
| UNICEF Office of Innovation counterpart | Confirms the joint problem, gives access to the UNICEF channel involved, names UNICEF testers | 0.2 FTE, 3 months | ToR |
| Technical mentor | Code review. Alignment with UNICEF's blockchain standards | 0.1 FTE, 3 months | ToR |
| SRC problem owner for the joint problem | Confirms the SRC half of the flow. Joins the tests | 2 to 3 days | ToR |
| Testers at SRC and UNICEF | One test round each | Half a day each, 4 to 6 people | ToR |
| Data protection functions of both organisations | Joint review, essential if the digital identity problem is chosen | 2 to 3 days each | New ask |
| Second developer from bench capacity | Pairs with the Product Owner. Removes the single point of failure and starts knowledge transfer | 0.5 FTE, 3 months | New ask |

Resources as in the first horizon, plus a shared test environment reachable by UNICEF testers, the AI service on the chosen hosting, and access to the UNICEF channel. If the joint problem is verified field data or aid tracking, the existing registries cover most of it. If it is digital identity, the identity layer is the starting point and the data protection review is the gate.

### Third horizon: production track after a go (not in the ToR)

The ToR says the stream produces tested MVPs and decision material, not production systems. It also says that if the case is proven, professional partners can take the MVPs into production without restarting. This horizon exists only after a positive decision. It is written so that management can see what a yes would commit the organisation to. The bands assume one module first, most likely Verified Messages, in a pilot with the crisis communication group.

| Role | Responsibility | Effort | Source |
| --- | --- | --- | --- |
| Product owner | Backlog, pilot design, acceptance, evidence for the pilot review | 0.5 to 1.0 FTE, 6 months | New ask |
| Development team from professional partners | Hardening: key management, abuse protection, monitoring, backups, deployment, accessibility | 2 developers, 3 to 4 months, then 0.5 FTE in the pilot | New ask |
| External security review | Independent audit of the contracts and the relayer | 2 to 4 weeks | New ask |
| Operations owner | Hosts the relayer and web app. Holds the fee wallet and admin key under a written procedure | 0.2 FTE ongoing | New ask |
| Key management owner | Decides how role holders get keys. Onboarding and revocation. The address to person register | 0.2 FTE for set-up | New ask |
| Crisis communication group | Uses the module in exercises and, if agreed, in a real incident | 2 to 4 people, a few hours a month | ToR names the group; the pilot is new |
| Communications function | Publishes how the public can verify a message and the verifier's address | 2 to 3 days | New ask |
| Data protection, responsible AI reviewer, legal | Sign off the production data model, the AI features on the chosen hosting, and the terms for the verifier | 2 to 3 days each | New ask |

Resources: a decision between a public network, which needs a funded fee wallet, and a permissioned network run by known parties; hosting with monitoring; the sovereign or self-hosted AI service; an incident procedure. The environmental counter continues in production and gives the per-message footprint SRC can publish.

### What the ToR asks SRC to put in place

| Item | Status on 27 September 2026 |
| --- | --- |
| Management approval of the placement | Given. The stream is running. |
| Technical mentor | Enclave committed. Neuro and Netlight to confirm. Neuro cannot be approached during the hackathon. |
| Problem owners | Not yet named. The largest single blocker. |
| Deployment platform and AI hosting | Pending. The prototype uses a test network, a laptop and the Anthropic API behind a swappable interface. |
| Working agreement | In place. |
| UNICEF partnership formalised by month 3 | Pending. Decides whether Phase 2 builds a joint MVP or writes an assessment. |
| FIRSTBLOCK-ATHON support package | To confirm. |

## Roadmap and decision points

| When | What | Decision |
| --- | --- | --- |
| Now to month 3 | Problem owners named. Two field tests run. Comparison tables filled. Data protection and responsible AI reviews. Scores revised. Interim report. | Phase 1 go or no-go per problem, by the Innovation lead with management. Outcomes: continue, park with conditions, or drop. |
| Month 3 | UNICEF partnership formalised or not | Joint MVP, or written assessment and plan |
| Months 4 to 5 | Joint MVP built and tested with both organisations. First MVP refined on field test feedback. | Test results from both organisations |
| Month 6 | Evidence consolidated. Final recommendation to the Innovation lead, management and UNICEF. Handover. | Final go or no-go on blockchain as an SRC work stream |
| After month 6, only on a go | Hardening, security review, pilot with the crisis communication group | Pilot review after 3 months: keep, extend, or stop |

A no-go at month 3 would be recommended for a problem if any of these holds: the problem owner does not confirm the problem or the fit; the organisation's numbers show today's process is fast and trusted enough; the data protection or legal review finds a public record unacceptable; no owner can be found for key management. A change in any of these would reopen the question.

## Risks and open decisions

| Risk or decision | Effect if unresolved | Who decides or what mitigates |
| --- | --- | --- |
| Problem owners not named | Problem fit, comparison and readiness cannot move | Innovation lead with management |
| AI hosting undecided | Texts are processed outside Sweden. Blocks any pilot | Innovation lead. The switch is a configuration change |
| One key holds every role | Demonstrations only. Real role separation untested | Key management owner. Field tests use one key per participant |
| Neuro wallet unfunded; Neuro unreachable during the hackathon | The token form stays blocked | Raise with Neuro after the hackathon |
| Free network access point is rate limited | Slow role scans, occasional retries | A paid access point or SRC's own node |
| One person built everything | Knowledge concentrated | A second developer in the second horizon. Walk through the handover with the mentor |
| Server power assumption unsourced | The energy estimate can be challenged on one figure | Labelled as an assumption. Gas measurements stand regardless |
| Public protection records could be misused | The core question for site protection | Legal and neutrality review before any test with real sites |
| Test network only | Fees and availability differ on a real network | Network decision only in the third horizon |

## Annexes

### Deployed contracts

Base Sepolia test network, chain 84532, deployment block 47211535. All six contracts have verified source code on the public explorer.

| Contract | Address |
| --- | --- |
| Forwarder | `0xE629d63296259EE2e9F5dE8271E8f53e0e9E77cb` |
| Roles | `0x38350EC9637EaEe7406867FcAad231fA93507b4D` |
| Message registry | `0xBc2CBd4a486589bF47530cF1bDB6b1Fa6289E6E7` |
| Cash Trail registry | `0x9dEB0010CE05ba138b6a59d49491dd833f19e141` |
| Supply Trail registry | `0x5927ea1D50b682C7De588FA0de59e5E07998B891` |
| White Flag registry | `0xE5bb79333aaf3F88cB6BE9178d04AC77940386Fa` |

Admin and relayer address: `0x1572e983a3DB16beA25429BC013b0a4c9E2B1817`.

### Running the platform

Install once from the repository root:

```bash
corepack pnpm install
```

Start the relayer in `packages/relayer`:

```bash
corepack pnpm dev
```

Start the web app in `apps/web`:

```bash
corepack pnpm dev --port 3100
```

Open `http://localhost:3100`. Tests: `forge test` in the contracts package, `corepack pnpm test` in the others. The handover document has the full operations detail. The README has the twenty-minute demonstration script.

### Document map

| Document | What it answers |
| --- | --- |
| README | What it is, how to run it, the demonstration script |
| Product definition | Scope, conventions, modules, what is beyond the ToR |
| MVP report | Every data protection and humanitarian principles decision, footprint sources, criteria evidence |
| Comparison | Today's process versus the prototype per problem, the Neuro comparison, blank tables for the owners |
| Field test protocol | The two usability tests, observation forms, pass rule |
| Handover | Environment, addresses, roles, data locations, known limits |
| Progress log | Done, next, open questions, every transaction |
| This document | Technical documentation and proposal |

### Glossary

- Anchoring: writing a fingerprint and a time on the ledger, so anyone can later prove the document existed unchanged at that time.
- Bench capacity: consultants between paid assignments whose employer makes their time available.
- FIRSTBLOCK-ATHON: the Red Cross blockchain hackathon and mentoring programme behind the problems in the ToR.
- FTE: full-time equivalent. 0.5 FTE is half of one person's time.
- Gas: the unit a blockchain charges for the work a transaction takes.
- Go or no-go: the decision, per problem and per phase, to continue, park or stop.
- Hash, fingerprint: a fixed-length code computed from a text. Same text, same code. One changed character, a different code. The text cannot be recovered from the code.
- Key, address: a private key held in the browser and the public address derived from it. The address is the identity the ledger knows.
- Layer 2: a network that processes transactions cheaply and writes summaries to Ethereum. Base is one.
- Ledger: a shared public record that cannot be changed afterwards.
- Legal identity: a verified identity in Neuro's platform that can make legally binding signatures.
- Meta transaction: a transaction signed by the user but submitted and paid for by the relayer.
- MVP: the smallest working version of a product that real users can test.
- Proof of stake: how Ethereum has secured itself since 2022, replacing energy-heavy mining.
- Public explorer: a website where anyone can look up any transaction and contract on the network.
- Public verifier: the screen anyone can use, without login, to check a record.
- Relayer: the server SRC runs that pays fees, keeps the readable half of records and serves the verifier.
- Role: a permission recorded on the ledger against an address.
- Sandbox: a provider's test environment.
- Smart contract: a program stored on the ledger whose rules the network enforces.
- Suggestion label: the mark on every AI output saying that it is a suggestion and that a person decides.
- Test network: a copy of a real blockchain for testing, where the currency has no value.
