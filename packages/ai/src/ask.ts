// AI task for the admin dashboard: answer a question from passages of this stream's own
// documents (the ToR, the progress file, the portfolio entries). The passages are chosen
// by the caller; the model only reads what it is given and must cite the passages it
// used, so every answer can be checked against its sources. A suggestion, never a fact.
import { z } from "zod";
import { suggestion, type Suggestion } from "./suggestion";
import type { AiProvider } from "./types";

export type SourcePassage = {
  /// Stable id the answer cites, for example "tor:12" or "portfolio:P-2.1".
  id: string;
  /// Where the passage comes from, shown to the reader.
  source: string;
  /// A short heading for the passage, usually the nearest markdown heading.
  heading: string;
  text: string;
};

export const DocAnswerSchema = z.object({
  answer: z.string(),
  /// Ids of the passages the answer rests on, in the order they were used.
  citations: z.array(z.string()).max(8),
  /// "answered" when the passages cover the question, "partial" when they cover part of
  /// it, "not_in_sources" when they do not.
  coverage: z.enum(["answered", "partial", "not_in_sources"]),
});
export type DocAnswer = z.infer<typeof DocAnswerSchema>;

const SYSTEM = [
  "You answer questions for the Blockchain Product Owner of the Swedish Red Cross using only the passages given.",
  "The passages come from the Terms of Reference of the stream, its progress file and its problem portfolio. Nothing else exists for this task.",
  "If the passages do not contain the answer, say so and set coverage to not_in_sources. Never fill gaps from general knowledge.",
  "Cite the passage ids you used. Keep the answer under 150 words, plain English, no em dashes or en dashes.",
  "Answer in the JSON shape you are given.",
].join(" ");

export async function answerFromDocuments(provider: AiProvider, input: { question: string; passages: SourcePassage[] }): Promise<Suggestion<DocAnswer>> {
  const passages = input.passages.map((p) => `[${p.id}] (${p.source}, ${p.heading})\n${p.text}`).join("\n\n");
  const content = await provider.generate({
    task: "ask-docs",
    schema: DocAnswerSchema,
    system: SYSTEM,
    user: `Question: ${input.question}\n\nPassages:\n${passages || "(none)"}`,
    maxTokens: 1200,
  });
  const known = new Set(input.passages.map((p) => p.id));
  return suggestion("ask-docs", provider, { ...content, citations: content.citations.filter((c) => known.has(c)) });
}
