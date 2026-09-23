// Mock provider behaviour, the factory, and the Neuro provider against a fake fetch so
// the exact requests and signatures it sends can be asserted without the sandbox.
import { describe, expect, it } from "vitest";
import { createIdentityProvider, hmacBase64, MockIdentityProvider, NeuroClient, NeuroIdentityProvider } from "../src/index.js";

describe("MockIdentityProvider", () => {
  it("reports one approved identity", async () => {
    const provider = new MockIdentityProvider({ userName: "src", legalId: "id-1" });
    const account = await provider.whoAmI();
    expect(account.userName).toBe("src");
    expect(account.identities[0]).toMatchObject({ id: "id-1", state: "approved", provider: "mock" });
    expect(await provider.getIdentity("id-1")).not.toBeNull();
    expect(await provider.getIdentity("other")).toBeNull();
  });

  it("signs deterministically and verifies its own signature", async () => {
    const provider = new MockIdentityProvider({ secret: "fixed" });
    const data = new TextEncoder().encode("hello");
    const signature = await provider.signData(data);
    expect(signature.signatureBase64).toBe(hmacBase64("fixed", Buffer.from(data).toString("base64")));
    expect(await provider.verifyMockSignature(data, signature.signatureBase64)).toBe(true);
    expect(await provider.verifyMockSignature(new TextEncoder().encode("bye"), signature.signatureBase64)).toBe(false);
  });

  it("stores and loads private records by opaque id", async () => {
    const provider = new MockIdentityProvider();
    const { id } = await provider.storePrivate("recipient", { ref: "R-1" });
    expect(await provider.loadPrivate(id)).toEqual({ id, type: "recipient", tags: { ref: "R-1" } });
    expect(await provider.loadPrivate("missing")).toBeNull();
  });
});

describe("createIdentityProvider", () => {
  it("defaults to mock and rejects unknown names", () => {
    expect(createIdentityProvider({}).name).toBe("mock");
    expect(() => createIdentityProvider({ IDENTITY_PROVIDER: "other" })).toThrow(/unknown IDENTITY_PROVIDER/);
  });

  it("fails early when a Neuro variable is missing", () => {
    expect(() => createIdentityProvider({ IDENTITY_PROVIDER: "neuro", NEURO_HOST: "h" })).toThrow(/NEURO_REFERER/);
  });
});

/// Records every request and answers from a script, so the provider can be exercised offline.
function fakeNeuron(answers: Record<string, unknown>) {
  const requests: Array<{ resource: string; headers: Record<string, string>; body: Record<string, unknown> }> = [];
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    const resource = String(url).split("/Agent/")[1] ?? "";
    requests.push({
      resource,
      headers: init?.headers as Record<string, string>,
      body: JSON.parse(String(init?.body)) as Record<string, unknown>,
    });
    const answer = answers[resource];
    if (answer === undefined) return new Response("not found", { status: 404 });
    return new Response(JSON.stringify(answer), { status: 200 });
  }) as typeof fetch;
  return { fetchImpl, requests };
}

