// AI tasks for the Problem Portfolio: a preliminary score against the seven ToR criteria
// and a lookup of similar entries. Both are suggestions; the Product Owner sets the
// scores and decides what is a duplicate.
import { z } from "zod";
import { suggestion, type Suggestion } from "./suggestion";
import type { AiProvider } from "./types";

export const CRITERIA = [
  "problemFit",
  "technicalFeasibility",
  "conventionalComparison",
  "environmentalFootprint",
  "dataProtection",
  "humanitarianPrinciples",
  "operationalReadiness",
] as const;
export type Criterion = (typeof CRITERIA)[number];

export const CRITERION_LABELS: Record<Criterion, string> = {
  problemFit: "Problem fit",
  technicalFeasibility: "Technical feasibility",
  conventionalComparison: "Comparison with conventional alternatives",
  environmentalFootprint: "Environmental footprint",
  dataProtection: "Data protection",
  humanitarianPrinciples: "Alignment with humanitarian principles",
  operationalReadiness: "Operational readiness of the organisation to adopt it",
};

export type PortfolioEntryInput = {
  id: string;
  title: string;
  torRef: string;
  description: string;
  owner: string;
  hypothesis: string;
  mvpScope: string;
  priority: number;
  status: string;
  supportNetwork: string[];
};

const SYSTEM_BASE = [
  "You support the Blockchain Product Owner of the Swedish Red Cross who keeps a portfolio of operational problems and assesses each against seven criteria from the Terms of Reference:",
  CRITERIA.map((c) => `${c}: ${CRITERION_LABELS[c]}`).join("; "),
  ". Scores run from 1 (weak) to 5 (strong). Base every score only on the entry text and the evidence given; where evidence is missing, score conservatively and say what evidence would change it.",
  "Do not invent problems, benefits or claims that are not in the input.",
  "Do not use em dashes or en dashes; use commas, colons or full stops.",
  "Answer in the JSON shape you are given.",
].join(" ");

function describe(e: PortfolioEntryInput): string {
  return [
    `Entry ${e.id} (${e.torRef ? `Terms of Reference problem: ${e.torRef}` : "new problem"}): ${e.title}`,
    `Description: ${e.description}`,
    `Owner: ${e.owner || "not named"}`,
    `Hypothesis: ${e.hypothesis || "none"}`,
    `MVP scope: ${e.mvpScope || "none"}`,
    `Priority: ${e.priority}. Status: ${e.status}. Support network: ${e.supportNetwork.join(", ") || "none"}.`,
  ].join("\n");
}

export const ScoreSuggestionSchema = z.object({
  scores: z.object(Object.fromEntries(CRITERIA.map((c) => [c, z.number().int().min(1).max(5)])) as Record<Criterion, z.ZodNumber>),
  reasoning: z.object(Object.fromEntries(CRITERIA.map((c) => [c, z.string()])) as Record<Criterion, z.ZodString>),
  evidenceNeeded: z.array(z.string()).max(8),
  summary: z.string(),
});
export type ScoreSuggestion = z.infer<typeof ScoreSuggestionSchema>;

/// Preliminary scores for one entry, given the entry and any evidence text (for example
/// the relevant part of the progress file or the MVP report).
export async function scorePortfolioEntry(
  provider: AiProvider,
  input: { entry: PortfolioEntryInput; evidence: string },
): Promise<Suggestion<ScoreSuggestion>> {
  const content = await provider.generate({
    task: "portfolio-score",
    schema: ScoreSuggestionSchema,
    system: `${SYSTEM_BASE} Give one score and one sentence of reasoning per criterion, then list the evidence that is still needed.`,
    user: `${describe(input.entry)}\n\nEvidence:\n${input.evidence || "(none provided)"}`,
    maxTokens: 2000,
  });
  return suggestion("portfolio-score", provider, content);
}

export const SimilarEntriesSchema = z.object({
  matches: z
    .array(
      z.object({
        id: z.string(),
        similarity: z.enum(["duplicate", "overlapping", "related"]),
        reason: z.string(),
      }),
    )
    .max(10),
  summary: z.string(),
});
export type SimilarEntries = z.infer<typeof SimilarEntriesSchema>;

/// Finds existing entries a new or edited entry duplicates, overlaps or relates to. The
/// ToR asks for overlapping Enclave use cases to be merged rather than run in parallel.
export async function findSimilarEntries(
  provider: AiProvider,
  input: { entry: PortfolioEntryInput; existing: PortfolioEntryInput[] },
): Promise<Suggestion<SimilarEntries>> {
  const others = input.existing.filter((e) => e.id !== input.entry.id);
  const content = await provider.generate({
    task: "portfolio-similar",
    schema: SimilarEntriesSchema,
    system: `${SYSTEM_BASE} Compare the candidate entry with the existing entries. "duplicate" means the same problem, "overlapping" means it should probably be merged into an existing one, "related" means worth cross-referencing. Only list real matches; an empty list is a valid answer.`,
    user: `Candidate:\n${describe(input.entry)}\n\nExisting entries:\n${others.map(describe).join("\n\n") || "(none)"}`,
    maxTokens: 1500,
  });
  return suggestion("portfolio-similar", provider, content);
}
