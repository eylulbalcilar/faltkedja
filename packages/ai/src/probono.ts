// AI tasks for the Pro Bono Board: match an assignment with professionals in the pool,
// and normalise a free-text request into the assignment structure the ToR defines
// (context, expected outcome, skills required, effort, deadline). Suggestions only; the
// coordinator decides who is asked and what is published.
import { z } from "zod";
import { suggestion, type Suggestion } from "./suggestion";
import type { AiProvider } from "./types";

export type AssignmentInput = {
  id: string;
  title: string;
  context: string;
  expectedOutcome: string;
  skillsRequired: string[];
  estimatedHours: number | null;
  deadline: string;
  supportNetwork: string[];
};

/// A professional as the board knows them: an alias, never a name, plus skills and
/// availability. The source is one of the pools named in the product definition.
export type ProfessionalInput = {
  id: string;
  alias: string;
  skills: string[];
  availability: string;
  source: string;
  onboardingStatus: string;
};

const SYSTEM_BASE = [
  "You support the coordinator of the Swedish Red Cross pro bono professional model. Assignments have a context, an expected outcome, skills required, an effort estimate and a deadline; professionals are known by an alias, their skills, availability, source pool and onboarding status.",
  "Never invent skills, hours, dates or people that are not in the input. Refer to professionals only by their alias and id.",
  "Do not use em dashes or en dashes; use commas, colons or full stops.",
  "Answer in the JSON shape you are given.",
].join(" ");

function describeAssignment(a: AssignmentInput): string {
  return [
    `Assignment ${a.id}: ${a.title}`,
    `Context: ${a.context}`,
    `Expected outcome: ${a.expectedOutcome}`,
    `Skills required: ${a.skillsRequired.join(", ") || "none listed"}`,
    `Estimated hours: ${a.estimatedHours ?? "not set"}. Deadline: ${a.deadline || "not set"}. Support network: ${a.supportNetwork.join(", ") || "none"}.`,
  ].join("\n");
}

export const MatchSuggestionSchema = z.object({
  candidates: z
    .array(
      z.object({
        professionalId: z.string(),
        alias: z.string(),
        fit: z.enum(["strong", "possible", "weak"]),
        reason: z.string(),
        gaps: z.array(z.string()).max(5),
      }),
    )
    .max(10),
  summary: z.string(),
});
export type MatchSuggestion = z.infer<typeof MatchSuggestionSchema>;

export async function matchAssignment(
  provider: AiProvider,
  input: { assignment: AssignmentInput; pool: ProfessionalInput[] },
): Promise<Suggestion<MatchSuggestion>> {
  const pool = input.pool
    .map((p) => `${p.id} "${p.alias}": skills ${p.skills.join(", ") || "none"}; availability ${p.availability || "unknown"}; source ${p.source}; onboarding ${p.onboardingStatus}`)
    .join("\n");
  const content = await provider.generate({
    task: "probono-match",
    schema: MatchSuggestionSchema,
    system: `${SYSTEM_BASE} Rank the professionals by fit for the assignment: skills overlap first, then availability against the estimate and deadline, then onboarding status (someone not yet onboarded needs lead time). Note gaps honestly. An empty list is a valid answer.`,
    user: `${describeAssignment(input.assignment)}\n\nPool:\n${pool || "(empty)"}`,
    maxTokens: 1500,
  });
  return suggestion("probono-match", provider, content);
}

export const NormalisedAssignmentSchema = z.object({
  title: z.string(),
  context: z.string(),
  expectedOutcome: z.string(),
  skillsRequired: z.array(z.string()).max(12),
  estimatedHours: z.number().int().nonnegative().nullable(),
  deadline: z.string(),
  questionsForSubmitter: z.array(z.string()).max(6),
});
export type NormalisedAssignment = z.infer<typeof NormalisedAssignmentSchema>;

/// Turns a colleague's free-text request into the ToR assignment structure.
export async function normaliseAssignment(provider: AiProvider, rawText: string): Promise<Suggestion<NormalisedAssignment>> {
  const content = await provider.generate({
    task: "probono-normalise",
    schema: NormalisedAssignmentSchema,
    system: `${SYSTEM_BASE} Rewrite the request into the structure: title, context (the situation and why it matters), expected outcome (what done looks like), skills required, estimated hours (null if the text gives no basis), deadline (as written, or empty). Keep the submitter's facts; list in questionsForSubmitter what is missing.`,
    user: rawText,
    maxTokens: 1500,
  });
  return suggestion("probono-normalise", provider, content);
}
