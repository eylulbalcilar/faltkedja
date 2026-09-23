# identity

Identity and signature layer with a swappable provider: Neuro implementation and a local mock. Never the ledger.

## What it is for

The ledger (Base Sepolia) only ever sees wallet addresses and hashes. Everything about who a person or organisation is lives here, off-chain:

- verified legal identities and their review state
- legally binding signatures over documents, made with a legal identity
- protected storage for personal data (for example a recipient record behind a hash on the Cash Trail)

Modules receive an `IdentityProvider` and never import Neuro directly, so the platform runs with the local mock when the sandbox is unavailable.

## Interface

| Method | Purpose |
| --- | --- |
| `whoAmI()` | The platform's account and its legal identities with state, validity and public key |
| `getIdentity(legalId)` | One identity, or null |
| `signData(bytes)` | Signature with the platform's legal identity and signing key |
| `storePrivate(type, tags)` | Store personal data off-chain, get an opaque id back |
| `loadPrivate(id)` | Load a record stored by this account |

`verifyIdentitySignature(data, signature, publicKey)` checks a signature locally with the public key from the identity record. Ed25519 and Ed448 are supported, which covers Neuro sandbox identities. No call to Neuro or SRC is needed, so a third party can verify on its own.

## Providers

- `MockIdentityProvider`: in memory, one approved identity, deterministic signatures. Used by tests and when `IDENTITY_PROVIDER=mock`.
- `NeuroIdentityProvider`: Neuro Agent API. Uses only `Account/Login`, `Legal/GetIdentities`, `Legal/GetIdentity`, `Legal/SignData`, `Crypto/GetPublicKey`, `Storage/StoreInVault` and `Storage/GetFromVault`. It never creates accounts, keys or identities; those are set up once and referenced from `.env`.

Request signing follows the Neuro documentation: every signed request is Base64 of HMAC-SHA256 over a colon separated message. Login is keyed with the account password; `SignData` needs a key signature (keyed with the key password) and a request signature (keyed with the account password). The exact messages are in `src/neuro/provider.ts` and are covered by tests, including the HMAC test vector from the Neuro authentication guide.

## Contents

- `src/types.ts`: the interface and shared types.
- `src/crypto.ts`: HMAC and nonce helpers.
- `src/verify.ts`: local signature verification.
- `src/neuro/client.ts`: HTTP client with Referer header, login and JWT handling.
- `src/neuro/provider.ts`: the Neuro implementation.
- `src/mock/provider.ts`: the mock.
- `src/index.ts`: exports and `createIdentityProvider(env)`.
- `src/check.ts`: command line check against the configured provider.

## Commands

Copy `.env.example` to `.env` and fill in the Neuro values. `.env` is never committed.

```bash
pnpm check
```

```bash
IDENTITY_PROVIDER=neuro pnpm check
```

```bash
pnpm test
```

`pnpm check` logs in, lists identities (property names only, never values), reads the signing key's algorithm, signs a test string and verifies it locally. It prints no secrets. The Neuro integration test in `pnpm test` runs only when `.env` is filled in and is read-only.
