// Entry point: loads .env if present, builds the app and starts listening.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createIdentityProvider } from "@faltkedja/identity";
import { createApp } from "./app.js";
import { createClients } from "./chain.js";
import { loadConfig } from "./config.js";

if (existsSync(".env")) process.loadEnvFile(".env");

// The identity layer's own .env is the single place for its provider setting and keys.
const identityEnv = resolve(process.cwd(), "../identity/.env");
if (!process.env.IDENTITY_PROVIDER && existsSync(identityEnv)) process.loadEnvFile(identityEnv);

const config = loadConfig();
const clients = createClients(config);
const identity = createIdentityProvider();
const app = createApp(config, clients, identity);

app.listen(config.port, () => {
  console.log(`relayer listening on port ${config.port}, chain ${config.chainId}, wallet ${clients.account.address}, identity ${identity.name}`);
});
