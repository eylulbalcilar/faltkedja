// Command line check of the configured provider: runs the fake message flag on one
// sample text and prints the labelled suggestion. Run with: pnpm check
// Pass AI_PROVIDER=anthropic on the command line to check the API regardless of .env.
import { existsSync } from "node:fs";
import { createAiProvider, flagFakeMessage } from "./index";

if (existsSync(".env")) process.loadEnvFile(".env");

const provider = createAiProvider();
console.log(`provider: ${provider.name}, model: ${provider.model}`);

const sample =
  "URGENT from Red Cross: your emergency payment of 5000 SEK is waiting. Confirm your bank card number at http://rc-aid-now.example within 2 hours or lose it.";
const result = await flagFakeMessage(provider, sample);
console.log(result.label);
console.log(`verdict: ${result.content.verdict}`);
for (const reason of result.content.reasons) console.log(`  - ${reason}`);
console.log(`advice: ${result.content.advice}`);
