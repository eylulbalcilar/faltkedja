// The five SRC roles as the web app knows them: on-chain id, label, and which module
// tab each one unlocks. Ids match packages/contracts/src/RoleIds.sol.
import { keccak256, stringToHex, type Address, type Hex } from "viem";

export type RoleName = "admin" | "communicator" | "logistics" | "programme" | "partnerSociety";

export const ROLE_IDS: Record<RoleName, Hex> = {
  admin: "0x0000000000000000000000000000000000000000000000000000000000000000",
  communicator: keccak256(stringToHex("COMMUNICATOR_ROLE")),
  logistics: keccak256(stringToHex("LOGISTICS_ROLE")),
  programme: keccak256(stringToHex("PROGRAMME_ROLE")),
  partnerSociety: keccak256(stringToHex("PARTNER_SOCIETY_ROLE")),
};

export const ROLE_LABELS: Record<RoleName, string> = {
  admin: "SRC admin",
  communicator: "Communicator",
  logistics: "Logistics",
  programme: "Programme",
  partnerSociety: "Partner society",
};

export const ALL_ROLES: RoleName[] = ["admin", "communicator", "logistics", "programme", "partnerSociety"];

/// Minimal ABI: the only function the web app calls on the roles contract.
export const rolesAbi = [
  {
    type: "function",
    name: "hasRole",
    stateMutability: "view",
    inputs: [
      { name: "role", type: "bytes32" },
      { name: "account", type: "address" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

/// Reads which of the five roles `account` holds, using any viem-like reader.
export async function readRoles(
  read: (args: { role: Hex; account: Address }) => Promise<boolean>,
  account: Address,
): Promise<RoleName[]> {
  const results = await Promise.all(ALL_ROLES.map((name) => read({ role: ROLE_IDS[name], account })));
  return ALL_ROLES.filter((_, i) => results[i]);
}

/// True when the user holds at least one of the roles a page requires.
export function hasAnyRole(held: RoleName[], required: RoleName[]): boolean {
  return required.some((r) => held.includes(r));
}
