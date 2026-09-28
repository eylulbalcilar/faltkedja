# Handover

Everything needed to run, demonstrate and continue Fältkedja without the Product Owner in the room. Written 2026-09-24 at the end of the build. Secrets are never in this repository; the sections below name each one and where it lives.

## What it is

One platform, four field modules on a public ledger (Verified Messages, Cash Trail, Supply Trail, White Flag Register), three programme office modules off-chain (Problem Portfolio, Pro Bono Board, Reporting), an admin dashboard and one public verifier. Every ledger write is signed by the person holding the role, relayed so nobody pays gas, and confirmed in one dialog before it leaves the browser. Every AI output is a labelled suggestion.

## Repository map

```
apps/web/               Next.js app: module tabs, public verifier, admin dashboard, off-chain stores
packages/contracts/     Solidity (Foundry): roles, forwarder, four registries, deploy scripts
packages/relayer/       Express relayer: signature check, gas payment, indexes, footprint, status
packages/ai/            AI service: provider interface, Anthropic provider, mock, all tasks
packages/identity/      Identity and signature layer: Neuro provider, mock provider, local verification
docs/product.md         Product definition and conventions
docs/mvp-report.md      Decisions, seven criteria evidence, beyond the ToR
docs/comparison.md      Criterion 3: today, prototype, measured, conventional alternative, blanks for owners
docs/field-test.md      Usability test protocol for Verified Messages and Supply Trail, with observation forms
docs/progress.md        Done, next, open questions, per step
docs/handover.md        This file
docs/proposal.md        Technical documentation and project proposal for the Innovation lead: architecture, evidence, teams, roles, resources, roadmap
```

## Tools

- Node 24, pnpm through corepack (`corepack pnpm`)
- Foundry (`forge`, `cast`, `anvil`) for the contracts and for direct chain calls
- A Base Sepolia RPC endpoint (the public one works; it caps `eth_getLogs` at 1,000 blocks and rate limits bursts)
- A Basescan API key for source verification (optional)

## Environment files

Four `.env` files, none tracked by git. Each package has a `.env.example` naming its fields.

