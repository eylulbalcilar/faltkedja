// Low-bandwidth short code for a 32-byte hash: the first 5 bytes in Crockford base32,
// 8 characters shown as XXXX-XXXX. Easy to read out over the phone or print on a leaflet.
// The code is derived from the hash, so a verifier that knows the hash can check the
// code, and a lookup index (step 5) can map a code back to the full hash.
import type { Hex } from "viem";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function shortCode(hash: Hex): string {
  const bytes = Buffer.from(hash.slice(2, 12), "hex");
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return `${out.slice(0, 4)}-${out.slice(4, 8)}`;
}

/// Normalises what a person typed: upper case, no dash, ambiguous letters mapped as
/// Crockford defines (O to 0, I and L to 1).
export function normaliseShortCode(input: string): string {
  const cleaned = input.toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  return `${cleaned.slice(0, 4)}-${cleaned.slice(4, 8)}`;
}
