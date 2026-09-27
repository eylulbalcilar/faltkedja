# MVP Report

Phase 1 of the Blockchain Exploration and Validation Stream at the Swedish Red Cross. Product Owner: Eylül Balcılar. Innovation lead: Melanie Rideout.

This report collects, at the time each decision is made, every design decision that touches data protection or humanitarian principles, the evidence gathered against the seven criteria in the ToR, and everything built beyond the ToR. Scope, wording and claims follow `docs/tor.md`.

## Shared infrastructure

Contract set with role management, relayer, web app, public verifier, AI service, identity and signature layer, environmental counter.

### Data protection decisions

- 2026-09-23, roles on-chain are wallet addresses only. The roles contract stores which address holds which role (admin, communicator, logistics, programme, partner society). Names, emails and any link between an address and a person stay off-chain.
- 2026-09-23, meta transactions carry the signer's address on-chain. The relayer pays gas, but the forwarder verifies the user's signature and the registry records the signing address, not the relayer. This is needed so a record proves which authorised role acted. It means an SRC staff address is visible on a public ledger; the address is pseudonymous and the mapping to a person is kept off-chain.

- 2026-09-23, legal identities live in the identity layer, never on the ledger. A Neuro legal identity carries a full personal record (name, personal number, birth date, address, phone, email, organisation). The platform reads it only through the identity provider, logs property names but never values, and puts nothing from it on Base Sepolia. The only value that may be stored off-chain next to a record is the opaque legal identity id.
- 2026-09-23, the identity provider is swappable and the mock is the default. Sandbox credentials stay in `.env` on the server; no identity call is ever made from the browser. The Neuro provider uses only login, identity lookup, data signing, public key lookup and vault storage. It never creates accounts, keys or identities on its own.
- 2026-09-23, personal data needed by a module (for example a recipient record behind a Cash Trail hash) goes to the provider's protected storage (Neuro vault or the mock), and the platform keeps only the returned opaque id.
- 2026-09-23, the web app has no user database. Login is a key in the browser's local storage; the address is the identity the contracts know, and roles are read from the ledger. The app stores no names, emails or sessions on a server. The key never leaves the browser, only signatures do. Browser-held keys are a prototype convenience; production would use organisational wallets or the identity layer's keys, and this is flagged for the operational readiness criterion.
- 2026-09-23, the relayer keeps no user data. It receives a signed request, forwards it and records the transaction hash, gas and fee. It stores no names, sessions or message content. The footprint log is in memory and holds only chain data.

### Humanitarian principles decisions

- 2026-09-23, signatures made with a legal identity are verifiable by third parties without Neuro or SRC. The identity record publishes an Ed448 public key; the identity package verifies a signature locally with it. Confirmed on the sandbox on 2026-09-23: a signature returned by `Legal/SignData` verified locally as a plain Ed448 signature over the data bytes. This keeps the White Flag and Verified Messages proofs independent of any single intermediary, which is the ToR's requirement for 2.3.
- 2026-09-23, every on-chain write in the web app goes through one confirm dialog that lists what will be recorded and which role signs. Every AI output is shown with a label saying it is a suggestion and that nothing is written until a person confirms. These are the two product-level guarantees behind the convention that nothing is written on-chain without human confirmation.
- 2026-09-23, the public verifier endpoints need no login and no contact with SRC. Anyone, including a newsroom or a party to a conflict, can check a record with a read-only call. Independence of verification from SRC is what makes the proof useful to third parties.
- 2026-09-23, the relayer only pays for calls to the four registries. It refuses any other target so SRC's gas wallet cannot be used for transactions outside the platform's purpose.
- 2026-09-23, the relayer is not a trusted party. Because the forwarder checks signatures on-chain, SRC (or whoever runs the relayer) cannot write a record in a communicator's name without that communicator's signature. Independence of each role's record from the operator of the infrastructure is a precondition for the public verifier to be trusted by third parties.

## Verified Messages (verified crisis communication)

### Data protection decisions

