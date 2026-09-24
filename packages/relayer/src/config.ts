// Reads the relayer configuration from environment variables and the deployment file
// written by the contracts deploy script. Everything the rest of the relayer needs about
// the environment comes through this one object, so tests can build it by hand.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { isAddress, isHex, type Address, type Hex } from "viem";

/// Addresses of one deployed contract set, as written to deployments/<network>.json.
export type Deployment = {
  chainId: number;
  /// Block the contracts were deployed in, where chain scans start. Optional; 0 when absent.
  deploymentBlock?: number;
  admin: Address;
  forwarder: Address;
  roles: Address;
  messageRegistry: Address;
  cashTrailRegistry: Address;
  supplyTrailRegistry: Address;
  whiteFlagRegistry: Address;
};

export type Config = {
  port: number;
  rpcUrl: string;
  chainId: number;
  relayerKey: Hex;
  deployment: Deployment;
  /// Where the message index is persisted. Null keeps it in memory.
  messageIndexFile: string | null;
  /// Where the cash index is persisted. Null keeps it in memory.
  cashIndexFile: string | null;
  /// Where the supply index is persisted. Null keeps it in memory.
  supplyIndexFile: string | null;
  /// Where the white flag index is persisted. Null keeps it in memory.
  whiteFlagIndexFile: string | null;
  /// Where the footprint (gas per transaction) is persisted. Null keeps it in memory.
  footprintFile: string | null;
};

/// Builds the config from an environment map. Throws with a clear message when a
/// required value is missing so a misconfigured relayer fails at start, not at first use.
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const rpcUrl = required(env, "RPC_URL");
  const relayerKey = required(env, "RELAYER_PRIVATE_KEY");
  if (!isHex(relayerKey) || relayerKey.length !== 66) {
    throw new Error("RELAYER_PRIVATE_KEY must be a 0x-prefixed 32-byte hex string");
  }
  const chainId = Number(env.CHAIN_ID ?? "84532");
  const deploymentFile = resolve(env.DEPLOYMENT_FILE ?? "../contracts/deployments/base-sepolia.json");
  const deployment = loadDeployment(deploymentFile);
  if (deployment.chainId !== chainId) {
    throw new Error(`CHAIN_ID ${chainId} does not match deployment file chain id ${deployment.chainId}`);
  }
  return {
    port: Number(env.PORT ?? "4000"),
    rpcUrl,
    chainId,
    relayerKey,
    deployment,
    messageIndexFile: env.MESSAGE_INDEX_FILE === "" ? null : resolve(env.MESSAGE_INDEX_FILE ?? "data/messages.json"),
    cashIndexFile: env.CASH_INDEX_FILE === "" ? null : resolve(env.CASH_INDEX_FILE ?? "data/cash.json"),
    supplyIndexFile: env.SUPPLY_INDEX_FILE === "" ? null : resolve(env.SUPPLY_INDEX_FILE ?? "data/supply.json"),
    whiteFlagIndexFile: env.WHITEFLAG_INDEX_FILE === "" ? null : resolve(env.WHITEFLAG_INDEX_FILE ?? "data/whiteflag.json"),
    footprintFile: env.FOOTPRINT_FILE === "" ? null : resolve(env.FOOTPRINT_FILE ?? "data/footprint.json"),
  };
}

/// Parses a deployment JSON file and checks every address field is a real address.
export function loadDeployment(path: string): Deployment {
  const raw = JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
  const addressFields = [
    "admin",
    "forwarder",
    "roles",
    "messageRegistry",
    "cashTrailRegistry",
    "supplyTrailRegistry",
    "whiteFlagRegistry",
  ] as const;
  for (const field of addressFields) {
    if (typeof raw[field] !== "string" || !isAddress(raw[field] as string)) {
      throw new Error(`deployment file ${path}: ${field} is not an address`);
    }
  }
  return {
    ...(raw as Omit<Deployment, "chainId" | "deploymentBlock">),
    chainId: Number(raw.chainId),
    deploymentBlock: raw.deploymentBlock === undefined ? 0 : Number(raw.deploymentBlock),
  };
}

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}
