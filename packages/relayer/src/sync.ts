// Fills the footprint from the chain: every transaction that emitted an event from one
// of the platform's contracts since deployment (deployment itself, role grants, relayed
// writes) is recorded with its receipt. Runs from the last scanned block, so repeated
// runs only add what is new. Used by the sync-footprint script.
import type { Address, PublicClient, TransactionReceipt } from "viem";
import type { Deployment } from "./config.js";
import type { Footprint, ModuleName } from "./footprint.js";

// Public RPC nodes cap eth_getLogs at 1,000 blocks; several chunks are read at once.
const CHUNK = 1_000n;
const PARALLEL = 6n;

/// OP Stack receipts carry L1 data fields that the plain receipt type does not declare.
type OpReceipt = TransactionReceipt & { l1GasUsed?: bigint; l1Fee?: bigint };

export async function syncFootprint(
  publicClient: PublicClient,
  deployment: Deployment,
  footprint: Footprint,
  log: (line: string) => void = () => {},
  extraTxHashes: `0x${string}`[] = [],
): Promise<{ scanned: [bigint, bigint]; added: number }> {
  const moduleOf = new Map<string, ModuleName>([
    [deployment.messageRegistry.toLowerCase(), "messages"],
    [deployment.cashTrailRegistry.toLowerCase(), "cashTrail"],
    [deployment.supplyTrailRegistry.toLowerCase(), "supplyTrail"],
    [deployment.whiteFlagRegistry.toLowerCase(), "whiteFlag"],
    [deployment.roles.toLowerCase(), "roles"],
    [deployment.forwarder.toLowerCase(), "forwarder"],
  ]);
  const addresses = [...moduleOf.keys()] as Address[];
  const latest = await publicClient.getBlockNumber();
  const start = footprint.getScannedToBlock() !== null ? footprint.getScannedToBlock()! + 1n : BigInt(deployment.deploymentBlock ?? 0);
  let added = 0;

  for (let from = start; from <= latest; from += CHUNK * PARALLEL) {
    const ranges: Array<[bigint, bigint]> = [];
    for (let f = from; f < from + CHUNK * PARALLEL && f <= latest; f += CHUNK) {
      ranges.push([f, f + CHUNK - 1n < latest ? f + CHUNK - 1n : latest]);
    }
    const logs = (await Promise.all(ranges.map(([f, t]) => publicClient.getLogs({ address: addresses, fromBlock: f, toBlock: t })))).flat();
    const to = ranges[ranges.length - 1][1];
    // One transaction can emit from several contracts (a relayed write also emits from
    // the forwarder); the registry wins, then roles, then the forwarder.
    const byTx = new Map<string, ModuleName>();
    for (const l of logs) {
      const module = moduleOf.get(l.address.toLowerCase())!;
      const current = byTx.get(l.transactionHash);
      if (!current || rank(module) < rank(current)) byTx.set(l.transactionHash, module);
    }
    for (const [txHash, module] of byTx) {
      if (footprint.has(txHash)) continue;
      const receipt = (await publicClient.getTransactionReceipt({ hash: txHash as `0x${string}` })) as OpReceipt;
      footprint.record({
        txHash: txHash as `0x${string}`,
        module: receipt.contractAddress ? "deploy" : module,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed,
        effectiveGasPrice: receipt.effectiveGasPrice,
        l1GasUsed: receipt.l1GasUsed ?? null,
        l1FeeWei: receipt.l1Fee ?? null,
      });
      added += 1;
    }
    footprint.setScannedToBlock(to);
    log(`scanned blocks ${from} to ${to}: ${byTx.size} transactions, ${added} new so far`);
  }
  // Transactions that emit no event (a plain contract deployment) are invisible to the
  // log scan, so their hashes can be passed in by hand.
  for (const txHash of extraTxHashes) {
    if (footprint.has(txHash)) continue;
    const receipt = (await publicClient.getTransactionReceipt({ hash: txHash })) as OpReceipt;
    footprint.record({
      txHash,
      module: receipt.contractAddress ? "deploy" : "forwarder",
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed,
      effectiveGasPrice: receipt.effectiveGasPrice,
      l1GasUsed: receipt.l1GasUsed ?? null,
      l1FeeWei: receipt.l1Fee ?? null,
    });
    added += 1;
    log(`recorded ${txHash} by hand`);
  }
  return { scanned: [start, latest], added };
}

function rank(module: ModuleName): number {
  return ["messages", "cashTrail", "supplyTrail", "whiteFlag", "roles", "forwarder", "deploy"].indexOf(module);
}
