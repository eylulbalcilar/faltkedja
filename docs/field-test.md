# Field test protocol

Two usability tests, one for Verified Messages and one for Supply Trail, written so that a facilitator can run them without the Product Owner and record results that feed the problem fit and operational readiness criteria and the blank rows in `docs/comparison.md`. Each test fits in one hour with one participant. Test data only: no real messages, distributions, items or people.

What the Terms of Reference ask these tests to answer: for verified crisis communication, whether the process fits how the crisis communication group actually works and how it behaves offline and on low bandwidth; for supply distribution, whether multi-party custody tracking is simpler than existing tracking for field staff.

## Common setup

- One laptop or phone per participant with the web app open (`http://localhost:3100` or the demo host), and a second device or a private window for the public verifier.
- A browser key created before the session from the wallet button and granted the role the test needs by the admin (see `docs/handover.md`, Roles). For Supply Trail a second key with the partner society role on a second device, held by the facilitator.
- The relayer running with the identity provider set to mock unless the White Flag module is shown; the tests below do not need the sandbox.
- The facilitator reads the task aloud, starts a timer when the participant touches the screen, and does not help unless the participant asks. Every request for help is noted.
- Record only the participant's role and organisation unit, never a name. Screens may be recorded if the participant agrees; recordings stay with the facilitator.

## Test A: Verified Messages

**Participant.** A member of the crisis communication group, or a communicator who sends public messages during an incident.

**Scenario read aloud.** "A shelter opens tonight. You need to send the official notice, make sure the public can check it is genuine, and later withdraw it because the address changes."

| Task | What the participant does | Done when | Target time |
| --- | --- | --- | --- |
| Publish | Publish the message "Shelter opens 18:00 at Storgatan school, bring ID." | The three steps show recorded on-chain and a short code is visible | 2 min |
| Short code | Read the short code aloud to the facilitator, who types it on the verifier on the other device | The verifier shows the official text | 1 min |
| Changed word | The facilitator pastes the text with one changed word | The participant explains why the verifier says not found | 1 min |
| AI check | Ask the AI to check a suspicious message the facilitator hands over on paper | The participant says what the verdict means and that it is a suggestion | 2 min |
| Revoke | Revoke the message | The verifier shows revoked with both times | 1 min |
| Low bandwidth | Low bandwidth: the facilitator switches the participant's device to a throttled connection and asks for one more publish | The publish completes or the participant can say what state it is in | 3 min |

**Observation form, one row per task.**

| Task | Time | Completed without help | Help requested (what) | Errors or hesitations | Participant's words |
| --- | --- | --- | --- | --- | --- |
| Publish | | | | | |
| Short code | | | | | |
| Changed word | | | | | |
| AI check | | | | | |
| Revoke | | | | | |
| Low bandwidth | | | | | |

**Questions after the tasks.** Ask, write the answer down, do not lead.

1. In an incident today, how does a message go out, and how would someone check it is yours?
2. Where in the flow you just used would you have stopped, and why?
3. Who else would need to be in this flow, and what role would they hold?
4. What would you need to trust the short code enough to read it on the radio?
5. Would you use this next week if it were available? What would stop you?

## Test B: Supply Trail

**Participants.** One logistics staff member and, on the second device, the facilitator acting as the partner society. Better: a real partner society contact.

**Scenario read aloud.** "Two hundred hygiene kits leave the warehouse for a partner and then a distribution point. Record the journey so that anyone can see where the kits are."

| Task | What the participant does | Done when | Target time |
| --- | --- | --- | --- |
| Register | Register the item: reference, description, quantity 200, route Warehouse Stockholm then Distribution point A | The item shows in the list with its route | 2 min |
| Hand over | Hand the item over to the partner's address at Warehouse Stockholm (the facilitator shows the address on the second device) | The transfer shows as pending | 2 min |
| Partner accepts | The partner accepts on the second device | The transfer shows as accepted with the location | 1 min |
| Onward and accept | The partner hands onward to the participant at Distribution point A; the participant accepts | Two accepted transfers in the timeline | 3 min |
| Verifier lookup | On the verifier, the facilitator looks the item up by reference | The participant explains what a third party can and cannot see | 1 min |
| Plan versus actual | Ask the AI to compare plan and actual | The participant says what the result means and that it is a suggestion | 1 min |
| Cancel | Start a hand over, then cancel it | The pending transfer disappears and the history keeps the cancellation | 2 min |

**Observation form, one row per task.**

| Task | Time | Completed without help | Help requested (what) | Errors or hesitations | Participant's words |
| --- | --- | --- | --- | --- | --- |
| Register | | | | | |
| Hand over | | | | | |
| Partner accepts | | | | | |
| Onward and accept | | | | | |
| Verifier lookup | | | | | |
| Plan versus actual | | | | | |
| Cancel | | | | | |

**Questions after the tasks.**

1. How is a hand over recorded today, and how long until it appears in the data the office sees?
2. The receiver had to accept before the transfer counted. Would that work at a distribution point, and what would make it fail?
3. How often do the warehouse and the partner disagree on what was delivered, and how is that settled today?
4. Is this simpler than the current note and spreadsheet? What is missing?
5. Would a partner society do their half on their own phone? What would they need first?

## Scoring

For each task: completed without help, completed with help, or not completed; and the time against the target. A module passes the fit test when every task is completed, at most one with help, and every post-test answer to question 5 is a yes with conditions the team can name.

## What goes where afterwards

- Task times and completion into `docs/comparison.md`, the "to be measured with the problem owner" tables, with the date and the participant's role.
- Answers to questions 1 and 3 into the same tables' today columns where they give a number.
- Anything that stopped a participant into `docs/progress.md` as an open question, and into the portfolio entry's notes.
- The problem fit and operational readiness scores on the Portfolio tab, revised by the Product Owner with the problem owner, saved with a signed write.
