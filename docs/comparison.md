# Comparison with conventional alternatives

The comparison with conventional alternatives, one of the seven criteria. This document puts, for each of the four built modules, the process as the Terms of Reference describe it today next to what the prototype does, lists what this repository has measured, sets a conventional alternative against it, and leaves the measurements only the problem owner can make as blank rows. Written 2026-09-24; the blanks are to be filled with the problem owners once they are named. Nothing here claims more than the Terms of Reference say about today or more than the prototype has demonstrated.

How to read the measured figures: every ledger figure comes from Base Sepolia transactions listed in `docs/progress.md`; durations are what the web app showed during the demonstrations and the rehearsal of 2026-09-24; energy figures are estimates under the assumptions in the MVP report.

## Verified crisis communication

**Today, as the Terms of Reference describe it.** Official messages circulate on social media and messaging apps next to rumours, scams and disinformation. There is no way to prove, at the moment of reading, that a message is authentic and unaltered, and no way to revoke a message that has been spoofed.

**In the prototype.** A communicator writes the message, sees the hash and the short code it will get, confirms in one dialog and signs in the browser. The relayer anchors the hash on the ledger. Anyone pastes the text, or types the short code, on the public verifier and gets authentic, revoked or not found with the signing role and time. The communicator can revoke; the record and both times stay.

**Measured in this repository.**

| What | Figure | Source |
| --- | --- | --- |
| Publish, signing to ledger confirmation | 10 to 20 seconds | rehearsal 2026-09-24 |
| Revoke, signing to ledger confirmation | 10 to 20 seconds | rehearsal 2026-09-24 |
| Verify a message on the public verifier | under 5 seconds, no login, nothing stored | rehearsal 2026-09-24 |
| One changed character | not found | rehearsal 2026-09-24 |
| Gas per publish, per revoke | 76,481 and 75,916 | tx in progress log |
| Estimated energy per transaction | about 0.3 Wh | admin dashboard, stated assumptions |
| Short code usable over radio or by voice | 8 characters, no I, L, O or U | verifier |

**Conventional alternative.** A signed PDF or a message on the organisation's own website or verified social account.

| | Prototype | Conventional |
| --- | --- | --- |
| Reader checks without contacting SRC | yes, any text or code, any device | only where the reader can reach the official channel and trusts it |
| Detects one changed word | yes, by design | no, unless the reader compares by eye |
| Revocation visible to anyone who checks | yes, with time | a correction post the reader may never see |
| Works when SRC systems are down | yes, the ledger and the verifier are independent | no |
| Needs the reader to install anything | no | no |
| Cost per message | one testnet transaction | none |

**To be measured with the problem owner (crisis communication group).**

| Measurement | Today | Unit | Who |
| --- | --- | --- | --- |
| Time from a spoofed message appearing to SRC noticing it | | hours | crisis communication group |
| Time from noticing to a public correction reaching the same audience | | hours | crisis communication group |
| Share of messages that go out through a channel a reader can verify today | | percent | crisis communication group |
| Whether the publish flow fits how the group works in a live crisis | | yes or no, with notes | crisis communication group, usability test |

## Cash and voucher assistance

**Today, as the Terms of Reference describe it.** Distribution runs through multiple intermediaries (financial service providers, partner societies, local agents) and the chain from donor to recipient is reconstructed afterwards from separate systems and reports. Reconciliation is slow, audit trails are partial, leakage is hard to detect, and donors ask for proof that funds reached the intended people.

**In the prototype.** Programme staff open a distribution with its allocation and record the financial service provider step; the partner society records partner and recipient steps. Each step is signed by the party that holds the money and anchored with its amount and time. Recipient identity stays in the identity vault; only a salted hash is on the ledger. Authorised parties and the public verifier see the chain the moment a step is confirmed; the AI flags anomalies and drafts a donor report as suggestions.

**Measured in this repository.**

| What | Figure | Source |
| --- | --- | --- |
| Open a distribution, signing to confirmation | 10 to 20 seconds | rehearsal 2026-09-24 |
| Record a step, signing to confirmation | 10 to 20 seconds | rehearsal 2026-09-24 |
| Time between steps in CVA-2026-002 (open, provider, recipient) | 54 and 102 seconds, one person at a screen | AI anomaly check, rehearsal |
| Chain from allocation to recipient visible to a third party | at once after the last step, no request to SRC | verifier |
| Anomaly the AI caught unprompted | missing partner step between provider and recipient | rehearsal 2026-09-24 |
| Gas per open, per step | 234,476 and about 150,600 | tx in progress log |
| Recipient data on the ledger | none, confirmed in the public view and in the AI input | MVP report, step 6 demo |

**Conventional alternative.** A shared spreadsheet or a shared database that every intermediary writes to, plus monthly reports.