- 2026-09-23, only the keccak256 hash of a message goes on-chain. The message text, its language, its channel and the communicator's name stay off-chain. A reader recomputes the hash from the text they received and looks it up; the ledger confirms or denies, it never reveals content.
- 2026-09-23, the official text is kept in an off-chain index, and only after its hash is on-chain. The relayer accepts a text for the index only when the registry already reports the hash as published, so nobody can attach a text to a hash SRC never signed. Official crisis messages are public by nature; the index holds no personal data and no reader input.
- 2026-09-23, the public verifier hashes the pasted text in the browser and looks up only the hash. What a reader pastes is never sent to or stored by SRC. The optional AI scam check does send the text to the AI provider, which is why it is a separate button the reader presses on purpose.
- 2026-09-23, AI prompts forbid personal data. The draft and translation prompts instruct the model never to include personal data about individuals and never to invent facts, and every result is a labelled suggestion the communicator edits before publishing.

### Humanitarian principles decisions

- 2026-09-23, revocation keeps the record. A revoked message stays on the ledger with its revocation time, so the history of what SRC said and withdrew stays auditable. Nothing is deleted.
- 2026-09-23, the AI fake message flag never decides authenticity. It reports "consistent", "suspicious" or "unclear" with reasons, and its advice always points to the on-chain proof as the only test. A reader is never told a message is authentic by a model.
- 2026-09-23, each translation is published as its own message with its own proof. A translation is a new text and gets a new hash; the communicator checks it before it is anchored, so no unchecked machine translation carries SRC's proof.
- 2026-09-23, any communicator may revoke, not only the original signer. During a crisis the signer may be unreachable, and a spoofed message must be revocable at once.

## Cash Trail (cash and voucher assistance)

### Data protection decisions

- 2026-09-23, recipient identity never touches the ledger. The recipient step carries only the hash of a salted off-chain receipt record and the amount. The salt and the record live off-chain, so the hash cannot be reversed to a person even by brute force over a list of names.
- 2026-09-23, a vault id is only used once the record has been read back. The sandbox vault accepts items it then cannot return; hashing such an id onto the ledger would leave a recipient step with no record behind it. The provider verifies the item and fails the step otherwise, so every recipient hash on the ledger has a readable record behind it.
- 2026-09-23, the recipient record is written to the identity layer's protected storage (Neuro vault, or the mock) by the relayer, and what is hashed for the ledger is the pair of the returned vault id and a random salt. The relayer keeps that pair in its index but never returns it; public views of a distribution show only step type, amount, time, actor address and public detail such as a batch label. The recipient record itself can only be read back by the account that stored it.
- 2026-09-23, step detail that is public is limited by shape: at most eight short labelled strings (provider name, transfer reference, partner reference, batch). The forms name the fields, and the recipient form is the only place where anything about a person is entered, marked as off-chain.
- 2026-09-23, the AI tasks for Cash Trail only ever receive the public view: step types, addresses, amounts, times and public detail. No recipient record reaches the model, and the prompts say recipient identity is never in the data.
- 2026-09-23, amounts are on-chain, currency is not. An amount in minor units without a currency or a recipient is not personal data; the currency and programme details stay in the off-chain payload.

### Humanitarian principles decisions

- 2026-09-23, step recording follows the party that holds the money. Programme staff record allocation and the financial service provider step; the partner society records partner and recipient steps. Each party attests only to what it did, so the chain shows independent confirmations rather than one organisation's account.
- 2026-09-23, the AI anomaly check is a suggestion for a reviewer, never an automatic block. It reports no concerns, review or urgent with the step indexes it refers to; a person decides whether to act. Same for the donor report and question answers: they carry the suggestion label and the reviewer checks them against the ledger, which is one click away on the verifier.
- 2026-09-23, "visible to authorised parties" is met by design, not by access control on a public ledger. Base Sepolia is public; what is visible is hashes, addresses and amounts. The meaning of a record (which programme, which partner, which recipient) requires the off-chain records that SRC controls.

## Supply Trail (supply distribution)

Named Supply Trail by the Product Owner on 2026-09-24 (earlier name dropped everywhere, including the contract, which was deployed again under the new name).

### Data protection decisions

