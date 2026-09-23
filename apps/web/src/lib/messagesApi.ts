// Browser client for the message index and the message verifier, through the relayer
// proxy. Also the client for this app's own AI routes.
import type { Address, Hex } from "viem";
import { RelayerError } from "./relayer";

export type MessageStatus = "not_found" | "authentic" | "revoked";

export type VerifiedMessage = {
  hash: Hex;
  status: MessageStatus;
  role: string | null;
  signer: Address | null;
  publishedAt: string;
  revokedAt: string;
};

export type IndexedMessage = VerifiedMessage & {
  shortCode: string;
  text: string;
  language: string;
  recordedAt: string;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, headers: { "content-type": "application/json" } });
  const body = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new RelayerError(res.status, body.error ?? `request failed with ${res.status}`);
  return body;
}

export const messagesApi = {
  verify: (hash: Hex) => request<VerifiedMessage>(`/api/relayer/verify/message/${hash}`),
  list: () => request<{ messages: IndexedMessage[] }>("/api/relayer/messages").then((r) => r.messages),
  lookup: (key: string) => request<IndexedMessage>(`/api/relayer/messages/${encodeURIComponent(key)}`),
  record: (text: string, language: string) =>
    request<IndexedMessage>("/api/relayer/messages", { method: "POST", body: JSON.stringify({ text, language }) }),
};

/// Shape of every AI answer: the label, the provider and the task-specific content.
export type Suggestion<T> = {
  kind: "suggestion";
  label: string;
  task: string;
  provider: string;
  model: string;
  generatedAt: string;
  content: T;
};

export type FakeFlag = { verdict: "consistent" | "suspicious" | "unclear"; reasons: string[]; advice: string };
export type Draft = { text: string; notes: string[] };
export type Translations = { translations: Array<{ language: string; text: string }>; notes: string[] };

export const aiApi = {
  flag: (text: string) => request<Suggestion<FakeFlag>>("/api/ai/flag", { method: "POST", body: JSON.stringify({ text }) }),
  draft: (brief: string, language: string) =>
    request<Suggestion<Draft>>("/api/ai/draft", { method: "POST", body: JSON.stringify({ brief, language }) }),
  translate: (text: string, languages: string[]) =>
    request<Suggestion<Translations>>("/api/ai/translate", { method: "POST", body: JSON.stringify({ text, languages }) }),
};
