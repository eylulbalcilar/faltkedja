# Progress

Source for the weekly update to Melanie. Updated after every step in the order of work (see `docs/product.md`).

## Done

- 2026-09-23, step 1: repository set up. Git initialised on `main`, workspace root (`package.json`, `pnpm-workspace.yaml`), `.gitignore`, `.editorconfig`, `.nvmrc`. Package folders created with one-line READMEs: `packages/contracts`, `packages/relayer`, `packages/ai`, `packages/identity`, `apps/web`. `docs/product.md` and `docs/tor.md` in place. Skeletons for `docs/mvp-report.md` and `README.md`. Remote: `github.com/eylulbalcilar/faltkedja`.

- 2026-09-23, step 2a: contract foundation. Foundry package in `packages/contracts` with forge-std and OpenZeppelin as submodules. `RoleIds` library, `FaltkedjaRoles` (one AccessControl for all modules), `FaltkedjaModule` base (role check plus ERC2771 meta transactions via OpenZeppelin's forwarder so users never pay gas). 12 tests passing: role grant and revoke, unauthorised calls rejected, meta transaction records the signer and not the relayer, tampered requests rejected.

- 2026-09-23, step 2b: one registry per module. `MessageRegistry` (publish, revoke, verify returns authentic / revoked / not found with role and time), `CashTrailRegistry` (open distribution plus allocation, FSP, partner and recipient steps as append-only events, role per step), `SupplyTrailRegistry` (register item, two-step hand over and accept, cancel, custody history), `WhiteFlagRegistry` (register with validity period and external protocol reference, withdraw, status at a given time). 46 tests passing across all suites. Data protection and humanitarian principles decisions per module written to the MVP report.

## Next

- Step 2c: deploy script and Base Sepolia deploy.

## Open questions

- Problem owners for 2.1 to 2.5 are not yet named (ToR section 9).
- AI hosting decision (Nibo, Swedish sovereign cloud or self-hosted) is pending at SRC; the prototype uses the Anthropic API until then.
- Neuro sandbox access: confirm credentials and which Agent API endpoints are open before step 3b.
