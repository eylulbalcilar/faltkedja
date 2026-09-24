// End-to-end test against a local anvil chain: deploy the contracts with the Foundry
// script, start the relayer, sign a forward request as a communicator and relay it, then
// read it back through the public verifier. Uses anvil's published test keys only.
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { encodeFunctionData, keccak256, stringToHex, type Address, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { MockIdentityProvider } from "@faltkedja/identity";
import { cashTrailRegistryAbi, messageRegistryAbi, supplyTrailRegistryAbi, rolesAbi, whiteFlagRegistryAbi } from "../src/abi.js";
import { createWalletClient, http } from "viem";
import { foundry } from "viem/chains";
import { ROLE_IDS } from "../src/roles.js";
import { createApp } from "../src/app.js";
import { createClients } from "../src/chain.js";
import { loadConfig, type Config } from "../src/config.js";
import { FORWARD_REQUEST_TYPES } from "../src/forwarder.js";

const CONTRACTS_DIR = resolve(import.meta.dirname, "../../contracts");
const DEPLOYMENT_FILE = resolve(CONTRACTS_DIR, "deployments/local-31337.json");
const ANVIL_PORT = 8546;
const RPC_URL = `http://127.0.0.1:${ANVIL_PORT}`;

// Anvil's default, publicly known test accounts. Never used outside a local chain.
const RELAYER_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const ADMIN_KEY = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";
const STRANGER_KEY = "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a";

let anvil: ChildProcess;
let server: Server;
let baseUrl: string;
let config: Config;
let clients: ReturnType<typeof createClients>;

async function waitForRpc(): Promise<void> {
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(RPC_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
      });
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("anvil did not start");
}