- 2026-09-23, locations on-chain are warehouses and distribution points, stored as hashes of a location record. No coordinates of an individual, no home address of a recipient. Item descriptions are hashes of the off-chain batch record.
- 2026-09-23, the relayer's supply index holds only item records (reference, description, quantity), the planned route as location labels, and the label behind each location hash. Location labels are site names such as "Warehouse Stockholm" or "Distribution point A", chosen by logistics staff; the forms say so and nothing about a person is entered anywhere in this module.
- 2026-09-23, the AI tasks for Supply Trail receive items, quantities, planned routes, locations and custody transfers with actor addresses. The shortage forecast is explicitly an estimate from ledger movements only and lists the data it lacks (stock counts, demand), so nobody reads it as a stock system.

### Humanitarian principles decisions

- 2026-09-23, a receiver is checked for a role before a hand over is signed. The contract enforces that the receiver holds the logistics or partner society role; the web app checks the same before the confirm dialog so that a wrong address fails early and no gas is spent.
- 2026-09-23, the planned route is not on the ledger. The plan is the programme's intention and may change; only what actually happened is anchored. The AI comparison of plan and actual is a suggestion for the logistics team, never a judgement recorded anywhere.
- 2026-09-23, custody transfers take two steps, hand over and accept. Neither party can move custody alone, so the record reflects agreement between SRC logistics and the partner society. A cancelled hand over stays visible as cancelled; the record is append-only.

## White Flag Register (protection of sites and personnel)

### Data protection decisions

- 2026-09-23, entity ids identify a site, a team or a convoy, never a person. Team notifications must not be built from personal names; the off-chain notification document is hashed and only the hash and an external protocol reference go on-chain.
- 2026-09-23, the notification text is public by design and must stay free of personal data. It is what a third party reads to know what is protected; the form says so, the AI check flags names of individuals and information that would endanger people, and the programme officer is the one who registers. The entity label is a site, team or convoy name, hashed for the ledger; the label itself is kept in the off-chain index.

### Humanitarian principles decisions

- 2026-09-23, the registry answers "was this entity under registered protection at time t" from the same record for any t. This supports the ToR need to prove after the fact that a notification was made, without depending on SRC's own systems.
- 2026-09-23, every notification carries two independent proofs: the ledger record, anchored by a programme role's wallet, and a signature over the notification hash made with SRC's legal identity in the identity layer (Neuro in the prototype). The verifier checks the signature locally with the identity's published public key and shows "verified"; anyone can repeat that check without Neuro or SRC. A party that disputes a notification faces both a public timestamp and an institutional signature.
- 2026-09-23, the AI text check is advisory and cannot block or approve a registration. It reports ready, revise or do not register with the requirement each issue relates to (identification, period, basis, neutrality, personal data, clarity) and a suggested text the officer may take or ignore. Neutrality is one of the checks: the prompt asks for no statement that takes sides and no operational information about any party.
- 2026-09-23, this registry is an entry point compatible with the Japanese Red Cross White Flag Protocol, not a reimplementation. The `externalRef` field carries the protocol's identifier so SRC contributes to and tests that work rather than building a parallel one.
- 2026-09-23, withdrawal keeps the record with the time and the account that withdrew it. Nothing is deleted.

## Problem Portfolio

### Data protection decisions

- 2026-09-24, the portfolio is off-chain, in a JSON store inside the web app, and nothing from it is ever anchored on the ledger. Owners are recorded as a role or team ("crisis communication group"), not as a person, until SRC names problem owners (the ToR asks SRC to name them); the field label says so.
- 2026-09-24, writes are signed with the admin's browser key and the admin role is checked on the ledger. No password or user table exists; the same key that governs on-chain roles governs the portfolio.

### Humanitarian principles decisions

- 2026-09-24, the seven criteria scores are set by the Product Owner. The AI can suggest preliminary scores with reasoning and the evidence still needed, and the officer applies them to the form only by choice; the model never writes a score. Evidence for a score is the progress file and the MVP report, not the model's opinion.
- 2026-09-24, similar-entry lookup exists to merge overlapping Enclave use cases into the ToR problems rather than run them in parallel, as the ToR asks for Enclave's proposals. The lookup suggests; the Product Owner merges.

## Pro Bono Board

### Data protection decisions

