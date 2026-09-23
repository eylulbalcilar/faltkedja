// Browser client for Cash Trail: the relayer's cash endpoints through the proxy, and
// this app's AI routes for anomalies, donor report and questions.
import type { Address, Hex } from "viem";
import { RelayerError } from "./relayer";
import type { Suggestion } from "./messagesApi";

export type StepTypeName = "allocation" | "financial_service_provider" | "partner" | "recipient";

export type CashStep = {
  index: number;
  stepType: StepTypeName;
  actor: Address;
  payloadHash: Hex;
  amount: string;
  recordedAt: string;
  detail: Record<string, string> | null;
};

export type DistributionSummary = {
  id: Hex;
  reference: string;
  currency: string;
  notes: string;
  allocationHash: Hex;
  createdAt: string;
  opened: boolean;
  openedAt: string;
  stepCount: number;
};

export type DistributionView = Omit<DistributionSummary, "stepCount"> & {
  openedBy: Address;
  steps: CashStep[];
};

export type PreparedStep = { payloadHash: Hex; stepType: StepTypeName; detail: Record<string, string>; recipientStored?: string };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, headers: { "content-type": "application/json" } });
  const body = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new RelayerError(res.status, body.error ?? `request failed with ${res.status}`);
  return body;
}

export const cashApi = {
  list: () => request<{ distributions: DistributionSummary[] }>("/api/relayer/cash/distributions").then((r) => r.distributions),
  get: (key: string) => request<DistributionView>(`/api/relayer/cash/distributions/${encodeURIComponent(key)}`),
  create: (input: { reference: string; currency: string; notes: string }) =>
    request<DistributionSummary>("/api/relayer/cash/distributions", { method: "POST", body: JSON.stringify(input) }),
  prepare: (id: Hex, input: { stepType: Exclude<StepTypeName, "allocation">; detail: Record<string, string>; recipient?: Record<string, string> }) =>
    request<PreparedStep>(`/api/relayer/cash/distributions/${id}/steps/prepare`, { method: "POST", body: JSON.stringify(input) }),
};

export type Anomalies = {
  overall: "no_concerns" | "review" | "urgent";
  findings: Array<{ kind: string; steps: number[]; explanation: string }>;
  summary: string;
};
export type DonorReport = { title: string; report: string; figures: Array<{ label: string; value: string }>; caveats: string[] };
export type QueryAnswer = { answer: string; referencedDistributions: string[]; confidence: "high" | "medium" | "low" };

export const cashAiApi = {
  anomalies: (id: Hex) => request<Suggestion<Anomalies>>("/api/ai/cash-anomalies", { method: "POST", body: JSON.stringify({ id }) }),
  report: (id: Hex) => request<Suggestion<DonorReport>>("/api/ai/cash-report", { method: "POST", body: JSON.stringify({ id }) }),
  query: (question: string) => request<Suggestion<QueryAnswer>>("/api/ai/cash-query", { method: "POST", body: JSON.stringify({ question }) }),
};

/// Step type labels and the on-chain enum value the contract expects.
export const STEP_LABELS: Record<StepTypeName, string> = {
  allocation: "Allocation",
  financial_service_provider: "Financial service provider",
  partner: "Partner society",
  recipient: "Recipient",
};

export const STEP_ENUM: Record<StepTypeName, number> = {
  allocation: 0,
  financial_service_provider: 1,
  partner: 2,
  recipient: 3,
};

/// Minor units to a readable amount with two decimals.
export function formatAmount(minor: string, currency: string): string {
  const n = BigInt(minor);
  const whole = n / 100n;
  const cents = (n % 100n).toString().padStart(2, "0");
  return `${whole.toString()}.${cents} ${currency}`;
}
