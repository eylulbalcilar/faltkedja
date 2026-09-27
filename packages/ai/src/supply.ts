// AI tasks for Supply Trail (for the problem of supply distribution): flag inconsistencies between the planned route and
// the actual custody chain, and forecast shortages across items. The model sees items,
// quantities, locations and custody transfers with actor addresses. Nothing about people.
import { z } from "zod";
import { formatTime } from "./cash";
import { suggestion, type Suggestion } from "./suggestion";
import type { AiProvider } from "./types";

export type SupplyTransfer = {
  index: number;
  from: string;
  to: string;
  location: string | null;
  handedOverAt: string;
  acceptedAt: string;
  cancelledAt: string;
  status: "pending" | "accepted" | "cancelled";
};

export type SupplyItem = {
  id: string;
  reference: string;
  description: string;
  quantity: string;
  plan: string[];
  registered: boolean;
  registeredAt: string;
  custodian: string;
  pendingCustodian: string;
  transfers: SupplyTransfer[];
};

const SYSTEM_BASE = [
  "You support logistics and programme staff of the Swedish Red Cross with supply distribution.",
  "You see supply items (kits, boxes, supplies) with a planned route of locations and the actual custody transfers on a shared ledger.",
  "A transfer is handed over by the current custodian and accepted by the receiver; until accepted it is pending. Times are unix seconds. Actors are wallet addresses of authorised roles.",
  "Do not invent items, locations, quantities or dates that are not in the data.",
  "Do not use em dashes or en dashes; use commas, colons or full stops.",
  "Answer in the JSON shape you are given.",
].join(" ");

function describe(item: SupplyItem): string {
  const header = `Item ${item.reference}: ${item.description}, quantity ${item.quantity}, registered=${item.registered} at ${formatTime(item.registeredAt)}, custodian ${item.custodian}, pending ${item.pendingCustodian}. Planned route: ${item.plan.join(" > ") || "none"}.`;
  // Transfers are numbered from 1, as on the screens, so findings point at the right row.
  const transfers = item.transfers.map(
    (t) => `transfer ${t.index + 1} ${t.status} from ${t.from} to ${t.to} at location "${t.location ?? "unknown"}" handedOver=${formatTime(t.handedOverAt)} accepted=${formatTime(t.acceptedAt)} cancelled=${formatTime(t.cancelledAt)}`,
  );
  return [header, ...transfers].join("\n");
}

export const SupplyInconsistenciesSchema = z.object({
  overall: z.enum(["consistent", "review", "urgent"]),
  findings: z
    .array(
      z.object({
        kind: z.enum(["missing_stop", "unplanned_stop", "out_of_order", "pending_too_long", "cancelled", "other"]),
        transfers: z.array(z.number().int().nonnegative()),
        explanation: z.string(),
      }),
    )
    .max(10),
  summary: z.string(),
});
export type SupplyInconsistencies = z.infer<typeof SupplyInconsistenciesSchema>;

/// Compares the planned route with the actual custody chain of one item.
export async function flagSupplyInconsistencies(provider: AiProvider, item: SupplyItem): Promise<Suggestion<SupplyInconsistencies>> {
  const content = await provider.generate({
    task: "supply-inconsistencies",
    schema: SupplyInconsistenciesSchema,
    system: `${SYSTEM_BASE} Compare the planned route with the accepted transfers in order. Look for: planned stops with no transfer yet (only flag them if later stops were reached, otherwise they are simply not reached yet); transfers to locations not in the plan; stops reached out of the planned order; a pending transfer that has stayed pending long relative to the other gaps; cancelled hand overs. Reference transfers by index. If the chain matches the plan so far, say consistent.`,
    user: describe(item),
    maxTokens: 1500,
  });
  return suggestion("supply-inconsistencies", provider, content);
}

export const ShortageForecastSchema = z.object({
  forecasts: z
    .array(
      z.object({
        location: z.string(),
        risk: z.enum(["low", "medium", "high"]),
        reasoning: z.string(),
        itemsAffected: z.array(z.string()),
      }),
    )
    .max(10),
  summary: z.string(),
  dataGaps: z.array(z.string()).max(6),
});
export type ShortageForecast = z.infer<typeof ShortageForecastSchema>;

/// Forecasts where shortages are likely from what has and has not moved.
export async function forecastShortages(provider: AiProvider, items: SupplyItem[]): Promise<Suggestion<ShortageForecast>> {
  const content = await provider.generate({
    task: "supply-shortages",
    schema: ShortageForecastSchema,
    system: `${SYSTEM_BASE} From the planned routes and the actual custody chains, estimate which planned destinations are at risk of shortage: items that have not left the first location, transfers stuck pending, cancelled hand overs, quantities that never reached a planned stop. Be explicit that this is an estimate from ledger movements only; list what data would make it better in dataGaps (for example stock counts or demand figures, which are not in the ledger).`,
    user: items.map(describe).join("\n\n") || "(no items)",
    maxTokens: 2000,
  });
  return suggestion("supply-shortages", provider, content);
}