beforeAll(async () => {
  anvil = spawn("anvil", ["--port", String(ANVIL_PORT), "--silent"], { stdio: "ignore" });
  await waitForRpc();

  // Admin is anvil account 1 and, because the role addresses are empty, also holds
  // every module role. The deployer (account 0) hands admin over and steps down.
  execFileSync("forge", ["script", "script/Deploy.s.sol", "--rpc-url", RPC_URL, "--broadcast"], {
    cwd: CONTRACTS_DIR,
    env: {
      ...process.env,
      DEPLOYER_PRIVATE_KEY: RELAYER_KEY,
      ADMIN_ADDRESS: privateKeyToAccount(ADMIN_KEY).address,
      COMMUNICATOR_ADDRESS: "",
      LOGISTICS_ADDRESS: "",
      PROGRAMME_ADDRESS: "",
      PARTNER_SOCIETY_ADDRESS: "",
    },
    stdio: "ignore",
  });

  config = loadConfig({
    RPC_URL,
    CHAIN_ID: "31337",
    RELAYER_PRIVATE_KEY: RELAYER_KEY,
    DEPLOYMENT_FILE,
    PORT: "0",
    MESSAGE_INDEX_FILE: "",
    CASH_INDEX_FILE: "",
    SUPPLY_INDEX_FILE: "",
    WHITEFLAG_INDEX_FILE: "",
    FOOTPRINT_FILE: "",
  });
  clients = createClients(config);
  const app = createApp(config, clients, new MockIdentityProvider());
  await new Promise<void>((resolveListen) => {
    server = app.listen(0, () => resolveListen());
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((r) => server?.close(() => r()));
  anvil?.kill();
  if (existsSync(DEPLOYMENT_FILE)) rmSync(DEPLOYMENT_FILE);
  rmSync(resolve(CONTRACTS_DIR, "broadcast/Deploy.s.sol/31337"), { recursive: true, force: true });
});

/// Signs a publish(contentHash) call the way the web app will: EIP-712 over the
/// forwarder's domain, nonce fetched from the relayer.
async function signedPublish(signerKey: Hex, contentHash: Hex) {
  const data = encodeFunctionData({ abi: messageRegistryAbi, functionName: "publish", args: [contentHash] });
  return signedCall(signerKey, config.deployment.messageRegistry, data);
}

/// Signs any registry call: EIP-712 over the forwarder's domain, nonce from the relayer.
async function signedCall(signerKey: Hex, to: Address, data: Hex) {
  const signer = privateKeyToAccount(signerKey);
  const domain = (await (await fetch(`${baseUrl}/relay/domain`)).json()) as {
    name: string;
    version: string;
    chainId: number;
    verifyingContract: Address;
  };
  const { nonce } = (await (await fetch(`${baseUrl}/relay/nonce/${signer.address}`)).json()) as { nonce: string };
  const deadline = Math.floor(Date.now() / 1000) + 3600;
  const message = {
    from: signer.address,
    to,
    value: 0n,
    gas: 200_000n,
    nonce: BigInt(nonce),
    deadline,
    data,
  };
  const signature = await signer.signTypedData({
    domain,
    types: FORWARD_REQUEST_TYPES,
    primaryType: "ForwardRequest",
    message,
  });
  return {
    from: message.from,
    to: message.to,
    value: "0",
    gas: "200000",
    deadline,
    data,
    signature,
  };
}

async function post(path: string, body: unknown) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

describe("relayer against a local chain", () => {
  const contentHash = keccak256(stringToHex("Evacuate to the school on Storgatan."));

  it("reports health with the relayer wallet", async () => {
    const body = (await (await fetch(`${baseUrl}/health`)).json()) as Record<string, unknown>;
    expect(body.ok).toBe(true);
    expect(body.chainId).toBe(31337);
    expect(body.relayer).toBe(privateKeyToAccount(RELAYER_KEY).address);
  });

  it("returns not_found before anything is published", async () => {
    const body = (await (await fetch(`${baseUrl}/verify/message/${contentHash}`)).json()) as Record<string, unknown>;
    expect(body.status).toBe("not_found");
  });

  it("relays a communicator's publish and the verifier sees the signer, not the relayer", async () => {
    const admin = privateKeyToAccount(ADMIN_KEY);
    const { status, body } = await post("/relay", await signedPublish(ADMIN_KEY, contentHash));
    expect(status, JSON.stringify(body)).toBe(200);
    expect(body.module).toBe("messages");
    expect(typeof body.txHash).toBe("string");

    const verified = (await (await fetch(`${baseUrl}/verify/message/${contentHash}`)).json()) as Record<string, unknown>;
    expect(verified.status).toBe("authentic");
    expect(verified.role).toBe("communicator");
    expect(verified.signer).toBe(admin.address);

    const footprint = (await (await fetch(`${baseUrl}/footprint`)).json()) as { totals: { count: number } };
    expect(footprint.totals.count).toBe(1);
  });

  it("rejects a signer without the communicator role with the contract's reason", async () => {
    const other = keccak256(stringToHex("another message"));
    const { status, body } = await post("/relay", await signedPublish(STRANGER_KEY, other));
    expect(status).toBe(400);
    expect(String(body.error)).toContain("Unauthorized");
  });

  it("rejects a request whose target is not a registry", async () => {
    const request = await signedPublish(ADMIN_KEY, keccak256(stringToHex("x")));
    const { status, body } = await post("/relay", { ...request, to: config.deployment.roles });
    expect(status).toBe(400);
    expect(String(body.error)).toContain("not a Faltkedja registry");
  });

  it("rejects a tampered signature", async () => {
    const request = await signedPublish(ADMIN_KEY, keccak256(stringToHex("y")));
    const { status, body } = await post("/relay", { ...request, from: privateKeyToAccount(STRANGER_KEY).address });
    expect(status).toBe(400);
    expect(String(body.error)).toContain("forwarder");
  });

  it("records the official text once the hash is on-chain, and finds it by short code", async () => {
    const text = "Evacuate to the school on Storgatan.";
    const rejected = await post("/messages", { text: "never published", language: "en" });
    expect(rejected.status).toBe(409);

    const recorded = await post("/messages", { text, language: "en" });
    expect(recorded.status, JSON.stringify(recorded.body)).toBe(200);
    expect(recorded.body.hash).toBe(contentHash);
    expect(recorded.body.status).toBe("authentic");
    const code = String(recorded.body.shortCode);
    expect(code).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/);

    const byCode = (await (await fetch(`${baseUrl}/messages/${code.toLowerCase()}`)).json()) as Record<string, unknown>;
    expect(byCode.text).toBe(text);
    expect(byCode.status).toBe("authentic");

    const list = (await (await fetch(`${baseUrl}/messages`)).json()) as { messages: Array<{ hash: string }> };
    expect(list.messages.map((m) => m.hash)).toContain(contentHash);
  });

  it("runs a cash distribution from allocation to recipient with the recipient record off-chain", async () => {
    const created = await post("/cash/distributions", { reference: "CVA-2026-001", currency: "sek", notes: "winter cash" });
    expect(created.status, JSON.stringify(created.body)).toBe(200);
    const id = created.body.id as Hex;
    const allocationHash = created.body.allocationHash as Hex;
    expect(created.body.currency).toBe("SEK");

    // Programme (admin holds every role here) opens the distribution on-chain.
    const open = encodeFunctionData({ abi: cashTrailRegistryAbi, functionName: "openDistribution", args: [id, allocationHash, 100_000n] });
    const opened = await post("/relay", await signedCall(ADMIN_KEY, config.deployment.cashTrailRegistry, open));
    expect(opened.status, JSON.stringify(opened.body)).toBe(200);

    // Recipient step: the record goes to the identity vault, only a salted hash is signed.
    const prepared = await post(`/cash/distributions/${id}/steps/prepare`, {
      stepType: "recipient",
      detail: { batch: "B1" },
      recipient: { reference: "HH-0042", note: "household of four" },
    });
    expect(prepared.status, JSON.stringify(prepared.body)).toBe(200);
    expect(prepared.body.recipientStored).toBe("mock");
    expect(JSON.stringify(prepared.body)).not.toContain("HH-0042");
    const payloadHash = prepared.body.payloadHash as Hex;

    const step = encodeFunctionData({ abi: cashTrailRegistryAbi, functionName: "recordStep", args: [id, 3, payloadHash, 2_500n] });
    const recorded = await post("/relay", await signedCall(ADMIN_KEY, config.deployment.cashTrailRegistry, step));
    expect(recorded.status, JSON.stringify(recorded.body)).toBe(200);

    const view = (await (await fetch(`${baseUrl}/cash/distributions/CVA-2026-001`)).json()) as Record<string, unknown>;
    expect(view.opened).toBe(true);
    const steps = view.steps as Array<Record<string, unknown>>;
    expect(steps.map((s) => s.stepType)).toEqual(["allocation", "recipient"]);
    expect(steps[1].detail).toEqual({ batch: "B1" });
    expect(JSON.stringify(view)).not.toContain("HH-0042");
    expect(JSON.stringify(view)).not.toContain("vaultId");

    const missing = await post(`/cash/distributions/${id}/steps/prepare`, { stepType: "recipient", detail: {} });
    expect(missing.status).toBe(400);
  });

  it("tracks supply custody in two steps between two parties, with locations as labels", async () => {
    // Give the second party (anvil account 2) the partner society role, straight from the admin.
    const admin = privateKeyToAccount(ADMIN_KEY);
    const partner = privateKeyToAccount(STRANGER_KEY);
    const adminWallet = createWalletClient({ account: admin, chain: foundry, transport: http(RPC_URL) });
    const grant = await adminWallet.writeContract({
      address: config.deployment.roles,
      abi: rolesAbi,
      functionName: "grantRole",
      args: [ROLE_IDS.partnerSociety, partner.address],
    });
    await clients.publicClient.waitForTransactionReceipt({ hash: grant });

    const created = await post("/supply/items", { reference: "KIT-2026-0001", description: "hygiene kit batch", quantity: "200", plan: ["Warehouse Stockholm", "Distribution point A"] });
    expect(created.status, JSON.stringify(created.body)).toBe(200);
    const id = created.body.id as Hex;
    const register = encodeFunctionData({ abi: supplyTrailRegistryAbi, functionName: "registerItem", args: [id, created.body.descriptionHash as Hex, 200n] });
    expect((await post("/relay", await signedCall(ADMIN_KEY, config.deployment.supplyTrailRegistry, register))).status).toBe(200);

    const canReceive = (await (await fetch(`${baseUrl}/supply/can-receive/${partner.address}`)).json()) as Record<string, unknown>;
    expect(canReceive.canReceive).toBe(true);

    const location = await post("/supply/locations", { label: "Warehouse Stockholm" });
    const handOver = encodeFunctionData({ abi: supplyTrailRegistryAbi, functionName: "handOver", args: [id, partner.address, location.body.hash as Hex] });
    expect((await post("/relay", await signedCall(ADMIN_KEY, config.deployment.supplyTrailRegistry, handOver))).status).toBe(200);

    let view = (await (await fetch(`${baseUrl}/supply/items/KIT-2026-0001`)).json()) as Record<string, unknown>;
    expect(view.pendingCustodian).toBe(partner.address);
    let transfers = view.transfers as Array<Record<string, unknown>>;
    expect(transfers[0].status).toBe("pending");
    expect(transfers[0].location).toBe("Warehouse Stockholm");

    const accept = encodeFunctionData({ abi: supplyTrailRegistryAbi, functionName: "accept", args: [id] });
    expect((await post("/relay", await signedCall(STRANGER_KEY, config.deployment.supplyTrailRegistry, accept))).status).toBe(200);

    view = (await (await fetch(`${baseUrl}/supply/items/${id}`)).json()) as Record<string, unknown>;
    expect(view.custodian).toBe(partner.address);
    transfers = view.transfers as Array<Record<string, unknown>>;
    expect(transfers[0].status).toBe("accepted");
    expect((view.plan as string[])).toEqual(["Warehouse Stockholm", "Distribution point A"]);
  });

  it("registers a protection notification signed by the legal identity, answers status at a time, and withdraws", async () => {
    const now = Math.floor(Date.now() / 1000);
    const created = await post("/whiteflag/notifications", {
      reference: "WF-2026-001",
      entityType: "site",
      entityLabel: "Field hospital north",
      document: "Field hospital north is a protected medical facility under the emblem from the stated time.",
      externalRef: "WFP-TEST-1",
      validFrom: String(now - 60),
      validUntil: String(now + 3600),
    });
    expect(created.status, JSON.stringify(created.body)).toBe(200);
    expect(created.body.entityTypeEnum).toBe(0);
    expect((created.body.signature as Record<string, unknown>).provider).toBe("mock");
    expect((created.body.signatureCheck as Record<string, unknown>).state).toBe("not_verifiable");
    const id = created.body.id as Hex;

    const register = encodeFunctionData({
      abi: whiteFlagRegistryAbi,
      functionName: "register",
      args: [id, 0, created.body.entityId as Hex, created.body.protectionHash as Hex, created.body.externalRefHash as Hex, BigInt(now - 60), BigInt(now + 3600)],
    });
    expect((await post("/relay", await signedCall(ADMIN_KEY, config.deployment.whiteFlagRegistry, register))).status).toBe(200);

    let view = (await (await fetch(`${baseUrl}/whiteflag/notifications/WF-2026-001`)).json()) as Record<string, unknown>;
    expect(view.status).toBe("active");
    expect(view.entityTypeOnChain).toBe("site");
    const before = (await (await fetch(`${baseUrl}/whiteflag/notifications/${id}?at=${now - 120}`)).json()) as Record<string, unknown>;
    expect(before.status).toBe("not_yet_valid");
    const after = (await (await fetch(`${baseUrl}/whiteflag/notifications/${id}?at=${now + 7200}`)).json()) as Record<string, unknown>;
    expect(after.status).toBe("expired");

    const withdraw = encodeFunctionData({ abi: whiteFlagRegistryAbi, functionName: "withdraw", args: [id] });
    expect((await post("/relay", await signedCall(ADMIN_KEY, config.deployment.whiteFlagRegistry, withdraw))).status).toBe(200);
    view = (await (await fetch(`${baseUrl}/whiteflag/notifications/${id}`)).json()) as Record<string, unknown>;
    expect(view.status).toBe("withdrawn");
    const list = (await (await fetch(`${baseUrl}/whiteflag/notifications`)).json()) as { notifications: Array<{ reference: string }> };
    expect(list.notifications.map((n) => n.reference)).toContain("WF-2026-001");
  });

  it("validates the body shape", async () => {
    const { status } = await post("/relay", { from: "nope" });
    expect(status).toBe(400);
  });
});