- 2026-09-24, professionals are recorded by alias or role label, never by full name, and the pool holds only skills, availability, source pool and onboarding status. It is a working list for matching, not a personnel record; contact details stay in SRC's own channels. The form says so.
- 2026-09-24, the submitting colleague is recorded as a role or team, not a person. The seed assignment (this stream) names "Innovation lead" as submitter, which is how the ToR refers to that role.
- 2026-09-24, the AI matching prompt refers to professionals only by alias and id and receives no contact data. Its output is a ranked suggestion with gaps; the coordinator decides whom to ask.

### Humanitarian principles decisions

- 2026-09-24, the board follows the ToR assignment structure exactly (context, expected outcome, skills required, effort, deadline) so that an assignment can be handed to Netlight or Neuro bench capacity or an independent professional without translation. Professional pool, matching, onboarding status and impact counter are Product Owner additions, listed under Beyond the ToR.

## Reporting

### Data protection decisions

- 2026-09-24, reports are drafted only from repository documents (progress file, MVP report) and aggregate dashboard data (footprint totals, portfolio statuses, pro bono counts). No personal data reaches the drafting prompt; the documents themselves name only the Product Owner and the Innovation lead, as the ToR does.
- 2026-09-24, saved reports are off-chain and admin-signed like the other off-chain records. PDF export uses the browser's print dialog, so no document leaves the machine for conversion.

### Humanitarian principles decisions

- 2026-09-24, a report is always a human's text. The AI draft is shown with the suggestion label, the Product Owner edits it in the same screen, and only the edited text is saved and sent. The drafting prompt forbids invented results, dates, numbers and names and asks the model to say where the data is silent.

## Admin dashboard

Built 2026-09-24: criteria matrix read from the portfolio (scores are edited only on the Portfolio tab), environmental counter, system status, role holders read from the ledger's RoleGranted and RoleRevoked events, and a question box over the stream's own documents.

### Environmental counter: assumptions and sources

The ToR asks for a documented answer to the environmental cost question (under its expected results). The counter records every transaction's gas from its receipt, including the L1 data share that Base reports (l1GasUsed, l1Fee), and turns it into an energy and CO2 estimate with the assumptions below, written in `packages/relayer/src/estimate.ts` and shown on the dashboard beside the numbers. First set on 2026-09-24 as working assumptions, replaced the same day with sourced figures:

* Ethereum's electricity use after the Merge: 2,601 MWh a year, the bottom-up estimate by the Crypto Carbon Ratings Institute that ethereum.org cites (read 2026-09-24; no newer bottom-up study was found).
* Ethereum's gas throughput: measured on 2026-09-24 by sampling 40 blocks spread across the last day from a public node: average 31.4 million gas used per block against a 60 million limit, 7,139 blocks a day (Blockchair), about 224 billion gas a day, about 81.8 trillion a year. One unit of L1 gas is therefore taken as 3.1797e-05 Wh (0.0000318). A Base transaction's share is the L1 data gas in its receipt; when a receipt has none, 4,687 units are assumed, the average of this deployment's own receipts.
* Base activity: about 125 user operations a second over the past day (L2BEAT, read 2026-09-24), about 10.8 million a day. The sequencer set is assumed to draw 1.5 kW of hardware; no published figure exists, so this remains the platform's own assumption. One L2 transaction is therefore 0.00333 Wh.
* Carbon intensity: 445 g CO2 per kWh, the global average for 2024 (International Energy Agency, Electricity 2025), forecast to fall to 400 by 2027. Used because node operators sit in many countries.
* Reference points for reading the figures: a plain email about 1 Wh, a card payment about 1.5 Wh, both widely cited orders of magnitude.

Decision: the figures are labelled as estimates everywhere they appear, never as measurements of this platform. The gas figures themselves are measurements from the chain and stand on their own. The one assumption without a published source, the sequencer's power draw, is named as such on the dashboard. Sources are to be read again before the go or no-go on any entry, and the reading recorded here.

### Data protection decisions

* The dashboard reads only public ledger data (addresses, gas, events), the off-chain portfolio and this repository's documents. No recipient record, message text index or vault content is shown or sent to the model.
* Role holders are listed by address, as on the public ledger. Names of the people behind the addresses stay outside the app.

