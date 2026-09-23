// Hashing of off-chain cash records. A record is hashed as canonical JSON (keys sorted,
// no whitespace) so the same content always gives the same hash, whichever side builds
// it. The hash is what goes on-chain; the record stays in the index or the vault.
import { keccak256, stringToBytes, type Hex } from "viem";
import { randomBytes } from "node:crypto";

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/// Deterministic JSON: object keys sorted at every level, arrays kept in order.
export function canonicalJson(value: JsonValue): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    const keys = Object.keys(value).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function hashJson(value: JsonValue): Hex {
  return keccak256(stringToBytes(canonicalJson(value)));
}

/// A distribution id from the programme's own reference, so the same reference always
/// maps to the same id and a distribution cannot be opened twice by mistake.
export function distributionId(reference: string): Hex {
  return keccak256(stringToBytes(reference.trim()));
}

/// Recipient step payload: the vault id of the recipient record plus a random salt.
/// The hash of this pair goes on-chain. Without the salt, a list of vault ids could be
/// hashed one by one to find which one a step refers to; with it, the hash reveals nothing.
export function recipientPayload(vaultId: string): { vaultId: string; salt: string } {
  return { vaultId, salt: randomBytes(16).toString("hex") };
}
