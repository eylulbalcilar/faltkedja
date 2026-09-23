# Progress

Source for the weekly update to Melanie. Updated after every step in the order of work (see `docs/product.md`).

## Done

- 2026-09-23, step 1: repository set up. Git initialised on `main`, workspace root (`package.json`, `pnpm-workspace.yaml`), `.gitignore`, `.editorconfig`, `.nvmrc`. Package folders created with one-line READMEs: `packages/contracts`, `packages/relayer`, `packages/ai`, `packages/identity`, `apps/web`. `docs/product.md` and `docs/tor.md` in place. Skeletons for `docs/mvp-report.md` and `README.md`. Remote: `github.com/eylulbalcilar/faltkedja`.

## Next

- Step 2: contracts. Shared roles (SRC admin, communicator, logistics, programme, partner society), then one registry per module, Foundry tests, deploy scripts, Base Sepolia deploy.

## Open questions

- Problem owners for 2.1 to 2.5 are not yet named (ToR section 9).
- AI hosting decision (Nibo, Swedish sovereign cloud or self-hosted) is pending at SRC; the prototype uses the Anthropic API until then.
- Neuro sandbox access: confirm credentials and which Agent API endpoints are open before step 3b.
