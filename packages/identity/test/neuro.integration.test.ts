// Read-only check against the real Neuro sandbox. Runs only when .env has a Neuro
// account configured; otherwise it is skipped so the suite passes everywhere.
// It logs in and lists identities. It never creates accounts, keys or identities.
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createIdentityProvider } from "../src/index.js";

if (existsSync(".env")) process.loadEnvFile(".env");
const configured = Boolean(process.env.NEURO_ACCOUNT_USERNAME && process.env.NEURO_ACCOUNT_PASSWORD && process.env.NEURO_KEY_ID);

describe.skipIf(!configured)("Neuro sandbox (read-only)", () => {
  it("logs in and lists the account's identities", async () => {
    const provider = createIdentityProvider({ ...process.env, IDENTITY_PROVIDER: "neuro" });
    const account = await provider.whoAmI();
    expect(account.userName).toBe(process.env.NEURO_ACCOUNT_USERNAME);
    expect(Array.isArray(account.identities)).toBe(true);
  });
});
