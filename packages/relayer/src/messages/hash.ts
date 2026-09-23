// How a message text becomes the hash that is anchored on-chain, and how that hash
// becomes a short code. The web app has the same two functions; both packages test them
// against the same vector so they cannot drift apart.
//
// Canonical form: Unicode NFC, Windows line endings turned into "\n", leading and
// trailing whitespace removed. Two copies of a message that differ only in these ways
// must produce the same hash, otherwise a reader who copies the text from a chat app
// would get "not found" for an authentic message.
import { keccak256, stringToBytes, type Hex } from "viem";

export function canonicalMessage(text: string): string {
  return text.normalize("NFC").replace(/\r\n?/g, "\n").trim();
}

export function messageHash(text: string): Hex {
  return keccak256(stringToBytes(canonicalMessage(text)));
}

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/// First 5 bytes of the hash in Crockford base32, shown as XXXX-XXXX.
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

/// Upper case, no dash, Crockford's ambiguity mapping (O to 0, I and L to 1).
export function normaliseShortCode(input: string): string {
  const cleaned = input.toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  return `${cleaned.slice(0, 4)}-${cleaned.slice(4, 8)}`;
}