### Humanitarian principles decisions

* The question box answers only from the ToR, the progress file and the portfolio entries, with the passages given to the model shown beside the answer and every citation checked against them. An answer the sources do not cover is marked as such rather than filled from the model's general knowledge, so the dashboard cannot become a source of claims the stream never made.
* The dashboard changes nothing: no scores, no roles, no ledger writes. Decisions stay where they are taken and signed.

## Beyond the ToR

Product Owner decisions that go beyond the ToR scope, as listed in `docs/product.md`.

* Four modules built, where the ToR scopes Phase 1 as one MVP (verified crisis communication) plus a written assessment or lightweight prototype of the second-ranked problem.
* Pro Bono Board: the ToR lists pro bono programme coordination as out of scope and only defines the assignment structure (context, expected outcome, skills required, effort, deadline). Professional pool, matching, onboarding status and impact counter are additions.
* RAG in the admin dashboard: the ToR lists internal RAGs as out of scope and covered by the AI placements. This RAG is limited to this stream's own documents.
* Portfolio status values (assessed / building / testing / validated / invalidated) are the PO's; the ToR says built, tested or dropped.
* AI features not named in the ToR: draft and multilingual suggestions, natural language queries, White Flag text check, portfolio scoring and similar-entry lookup, pro bono matching and normalisation, PDF export.
* Neuro sandbox used as the comparison track: the Cash Trail distribution flow is also run on Neuro (state machines, tokens, wallet) so the comparison with conventional alternatives is measured with real data, same flow on Base Sepolia and on Neuro, footprint and duration side by side.
* Admin dashboard scope (2026-09-24): criteria matrix read from the portfolio, environmental counter with stated assumptions, system status, role holders from ledger events, and a question box over the stream's own documents. The dashboard writes nothing.
* Naming and brand (2026-09-24): the supply distribution module is named Supply Trail and its registry was deployed again under that name; the platform carries its own wordmark beside the Swedish Red Cross emblem so the site reads as a platform built for SRC, not as SRC's website; the emblem is never redrawn or recoloured.
* The Neuro comparison track for Cash Trail was run on 2026-09-24 in signed record form (one countersigned contract per step, about 20 seconds each) without involving Neuro, since the Product Owner cannot ask Neuro for support during the FIRSTBLOCK-ATHON. The token and state machine form is built and its template approved, but token creation needs a funded sandbox wallet that the API cannot provide; it stays blocked until the operator funds the wallet. Results in `docs/comparison.md`.
* The Terms of Reference are kept outside the repository (2026-09-24) and presented by the Product Owner separately; the interface shows no reference numbers, phases or steps.
* Ecosystem partners beyond Neuro and Enclave (AI Institutet, BloXcel, Blockchain Sweden, Kaupr, HyperMind Network, Sullis) appear only in the support network field and in the MVP report (responsible AI review, production roadmap, showcase), never as product claims.

## Seven criteria

Each MVP is evaluated against the seven criteria the ToR lists. What follows is the evidence at the end of the build (2026-09-24), per criterion, with what was measured, what was demonstrated and what is still missing. Scores are set by the Product Owner on the Portfolio tab and shown on the admin dashboard. On 2026-09-24 the Product Owner had the AI suggestion applied to every entry as a preliminary score, each saved with a signed write; the go or no-go stays pending on all six until the problem owners are named and the written comparison exists.

| Entry | Fit | Tech | Conv | Env | Data | Hum | Ops | Average | Reading |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Verified crisis communication | 4 | 4 | 2 | 4 | 4 | 4 | 2 | 3.4 | Built and demonstrated; comparison and owner missing |
| Cash and voucher assistance | 4 | 4 | 2 | 4 | 4 | 3 | 2 | 3.3 | Built and demonstrated; no real provider or partner in the loop |
| Protection of sites and personnel | 3 | 4 | 2 | 4 | 2 | 2 | 2 | 2.7 | Built; public notification texts and neutrality need the problem owner's review |
| Supply distribution | 4 | 4 | 2 | 4 | 4 | 3 | 2 | 3.3 | Built and demonstrated with two parties; field test missing |
| Enclave use cases | . | . | . | . | . | . | . | not scored | Intake entry; scored once the proposals are listed |
| Joint SRC and UNICEF plan | . | . | . | . | . | . | . | not scored | Outside this platform; scored once the candidates are confirmed |

