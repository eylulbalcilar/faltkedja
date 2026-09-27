// AI task for the White Flag Register (for the problem of protection of sites and personnel): check a protection notification text
// against what the ToR says such a record must do. It must say what is protected (a
// site, team or convoy), from when and until when, and on what basis; it must be
// verifiable by a third party without trusting SRC; and it must hold up against the
// Movement's legal and neutrality requirements. The check is a suggestion; the
// programme officer decides what to register.
import { z } from "zod";
import { suggestion, type Suggestion } from "./suggestion";
import type { AiProvider } from "./types";

export type NotificationDraft = {
  entityType: "site" | "team" | "convoy";
  entityLabel: string;
  document: string;
  validFrom: string;
  validUntil: string;
  externalRef: string;
};

const SYSTEM = [
  "You support programme staff of the Swedish Red Cross preparing protection notifications for humanitarian sites, teams and convoys.",
  "A notification is registered on a shared ledger so that any party can verify, without trusting a single intermediary, that the entity was under registered protection at a given time.",
  "Check the text against these requirements: (1) it names clearly what is protected and of which kind (site, team or convoy) and the name matches the entity label; (2) it states the protection period consistently with the given validity; (3) it states the basis of protection in general terms (the emblem, humanitarian activity) without legal claims beyond that; (4) neutrality: no statement that takes sides, no military or operational information about any party, no accusations; (5) no personal data: no names of individuals, no personal phone numbers, no information that would endanger people if public; (6) it is short and factual so a third party can read it in seconds.",
  "Do not invent facts, locations or dates that are not in the input. Do not add claims about international law beyond what the text already says.",
  "Do not use em dashes or en dashes; use commas, colons or full stops.",
  "Answer in the JSON shape you are given.",
].join(" ");

export const WhiteFlagCheckSchema = z.object({
  overall: z.enum(["ready", "revise", "do_not_register"]),
  issues: z
    .array(
      z.object({
        requirement: z.enum(["identification", "period", "basis", "neutrality", "personal_data", "clarity"]),
        severity: z.enum(["minor", "major"]),
        explanation: z.string(),
      }),
    )
    .max(10),
  suggestedText: z.string(),
  summary: z.string(),
});
export type WhiteFlagCheck = z.infer<typeof WhiteFlagCheckSchema>;

export async function checkWhiteFlagText(provider: AiProvider, draft: NotificationDraft): Promise<Suggestion<WhiteFlagCheck>> {
  const content = await provider.generate({
    task: "whiteflag-check",
    schema: WhiteFlagCheckSchema,
    system: SYSTEM,
    user: [
      `Entity type: ${draft.entityType}`,
      `Entity label: ${draft.entityLabel}`,
      `Valid from (unix seconds): ${draft.validFrom}`,
      `Valid until (unix seconds, 0 means open-ended): ${draft.validUntil}`,
      `External protocol reference: ${draft.externalRef || "none"}`,
      "",
      "Notification text:",
      draft.document,
    ].join("\n"),
    maxTokens: 3000,
  });
  return suggestion("whiteflag-check", provider, content);
}