| File | Fields | Used by |
| --- | --- | --- |
| `packages/contracts/.env` | `BASE_SEPOLIA_RPC_URL`, `DEPLOYER_PRIVATE_KEY`, `ADMIN_ADDRESS`, `BASESCAN_API_KEY`, optional per-role addresses | deploy and verify scripts, `cast` calls |
| `packages/relayer/.env` | `RPC_URL`, `RELAYER_PRIVATE_KEY`, `CHAIN_ID`, optional index file paths | relayer |
| `packages/identity/.env` | `IDENTITY_PROVIDER` (`mock` or `neuro`), `NEURO_HOST`, Neuro account, key id and legal identity id | relayer (loaded when the relayer's own env sets no provider) |
| `packages/ai/.env` | `AI_PROVIDER` (`anthropic` or `mock`), `ANTHROPIC_API_KEY` | web app's AI route |

The relayer wallet needs a little Base Sepolia ETH for gas; the deployer key was used as the relayer key during the build. The web app reads `RELAYER_URL` from `apps/web/.env.local` (default `http://127.0.0.1:4000`).

## Deployed contracts (Base Sepolia, chain 84532)

Addresses are read from `packages/contracts/deployments/base-sepolia.json` by the relayer and the web app; never copy them by hand. Deployment block 47211535.

| Contract | Address |
| --- | --- |
| ERC2771Forwarder | `0xE629d63296259EE2e9F5dE8271E8f53e0e9E77cb` |
| FaltkedjaRoles | `0x38350EC9637EaEe7406867FcAad231fA93507b4D` |
| MessageRegistry | `0xBc2CBd4a486589bF47530cF1bDB6b1Fa6289E6E7` |
| CashTrailRegistry | `0x9dEB0010CE05ba138b6a59d49491dd833f19e141` |
| SupplyTrailRegistry | `0x5927ea1D50b682C7De588FA0de59e5E07998B891` |
| WhiteFlagRegistry | `0xE5bb79333aaf3F88cB6BE9178d04AC77940386Fa` |

All six are source verified on Basescan. Admin: `0x1572e983a3DB16beA25429BC013b0a4c9E2B1817`. An earlier supply registry at `0x10656C4d78AD4a46525a2A80230EF206DDA1d695` is no longer referenced.

## Running it

From the repository root, once: `corepack pnpm install`, then in `packages/contracts`: `forge build` and `git submodule update --init --recursive` if the libraries are missing.

Relayer, in `packages/relayer` (the identity settings come from `packages/identity/.env`; set `IDENTITY_PROVIDER=neuro` in the shell to use the sandbox):

```bash
corepack pnpm dev
```

Web app, in `apps/web`:

```bash
corepack pnpm dev --port 3100
```

Open `http://localhost:3100` (not `127.0.0.1`, which blocks hydration in this setup). Health: `GET http://localhost:4000/health`, status: `GET http://localhost:4000/status`.

## Roles

Five roles on the ledger: admin, communicator, logistics, programme, partner society. The admin key grants and revokes them with `cast`; the app never does. Example, granting the communicator role to an address:

```bash
cast send 0x38350EC9637EaEe7406867FcAad231fA93507b4D "grantRole(bytes32,address)" $(cast keccak "COMMUNICATOR_ROLE") <address> --private-key $DEPLOYER_PRIVATE_KEY --rpc-url $BASE_SEPOLIA_RPC_URL
```

Role ids: admin is the zero hash; the others are `keccak256` of `COMMUNICATOR_ROLE`, `LOGISTICS_ROLE`, `PROGRAMME_ROLE`, `PARTNER_SOCIETY_ROLE`. Current holders are listed on the admin dashboard, read from the ledger's events.

A person acts in the web app with a browser key (created or imported from the wallet button). The key stays in that browser's local storage; only signatures leave it. The address must hold the role on the ledger to write.

## Data that lives outside git

- `packages/relayer/data/*.json`: message texts, cash and supply records, white flag records, the footprint. Recipient records themselves are in the identity vault, never here.
- `apps/web/data/*.json`: portfolio entries, pro bono assignments and professionals, saved reports. Created from `apps/web/seed/` on first use.
- Browser local storage: the acting key.

Back up the two data folders with the environment files; they are the off-chain half of every record.

## Footprint

`GET /footprint` on the relayer returns gas and fee totals, per-module totals and the energy estimate with its assumptions (see the MVP report). After transactions sent outside the relayer (deploy script, `cast`), run in `packages/relayer`:

```bash
corepack pnpm sync-footprint
```

It scans the chain from the last scanned block. A transaction that emits no event (a plain deployment) is passed as an argument: `corepack pnpm sync-footprint <txHash>`. Restart the relayer afterwards so it loads the file.

## Neuro sandbox

Host, account and key ids are in `packages/identity/.env`. The provider uses only login, identity lookup, data signing, public key lookup and vault storage. Known sandbox limit: vault items above roughly 100 characters of tag content cannot be read back, so recipient records are kept to four short fields and every stored item is read back before its id is used. `corepack pnpm check` in `packages/identity` exercises login, signing and local verification against the configured provider. Two comparison scripts live beside it: `corepack pnpm cash-steps-on-neuro [reference] [templateId]` records a distribution as three countersigned contracts and times them; `corepack pnpm cash-on-neuro [reference] [templateId] [contractId]` is the token and state machine form, which needs a funded sandbox wallet before it can complete.

## Tests

| Package | Command | Count |
| --- | --- | --- |
| contracts | `forge test` | 46 |
| relayer | `corepack pnpm test` (integration tests start a local anvil) | 37 |
| ai | `corepack pnpm test` | 19 |
| identity | `corepack pnpm test` | 15 |
| web | `corepack pnpm test`, `corepack pnpm exec next build` | 23 |

## Known limits

- One key holds every role on the testnet (the admin address and the Product Owner's browser key). Real role holders are not named yet.
- Browser-held keys are a prototype convenience; production needs organisational wallets or the identity layer's keys.
- The public RPC rate limits bursts; the admin dashboard's role holder scan may need one retry on first load.
- The energy estimate rests on stated working assumptions, to be replaced with current published figures before any go or no-go.
- The AI provider is the Anthropic API until SRC decides on hosting (sovereign cloud or self-hosted).
- The comparison track on Neuro (same cash flow on Neuro's state machines and tokens, for the comparison with conventional alternatives) was not started.

## Showing it to someone remote

Without deploying anything, run from the repository root:

```bash
./deploy/demo-tunnel.sh
```

It starts the relayer and a production build of the web app if they are not running, keeps the laptop awake, and opens the fixed public address `https://lactational-contrasty-debora.ngrok-free.dev` (the ngrok account's free domain; set `DEMO_DOMAIN` to use another). The address works as long as the script runs. A visitor's first visit shows a one-click ngrok notice. Anyone with the address can read and verify; writing still needs a key that holds a role on the ledger. A container build for a hosted version is in `Dockerfile` and `deploy/start.sh`; it expects a persistent folder at `/data` and the relayer and AI secrets as environment variables.

## Where to look first

- A record looks wrong: the public verifier at `/verify`, then the explorer link on the admin dashboard.
- A write fails: the relayer log (it prints the contract's reason), then `GET /status` for chain and wallet balance.
- The role holder list is empty: `GET /status/roles` directly; wait a few seconds and retry.
- Something about scope or wording: `docs/product.md`, then the MVP report.
