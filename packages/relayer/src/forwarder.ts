// The core of the relayer: takes a forward request signed by a user, checks it, and
// submits it to the ERC2771 forwarder with the relayer's own wallet paying gas.
//
// Flow of one relayed call:
//   1. the user signs an EIP-712 ForwardRequest in the web app (no gas, no transaction)
//   2. the web app posts it here
//   3. we check the target is one of our registries and the deadline has not passed
//   4. we ask the forwarder (a free view call) whether signature and nonce are valid
//   5. we simulate the inner call as the user, so a contract revert such as a missing role
//      is reported with its real reason instead of costing gas
//   6. we send forwarder.execute and wait for the receipt
//   7. we record gas and fee for the environmental counter
import {
  BaseError,
  ContractFunctionRevertedError,
  decodeErrorResult,
  type Address,
  type Hex,
  type TransactionReceipt,
} from "viem";
import {
  cashTrailRegistryAbi,
  forwarderAbi,
  messageRegistryAbi,
  supplyTrailRegistryAbi,
  whiteFlagRegistryAbi,
} from "./abi.js";
import type { Clients } from "./chain.js";
import type { Deployment } from "./config.js";
import type { Footprint } from "./footprint.js";

/// The request shape the forwarder expects, matching OpenZeppelin's ForwardRequestData.
export type ForwardRequest = {
  from: Address;
  to: Address;
  value: bigint;
  gas: bigint;
  deadline: number;
  data: Hex;
  signature: Hex;
};

/// EIP-712 types for signing a ForwardRequest. Shared with the web app so both sides
/// sign and verify the same structure. The domain name is "Faltkedja", version "1".
export const FORWARD_REQUEST_TYPES = {
  ForwardRequest: [
    { name: "from", type: "address" },
    { name: "to", type: "address" },
    { name: "value", type: "uint256" },
    { name: "gas", type: "uint256" },
    { name: "nonce", type: "uint256" },
    { name: "deadline", type: "uint48" },
    { name: "data", type: "bytes" },
  ],
} as const;

export type ModuleName = "messages" | "cashTrail" | "supplyTrail" | "whiteFlag";

export type RelayResult = {
  module: ModuleName;
  txHash: Hex;
  blockNumber: bigint;
  gasUsed: bigint;
  effectiveGasPrice: bigint;
};

/// Error with an HTTP status so the route can answer without a second mapping.
export class RelayError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export type Relayer = {
  relay(request: ForwardRequest): Promise<RelayResult>;
  nonce(address: Address): Promise<bigint>;
  domain(): { name: string; version: string; chainId: number; verifyingContract: Address };
};

export function createRelayer(clients: Clients, deployment: Deployment, footprint: Footprint): Relayer {
  const { publicClient, walletClient, account } = clients;

  // Only our four registries may be called through the relayer. Anything else is refused
  // so the relayer wallet cannot be used to pay for arbitrary transactions.
  const targets = new Map<string, { module: ModuleName; abi: readonly unknown[] }>([
    [deployment.messageRegistry.toLowerCase(), { module: "messages", abi: messageRegistryAbi }],
    [deployment.cashTrailRegistry.toLowerCase(), { module: "cashTrail", abi: cashTrailRegistryAbi }],
    [deployment.supplyTrailRegistry.toLowerCase(), { module: "supplyTrail", abi: supplyTrailRegistryAbi }],
    [deployment.whiteFlagRegistry.toLowerCase(), { module: "whiteFlag", abi: whiteFlagRegistryAbi }],
  ]);

  async function relay(request: ForwardRequest): Promise<RelayResult> {
    const target = targets.get(request.to.toLowerCase());
    if (!target) throw new RelayError(400, "target is not a Faltkedja registry");
    if (request.value !== 0n) throw new RelayError(400, "registry calls do not accept value");
    if (request.deadline <= Math.floor(Date.now() / 1000)) throw new RelayError(400, "request deadline has passed");

    const valid = await publicClient.readContract({
      address: deployment.forwarder,
      abi: forwarderAbi,
      functionName: "verify",
      args: [request],
    });
    if (!valid) throw new RelayError(400, "signature, nonce or deadline rejected by forwarder");

    await simulateAsUser(request, target.abi);

    const { request: tx } = await publicClient.simulateContract({
      address: deployment.forwarder,
      abi: forwarderAbi,
      functionName: "execute",
      args: [request],
      account,
    });
    const txHash = await walletClient.writeContract(tx);
    const receipt: TransactionReceipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
    if (receipt.status !== "success") throw new RelayError(502, `transaction ${txHash} reverted`);

    // OP Stack receipts carry the L1 data share; the plain receipt type does not declare it.
    const op = receipt as TransactionReceipt & { l1GasUsed?: bigint; l1Fee?: bigint };
    footprint.record({
      txHash,
      module: target.module,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed,
      effectiveGasPrice: receipt.effectiveGasPrice,
      l1GasUsed: op.l1GasUsed ?? null,
      l1FeeWei: op.l1Fee ?? null,
    });

    return {
      module: target.module,
      txHash,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed,
      effectiveGasPrice: receipt.effectiveGasPrice,
    };
  }

  /// Runs the inner call as if the user sent it directly. The forwarder would only report
  /// a generic failure, so this is where a role error becomes readable.
  async function simulateAsUser(request: ForwardRequest, abi: readonly unknown[]): Promise<void> {
    try {
      await publicClient.call({ account: request.from, to: request.to, data: request.data });
    } catch (error) {
      throw new RelayError(400, `contract rejected the call: ${describeRevert(error, abi)}`);
    }
  }

  async function nonce(address: Address): Promise<bigint> {
    return publicClient.readContract({
      address: deployment.forwarder,
      abi: forwarderAbi,
      functionName: "nonces",
      args: [address],
    });
  }

  function domain() {
    return { name: "Faltkedja", version: "1", chainId: deployment.chainId, verifyingContract: deployment.forwarder };
  }

  return { relay, nonce, domain };
}

/// Turns a viem revert error into "ErrorName(arg1, arg2)" using the module ABI.
function describeRevert(error: unknown, abi: readonly unknown[]): string {
  if (error instanceof BaseError) {
    const reverted = error.walk((e) => e instanceof ContractFunctionRevertedError);
    if (reverted instanceof ContractFunctionRevertedError && reverted.data) {
      return `${reverted.data.errorName}(${(reverted.data.args ?? []).join(", ")})`;
    }
    // A raw eth_call revert carries the encoded error in the details.
    const data = extractRevertData(error);
    if (data) {
      try {
        const decoded = decodeErrorResult({ abi: abi as never, data });
        return `${decoded.errorName}(${(decoded.args ?? []).join(", ")})`;
      } catch {
        return error.shortMessage;
      }
    }
    return error.shortMessage;
  }
  return error instanceof Error ? error.message : String(error);
}

/// Finds 0x-prefixed revert data anywhere in a viem error chain.
function extractRevertData(error: BaseError): Hex | undefined {
  let current: unknown = error;
  while (current && typeof current === "object") {
    const data = (current as { data?: unknown }).data;
    if (typeof data === "string" && data.startsWith("0x") && data.length > 2) return data as Hex;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}
