// Server-side AI route. The browser never holds the API key: it posts the text here, this
// handler runs the task through the AI service and returns the labelled suggestion.
// Tasks: flag (fake message check), draft, translate.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  AiError,
  answerCashQuery,
  createAiProvider,
  draftDonorReport,
  draftMessage,
  flagCashAnomalies,
  flagFakeMessage,
  translateMessage,
  type CashDistribution,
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
