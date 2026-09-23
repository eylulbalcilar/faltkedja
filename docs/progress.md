# Progress

Source for the weekly update to Melanie. Updated after every step in the order of work (see `docs/product.md`).

## Done

- 2026-09-23, step 1: repository set up. Git initialised on `main`, workspace root (`package.json`, `pnpm-workspace.yaml`), `.gitignore`, `.editorconfig`, `.nvmrc`. Package folders created with one-line READMEs: `packages/contracts`, `packages/relayer`, `packages/ai`, `packages/identity`, `apps/web`. `docs/product.md` and `docs/tor.md` in place. Skeletons for `docs/mvp-report.md` and `README.md`. Remote: `github.com/eylulbalcilar/faltkedja`.

- 2026-09-23, step 2a: contract foundation. Foundry package in `packages/contracts` with forge-std and OpenZeppelin as submodules. `RoleIds` library, `FaltkedjaRoles` (one AccessControl for all modules), `FaltkedjaModule` base (role check plus ERC2771 meta transactions via OpenZeppelin's forwarder so users never pay gas). 12 tests passing: role grant and revoke, unauthorised calls rejected, meta transaction records the signer and not the relayer, tampered requests rejected.

- 2026-09-23, step 2b: one registry per module. `MessageRegistry` (publish, revoke, verify returns authentic / revoked / not found with role and time), `CashTrailRegistry` (open distribution plus allocation, FSP, partner and recipient steps as append-only events, role per step), `SupplyTrailRegistry` (register item, two-step hand over and accept, cancel, custody history), `WhiteFlagRegistry` (register with validity period and external protocol reference, withdraw, status at a given time). 46 tests passing across all suites. Data protection and humanitarian principles decisions per module written to the MVP report.

- 2026-09-23, step 2c: deploy. `script/Deploy.s.sol` deploys forwarder, roles and four registries, grants roles from `.env`, hands admin over and writes `deployments/<network>.json`. Dry run on local anvil, then Base Sepolia: six contracts deployed and source-verified on Basescan, addresses in `packages/contracts/deployments/base-sepolia.json` and the contracts README. Deployment footprint: 10 transactions, 4,279,315 gas, about 0.00003 ETH at the time. All five roles currently held by the admin address until real role holders are named.

- 2026-09-23, step 3: relayer. `packages/relayer` (Node, Express 5, TypeScript, viem, zod). `POST /relay` takes an EIP-712 signed forward request, checks target and deadline, asks the forwarder to verify signature and nonce, simulates the inner call as the user so contract errors come back readable, submits through the forwarder with the relayer wallet and records gas and fee. `GET /relay/domain` and `/relay/nonce/:address` for clients. Public read endpoints `GET /verify/message|cash|supply|whiteflag/:id`. `GET /footprint` for the environmental counter. `pnpm sync-abi` regenerates the ABI file from the compiled contracts. 15 tests: 8 unit, 7 end-to-end on a local anvil chain (deploy, relay a communicator publish, verifier shows the signer, unauthorised signer rejected with the contract's reason, wrong target and tampered signature rejected). Read endpoints checked against the live Base Sepolia deployment.

- 2026-09-23, step 3b: identity layer. `packages/identity` with the `IdentityProvider` interface (whoAmI, getIdentity, signData, storePrivate, loadPrivate), `MockIdentityProvider` (in memory) and `NeuroIdentityProvider` (Agent API: login with HMAC-SHA256 signed request and JWT, GetIdentities, GetIdentity, SignData with key and request signatures, GetPublicKey, StoreInVault, GetFromVault). `verifyIdentitySignature` checks Ed25519 and Ed448 signatures locally with the public key from the identity record. `pnpm check` command against the configured provider. 13 tests: HMAC test vector from the Neuro docs, mock behaviour, Neuro requests and signatures against a fake Neuron, local verification. Verified against the sandbox end to end: login, one approved identity valid to 2028-09-16 with an Ed448 public key, signing key algorithm ed448 (urn:nf:iot:e2e:1.0), a test string signed with `Legal/SignData`, and the returned signature verified locally with the identity's public key. Neuro documentation and OpenAPI reviewed; the provider uses only the endpoints listed in docs/product.md.

- 2026-09-23, step 4: web app shell. `apps/web` (Next.js 16 App Router, React 19, TypeScript, Tailwind v4, viem). Header with prototype wallet (create or import a browser key, log out), roles read live from the FaltkedjaRoles contract. One tab per module with ToR reference, write roles and a placeholder until its build step, plus the public verifier page. Shared components: RoleBadge, RequireRole, ConfirmDialog (the one gate for on-chain writes), TxStatus (with gas), HashDisplay (with low-bandwidth short code), SuggestionLabel (for every AI output), ModulePage. `/api/relayer` proxy so the relayer stays server-side. Browser signing of EIP-712 forward requests verified in tests against the forwarder domain. 9 tests, production build passes, 12 routes.

## Next

- Step 5: Verified Messages end to end. Compose, sign, publish, revoke in the messages tab; public verifier by hash or short code; AI fake message flag, draft and multilingual suggestions through `packages/ai`.

## Open questions

- Problem owners for 2.1 to 2.5 are not yet named (ToR section 9).
- AI hosting decision (Nibo, Swedish sovereign cloud or self-hosted) is pending at SRC; the prototype uses the Anthropic API until then.
- Neuro accounts for other roles: the platform currently signs with one sandbox account (SRC). Partner society and financial service provider identities would need their own accounts and KYB; decide before the Cash Trail comparison track whether to create them in the sandbox.
