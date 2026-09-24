// The text a browser key signs to authorise an off-chain admin write. Shared between the
// browser (which signs it) and the server (which rebuilds it and checks the signature),
// so both sides always agree on the exact bytes. The timestamp limits replay.
import type { Address } from "viem";

export type SignedRequest<T> = {
  payload: T;
  address: Address;
  timestamp: number;
  signature: `0x${string}`;
};

export function signedMessage(payload: unknown, address: Address, timestamp: number): string {
  return ["Faltkedja admin action", `address: ${address}`, `timestamp: ${timestamp}`, `payload: ${JSON.stringify(payload)}`].join("\n");
}

/// How long a signed request stays valid, in seconds.
export const SIGNED_REQUEST_MAX_AGE = 5 * 60;
