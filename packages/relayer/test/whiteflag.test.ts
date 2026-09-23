// White Flag index: ids from references, entity ids from labels, external references as
// bytes32, signature attachment and persistence.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { entityId, externalRefHash, notificationId, WhiteFlagIndex } from "../src/whiteflag/index.js";

const input = {
  reference: "WF-1",
  entityType: "convoy" as const,
  entityLabel: " Convoy 7 ",
  document: "Convoy 7 carries medical supplies and is protected.",
  externalRef: "",
  validFrom: 1_000n,
  validUntil: 0n,
};

describe("WhiteFlagIndex", () => {
  it("creates once per reference with derived ids and a zero external reference when empty", () => {
    const index = new WhiteFlagIndex(null);
    const n = index.create(input);
    expect(n.id).toBe(notificationId("WF-1"));
    expect(n.entityId).toBe(entityId("Convoy 7"));
    expect(n.entityLabel).toBe("Convoy 7");
    expect(n.externalRefHash).toBe(`0x${"00".repeat(32)}`);
    expect(externalRefHash("WFP-1")).not.toBe(n.externalRefHash);
    expect(index.create(input)).toBe(n);
    expect(index.findByReference("WF-1")).toBe(n);
  });

  it("attaches a signature and persists", () => {
    const dir = mkdtempSync(join(tmpdir(), "faltkedja-wf-"));
    try {
      const file = join(dir, "wf.json");
      const index = new WhiteFlagIndex(file);
      const n = index.create(input);
      index.attachSignature(n.id, { provider: "mock", legalId: "l", keyId: "k", algorithm: { localName: "x", namespace: "y" }, signatureBase64: "c2ln", publicKey: null });
      const reloaded = new WhiteFlagIndex(file);
      expect(reloaded.get(n.id)?.signature?.signatureBase64).toBe("c2ln");
      expect(() => index.attachSignature(`0x${"11".repeat(32)}`, reloaded.get(n.id)!.signature!)).toThrow(/unknown/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
