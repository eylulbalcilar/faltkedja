// Local signature verification with Node-generated Edwards curve keys, the same key
// shapes a Neuro identity publishes.
import { generateKeyPairSync, sign } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyIdentitySignature } from "../src/verify.js";

/// Strips the SPKI header so the test hands over a raw key like the identity record does.
function rawPublicKey(algorithm: "ed25519" | "ed448") {
  const { publicKey, privateKey } = algorithm === "ed25519" ? generateKeyPairSync("ed25519") : generateKeyPairSync("ed448");
  const der = publicKey.export({ type: "spki", format: "der" });
  const rawLength = algorithm === "ed25519" ? 32 : 57;
  return { privateKey, base64: der.subarray(der.length - rawLength).toString("base64") };
}

describe("verifyIdentitySignature", () => {
  for (const algorithm of ["ed25519", "ed448"] as const) {
    it(`accepts a valid ${algorithm} signature and rejects a tampered one`, () => {
      const { privateKey, base64 } = rawPublicKey(algorithm);
      const data = new TextEncoder().encode("faltkedja");
      const signature = sign(null, Buffer.from(data), privateKey).toString("base64");
      expect(verifyIdentitySignature(data, signature, { algorithm, base64 })).toBe(true);
      expect(verifyIdentitySignature(new TextEncoder().encode("faltkedjb"), signature, { algorithm, base64 })).toBe(false);
    });
  }

  it("refuses an unknown algorithm", () => {
    expect(() => verifyIdentitySignature(new Uint8Array(), "", { algorithm: "rsa", base64: "" })).toThrow(/unsupported/);
  });
});
