// Browser-side client for the admin dashboard: the environmental counter, the relayer
// status and the role holders come from the relayer through the proxy; the question box
// goes to the AI route. All reads; the dashboard writes nothing.
import type { Address } from "viem";
import type { Suggestion } from "./messagesApi";
import type { RoleName } from "./roles";

export type FootprintTotals = { count: number; totalGasUsed: string; totalFeeWei: string; totalL1GasUsed: string; totalL1FeeWei: string };

export type FootprintEntry = {
  txHash: `0x${string}`;
  module: string;
  blockNumber: string | null;
  gasUsed: string;
  effectiveGasPrice: string;
  feeWei: string;
  l1GasUsed: string | null;
  l1FeeWei: string | null;
  recordedAt: string;
};

export type FootprintEstimate = {
  count: number;
  wattHours: number;
  gramsCo2: number;
  wattHoursPerTx: number;
  equivalentEmails: number;
  equivalentCardPayments: number;
  entriesWithL1Data: number;
};

export type FootprintAssumptions = {
  l1WhPerGas: number;
  defaultL1GasPerTx: number;
  l2WhPerTx: number;
  gramsCo2PerWh: number;
  emailWh: number;
  cardPaymentWh: number;
};

export type FootprintView = {
  totals: FootprintTotals;
  byModule: Record<string, FootprintTotals>;
  estimate: FootprintEstimate;
  assumptions: FootprintAssumptions;
  scannedToBlock: string | null;
  entries: FootprintEntry[];
};

export type StatusView = {
  ok: boolean;
  chainId: number;
  blockNumber: string;
  relayer: { address: Address; balanceWei: string };
  contracts: Record<string, string | number>;
  identity: string;
  checkedAt: string;
};

export type RoleHoldersView = { scannedToBlock: string; holders: Record<RoleName, Address[]> };

export type DocAnswer = { answer: string; citations: string[]; coverage: "answered" | "partial" | "not_in_sources" };
export type DocPassage = { id: string; source: string; heading: string; text: string; score: number };
export type DocAnswerResponse = Suggestion<DocAnswer> & { passages: DocPassage[] };

async function get<T>(path: string): Promise<T> {
  const res = await fetch(path, { cache: "no-store" });
  const body = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? `request failed with ${res.status}`);
  return body;
}

export const adminApi = {
  footprint: () => get<FootprintView>("/api/relayer/footprint"),
  status: () => get<StatusView>("/api/relayer/status"),
  roleHolders: () => get<RoleHoldersView>("/api/relayer/status/roles"),
  askDocs: async (question: string): Promise<DocAnswerResponse> => {
    const res = await fetch("/api/ai/ask-docs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question }) });
    const body = (await res.json()) as DocAnswerResponse & { error?: string };
    if (!res.ok) throw new Error(body.error ?? "request failed");
    return body;
  },
};

/// Wei to ETH with six decimals, enough for testnet fees.
export function formatEth(wei: string): string {
  const value = BigInt(wei);
  const whole = value / 10n ** 18n;
  const frac = ((value % 10n ** 18n) / 10n ** 12n).toString().padStart(6, "0");
  return `${whole}.${frac}`;
}

export function formatNumber(n: number | string): string {
  return new Intl.NumberFormat("en-GB").format(typeof n === "string" ? Number(n) : n);
}
