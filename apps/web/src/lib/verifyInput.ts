// Works out what a person pasted into the public verifier: a full hash, a short code, or
// the message text itself. Text is hashed locally, so the verifier never has to send the
// message anywhere to check it; only the hash is looked up.
import type { Hex } from "viem";
import { messageHash } from "./messageHash";
import { normaliseShortCode } from "./shortcode";

export type VerifyInput = { kind: "hash"; hash: Hex } | { kind: "code"; code: string } | { kind: "text"; hash: Hex; text: string };

export function classifyVerifyInput(raw: string): VerifyInput | null {
  const value = raw.trim();
  if (!value) return null;
  if (/^0x[0-9a-fA-F]{64}$/.test(value)) return { kind: "hash", hash: value.toLowerCase() as Hex };
  if (/^[0-9a-zA-Z]{4}[-\s]?[0-9a-zA-Z]{4}$/.test(value)) return { kind: "code", code: normaliseShortCode(value) };
  return { kind: "text", hash: messageHash(value), text: value };
}

/// Unix seconds as the relayer returns them (decimal string) to a readable time.
export function formatChainTime(seconds: string | number): string {
  const n = Number(seconds);
  if (!n) return "";
  return new Date(n * 1000).toISOString().replace("T", " ").slice(0, 16) + " UTC";
}
