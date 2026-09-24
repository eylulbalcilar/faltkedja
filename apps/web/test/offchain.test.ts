// Off-chain module plumbing: the JSON store, signed admin requests, the impact counter
// and portfolio score helpers.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { verifySignedRequest } from "@/lib/adminAuth";
import { averageScore, emptyScores, isScored, type PortfolioEntry } from "@/lib/portfolio";
import { impactCounter, type Assignment, type Professional } from "@/lib/probono";
import { ROLE_IDS } from "@/lib/roles";
import { signedMessage } from "@/lib/signedMessage";
import { JsonCollection } from "@/lib/store";

describe("JsonCollection", () => {
  it("starts from the seed, then persists upserts and removals", () => {
    const dir = mkdtempSync(join(tmpdir(), "faltkedja-store-"));
    try {
      const seed = join(dir, "seed.json");
      writeFileSync(seed, JSON.stringify([{ id: "a", v: 1 }]));
      const file = join(dir, "data", "items.json");
      const col = new JsonCollection<{ id: string; v: number }>(file, seed);
      expect(col.list()).toEqual([{ id: "a", v: 1 }]);
      col.upsert({ id: "b", v: 2 });
      col.upsert({ id: "a", v: 3 });
      expect(new JsonCollection<{ id: string; v: number }>(file).list()).toEqual([{ id: "a", v: 3 }, { id: "b", v: 2 }]);
      expect(col.remove("a")).toBe(true);
      expect(col.remove("zzz")).toBe(false);
      expect(col.get("b")?.v).toBe(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("verifySignedRequest", () => {
  const account = privateKeyToAccount(generatePrivateKey());
  const now = 1_790_000_000;
  const adminOnly = async (role: `0x${string}`, address: string) => role === ROLE_IDS.admin && address === account.address;

  async function signed(payload: unknown, timestamp = now) {
    const signature = await account.signMessage({ message: signedMessage(payload, account.address, timestamp) });
    return { payload, address: account.address, timestamp, signature };
  }

  it("accepts a fresh, well signed request from an admin", async () => {
    const result = await verifySignedRequest<{ x: number }>(await signed({ x: 1 }), { hasRole: adminOnly, now });
    expect(result).toMatchObject({ ok: true, payload: { x: 1 }, address: account.address });
  });

  it("rejects a tampered payload, a stale timestamp, and an address without the role", async () => {
    const request = await signed({ x: 1 });
    expect((await verifySignedRequest({ ...request, payload: { x: 2 } }, { hasRole: adminOnly, now })).ok).toBe(false);
    expect((await verifySignedRequest(await signed({ x: 1 }, now - 3600), { hasRole: adminOnly, now })).ok).toBe(false);
    const noRole = await verifySignedRequest(request, { hasRole: async () => false, now });
    expect(noRole).toMatchObject({ ok: false, status: 403 });
    expect((await verifySignedRequest({ payload: {} }, { hasRole: adminOnly, now })).ok).toBe(false);
  });
});

describe("helpers", () => {
  it("counts impact and scores", () => {
    const a = (status: Assignment["status"], hours: number): Assignment => ({ id: "x", title: "", context: "", expectedOutcome: "", skillsRequired: [], estimatedHours: null, deadline: "", submittedBy: "", supportNetwork: [], status, assignedTo: null, hoursDelivered: hours, outcomeNote: "", updatedAt: "" });
    const p: Professional = { id: "p", alias: "a", skills: [], availability: "", source: "independent", onboardingStatus: "active", updatedAt: "" };
    expect(impactCounter([a("in_progress", 10), a("done", 5), a("open", 0)], [p])).toEqual({ assignments: 3, inProgress: 1, done: 1, hoursDelivered: 15, professionals: 1 });

    const entry: PortfolioEntry = { id: "e", title: "", torRef: "", description: "", owner: "", hypothesis: "", mvpScope: "", priority: 1, status: "assessed", supportNetwork: [], scores: emptyScores(), goNoGo: "pending", notes: "", updatedAt: "" };
    expect(isScored(entry)).toBe(false);
    expect(averageScore(entry)).toBeNull();
    entry.scores = { ...entry.scores, problemFit: 4, dataProtection: 5 };
    expect(averageScore(entry)).toBe(4.5);
  });
});
