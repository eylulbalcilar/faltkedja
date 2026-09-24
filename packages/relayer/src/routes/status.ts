// Read-only status routes for the admin dashboard: what this relayer is connected to and
// who holds which role on the ledger.
import { Router } from "express";
import type { PublicClient } from "viem";
import type { IdentityProvider } from "@faltkedja/identity";
import { rolesAbi } from "../abi.js";
import type { Clients } from "../chain.js";
import type { Config } from "../config.js";
import { sendJson } from "../json.js";
import { ROLE_IDS, roleName, type RoleName } from "../roles.js";

// Public RPC nodes cap eth_getLogs at 1,000 blocks and rate limit bursts, so a few
// chunks are read at once and the cursor advances per batch; a failed batch is retried
// on the next call from where the last one ended.
const CHUNK = 1_000n;
const PARALLEL = 3n;

export function statusRoutes(config: Config, clients: Clients, identity: IdentityProvider): Router {
  const router = Router();
  const holders = new RoleHolders(clients.publicClient, config.deployment.roles, BigInt(config.deployment.deploymentBlock ?? 0));

  /// GET /status: chain, block, relayer wallet and balance, contracts, identity provider.
  router.get("/", async (_req, res, next) => {
    try {
      const [blockNumber, balanceWei] = await Promise.all([
        clients.publicClient.getBlockNumber(),
        clients.publicClient.getBalance({ address: clients.account.address }),
      ]);
      sendJson(res, 200, {
        ok: true,
        chainId: config.chainId,
        blockNumber,
        relayer: { address: clients.account.address, balanceWei },
        contracts: config.deployment,
        identity: identity.name,
        checkedAt: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  });

  /// GET /status/roles: current holders per role, read from RoleGranted and RoleRevoked
  /// events since deployment. Incremental: each call scans only new blocks.
  router.get("/roles", async (_req, res, next) => {
    try {
      sendJson(res, 200, await holders.current());
    } catch (error) {
      next(error);
    }
  });

  return router;
}

/// Replays the role events into a set of holders per role and remembers how far it got.
export class RoleHolders {
  private scannedTo: bigint | null = null;
  private readonly held = new Map<RoleName, Set<string>>();

  constructor(
    private readonly publicClient: PublicClient,
    private readonly roles: `0x${string}`,
    private readonly fromBlock: bigint,
  ) {
    for (const name of Object.keys(ROLE_IDS) as RoleName[]) this.held.set(name, new Set());
  }

  async current(): Promise<{ scannedToBlock: bigint; holders: Record<RoleName, string[]> }> {
    const latest = await this.publicClient.getBlockNumber();
    let from = this.scannedTo !== null ? this.scannedTo + 1n : this.fromBlock;
    while (from <= latest) {
      const ranges: Array<[bigint, bigint]> = [];
      for (let f = from; f < from + CHUNK * PARALLEL && f <= latest; f += CHUNK) {
        ranges.push([f, f + CHUNK - 1n < latest ? f + CHUNK - 1n : latest]);
      }
      const logs = (
        await Promise.all(ranges.map(([f, t]) => this.publicClient.getContractEvents({ address: this.roles, abi: rolesAbi, fromBlock: f, toBlock: t })))
      ).flat();
      for (const l of logs) {
        if (l.eventName !== "RoleGranted" && l.eventName !== "RoleRevoked") continue;
        const args = l.args as { role?: `0x${string}`; account?: `0x${string}` };
        if (!args.role || !args.account) continue;
        const name = roleName(args.role);
        const set = this.held.get(name as RoleName);
        if (!set) continue;
        if (l.eventName === "RoleGranted") set.add(args.account);
        else set.delete(args.account);
      }
      const to = ranges[ranges.length - 1][1];
      this.scannedTo = to;
      from = to + 1n;
    }
    const holders = Object.fromEntries([...this.held].map(([name, set]) => [name, [...set]])) as Record<RoleName, string[]>;
    return { scannedToBlock: this.scannedTo ?? latest, holders };
  }
}
