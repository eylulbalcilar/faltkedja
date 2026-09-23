// Maps the bytes32 role ids used on-chain to readable names for API responses.
// The ids are keccak256 of the role name, matching packages/contracts/src/RoleIds.sol.
import { keccak256, stringToHex, type Hex } from "viem";

const ZERO_ROLE: Hex = "0x0000000000000000000000000000000000000000000000000000000000000000";

export const ROLE_IDS = {
  admin: ZERO_ROLE,
  communicator: keccak256(stringToHex("COMMUNICATOR_ROLE")),
  logistics: keccak256(stringToHex("LOGISTICS_ROLE")),
  programme: keccak256(stringToHex("PROGRAMME_ROLE")),
  partnerSociety: keccak256(stringToHex("PARTNER_SOCIETY_ROLE")),
} as const;

export type RoleName = keyof typeof ROLE_IDS;

/// Returns the role name for an id, or the raw id when it is not one of ours.
export function roleName(id: Hex): RoleName | Hex {
  const lower = id.toLowerCase();
  for (const [name, value] of Object.entries(ROLE_IDS)) {
    if (value.toLowerCase() === lower) return name as RoleName;
  }
  return id;
}
