// Command line check of the configured provider: logs in, lists the account's legal
// identities with their state, reads the signing key's algorithm and, if everything is
// in place, signs a short test string. Prints no secrets. Run with: pnpm check
// Pass IDENTITY_PROVIDER=neuro on the command line to check the sandbox regardless of .env.
import { existsSync } from "node:fs";
import { createIdentityProvider, NeuroClient, NeuroIdentityProvider, verifyIdentitySignature } from "./index.js";
import type { IdentityProvider } from "./types.js";

if (existsSync(".env")) process.loadEnvFile(".env");
const env = process.env;

/// Builds the provider. For Neuro the key id may still be empty on a first check, so the
/// client is built by hand here instead of through the strict factory.
function buildProvider(): IdentityProvider {
  if ((env.IDENTITY_PROVIDER ?? "mock").toLowerCase() !== "neuro") return createIdentityProvider(env);
  const client = new NeuroClient({
    host: must("NEURO_HOST"),
    referer: must("NEURO_REFERER"),
    userName: must("NEURO_ACCOUNT_USERNAME"),
    password: must("NEURO_ACCOUNT_PASSWORD"),
  });
  return new NeuroIdentityProvider({
    client,
    keyId: env.NEURO_KEY_ID ?? "",
    keyPassword: env.NEURO_KEY_PASSWORD ?? "",
    accountPassword: must("NEURO_ACCOUNT_PASSWORD"),
    legalId: env.NEURO_LEGAL_ID,
  });
}

function must(name: string): string {
  const value = env[name];
  if (!value) {
    console.error(`${name} is not set in .env`);
    process.exit(1);
  }
  return value;
}

const provider = buildProvider();
console.log(`provider: ${provider.name}`);

const account = await provider.whoAmI();
console.log(`account:  ${account.userName}`);
console.log(`identities: ${account.identities.length}`);
for (const identity of account.identities) {
  const props = Object.keys(identity.properties).join(", ") || "none";
  const key = identity.publicKey ? identity.publicKey.algorithm : "none";
  console.log(`  ${identity.id}`);
  console.log(`    state=${identity.state}  valid ${identity.validFrom ?? "?"} to ${identity.validTo ?? "?"}`);
  console.log(`    properties=${props}  public key=${key}`);
}

if (provider instanceof NeuroIdentityProvider) {
  if (!env.NEURO_KEY_ID) {
    console.log("NEURO_KEY_ID is empty: login and identity listing work, signing not checked yet.");
    process.exit(0);
  }
  try {
    const algorithm = await provider.resolveAlgorithm();
    console.log(`signing key algorithm: ${algorithm.localName} (${algorithm.namespace})`);
  } catch (error) {
    console.log(`signing key: not readable (${error instanceof Error ? error.message : String(error)})`);
    console.log("check NEURO_KEY_ID in .env");
    process.exit(1);
  }
}

const data = new TextEncoder().encode("faltkedja check");
const signature = await provider.signData(data);
console.log(`signed test data with legal identity ${signature.legalId}, key ${signature.keyId}`);
console.log(`signature length: ${signature.signatureBase64.length} chars (base64)`);

// Third-party check: verify the signature locally with the identity's published key.
const identity = account.identities.find((i) => i.id === signature.legalId);
if (identity?.publicKey) {
  try {
    const ok = verifyIdentitySignature(data, signature.signatureBase64, identity.publicKey);
    console.log(`local verification with ${identity.publicKey.algorithm} public key: ${ok ? "valid" : "INVALID"}`);
  } catch (error) {
    console.log(`local verification: ${error instanceof Error ? error.message : String(error)}`);
  }
}
