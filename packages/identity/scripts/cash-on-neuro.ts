// Comparison track for criterion 3: runs one cash distribution on the Neuro sandbox the
// way the ledger does it, and times every step. Creation contract = allocation; two owner
// notes = the financial service provider step and the recipient step. Prints a summary
// the comparison document quotes. Usage, in packages/identity with .env filled:
//   pnpm cash-on-neuro [reference] [templateId] [contractId]
// A template id skips the proposal; a contract id skips creation and signing and only
// waits for the token and runs the steps.
// The token only comes to life once the TrustProvider (the sandbox operator) has signed
// the creation contract; the script waits a while for that and reports either way.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { freshNonce, hmacBase64, joinMessage } from "../src/crypto.js";
import { NeuroClient, NeuroError } from "../src/neuro/client.js";
import { NeuroIdentityProvider } from "../src/neuro/provider.js";

if (existsSync(".env")) process.loadEnvFile(".env");

const reference = process.argv[2] ?? `CVA-NEURO-${Date.now().toString().slice(-6)}`;
const env = process.env;
const need = (name: string): string => {
  const v = env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
};

const client = new NeuroClient({ host: need("NEURO_HOST"), referer: need("NEURO_REFERER"), userName: need("NEURO_ACCOUNT_USERNAME"), password: need("NEURO_ACCOUNT_PASSWORD") });
const provider = new NeuroIdentityProvider({ client, keyId: need("NEURO_KEY_ID"), keyPassword: need("NEURO_KEY_PASSWORD"), accountPassword: need("NEURO_ACCOUNT_PASSWORD"), legalId: env.NEURO_LEGAL_ID });

type Timing = { step: string; ms: number; calls: number; note?: string };
const timings: Timing[] = [];

/// Times one step and counts its API calls.
async function timed<T>(step: string, calls: number, fn: () => Promise<T>, note?: string): Promise<T> {
  const t0 = Date.now();
  const out = await fn();
  timings.push({ step, ms: Date.now() - t0, calls, note });
  console.log(`${step}: ${Date.now() - t0} ms${note ? ` (${note})` : ""}`);
  return out;
}

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const str = (v: unknown): string => (v === undefined || v === null ? "" : String(v));