| | Prototype | Conventional |
| --- | --- | --- |
| Each party attests only to its own step | yes, by signature and role | no, anyone with write access can edit any row |
| A step cannot be altered afterwards | yes | depends on the database's audit log and its administrator |
| Donor or auditor checks without asking SRC | yes | no, a report is produced and sent |
| Works across organisations without one of them owning the system | yes | one organisation hosts and administers it |
| Recipient identity protected | off the ledger, in the vault | in the same database as the steps unless separated by design |
| Cost per step | one testnet transaction | none |

**The same distribution on Neuro (comparison track, 2026-09-24).** Run on the Neuro sandbox with the platform's own account and legal identity, no request to Neuro. Scripts: `packages/identity/scripts/cash-on-neuro.ts` (token form) and `cash-steps-on-neuro.ts` (signed record form).

Token form, the design the product definition names (one Neuro-Feature token per distribution with a state machine whose transitions are the steps): the template was proposed and approved by the sandbox on its own within 16 seconds, the creation contract was created in 0.5 seconds and signed by the platform in 0.3 seconds, and the sandbox's trust provider countersigned it on its own. Token creation then failed every time (contract state Failed within 10 to 20 seconds of the second signature): creating a token moves its value and a 10 percent commission from the creator's wallet, the account's wallet holds 0 test units, and the sandbox lists no provider through which test funds can be obtained (`Wallet/GetServiceProvidersForBuyingEDaler` returns none). A zero value is rejected as well. The token form therefore needs a funded sandbox wallet, which only the operator can provide.

Signed record form, run instead: one contract per step (allocation, financial service provider, recipient) from a template with a no operation instruction, the step data as contract parameters, signed by the platform's legal identity and countersigned by the Neuron. Distribution CVA-NEURO-002:

| Step | Create | Sign | Neuron reports Signed | API calls | Record |
| --- | --- | --- | --- | --- | --- |
| Allocation | 0.47 s | 0.28 s | after 19.5 s | 21 (18 of them polling) | `32482282-d982-32a0-500c-37cd3456ab54@legal.sandbox1.neuro-tech.io` |
| Financial service provider | 0.39 s | 0.28 s | after 20.2 s | 21 | `32482296-d982-32ae-500c-37cd34044ba2@legal.sandbox1.neuro-tech.io` |
| Recipient | 0.39 s | 0.30 s | after 19.6 s | 20 | `324822ab-d982-32b8-500c-37cd34c8603d@legal.sandbox1.neuro-tech.io` |

Three steps in 61 seconds end to end, against 10 to 20 seconds per step on the ledger.

