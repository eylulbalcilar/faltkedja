# relayer

Node and Express relayer: verifies signatures and writes to the contracts so users never pay gas.

## How a relayed call works

1. The user signs an EIP-712 `ForwardRequest` in the web app. No transaction, no gas.
2. The web app posts the signed request to `POST /relay`.
3. The relayer checks the target is one of the four registries and the deadline is in the future.
4. It asks the forwarder (free view call) whether signature and nonce are valid.
5. It simulates the inner call as the user, so a contract revert such as a missing role comes back with its real reason before any gas is spent.
6. It submits `forwarder.execute` from the relayer wallet and waits for the receipt.
7. It records gas and fee for the environmental counter.

The registry stores the user's address as the actor, not the relayer's, because the forwarder verified the user's signature on-chain.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Liveness, chain id, relayer wallet, forwarder address |
| GET | `/relay/domain` | EIP-712 domain to sign against |
| GET | `/relay/nonce/:address` | Forwarder nonce for the next request |
| POST | `/relay` | Submit a signed forward request |
| GET | `/verify/message/:hash` | authentic, revoked or not_found with role and times |
| GET | `/verify/cash/:id` | Distribution header and steps |
| GET | `/verify/supply/:id` | Item header and custody history |
| GET | `/verify/whiteflag/:id?at=` | Protection status now or at a unix time |
| GET | `/footprint` | Gas and fee totals of relayed transactions |
| POST | `/messages` | Record the official text of a message whose hash is already on-chain |
| GET | `/messages` | Recorded messages with their on-chain status |
| GET | `/messages/:hashOrShortCode` | One recorded message with its on-chain status |
| POST | `/cash/distributions` | Create the off-chain allocation record; returns the id and hash to sign |
| GET | `/cash/distributions` | Known distributions with ledger state |
| GET | `/cash/distributions/:idOrReference` | Ledger steps merged with public step detail |
| POST | `/cash/distributions/:id/steps/prepare` | Prepare a step payload; recipient records go to the identity vault |
| POST | `/supply/items` | Create the off-chain item record; returns the id and hash to sign |
| POST | `/supply/locations` | Register a location label; returns its hash for a hand over |
| GET | `/supply/items` | Known items with custody state |
| GET | `/supply/items/:idOrReference` | Custody history with location labels |
| GET | `/supply/can-receive/:address` | Whether an address may take custody |
| POST | `/whiteflag/notifications` | Create the notification record, sign it with the legal identity, return what to sign into register |
| GET | `/whiteflag/notifications` | Known notifications with current status |
| GET | `/whiteflag/notifications/:idOrReference?at=` | Record, status now or at a unix time, signature check |

The `/verify` endpoints are public and read-only. Anyone can call them without contacting SRC.

`POST /relay` body, numbers as decimal strings:

```json
{
  "from": "0x...",
  "to": "0x...",
  "value": "0",
  "gas": "200000",
  "deadline": 1790000000,
  "data": "0x...",
  "signature": "0x..."
}
```

## Contents

- `src/config.ts`: environment and deployment file.
- `src/chain.ts`: viem public and wallet clients.
- `src/forwarder.ts`: the relay flow above, plus the shared EIP-712 types.
- `src/routes/`: relay, verify, footprint.
- `src/footprint.ts`: in-memory gas and fee log.
- `src/messages/hash.ts`: message canonicalisation, hash and short code (same as the web app).
- `src/messages/index.ts`: JSON-backed index of published message texts by hash and short code.
- `src/cash/hash.ts`: canonical JSON hashing, distribution ids, salted recipient payloads.
- `src/cash/index.ts`: JSON-backed index of distributions and step payloads; recipient secrets never leave it.
- `src/supply/index.ts`: JSON-backed index of items, planned routes and location labels.
- `src/whiteflag/index.ts`: JSON-backed index of protection notifications with their legal identity signatures.
- `src/abi.ts`: generated from the compiled contracts, do not edit.
- `test/`: unit tests and an end-to-end test on a local anvil chain.

## Commands

Copy `.env.example` to `.env` and set `RELAYER_PRIVATE_KEY`. `.env` is never committed. The identity provider for recipient records is read from `packages/identity/.env` (`IDENTITY_PROVIDER=mock` or `neuro`).

```bash
pnpm sync-abi
```

```bash
pnpm dev
```

```bash
pnpm test
```

`pnpm sync-abi` needs `forge` on the path and regenerates `src/abi.ts` after any contract change. `pnpm test` needs `anvil` and `forge` for the end-to-end test.