async function main() {
  const legalId = await provider.resolveLegalId();
  const algorithm = await provider.resolveAlgorithm();
  console.log(`account ${client.userName} on ${client.host}, legal identity ${legalId}`);

  // 1. What the provider accepts for token creation.
  const attrs = await timed("creation attributes", 1, () => client.call<{ currency: string; commission: number; trustProvider: string }>("Tokens/GetCreationAttributes", {}));
  console.log(`  provider ${attrs.trustProvider}, currency ${attrs.currency}, commission ${attrs.commission}`);

  // 2. Propose the template, or reuse one already proposed (second argument). The sandbox
  // is documented to approve proposals automatically; the state is polled until it does.
  let templateId = process.argv[3] ?? "";
  let templateState = "";
  if (!templateId) {
    const xml = readFileSync(resolve("templates/cash-distribution-token.xml"), "utf8");
    const proposed = await timed("propose template", 1, () => client.call<{ Template: Record<string, unknown> }>("Legal/ProposeTemplate", { templateBase64: Buffer.from(xml, "utf8").toString("base64") }));
    templateId = str(proposed.Template.id ?? proposed.Template.Id);
    templateState = str(proposed.Template.state ?? obj(proposed.Template.status).state);
    console.log(`  template ${templateId}, state ${templateState || "(not reported)"}`);
  }
  await timed("wait for template approval", 0, async () => {
    for (let i = 0; i < 24; i++) {
      const { Contract } = await client.call<{ Contract: Record<string, unknown> }>("Legal/GetContract", { contractId: templateId });
      templateState = str(Contract.state ?? obj(Contract.status).state);
      console.log(`  template state: ${templateState}`);
      if (templateState.toLowerCase() === "approved") return;
      await new Promise((r) => setTimeout(r, 5000));
    }
  });
  if (templateState.toLowerCase() !== "approved") {
    console.log(`template ${templateId} is still ${templateState}; the sandbox has not approved it. Run again later with the template id as the second argument.`);
    summary("", "", templateState);
    return;
  }

  // 3. Create the contract instance: this is the allocation. A contract id given as the
  // third argument resumes an earlier run instead.
  let contractId = process.argv[4] ?? "";
  const expires = new Date(Date.now() + 20 * 24 * 3600 * 1000).toISOString();
  if (!contractId) {
  const created = await timed(
    "allocation (create contract)",
    1,
    () =>
      client.call<{ Contract: Record<string, unknown> }>("Legal/CreateContract", {
        templateId,
        visibility: "CreatorAndParts",
        Parts: [
          { role: "Creator", legalId },
          { role: "TrustProvider", legalId: attrs.trustProvider },
        ],
        Parameters: [
          // The provider rejects a zero value: a contract created with 0 ended in state Failed
          // on the sandbox (2026-09-24). 100 test units stand for the allocation.
          { name: "Value", value: 100 },
          { name: "Currency", value: attrs.currency },
          { name: "CommissionPercent", value: attrs.commission },
          { name: "Expires", value: expires },
          { name: "FriendlyName", value: reference },
        ],
      }),
    "same role as opening a distribution on the ledger",
  );
  contractId = str(created.Contract.id ?? created.Contract.Id);
  console.log(`  contract ${contractId}, state ${str(obj(created.Contract.status).state)}`);

  // 4. Sign as Creator. Signature construction per the Agent API reference.
  await timed("sign as creator", 1, async () => {
    const s1 = joinMessage(client.userName, client.host, algorithm.localName, algorithm.namespace, need("NEURO_KEY_ID"));
    const keySignature = hmacBase64(need("NEURO_KEY_PASSWORD"), s1);
    const nonce = freshNonce();
    const requestSignature = hmacBase64(need("NEURO_ACCOUNT_PASSWORD"), joinMessage(s1, keySignature, nonce, legalId, contractId, "Creator"));
    const signed = await client.call<{ Contract: Record<string, unknown> }>("Legal/SignContract", { keyId: need("NEURO_KEY_ID"), legalId, contractId, role: "Creator", nonce, keySignature, requestSignature });
    console.log(`  contract state after our signature: ${str(obj(signed.Contract.status).state)}`);
  });
  }

  // 5. Wait for the TrustProvider's signature and the token. Up to two minutes.
  let tokenId = "";
  const waitStart = Date.now();
  await timed("wait for provider signature and token", 0, async () => {
    for (let i = 0; i < 24 && !tokenId; i++) {
      const { Tokens } = await client.call<{ Tokens: unknown }>("Tokens/GetContractTokens", { contractId, maxCount: 5 });
      const list = Array.isArray(Tokens) ? Tokens : Array.isArray(obj(Tokens).Token) ? (obj(Tokens).Token as unknown[]) : Object.values(obj(Tokens)).find(Array.isArray) as unknown[] | undefined;
      const first = list?.[0];
      if (first) tokenId = str(obj(first).id ?? obj(first).Id ?? obj(first).tokenId);
      if (!tokenId) await new Promise((r) => setTimeout(r, 5000));
    }
  });
  if (!tokenId) {
    const { Contract } = await client.call<{ Contract: Record<string, unknown> }>("Legal/GetContract", { contractId });
    console.log(`no token after ${Math.round((Date.now() - waitStart) / 1000)} s: contract state ${str(obj(Contract.status).state)}. The TrustProvider has not signed; the sandbox operator's signature is needed for the token to exist.`);
    summary(contractId, "", templateState);
    return;
  }
  console.log(`  token ${tokenId}`);

  // 6. The two steps as owner notes, timed like the ledger writes.
  const notes = [
    "financial service provider step: 50000.00 SEK, provider Test payment provider, transfer TRX-NEURO-0001",
    "recipient step: 2500.00 SEK, batch Batch 1, recipient record held in the vault, reference hashed only",
  ];
  for (const [i, note] of notes.entries()) {
    await timed(`step ${i + 1} (owner note)`, 2, async () => {
      await client.call("Tokens/AddTextNote", { tokenId, note, personal: false });
      const { CurrentState } = await client.call<{ CurrentState: Record<string, unknown> }>("StateMachines/GetCurrentState", { tokenId });
      console.log(`  machine now: ${JSON.stringify(CurrentState).slice(0, 200)}`);
    });
  }
  const { Events } = await client.call<{ Events: unknown }>("Tokens/GetTokenEvents", { tokenId, maxCount: 20 });
  console.log(`events: ${JSON.stringify(Events).slice(0, 600)}`);
  summary(contractId, tokenId, templateState);
}

function summary(contractId: string, tokenId: string, templateState: string) {
  console.log("\nSUMMARY");
  console.log(JSON.stringify({ reference, contractId, tokenId: tokenId || null, templateState, timings }, null, 2));
}

main().catch((e) => {
  if (e instanceof NeuroError) console.error(`${e.message}`);
  else console.error(e instanceof Error ? e.message : e);
  summary("", "", "");
  process.exit(1);
});
