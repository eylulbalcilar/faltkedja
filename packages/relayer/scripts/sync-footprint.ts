// Fills the footprint file from the chain. Run once after deployment and whenever
// transactions were sent outside the relayer (deploy script, cast). Transaction hashes
// given as arguments are recorded too, for transactions that emit no event. Usage:
//   pnpm sync-footprint [txHash ...]
import { existsSync } from "node:fs";
import { createClients } from "../src/chain.js";
import { loadConfig } from "../src/config.js";
import { Footprint } from "../src/footprint.js";
import { syncFootprint } from "../src/sync.js";

if (existsSync(".env")) process.loadEnvFile(".env");

const config = loadConfig();
const clients = createClients(config);
const footprint = new Footprint(config.footprintFile);
const extra = process.argv.slice(2).filter((a): a is `0x${string}` => /^0x[0-9a-fA-F]{64}$/.test(a));
const result = await syncFootprint(clients.publicClient, config.deployment, footprint, (line) => console.log(line), extra);
console.log(`done: blocks ${result.scanned[0]} to ${result.scanned[1]}, ${result.added} transactions added, ${footprint.totals().count} in total`);
