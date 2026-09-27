// AI tasks for Verified Messages (for the problem of verified crisis communication): flag content that imitates Red Cross
// communication, draft a message from a brief, and suggest translations. The on-chain
// proof is the only thing that decides whether a message is authentic; the flag is a
// heuristic to help a reader before or instead of a proof lookup.
import { z } from "zod";
import { suggestion, type Suggestion } from "./suggestion";
import type { AiProvider } from "./types";

const SYSTEM_BASE = [
  "You support crisis communicators of the Swedish Red Cross.",
  "Official messages are short, factual and actionable: what to do, where, when.",
  "Never invent facts, places, times or contact details that are not in the input.",
  "Never include personal data about individuals.",
  "Do not use em dashes or en dashes; use commas, colons or full stops.",
  "Answer in the JSON shape you are given.",
].join(" ");

/// Result of the fake message check. `verdict` is a heuristic, not proof.
export const FakeFlagSchema = z.object({
  verdict: z.enum(["consistent", "suspicious", "unclear"]),
  reasons: z.array(z.string()).max(6),
  advice: z.string(),
});
export type FakeFlag = z.infer<typeof FakeFlagSchema>;

/// Flags text that imitates Red Cross crisis communication but may carry no valid proof:
/// requests for money or personal data, links to unknown sites, pressure, wrong tone.
export async function flagFakeMessage(provider: AiProvider, text: string): Promise<Suggestion<FakeFlag>> {
  const content = await provider.generate({
    task: "flag-fake-message",
    schema: FakeFlagSchema,
    system: `${SYSTEM_BASE} You assess whether a text that claims to come from the Red Cross shows signs of impersonation or scam. Signs include: asking for money, bank details, codes or personal data; links or phone numbers not known to be Red Cross; pressure and threats; promises of aid in exchange for something; tone and content unlike official crisis instructions. "consistent" means nothing in the text contradicts official communication; it does not prove authenticity. Only the on-chain proof does. Say that in the advice.`,
    user: `Text to assess:\n\n${text}`,
    maxTokens: 1200,
  });
  return suggestion("flag-fake-message", provider, content);
}

export const DraftSchema = z.object({
  text: z.string(),
  notes: z.array(z.string()).max(6),
});
export type Draft = z.infer<typeof DraftSchema>;

/// Drafts an official message from a brief. The communicator edits and decides.
export async function draftMessage(
  provider: AiProvider,
  input: { brief: string; language: string; channel?: string },
): Promise<Suggestion<Draft>> {
  const content = await provider.generate({
    task: "draft-message",
    schema: DraftSchema,
    system: `${SYSTEM_BASE} You draft one official crisis message from a brief. Keep it under 600 characters unless the brief needs more. Use only facts from the brief. Write in the requested language. In notes, list anything the brief left unclear or that the communicator must confirm before publishing.`,
    user: `Language: ${input.language}\nChannel: ${input.channel ?? "any"}\n\nBrief:\n${input.brief}`,
    maxTokens: 1200,
  });
  return suggestion("draft-message", provider, content);
}

export const TranslationsSchema = z.object({
  translations: z.array(z.object({ language: z.string(), text: z.string() })),
  notes: z.array(z.string()).max(6),
});
export type Translations = z.infer<typeof TranslationsSchema>;

/// Suggests translations of a message. Each translation is published as its own message
/// with its own proof, after a person checks it.
export async function translateMessage(
  provider: AiProvider,
  input: { text: string; languages: string[] },
): Promise<Suggestion<Translations>> {
  const content = await provider.generate({
    task: "translate-message",
    schema: TranslationsSchema,
    system: `${SYSTEM_BASE} You translate one official crisis message into the requested languages. Keep meaning, names of places and times exactly. Keep it as short as the original. In notes, flag any term that has no safe equivalent and needs a human translator.`,
    user: `Languages: ${input.languages.join(", ")}\n\nMessage:\n${input.text}`,
    maxTokens: 2000,
  });
  return suggestion("translate-message", provider, content);
}