describe("NeuroIdentityProvider", () => {
  const options = { host: "sandbox.example", referer: "https://app.example/", userName: "alice", password: "pw" };

  it("logs in with a signed request, then lists identities with the bearer token", async () => {
    const neuron = fakeNeuron({
      "Account/Login": { jwt: "token", expires: Math.floor(Date.now() / 1000) + 3600 },
      "Legal/GetIdentities": {
        Identities: [
          {
            id: "lid-1",
            status: { state: "Approved", from: "2026-01-01", to: "2027-01-01" },
            property: [{ name: "FN", value: "Alex" }],
            clientPublicKey: { __name: "x", ed448: { pub: "cHVi" } },
          },
        ],
      },
    });
    const client = new NeuroClient({ ...options, fetchImpl: neuron.fetchImpl });
    const provider = new NeuroIdentityProvider({ client, keyId: "k", keyPassword: "kpw", accountPassword: "pw" });

    const account = await provider.whoAmI();
    expect(account.identities).toEqual([
      {
        id: "lid-1",
        state: "approved",
        provider: "neuro",
        properties: { FN: "Alex" },
        validFrom: "2026-01-01",
        validTo: "2027-01-01",
        publicKey: { algorithm: "ed448", base64: "cHVi" },
      },
    ]);

    const [login, list] = neuron.requests;
    expect(login.resource).toBe("Account/Login");
    expect(login.headers.Referer).toBe("https://app.example/");
    const nonce = String(login.body.nonce);
    expect(login.body.signature).toBe(hmacBase64("pw", `alice:sandbox.example:${nonce}`));
    expect(list.headers.Authorization).toBe("Bearer token");
  });

  it("signs data with the documented key and request signatures", async () => {
    const neuron = fakeNeuron({
      "Account/Login": { jwt: "token", expires: Math.floor(Date.now() / 1000) + 3600 },
      "Crypto/GetPublicKey": { key: "pub", Algorithm: { localName: "ed25519", namespace: "urn:x" } },
      "Legal/GetIdentities": { Identities: [{ id: "lid-1", status: { state: "Approved" } }] },
      "Legal/SignData": { Signature: "c2ln" },
    });
    const client = new NeuroClient({ ...options, fetchImpl: neuron.fetchImpl });
    const provider = new NeuroIdentityProvider({ client, keyId: "key-1", keyPassword: "kpw", accountPassword: "pw" });

    const data = new TextEncoder().encode("doc");
    const signature = await provider.signData(data);
    expect(signature).toEqual({
      provider: "neuro",
      legalId: "lid-1",
      keyId: "key-1",
      algorithm: { localName: "ed25519", namespace: "urn:x" },
      signatureBase64: "c2ln",
    });

    const sign = neuron.requests.find((r) => r.resource === "Legal/SignData")!;
    const dataBase64 = Buffer.from(data).toString("base64");
    const s1 = "alice:sandbox.example:ed25519:urn:x:key-1";
    const keySignature = hmacBase64("kpw", s1);
    expect(sign.body).toEqual({
      keyId: "key-1",
      legalId: "lid-1",
      dataBase64,
      keySignature,
      requestSignature: hmacBase64("pw", `${s1}:${keySignature}:${dataBase64}:lid-1`),
    });
  });

  it("stores a private record, reads it back, and refuses an id the vault cannot return", async () => {
    const good = fakeNeuron({
      "Account/Login": { jwt: "token", expires: Math.floor(Date.now() / 1000) + 3600 },
      "Storage/StoreInVault": { created: 1, updated: 1, vaultId: "v-1" },
      "Storage/GetFromVault": { vaultId: "v-1", type: "t", Tags: [{ name: "reference", value: "R1" }] },
    });
    const provider = new NeuroIdentityProvider({
      client: new NeuroClient({ ...options, fetchImpl: good.fetchImpl }),
      keyId: "k",
      keyPassword: "kpw",
      accountPassword: "pw",
    });
    expect(await provider.storePrivate("t", { reference: "R1" })).toEqual({ id: "v-1" });
    const store = good.requests.find((r) => r.resource === "Storage/StoreInVault")!;
    expect(store.body).toEqual({ type: "t", Tags: [{ name: "reference", value: "R1" }] });
    expect(await provider.loadPrivate("v-1")).toEqual({ id: "v-1", type: "t", tags: { reference: "R1" } });

    const bad = fakeNeuron({
      "Account/Login": { jwt: "token", expires: Math.floor(Date.now() / 1000) + 3600 },
      "Storage/StoreInVault": { created: 1, updated: 1, vaultId: "v-2" },
    });
    const broken = new NeuroIdentityProvider({
      client: new NeuroClient({ ...options, fetchImpl: bad.fetchImpl }),
      keyId: "k",
      keyPassword: "kpw",
      accountPassword: "pw",
    });
    await expect(broken.storePrivate("t", { reference: "R1" })).rejects.toThrow(/cannot return it/);
  });

  it("surfaces API errors with status and resource", async () => {
    const neuron = fakeNeuron({});
    const client = new NeuroClient({ ...options, fetchImpl: neuron.fetchImpl });
    await expect(client.login()).rejects.toThrow(/Account\/Login failed with 404/);
  });
});
