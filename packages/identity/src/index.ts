// Public entry of the identity package: the interface, both providers and a factory
// that picks one from the environment so the relayer and the web app never hard-code it.
import { MockIdentityProvider } from "./mock/provider.js";
import { NeuroClient } from "./neuro/client.js";
import { NeuroIdentityProvider } from "./neuro/provider.js";
import type { IdentityProvider } from "./types.js";

export type {
  IdentityProvider,
  ProviderName,
  IdentityState,
  IdentityPublicKey,
  LegalIdentity,
  AccountInfo,
  IdentitySignature,
  PrivateRecord,
} from "./types.js";
export { MockIdentityProvider } from "./mock/provider.js";
export { NeuroClient, NeuroError } from "./neuro/client.js";
export { NeuroIdentityProvider } from "./neuro/provider.js";
export { hmacBase64, freshNonce, joinMessage } from "./crypto.js";
export { verifyIdentitySignature } from "./verify.js";

/// Builds the provider named by IDENTITY_PROVIDER ("mock" or "neuro"). Neuro needs the
/// NEURO_* variables described in .env.example and fails early when one is missing.
export function createIdentityProvider(env: NodeJS.ProcessEnv = process.env): IdentityProvider {
  const name = (env.IDENTITY_PROVIDER ?? "mock").toLowerCase();
  if (name === "mock") return new MockIdentityProvider();
  if (name !== "neuro") throw new Error(`unknown IDENTITY_PROVIDER "${name}", expected mock or neuro`);

  const client = new NeuroClient({
    host: required(env, "NEURO_HOST"),
    referer: required(env, "NEURO_REFERER"),
    userName: required(env, "NEURO_ACCOUNT_USERNAME"),
    password: required(env, "NEURO_ACCOUNT_PASSWORD"),
  });
  return new NeuroIdentityProvider({
    client,
    keyId: required(env, "NEURO_KEY_ID"),
    keyPassword: required(env, "NEURO_KEY_PASSWORD"),
    accountPassword: required(env, "NEURO_ACCOUNT_PASSWORD"),
    legalId: env.NEURO_LEGAL_ID,
  });
}

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}
