// Browser client for the White Flag Register: the relayer's endpoints through the proxy
// and this app's AI route for the notification text check.
import type { Address, Hex } from "viem";
import { RelayerError } from "./relayer";
import type { Suggestion } from "./messagesApi";

export type EntityTypeName = "site" | "team" | "convoy";
export type NotificationStatus = "not_found" | "not_yet_valid" | "active" | "expired" | "withdrawn";

export type DocumentSignature = {
  provider: string;
  legalId: string;
  keyId: string;
  algorithm: { localName: string; namespace: string };
  signatureBase64: string;
  publicKey: { algorithm: string; base64: string } | null;
};

export type SignatureCheck = { state: "none" | "not_verifiable" | "verified" | "invalid"; provider?: string; legalId?: string; reason?: string };

export type NotificationRecord = {
  id: Hex;
  reference: string;
  entityType: EntityTypeName;
  entityLabel: string;
  entityId: Hex;
  document: string;
  protectionHash: Hex;
  externalRef: string;
  externalRefHash: Hex;
  validFrom: string;
  validUntil: string;
  signature: DocumentSignature | null;
  createdAt: string;
};

export type PreparedNotification = NotificationRecord & { entityTypeEnum: number; signatureCheck: SignatureCheck };

export type NotificationSummary = NotificationRecord & { status: NotificationStatus; registered: boolean };

export type NotificationView = NotificationRecord & {
  status: NotificationStatus;
  at: string;
  registered: boolean;
  registeredBy: Address;
  registeredAt: string;
  withdrawnAt: string;
  withdrawnBy: Address;
  signatureCheck: SignatureCheck;
};

export const ENTITY_LABELS: Record<EntityTypeName, string> = { site: "Site", team: "Team", convoy: "Convoy" };
export const ENTITY_ENUM: Record<EntityTypeName, number> = { site: 0, team: 1, convoy: 2 };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, headers: { "content-type": "application/json" } });
  const body = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new RelayerError(res.status, body.error ?? `request failed with ${res.status}`);
  return body;
}

export const whiteflagApi = {
  list: () => request<{ notifications: NotificationSummary[] }>("/api/relayer/whiteflag/notifications").then((r) => r.notifications),
  get: (key: string, at?: string) =>
    request<NotificationView>(`/api/relayer/whiteflag/notifications/${encodeURIComponent(key)}${at ? `?at=${at}` : ""}`),
  create: (input: { reference: string; entityType: EntityTypeName; entityLabel: string; document: string; externalRef: string; validFrom: string; validUntil: string }) =>
    request<PreparedNotification>("/api/relayer/whiteflag/notifications", { method: "POST", body: JSON.stringify(input) }),
};

export type WhiteFlagCheck = {
  overall: "ready" | "revise" | "do_not_register";
  issues: Array<{ requirement: string; severity: "minor" | "major"; explanation: string }>;
  suggestedText: string;
  summary: string;
};

export const whiteflagAiApi = {
  check: (draft: { entityType: EntityTypeName; entityLabel: string; document: string; validFrom: string; validUntil: string; externalRef: string }) =>
    request<Suggestion<WhiteFlagCheck>>("/api/ai/whiteflag-check", { method: "POST", body: JSON.stringify(draft) }),
};

/// A datetime-local input value to unix seconds; empty gives 0 (open-ended).
export function toUnixSeconds(local: string): string {
  if (!local) return "0";
  const ms = new Date(local).getTime();
  return Number.isFinite(ms) ? String(Math.floor(ms / 1000)) : "0";
}
