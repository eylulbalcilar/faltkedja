# ai

AI service with a swappable provider interface. Prototype uses the Anthropic API; every output is a suggestion.

## What it does

Tasks for Verified Messages (ToR 2.1), each returning a `Suggestion` with the label, the provider and the model:

| Task | Input | Output |
| --- | --- | --- |
| `flagFakeMessage` | a text that claims to come from the Red Cross | verdict (consistent, suspicious, unclear), reasons, advice |
| `draftMessage` | a brief and a language | one draft and notes on what to confirm |
| `translateMessage` | a message and target languages | translations and notes |

The flag is a heuristic. Only the on-chain proof decides whether a message is authentic, and every prompt says so.

Tasks for Cash Trail (ToR 2.2), fed only with the public ledger view (never a recipient record):

| Task | Input | Output |
| --- | --- | --- |
| `flagCashAnomalies` | one distribution's steps | overall (no_concerns, review, urgent), findings with step indexes, summary |
| `draftDonorReport` | one distribution's steps | title, report text, figures, caveats |
| `answerCashQuery` | a question and all distributions | answer, referenced distributions, confidence |

Tasks for Supply Trail (ToR 2.4), fed with items, planned routes, locations and custody transfers:

| Task | Input | Output |
| --- | --- | --- |
| `flagSupplyInconsistencies` | one item with plan and transfers | overall (consistent, review, urgent), findings with transfer indexes, summary |
| `forecastShortages` | all items | per location risk with reasoning, summary, data gaps |

Task for the White Flag Register (ToR 2.3):

| Task | Input | Output |
| --- | --- | --- |
| `checkWhiteFlagText` | a notification draft (entity, text, validity, protocol reference) | overall (ready, revise, do not register), issues per requirement, suggested text, summary |

Tasks for the Problem Portfolio, the Pro Bono Board and Reporting (off-chain modules):

| Task | Input | Output |
| --- | --- | --- |
| `scorePortfolioEntry` | an entry and evidence text | a 1 to 5 score and reasoning per ToR criterion, evidence still needed |
| `findSimilarEntries` | an entry and the existing entries | duplicate, overlapping or related entries with reasons |
| `matchAssignment` | an assignment and the professional pool (aliases only) | ranked candidates with fit and gaps |
| `normaliseAssignment` | a colleague's free-text request | the ToR assignment structure plus questions for the submitter |
| `draftWeeklyUpdate`, `draftMonthlySummary` | progress file, MVP report, dashboard data | title, markdown, open questions, decisions needed |

## Providers

- `AnthropicProvider`: Anthropic Messages API with structured outputs, so the model answers in the task's schema. Default model `claude-opus-5`. The key lives in this package's `.env` and is read server-side only.
- `MockAiProvider`: canned answers validated against the schemas. Default when no provider is configured, and used by tests.

Documented target for SRC: a Swedish sovereign cloud or a self-hosted model behind the same `AiProvider` interface, in line with SRC's AI strategy. Swapping means one new class, no change in the modules.

## Contents

- `src/types.ts`: `AiProvider` interface and `AiError`.
- `src/suggestion.ts`: the `Suggestion` wrapper and the label text.
- `src/messages.ts`: the message tasks with their prompts and schemas.
- `src/cash.ts`: the cash tasks with their prompts and schemas.
- `src/supply.ts`: the supply tasks with their prompts and schemas.
- `src/whiteflag.ts`: the notification text check with its prompt and schema.
- `src/portfolio.ts`, `src/probono.ts`, `src/reporting.ts`: the off-chain module tasks.
- `src/anthropic.ts`, `src/mock.ts`: the providers.
- `src/index.ts`: exports and `createAiProvider(env)`.
- `src/check.ts`: command line check on a sample scam text.

## Commands

Copy `.env.example` to `.env`, set `AI_PROVIDER=anthropic` and `ANTHROPIC_API_KEY`. `.env` is never committed.

```bash
pnpm check
```

```bash
AI_PROVIDER=anthropic pnpm check
```

```bash
pnpm test
```
