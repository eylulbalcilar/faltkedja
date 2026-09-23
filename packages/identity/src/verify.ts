// Local verification of an identity signature with the identity's published public key.
// This is what makes a Neuro signature checkable by a third party: given the data, the
// signature and the public key from the identity record, no call to Neuro or to SRC is
// needed. Node's crypto module supports Ed25519 and Ed448 natively; the raw public key
// only needs the standard SPKI header in front of it to become a key object.
import { createPublicKey, verify as cryptoVerify } from "node:crypto";
import type { IdentityPublicKey } from "./types.js";

/// DER prefixes that turn a raw Edwards curve public key into a SubjectPublicKeyInfo.
const SPKI_PREFIX: Record<string, Buffer> = {
  ed25519: Buffer.from("302a300506032b6570032100", "hex"),
  ed448: Buffer.from("3043300506032b6571033a00", "hex"),
};

/// True when `signatureBase64` is a valid signature of `data` under `publicKey`.
/// Throws for algorithms this helper does not support.
export function verifyIdentitySignature(data: Uint8Array, signatureBase64: string, publicKey: IdentityPublicKey): boolean {
  const prefix = SPKI_PREFIX[publicKey.algorithm.toLowerCase()];
  if (!prefix) throw new Error(`unsupported signature algorithm ${publicKey.algorithm}`);
  const key = createPublicKey({
    key: Buffer.concat([prefix, Buffer.from(publicKey.base64, "base64")]),
    format: "der",
    type: "spki",
  });
  return cryptoVerify(null, Buffer.from(data), key, Buffer.from(signatureBase64, "base64"));
}
