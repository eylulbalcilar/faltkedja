// AI tasks for Cash Trail (for the problem of cash and voucher assistance): anomaly detection on the flow (duplicates, unusual
// routing, delays), a donor-ready report, and natural language questions over the
// distributions. The model only ever sees what the ledger and the public index show:
// step types, actors as addresses, amounts, times and public step detail. Never a
// recipient record.
import { z } from "zod";
import { suggestion, type Suggestion } from "./suggestion";
import type { AiProvider } from "./types";

/// The shape the web app hands over: one distribution as the relayer returns it, with
/// bigints already turned into strings.
export type CashStep = {
  index: number;
  stepType: string;
  actor: string;
  amount: string;
  recordedAt: string;
  detail: Record<string, string> | null;
};

export type CashDistribution = {
  id: string;
  reference: string;
  currency: string;
  notes: string;
  opened: boolean;
  openedAt: string;
  steps: CashStep[];
};

const SYSTEM_BASE = [
  "You support programme and finance staff of the Swedish Red Cross with cash and voucher assistance.",
  "You see a ledger of distribution steps: allocation, financial service provider, partner, recipient.",
  "Amounts are in minor units of the stated currency. Times are unix seconds. Actors are wallet addresses of authorised roles.",
  "Recipient identity is never in the data and you never guess it.",
  "Do not invent steps, amounts or dates that are not in the data.",
  "Do not use em dashes or en dashes; use commas, colons or full stops.",
  "Answer in the JSON shape you are given.",
].join(" ");

/// Renders a distribution as compact text for the prompt: times as UTC dates, amounts in
/// major units, steps numbered from 1 exactly as the screens show them, so the model's
/// answers read like the ledger view a reviewer sees.
function describe(d: CashDistribution): string {
  const header = `Distribution ${d.reference} (${d.currency}), opened=${d.opened} at ${formatTime(d.openedAt)}. Notes: ${d.notes || "none"}.`;
  const steps = d.steps.map(
    (s) => `step ${s.index + 1} ${s.stepType} amount=${formatAmount(s.amount)} ${d.currency} at=${formatTime(s.recordedAt)} actor=${s.actor} detail=${JSON.stringify(s.detail ?? {})}`,
  );
  return [header, ...steps].join("\n");
}

/// Unix seconds as a UTC date and time; "0" or empty means not recorded.
export function formatTime(unixSeconds: string): string {
  const n = Number(unixSeconds);
  if (!n) return "not recorded";
  return new Date(n * 1000).toISOString().slice(0, 16).replace("T", " ") + " UTC";
}

/// Minor units (a string of digits) as major units with two decimals.
export function formatAmount(minor: string): string {
  const digits = minor.replace(/\D/g, "") || "0";
  const padded = digits.padStart(3, "0");
  return `${padded.slice(0, -2)}.${padded.slice(-2)}`;
}

export const AnomaliesSchema = z.object({
  overall: z.enum(["no_concerns", "review", "urgent"]),
  findings: z
    .array(
      z.object({
        kind: z.enum(["duplicate", "unusual_routing", "delay", "amount_mismatch", "other"]),
        steps: z.array(z.number().int().nonnegative()),
        explanation: z.string(),
      }),
    )
    .max(10),
  summary: z.string(),
});
export type Anomalies = z.infer<typeof AnomaliesSchema>;

/// Flags duplicates, unusual routing and delays in one distribution's steps.
export async function flagCashAnomalies(provider: AiProvider, distribution: CashDistribution): Promise<Suggestion<Anomalies>> {
  const content = await provider.generate({
    task: "cash-anomalies",
    schema: AnomaliesSchema,
    system: `${SYSTEM_BASE} Look for: duplicate steps (same type, amount and detail close in time); unusual routing (steps out of the expected order allocation, financial service provider, partner, recipient, or a type repeated where one is expected); delays (long gaps between consecutive steps, relative to the other gaps); amounts that do not add up (recipient or partner amounts exceeding what was allocated or transferred). Reference steps by their index. If nothing stands out say so; do not manufacture concerns.`,
    user: describe(distribution),
    maxTokens: 1500,
  });
  return suggestion("cash-anomalies", provider, content);
}

export const DonorReportSchema = z.object({
  title: z.string(),
  report: z.string(),
  figures: z.array(z.object({ label: z.string(), value: z.string() })).max(10),
  caveats: z.array(z.string()).max(6),
});
export type DonorReport = z.infer<typeof DonorReportSchema>;

/// Drafts a donor-ready summary of one distribution from the ledger data.
export async function draftDonorReport(provider: AiProvider, distribution: CashDistribution): Promise<Suggestion<DonorReport>> {
  const content = await provider.generate({
    task: "cash-donor-report",
    schema: DonorReportSchema,
    system: `${SYSTEM_BASE} Write a short donor-facing report in plain English: what was allocated, how it moved, what reached recipients, when, and that every step is time-stamped on a public ledger and verifiable. Convert minor units to major units with two decimals and the currency code. Put key numbers in figures. In caveats, note what the ledger does not show (for example recipient identity by design, or steps not yet recorded).`,
    user: describe(distribution),
    maxTokens: 2000,
  });
  return suggestion("cash-donor-report", provider, content);
}

export const QueryAnswerSchema = z.object({
  answer: z.string(),
  referencedDistributions: z.array(z.string()).max(20),
  confidence: z.enum(["high", "medium", "low"]),
});
export type QueryAnswer = z.infer<typeof QueryAnswerSchema>;

/// Answers a natural language question over several distributions.
export async function answerCashQuery(
  provider: AiProvider,
  input: { question: string; distributions: CashDistribution[] },
): Promise<Suggestion<QueryAnswer>> {
  const content = await provider.generate({
    task: "cash-query",
    schema: QueryAnswerSchema,
    system: `${SYSTEM_BASE} Answer the question only from the data. If the data cannot answer it, say so and set confidence to low. List the references of the distributions you used.`,
    user: `Question: ${input.question}\n\nData:\n${input.distributions.map(describe).join("\n\n") || "(no distributions)"}`,
    maxTokens: 1500,
  });
  return suggestion("cash-query", provider, content);
}
