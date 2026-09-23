// Cash index and hashing: canonical JSON, deterministic ids, recipient secrets never public.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalJson, distributionId, hashJson, recipientPayload } from "../src/cash/hash.js";
import { CashIndex } from "../src/cash/index.js";

describe("cash hashing", () => {
  it("sorts keys so equal content gives equal hashes", () => {
    expect(canonicalJson({ b: 1, a: [true, { d: null, c: "x" }] })).toBe('{"a":[true,{"c":"x","d":null}],"b":1}');
    expect(hashJson({ b: 1, a: 2 })).toBe(hashJson({ a: 2, b: 1 }));
    expect(hashJson({ a: 1 })).not.toBe(hashJson({ a: 2 }));
  });

  it("derives the distribution id from the trimmed reference", () => {
    expect(distributionId(" CVA-1 ")).toBe(distributionId("CVA-1"));
    expect(distributionId("CVA-1")).not.toBe(distributionId("CVA-2"));
  });

  it("salts recipient payloads so the same vault id hashes differently each time", () => {
    const a = recipientPayload("vault-1");
    const b = recipientPayload("vault-1");
    expect(a.salt).not.toBe(b.salt);
    expect(hashJson(a)).not.toBe(hashJson(b));
  });
});

describe("CashIndex", () => {
  it("creates a distribution once per reference and hashes the allocation record", () => {
    const index = new CashIndex(null);
    const a = index.createDistribution({ reference: "CVA-1", currency: "SEK", notes: "" });
    const again = index.createDistribution({ reference: "CVA-1", currency: "SEK", notes: "" });
    expect(again).toBe(a);
    expect(a.allocationHash).toBe(hashJson({ reference: "CVA-1", currency: "SEK", notes: "" }));
    expect(index.findByReference("CVA-1")).toBe(a);
    expect(index.getDistribution(a.id)).toBe(a);
  });

  it("keeps recipient secrets out of the public payload view and persists", () => {
    const dir = mkdtempSync(join(tmpdir(), "faltkedja-cash-"));
    try {
      const file = join(dir, "cash.json");
      const index = new CashIndex(file);
      const d = index.createDistribution({ reference: "CVA-1", currency: "SEK", notes: "" });
      const payload = index.addPayload({ distributionId: d.id, stepType: "recipient", detail: { batch: "B1" }, secret: recipientPayload("vault-9") });
      expect(payload.payloadHash).toBe(hashJson(payload.secret!));
      expect(index.getPayloadPublic(payload.payloadHash)).toEqual({
        distributionId: d.id,
        stepType: "recipient",
        payloadHash: payload.payloadHash,
        detail: { batch: "B1" },
        createdAt: payload.createdAt,
      });

      const reloaded = new CashIndex(file);
      expect(reloaded.getPayloadPublic(payload.payloadHash)?.detail).toEqual({ batch: "B1" });
      expect(reloaded.getDistribution(d.id)).toEqual(d);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
