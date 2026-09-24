# web

Next.js web app: role-based auth, one tab per module, public verifier, admin dashboard.

## How it fits together

- The browser holds a prototype key (created or imported in the header). Roles are read from the FaltkedjaRoles contract on Base Sepolia, so the UI shows exactly what the contracts accept.
- A write is signed in the browser as an EIP-712 forward request and posted to the relayer through this app's `/api/relayer` proxy. The relayer pays gas. Every write passes the confirm dialog first.
- Reading never needs a login. The public verifier is a separate page open to everyone.
- Every AI output is shown with the suggestion label.
- The off-chain modules (Problem Portfolio, Pro Bono Board, Reporting) keep their records in JSON files under `data/`, seeded from `seed/`. Writes are signed with the admin's browser key and the admin role is checked on the ledger; no user database exists.

## Contents

- `src/app/`: layout, home, one page per module, the public verifier, the relayer proxy route and the AI route (`/api/ai/:task`, key stays server-side).
- `src/lib/deployment.ts`: contract addresses imported from `packages/contracts/deployments/base-sepolia.json`.
- `src/lib/roles.ts`: role ids, labels, on-chain role reading.
- `src/lib/wallet.ts`: browser key storage and forward request signing.
- `src/lib/relayer.ts`: client for the relayer through the proxy.
- `src/lib/session.tsx`: React context with the active key and its roles.
- `src/lib/modules.ts`: the module tabs, ToR references and write roles.
- `src/lib/shortcode.ts`: low-bandwidth short code for a hash.
- `src/lib/messageHash.ts`: canonical text to hash, same as the relayer.
- `src/lib/messagesApi.ts`: clients for the message index, the verifier and the AI route.
- `src/lib/verifyInput.ts`: tells hash, short code and text apart on the verifier.
- `src/lib/cashApi.ts`: clients for the cash endpoints and cash AI tasks, amount formatting, step enums.
- `src/lib/supplyApi.ts`: clients for the supply endpoints and supply AI tasks.
- `src/lib/whiteflagApi.ts`: clients for the white flag endpoints and the text check, time conversion.
- `src/lib/store.ts`: JSON collection store for the off-chain modules (server only).
- `src/lib/signedMessage.ts`, `src/lib/signedRequest.ts`, `src/lib/adminAuth.ts`: signed admin writes, browser side and server side.
- `src/lib/portfolio.ts`, `src/lib/probono.ts`, `src/lib/reporting.ts`: types and helpers of the off-chain modules.
- `src/app/api/portfolio`, `src/app/api/probono`, `src/app/api/reports`: the off-chain module APIs.
- `seed/`: seed records (ToR problems 2.1 to 2.6, this stream as the first pro bono assignment).
- `src/components/`: AppHeader, AppFooter, RoleBadge, RequireRole, LedgerMarker, StatusPill, ConfirmDialog, TxStatus, Timeline, HashDisplay, SuggestionLabel, Feedback (DataCard, EmptyState, ErrorBanner, Skeleton), ModulePage, MessagesTab, VerifierForm, CashTrailTab, CashLookup, SupplyTrailTab, SupplyLookup, WhiteFlagTab, WhiteFlagLookup, PortfolioTab, ProBonoTab, ReportingTab.

## Commands

Copy `.env.example` to `.env.local`. Start the relayer first (`pnpm dev` in `packages/relayer`), then:

```bash
pnpm dev
```

```bash
pnpm test
```

```bash
pnpm build
```

## Design system

"Paper and ledger". Tokens live in `src/app/globals.css` as CSS variables and a Tailwind v4 theme (`docs/design-tokens.json` holds the same values as data). Type is IBM Plex Sans, Plex Sans Arabic and Plex Mono through `next/font`, icons are Lucide. Rules that matter when adding UI:

- The accent appears at most twice per view: the primary action and the ledger markers. The brand red is only in the logo file.
- Status is always an icon plus a word in a pill; the pill shape is reserved for status.
- Everything an AI produced sits in `SuggestionLabel`, dashed with the cool tint; nothing else is dashed.
- Every ledger write goes through `ConfirmDialog`; every write shows `TxStatus` with gas.
- Borders before shadows; a shadow means the element floats (dialog, toast).
- No em or en dashes, no exclamation marks, buttons are verbs.

## Prototype wallet

The key lives in the browser's local storage and is never sent anywhere; only signatures leave the browser. It needs no funds. This is a prototype convenience, not a production design; see `docs/mvp-report.md`.
