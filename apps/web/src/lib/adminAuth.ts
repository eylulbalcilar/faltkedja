// Server-side check of a signed admin request: the signature must recover to the given
// address, the timestamp must be recent, and the address must hold the admin role on the
// FaltkedjaRoles contract. Roles are read from the ledger, not from a user table, so the
// same key that governs on-chain roles governs the off-chain modules.
import { createPublicClient, http, isAddress, isHex, verifyMessage, type Address, type Hex } from "viem";
import { baseSepolia, foundry } from "viem/chains";
import { deployment } from "./deployment";
import { ROLE_IDS, rolesAbi } from "./roles";
import { SIGNED_REQUEST_MAX_AGE, signedMessage, type SignedRequest } from "./signedMessage";

export type RoleReader = (role: Hex, address: Address) => Promise<boolean>;

export type VerifyResult<T> = { ok: true; payload: T; address: Address } | { ok: false; status: number; error: string };

/// Reads hasRole from the deployed roles contract over the configured RPC.
export function chainRoleReader(): RoleReader {
  const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? "84532");
  const client = createPublicClient({
    chain: chainId === foundry.id ? foundry : baseSepolia,
    transport: http(process.env.NEXT_PUBLIC_RPC_URL ?? "https://sepolia.base.org"),
  });
  return (role, address) => client.readContract({ address: deployment.roles, abi: rolesAbi, functionName: "hasRole", args: [role, address] });
}

export async function verifySignedRequest<T>(
  body: unknown,
  options: { hasRole: RoleReader; roles?: Hex[]; now?: number },
): Promise<VerifyResult<T>> {
  const b = body as Partial<SignedRequest<T>> | null;
  if (!b || typeof b !== "object" || !("payload" in b)) return { ok: false, status: 400, error: "missing payload" };
  if (typeof b.address !== "string" || !isAddress(b.address)) return { ok: false, status: 400, error: "missing or invalid address" };
  if (typeof b.timestamp !== "number" || !Number.isInteger(b.timestamp)) return { ok: false, status: 400, error: "missing timestamp" };
  if (typeof b.signature !== "string" || !isHex(b.signature)) return { ok: false, status: 400, error: "missing signature" };

  const now = options.now ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - b.timestamp) > SIGNED_REQUEST_MAX_AGE) return { ok: false, status: 401, error: "request expired" };

  const valid = await verifyMessage({ address: b.address, message: signedMessage(b.payload, b.address, b.timestamp), signature: b.signature });
  if (!valid) return { ok: false, status: 401, error: "signature does not match the address" };

  const roles = options.roles ?? [ROLE_IDS.admin];
  const held = await Promise.all(roles.map((r) => options.hasRole(r, b.address as Address)));
  if (!held.some(Boolean)) return { ok: false, status: 403, error: "this address does not hold the required role" };

  return { ok: true, payload: b.payload as T, address: b.address as Address };
}
