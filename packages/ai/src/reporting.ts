// AI tasks for Reporting: a weekly written update and a monthly management summary,
// drafted from the progress file and the dashboard data. The Product Owner edits and
// sends; the model only drafts.
import { z } from "zod";
import { suggestion, type Suggestion } from "./suggestion";
import type { AiProvider } from "./types";

export type DashboardData = {
  asOf: string;
  footprint: { count: number; totalGasUsed: string; totalFeeWei: string } | null;
  portfolio: Array<{ id: string; title: string; status: string; goNoGo: string; scored: boolean }>;
  proBono: { assignments: number; inProgress: number; done: number; hoursDelivered: number; professionals: number };
};

const SYSTEM_BASE = [
  "You draft written reports for the Blockchain Product Owner of the Swedish Red Cross, addressed to the Innovation lead and, for the monthly summary, to management.",
  "Use only facts from the progress file and the data given. Do not invent results, dates, numbers or names. Where the data is silent, say so.",
  "Plain, factual English. Short sentences. Markdown with headings, no tables wider than three columns.",
  "Do not use em dashes or en dashes; use commas, colons or full stops.",
  "Answer in the JSON shape you are given.",
].join(" ");

function describeData(d: DashboardData): string {
  const fp = d.footprint ? `${d.footprint.count} relayed transactions, ${d.footprint.totalGasUsed} gas, ${d.footprint.totalFeeWei} wei in fees` : "no footprint data (relayer not reachable)";
  const portfolio = d.portfolio.map((p) => `${p.id} ${p.title}: ${p.status}, ${p.goNoGo}${p.scored ? ", scored" : ", not scored"}`).join("\n");
  return `As of ${d.asOf}.\nFootprint: ${fp}.\nPortfolio:\n${portfolio || "(empty)"}\nPro bono: ${d.proBono.assignments} assignments, ${d.proBono.inProgress} in progress, ${d.proBono.done} done, ${d.proBono.hoursDelivered} hours delivered, ${d.proBono.professionals} professionals in the pool.`;
}

export const ReportDraftSchema = z.object({
  title: z.string(),
  markdown: z.string(),
  openQuestions: z.array(z.string()).max(10),
  decisionsNeeded: z.array(z.string()).max(6),
});
export type ReportDraft = z.infer<typeof ReportDraftSchema>;

export async function draftWeeklyUpdate(
  provider: AiProvider,
  input: { progress: string; data: DashboardData; periodLabel: string },
): Promise<Suggestion<ReportDraft>> {
  const content = await provider.generate({
    task: "report-weekly",
    schema: ReportDraftSchema,
    system: `${SYSTEM_BASE} Write the weekly update for the period given: sections Done, Next, Open questions, Decisions needed from the Innovation lead. Under one page.`,
    user: `Period: ${input.periodLabel}\n\nDashboard data:\n${describeData(input.data)}\n\nProgress file:\n${input.progress}`,
    maxTokens: 3000,
  });
  return suggestion("report-weekly", provider, content);
}

export async function draftMonthlySummary(
  provider: AiProvider,
  input: { progress: string; mvpReport: string; data: DashboardData; periodLabel: string },
): Promise<Suggestion<ReportDraft>> {
  const content = await provider.generate({
    task: "report-monthly",
    schema: ReportDraftSchema,
    system: `${SYSTEM_BASE} Write the monthly management summary for the period given: what was built and tested, what the evidence says against the seven criteria so far, environmental footprint figures, data protection and humanitarian principles decisions of note, risks, and what management is asked to decide. Two pages at most.`,
    user: `Period: ${input.periodLabel}\n\nDashboard data:\n${describeData(input.data)}\n\nProgress file:\n${input.progress}\n\nMVP report:\n${input.mvpReport}`,
    maxTokens: 5000,
  });
  return suggestion("report-monthly", provider, content);
}
