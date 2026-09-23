// Server-side AI route. The browser never holds the API key: it posts the text here, this
// handler runs the task through the AI service and returns the labelled suggestion.
// Tasks: flag, draft, translate (messages); cash-anomalies, cash-report, cash-query;
// supply-inconsistencies, supply-shortages; whiteflag-check.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  AiError,
  answerCashQuery,
  checkWhiteFlagText,
  createAiProvider,
  draftDonorReport,
  draftMessage,
  flagCashAnomalies,
  flagFakeMessage,
  flagSupplyInconsistencies,
  forecastShortages,
  translateMessage,
  type CashDistribution,
  type SupplyItem,
} from "@faltkedja/ai";

// The AI service's own .env is the single place for the provider setting and key.
const AI_ENV = resolve(process.cwd(), "../../packages/ai/.env");
if (!process.env.AI_PROVIDER && existsSync(AI_ENV)) process.loadEnvFile(AI_ENV);

const provider = createAiProvider();
const RELAYER_URL = process.env.RELAYER_URL ?? "http://127.0.0.1:4000";

/// Reads one distribution (or all) from the relayer for the cash tasks. The relayer's
/// public view never contains recipient records, so nothing personal reaches the model.
async function loadDistribution(id: string): Promise<CashDistribution> {
  const res = await fetch(`${RELAYER_URL}/cash/distributions/${encodeURIComponent(id)}`, { cache: "no-store" });
  if (!res.ok) throw new RangeError("unknown distribution");
  return (await res.json()) as CashDistribution;
}

async function loadAllDistributions(): Promise<CashDistribution[]> {
  const res = await fetch(`${RELAYER_URL}/cash/distributions`, { cache: "no-store" });
  if (!res.ok) throw new RangeError("could not list distributions");
  const { distributions } = (await res.json()) as { distributions: Array<{ id: string }> };
  return Promise.all(distributions.slice(0, 20).map((d) => loadDistribution(d.id)));
}

async function loadItem(id: string): Promise<SupplyItem> {
  const res = await fetch(`${RELAYER_URL}/supply/items/${encodeURIComponent(id)}`, { cache: "no-store" });
  if (!res.ok) throw new RangeError("unknown item");
  return (await res.json()) as SupplyItem;
}

async function loadAllItems(): Promise<SupplyItem[]> {
  const res = await fetch(`${RELAYER_URL}/supply/items`, { cache: "no-store" });
  if (!res.ok) throw new RangeError("could not list items");
  const { items } = (await res.json()) as { items: Array<{ id: string }> };
  return Promise.all(items.slice(0, 20).map((i) => loadItem(i.id)));
}

export async function POST(request: Request, context: { params: Promise<{ task: string }> }): Promise<Response> {
  const { task } = await context.params;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  try {
    switch (task) {
      case "flag": {
        const text = asText(body.text, 4000);
        return Response.json(await flagFakeMessage(provider, text));
      }
      case "draft": {
        const brief = asText(body.brief, 2000);
        const language = asText(body.language, 16);
        return Response.json(await draftMessage(provider, { brief, language }));
      }
      case "translate": {
        const text = asText(body.text, 4000);
        const languages = Array.isArray(body.languages) ? body.languages.map((l) => asText(l, 16)).slice(0, 5) : [];
        if (!languages.length) return Response.json({ error: "languages is required" }, { status: 400 });
        return Response.json(await translateMessage(provider, { text, languages }));
      }
      case "cash-anomalies":
        return Response.json(await flagCashAnomalies(provider, await loadDistribution(asText(body.id, 66))));
      case "cash-report":
        return Response.json(await draftDonorReport(provider, await loadDistribution(asText(body.id, 66))));
      case "cash-query": {
        const question = asText(body.question, 500);
        return Response.json(await answerCashQuery(provider, { question, distributions: await loadAllDistributions() }));
      }
      case "supply-inconsistencies":
        return Response.json(await flagSupplyInconsistencies(provider, await loadItem(asText(body.id, 66))));
      case "supply-shortages":
        return Response.json(await forecastShortages(provider, await loadAllItems()));
      case "whiteflag-check": {
        const entityType = asText(body.entityType, 16);
        if (!["site", "team", "convoy"].includes(entityType)) return Response.json({ error: "unknown entity type" }, { status: 400 });
        return Response.json(
          await checkWhiteFlagText(provider, {
            entityType: entityType as "site" | "team" | "convoy",
            entityLabel: asText(body.entityLabel, 120),
            document: asText(body.document, 4000),
            validFrom: typeof body.validFrom === "string" ? body.validFrom : "0",
            validUntil: typeof body.validUntil === "string" ? body.validUntil : "0",
            externalRef: typeof body.externalRef === "string" ? body.externalRef.slice(0, 120) : "",
          }),
        );
      }
      default:
        return Response.json({ error: "unknown AI task" }, { status: 404 });
    }
  } catch (error) {
    if (error instanceof RangeError) return Response.json({ error: error.message }, { status: 400 });
    if (error instanceof AiError) return Response.json({ error: error.message }, { status: 502 });
    console.error("ai route error:", error instanceof Error ? error.message : error);
    return Response.json({ error: "internal error" }, { status: 500 });
  }
}

function asText(value: unknown, max: number): string {
  if (typeof value !== "string" || !value.trim()) throw new RangeError("text is required");
  if (value.length > max) throw new RangeError(`text longer than ${max} characters`);
  return value;
}
