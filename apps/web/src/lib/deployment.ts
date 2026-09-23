// Contract addresses of the current Base Sepolia deployment, read straight from the file
// the contracts deploy script writes. One source, no copying of addresses by hand.
import deploymentJson from "../../../../packages/contracts/deployments/base-sepolia.json";
import type { Address } from "viem";

export type Deployment = {
  chainId: number;
  admin: Address;
  forwarder: Address;
  roles: Address;
  messageRegistry: Address;
  cashTrailRegistry: Address;
  supplyTrailRegistry: Address;
  whiteFlagRegistry: Address;
};

export const deployment = deploymentJson as Deployment;
