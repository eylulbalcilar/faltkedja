// Entry point: loads .env if present, builds the app and starts listening.
import { existsSync } from "node:fs";
import { createApp } from "./app.js";
import { createClients } from "./chain.js";
import { loadConfig } from "./config.js";

if (existsSync(".env")) process.loadEnvFile(".env");

const config = loadConfig();
const clients = createClients(config);
const app = createApp(config, clients);

app.listen(config.port, () => {
  console.log(`relayer listening on port ${config.port}, chain ${config.chainId}, wallet ${clients.account.address}`);
});
