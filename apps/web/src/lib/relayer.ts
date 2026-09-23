// Browser-side client for the relayer. Every call goes through this app's /api/relayer
// proxy, so the relayer's address stays server-side and no CORS is needed.
import type { Address, Hex } from "viem";

export type RelayDomain = { name: string; version: string; chainId: number; verifyingContract: Address };

export type RelayBody = {
  from: Address;
  to: Address;
  value: string;
  gas: string;
  deadline: number;
  data: Hex;
  signature: Hex;
};

export type RelayResult = {
  module: string;
  txHash: Hex;
  blockNumber: string;
  gasUsed: string;
  effectiveGasPrice: string;
};

/// Error carrying the relayer's own message so the UI can show the contract's reason.
export class RelayerError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/relayer/${path}`, { ...init, headers: { "content-type": "application/json" } });
  const body = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new RelayerError(res.status, body.error ?? `relayer answered ${res.status}`);
  return body;
}

export const relayer = {
  domain: () => request<RelayDomain>("relay/domain"),
  nonce: (address: Address) => request<{ nonce: string }>(`relay/nonce/${address}`).then((r) => BigInt(r.nonce)),
  relay: (body: RelayBody) => request<RelayResult>("relay", { method: "POST", body: JSON.stringify(body) }),
  health: () => request<{ ok: boolean; chainId: number; relayer: Address }>("health"),
};