The four built entries are scored on evidence in this repository. The Enclave and the joint SRC and UNICEF entries are left unscored on purpose: the model's suggestions for them were placeholders without a proposal list or confirmed candidates, and a placeholder in the matrix would read as an assessment.

| Criterion | Measured or demonstrated | Still missing |
| --- | --- | --- |
| 1. Problem fit | Four modules built against the four ToR problems and demonstrated end to end on Base Sepolia: message published, verified, revoked (3KXJ-FD77); cash distribution CVA-2026-001 with FSP and two recipient steps; supply item KIT-2026-0001 through two custody transfers; protection notification WF-2026-001 with a legal identity signature. Each one answers the problem statement literally: a third party can confirm the record without contacting SRC. | Confirmation by the internal problem owners (the ToR asks SRC to name them; not yet named) that the flows match how the work is done today. |
| 2. Technical feasibility | 46 contract, 37 relayer, 19 AI, 15 identity and 23 web tests; six verified contracts; meta transactions so users pay no gas; identity layer with the Neuro sandbox (login, signing, vault) and a local mock; public verifier with no login. Public RPC limits (1,000 block log range, rate limiting) handled in the relayer. | Load and availability under realistic use; key management for real role holders; the AI hosting decision. |
| 3. Comparison with conventional alternatives | `docs/comparison.md`: for each built module, today's process as the ToR describes it, the prototype's process, what this repository measured (timings, gas, third-party verification, two-party custody) and a conventional alternative set against it point by point. | The measurements only the organisation can make (reconciliation days, detection and correction times, data delays, disagreement shares), left as blank tables for the problem owners; the Neuro token form, blocked by wallet funding on the sandbox (the signed record form was measured). |
| 4. Environmental footprint | Counter live on the admin dashboard. 36 transactions since deployment (deployment, role grants, every demo, the rehearsal, the supply registry redeployment): 4,923,098 gas, 0.000030 ETH in fees at testnet prices, an estimated 5.485 Wh and 2.441 g CO2 under the sourced assumptions above, 0.152 Wh per transaction. | A per-module reading at the end of testing; the sequencer power draw, the one assumption without a published source; the sources read again before a go or no-go. |
| 5. Data protection | Every decision above, taken as the modules were built: only hashes on-chain; recipient records in the identity vault behind a salted hash; message texts indexed only after their hash is anchored; nothing a verifier pastes is stored; AI prompts forbid personal data and receive only public views; no user database; role holders as addresses only. | A formal review by SRC's data protection function; the mapping between addresses and people, which stays off-chain by design, needs an owner. |
| 6. Alignment with humanitarian principles | Independence of verification from SRC and from the relayer operator (forwarder checks signatures on-chain); revocation keeps history; each party attests only to its own step; the AI never decides authenticity, anomaly, custody or protection status; the White Flag text check is measured against the ToR's own requirements; legal identity signatures verifiable by third parties without Neuro or SRC. | Review against the Fundamental Principles by the responsible AI reviewer named in the support network. |
| 7. Operational readiness | The flows run from a browser with a key created in one click, no wallet extension, no gas; short codes readable over the radio; one confirm dialog per write; roles read from the ledger. | Named role holders; organisational key management; a field usability test; integration cost with the systems the modules would replace. |

## AI hosting

Prototype: the AI service (`packages/ai`) calls the Anthropic API through a provider interface, so the provider can be swapped without touching the modules. Built 2026-09-23: `AiProvider` interface, Anthropic implementation with structured outputs (model `claude-opus-5`), a mock for tests and for running without a key. The API key stays in the AI package's `.env` on the server; the browser calls this platform's own route, never the vendor.

Target: a Swedish sovereign cloud or a self-hosted model, in line with SRC's AI strategy (the ToR's ideal scenario and its list of what SRC needs to put in place). The decision on Nibo, sovereign cloud or self-hosted is pending at SRC.

Every AI output in the product is labelled as a suggestion. Nothing is written on-chain without human confirmation.