| | Base Sepolia (Cash Trail) | Neuro sandbox (signed records) |
| --- | --- | --- |
| Time from signature to confirmed record | 10 to 20 s | about 20 s (the Neuron's own signing cycle) |
| Who signs | the role holder's browser key; the relayer pays | the organisation's legal identity, verified by the provider |
| Who can read the record | anyone, by reference, no account | the creator and the parties, or accounts granted access with `Legal/AuthorizeAccessToContract` |
| Independent verification | any node or explorer, and the public verifier | the Neuron's own answer; the server signature can be checked against the Neuron's key |
| Parties attesting to their own step | each role signs its own step | possible with one role per step; run here with one identity for all three |
| Recipient identity | never on the ledger, hashed vault reference | never in the record, hashed reference in a parameter |
| Footprint | measured gas per step, estimated energy | no published figure; server side, no L1 data share, 20 to 21 API calls per step |
| Prerequisites | a key with the role on the ledger | an account, an approved legal identity, an approved template; a funded wallet for the token form |
| State machine and token | no; steps are events on a registry | yes in the token form, blocked here by wallet funding |

**To be measured with the problem owner (programme and finance).**

| Measurement | Today | Unit | Who |
| --- | --- | --- | --- |
| Reconciliation time for one distribution, last step to reconciled report | | days | finance |
| Number of separate systems and reports the reconstruction uses | | count | programme |
| Time to answer a donor's proof request | | days | programme |
| Leakage or duplicate cases found per year, and how they were found | | count, method | finance |
| Steps per distribution and parties involved in a real programme | | count | programme |

## Protection of sites and personnel

**Today, as the Terms of Reference describe it.** A hospital, shelter or convoy is protected by the emblem and by notifications sent to parties through channels that are slow, unverifiable and easy to dispute. There is no shared, tamper-proof record that a location or team is under protection at a given time, and no way for a third party to check it independently.

**In the prototype.** Programme staff register a notification for a site, team or convoy with a validity period; the identity layer signs it with the organisation's legal identity; the record is anchored. Anyone checks on the verifier whether the site was under registered protection at a given moment, and verifies the legal identity signature locally with the published public key. Withdrawal keeps the history. The AI checks the text against the requirements before registration, as a suggestion.

**Measured in this repository.**

| What | Figure | Source |
| --- | --- | --- |
| Register, legal identity signing plus ledger confirmation | 15 to 30 seconds | rehearsal 2026-09-24 |
| Status at any past or future moment | answered from the ledger, no request to SRC | verifier |
| Legal identity signature verified by a third party | yes, locally, Ed448 public key from the identity record | identity package, step 8 demo |
| Text check catching a person's name, a phone number and partisan wording | yes, rated do not register with a neutral suggested text | rehearsal 2026-09-24 |
| Gas per register, per withdraw | 150,836 and 78,535 | tx in progress log |

**Conventional alternative.** A notification sent by letter, email or through an intermediary, with the sender's own log as the record.

| | Prototype | Conventional |
| --- | --- | --- |
| A party can check the notification without trusting the sender or an intermediary | yes | no |
| Time of registration and withdrawal provable later | yes, on the ledger | only from the sender's own records |
| Signature bound to a verified legal identity | yes | depends on the channel |
| Disputable by the receiving party | the record itself is not; the receipt of the notification still is | both |
| Compatibility with the White Flag Protocol | an entry point compatible with its design, not a reimplementation | none |

**To be measured with the problem owner and the Movement's legal function.**

| Measurement | Today | Unit | Who |
| --- | --- | --- | --- |
| Time from decision to protect to the notification reaching the parties | | hours | programme |
| Number of disputed notifications and how they were resolved | | count, method | legal |
| Whether the record and the text meet the Movement's neutrality and legal requirements | | review outcome | legal, responsible AI reviewer |
| What the White Flag Protocol team needs from a National Society entry point | | list | White Flag Protocol contact |

## Supply distribution

**Today, as the Terms of Reference describe it.** Items move from warehouses through partners to distribution points, and their status is tracked in spreadsheets, paper and separate partner systems. Stock and delivery data arrive late and disagree, so it is hard to know what reached where, what is missing and what was diverted.

**In the prototype.** Logistics registers an item with its planned route. The holder hands over to the next party at a named location; the transfer is pending until the receiver accepts, so every custody change is a two-party record. Anyone follows the custody on the verifier; the AI compares the planned route with the accepted transfers and forecasts shortages, as suggestions.

**Measured in this repository.**

| What | Figure | Source |
| --- | --- | --- |
| Register, hand over, accept: signing to confirmation | 10 to 20 seconds each | step 7 demo and 2026-09-24 demo |
| Two-party custody record between two different key holders | demonstrated twice, four transfers | progress log |
| Planned versus actual comparison by the AI | consistent, both stops in order | rehearsal 2026-09-24 |
| Gas per register, hand over, accept | 164,274, 133,187 to 172,261, 43,123 to 65,054 | tx in progress log |
| Data that disagrees between parties | none possible: one record, accepted by both | design |

**Conventional alternative.** The warehouse spreadsheet, the partner's own system and paper delivery notes, reconciled by email.

| | Prototype | Conventional |
| --- | --- | --- |
| One record both parties accepted | yes | two or three records that may disagree |
| Where an item is right now, answerable by a third party | yes, current custodian and last accepted location | after a request and a reconciliation |
| A hand over without the receiver's acceptance | shows as pending, can be cancelled | often recorded as delivered by the sender alone |
| Works for a partner without SRC's systems | yes, a browser key with the partner society role | the partner's own system plus email |
| Field staff effort per transfer | one form, one confirm, on a phone | a paper note plus a spreadsheet row plus an email |

**To be measured with the problem owner (logistics) and a partner society.**

| Measurement | Today | Unit | Who |
| --- | --- | --- | --- |
| Delay between a physical hand over and its appearance in the tracking data | | hours or days | logistics |
| Share of shipments where warehouse and partner data disagree | | percent | logistics |
| Time to locate a missing shipment | | hours | logistics |
| Whether the two-step hand over is simpler than the current note and spreadsheet for field staff | | usability test | logistics, partner society |

## Summary

| Module | Today (ToR) | Prototype | Measured here | Owner's measurement still needed |
| --- | --- | --- | --- | --- |
| Verified crisis communication | unverifiable messages, no revocation | signed proof, public verifier, revocation | timings, gas, verify without login | detection and correction times, fit with the group |
| Cash and voucher assistance | reconstruction from separate systems, slow reconciliation | per-step signed events, identity off the ledger, anomaly suggestions | timings, gas, chain visible at once, no personal data; the same steps on Neuro as signed records, about 20 s each | reconciliation days, proof request time, leakage cases; the Neuro token form once a wallet can be funded |
| Protection of sites and personnel | slow, unverifiable, disputable notifications | ledger record with legal identity signature, status at any moment | timings, third-party signature check, text check | notification lead time, legal and neutrality review |
| Supply distribution | spreadsheets, paper, disagreeing partner data | two-party custody record, planned versus actual | timings, gas, two-party transfers | data delay, disagreement share, field usability |

What the prototype cannot show on its own: how long the conventional processes take today. Those numbers exist only inside the organisation, which is why every module ends with a blank table and a named function to fill it. Until they are filled, the comparison with conventional alternatives stays at its current score for the four built entries.
