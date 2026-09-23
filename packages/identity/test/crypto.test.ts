// Checks the HMAC helper against the test vector published in the Neuro authentication
// guide, so signing is known to be correct without contacting a Neuron.
import { describe, expect, it } from "vitest";
import { freshNonce, hmacBase64, joinMessage } from "../src/crypto.js";

describe("hmacBase64", () => {
  it("matches the documented login test vector", () => {
    const message = joinMessage("alice", "neuron.example.com", "fixed-nonce");
    expect(message).toBe("alice:neuron.example.com:fixed-nonce");
    expect(hmacBase64("correct horse battery staple", message)).toBe("KyuVbr8pHJ/FiMObl8rE+IbuwtzuC/TKuPl+I+Yjvic=");
  });
});

describe("freshNonce", () => {
  it("is 32 random bytes in base64 and differs per call", () => {
    const a = freshNonce();
    const b = freshNonce();
    expect(Buffer.from(a, "base64")).toHaveLength(32);
    expect(a).not.toBe(b);
  });
});
