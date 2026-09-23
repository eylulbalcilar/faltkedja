# web

Next.js web app: role-based auth, one tab per module, public verifier, admin dashboard.

## How it fits together

- The browser holds a prototype key (created or imported in the header). Roles are read from the FaltkedjaRoles contract on Base Sepolia, so the UI shows exactly what the contracts accept.
- A write is signed in the browser as an EIP-712 forward request and posted to the relayer through this app's `/api/relayer` proxy. The relayer pays gas. Every write passes the confirm dialog first.
- Reading never needs a login. The public verifier is a separate page open to everyone.
- Every AI output is shown with the suggestion label.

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
- `src/components/`: Nav, WalletPanel, RoleBadge, RequireRole, ConfirmDialog, TxStatus, HashDisplay, SuggestionLabel, ModulePage, MessagesTab, VerifierForm, CashTrailTab, CashLookup, SupplyTrailTab, SupplyLookup, WhiteFlagTab, WhiteFlagLookup.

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

## Prototype wallet

The key lives in the browser's local storage and is never sent anywhere; only signatures leave the browser. It needs no funds. This is a prototype convenience, not a production design; see `docs/mvp-report.md`.
