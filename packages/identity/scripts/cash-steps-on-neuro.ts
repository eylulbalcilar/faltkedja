// Comparison track for criterion 3, signed record form: records one cash distribution on
// the Neuro sandbox as three contracts (allocation, financial service provider step,
// recipient step), each signed by the organisation's legal identity and countersigned by
// the Neuron, and times every step the way the ledger writes are timed. Usage, in
// packages/identity with .env filled:
//   pnpm cash-steps-on-neuro [reference] [templateId]
// The token form (cash-on-neuro.ts) needs a funded wallet, which the sandbox cannot
// provide through the API; this form needs only the account and its legal identity.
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

type Step = { step: string; contractId: string; createMs: number; signMs: number; signedAfterMs: number; calls: number; state: string; neuronTimestamp: string };
const steps: Step[] = [];
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const str = (v: unknown): string => (v === undefined || v === null ? "" : String(v));
const stateOf = (c: Record<string, unknown>): string => str(obj(c.status).state);

async function main() {
  const legalId = await provider.resolveLegalId();
  const algorithm = await provider.resolveAlgorithm();
  console.log(`account ${client.userName} on ${client.host}, legal identity ${legalId}`);

  // Template: proposed once, then reused by id. The sandbox approves proposals itself.
  let templateId = process.argv[3] ?? "";
  if (!templateId) {
    const xml = readFileSync(resolve("templates/cash-step-record.xml"), "utf8");
    const t0 = Date.now();
    const { Template } = await client.call<{ Template: Record<string, unknown> }>("Legal/ProposeTemplate", { templateBase64: Buffer.from(xml, "utf8").toString("base64") });
    templateId = str(Template.id);
    console.log(`template ${templateId} proposed in ${Date.now() - t0} ms`);
  }
  for (let i = 0; i < 24; i++) {
    const { Contract } = await client.call<{ Contract: Record<string, unknown> }>("Legal/GetContract", { contractId: templateId });
    if (stateOf(Contract).toLowerCase() === "approved") break;
    if (i === 23) throw new Error(`template ${templateId} not approved yet (${stateOf(Contract)}); run again later with the template id`);
    await new Promise((r) => setTimeout(r, 5000));
  }
  console.log(`template ${templateId} approved`);

  const plan: Array<[string, number, string]> = [
    ["allocation", 50000, "opened by programme staff"],
    ["financial service provider", 50000, "provider Test payment provider, transfer TRX-NEURO-0001"],
    ["recipient", 2500, "batch Batch 1, recipient record held in the vault, reference hashed only"],
  ];

  for (const [step, amount, detail] of plan) {
    // Create: the equivalent of preparing and relaying one ledger write.
    const t0 = Date.now();
    const { Contract } = await client.call<{ Contract: Record<string, unknown> }>("Legal/CreateContract", {
      templateId,
      visibility: "CreatorAndParts",
      Parts: [{ role: "Recorder", legalId }],
      Parameters: [
        { name: "Distribution", value: reference },
        { name: "Step", value: step },
        { name: "Amount", value: amount },
        { name: "Currency", value: "SEK" },
        { name: "Detail", value: detail },
      ],
    });
    const contractId = str(Contract.id);
    const createMs = Date.now() - t0;

    // Sign with the legal identity: the equivalent of the browser signature.
    const t1 = Date.now();
    const s1 = joinMessage(client.userName, client.host, algorithm.localName, algorithm.namespace, need("NEURO_KEY_ID"));
    const keySignature = hmacBase64(need("NEURO_KEY_PASSWORD"), s1);
    const nonce = freshNonce();
    const requestSignature = hmacBase64(need("NEURO_ACCOUNT_PASSWORD"), joinMessage(s1, keySignature, nonce, legalId, contractId, "Recorder"));
    await client.call("Legal/SignContract", { keyId: need("NEURO_KEY_ID"), legalId, contractId, role: "Recorder", nonce, keySignature, requestSignature });
    const signMs = Date.now() - t1;

    // Wait until the Neuron reports the record as Signed: the equivalent of confirmation.
    const t2 = Date.now();
    let state = "";
    let calls = 2;
    let neuronTimestamp = "";
    for (let i = 0; i < 30; i++) {
      const { Contract: c } = await client.call<{ Contract: Record<string, unknown> }>("Legal/GetContract", { contractId });
      calls += 1;
      state = stateOf(c);
      neuronTimestamp = str(obj(c.serverSignature).timestamp);
      if (state === "Signed" || state === "Failed") break;
      await new Promise((r) => setTimeout(r, 1000));
    }
    const signedAfterMs = Date.now() - t2;
    steps.push({ step, contractId, createMs, signMs, signedAfterMs, calls, state, neuronTimestamp });
    console.log(`${step}: create ${createMs} ms, sign ${signMs} ms, ${state} after ${signedAfterMs} ms more, ${calls} calls, contract ${contractId}`);
  }

  const total = steps.reduce((a, s) => a + s.createMs + s.signMs + s.signedAfterMs, 0);
  console.log("\nSUMMARY");
  console.log(JSON.stringify({ reference, templateId, totalMs: total, steps }, null, 2));
}

main().catch((e) => {
  console.error(e instanceof NeuroError ? e.message : e instanceof Error ? e.message : e);
  process.exit(1);
});
