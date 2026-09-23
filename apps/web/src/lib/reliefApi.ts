// Browser client for Supply Trail: the relayer's supply endpoints through the proxy, and
// this app's AI routes for plan versus actual checks and shortage forecasts.
import type { Address, Hex } from "viem";
import { RelayerError } from "./relayer";
import type { Suggestion } from "./messagesApi";

export type TransferStatus = "pending" | "accepted" | "cancelled";

export type SupplyTransfer = {
  index: number;
  from: Address;
  to: Address;
  locationHash: Hex;
  location: string | null;
  handedOverAt: string;
  acceptedAt: string;
  cancelledAt: string;
  status: TransferStatus;
};

export type ItemSummary = {
  id: Hex;
  reference: string;
  description: string;
  quantity: string;
  descriptionHash: Hex;
  plan: string[];
  createdAt: string;
  registered: boolean;
  custodian: Address;
  pendingCustodian: Address;
  transferCount: number;
};

export type ItemView = Omit<ItemSummary, "transferCount"> & {
  registeredBy: Address;
  registeredAt: string;
  quantityOnChain: string;
  transfers: SupplyTransfer[];
};

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, headers: { "content-type": "application/json" } });
  const body = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new RelayerError(res.status, body.error ?? `request failed with ${res.status}`);
  return body;
}

export const supplyApi = {
  list: () => request<{ items: ItemSummary[] }>("/api/relayer/supply/items").then((r) => r.items),
  get: (key: string) => request<ItemView>(`/api/relayer/supply/items/${encodeURIComponent(key)}`),
  create: (input: { reference: string; description: string; quantity: string; plan: string[] }) =>
    request<ItemSummary>("/api/relayer/supply/items", { method: "POST", body: JSON.stringify(input) }),
  location: (label: string) => request<{ hash: Hex; label: string }>("/api/relayer/supply/locations", { method: "POST", body: JSON.stringify({ label }) }),
  canReceive: (address: string) => request<{ canReceive: boolean }>(`/api/relayer/supply/can-receive/${address}`).then((r) => r.canReceive),
};

export type SupplyInconsistencies = {
  overall: "consistent" | "review" | "urgent";
  findings: Array<{ kind: string; transfers: number[]; explanation: string }>;
  summary: string;
};
export type ShortageForecast = {
  forecasts: Array<{ location: string; risk: "low" | "medium" | "high"; reasoning: string; itemsAffected: string[] }>;
  summary: string;
  dataGaps: string[];
};

export const supplyAiApi = {
  inconsistencies: (id: Hex) => request<Suggestion<SupplyInconsistencies>>("/api/ai/supply-inconsistencies", { method: "POST", body: JSON.stringify({ id }) }),
  shortages: () => request<Suggestion<ShortageForecast>>("/api/ai/supply-shortages", { method: "POST", body: JSON.stringify({}) }),
};
