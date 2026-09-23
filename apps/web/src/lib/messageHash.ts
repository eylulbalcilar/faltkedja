// How a message text becomes the hash anchored on-chain. Identical to
// packages/relayer/src/messages/hash.ts; both are tested against the same vector.
// Canonical form: Unicode NFC, "\n" line endings, trimmed. A reader who copies the text
// from a chat app must get the same hash as the communicator who published it.
import { keccak256, stringToBytes, type Hex } from "viem";

export function canonicalMessage(text: string): string {
  return text.normalize("NFC").replace(/\r\n?/g, "\n").trim();
}

export function messageHash(text: string): Hex {
  return keccak256(stringToBytes(canonicalMessage(text)));
}
