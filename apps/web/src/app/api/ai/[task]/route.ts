// Server-side AI route. The browser never holds the API key: it posts the text here, this
// handler runs the task through the AI service and returns the labelled suggestion.
// Tasks: flag, draft, translate (messages); cash-anomalies, cash-report, cash-query;
// supply-inconsistencies, supply-shortages; whiteflag-check; portfolio-score,
// portfolio-similar; probono-match, probono-normalise; report-weekly, report-monthly;
// ask-docs (question answered from the ToR, the progress file and the portfolio).
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { searchPassages, splitMarkdown, type Passage } from "@/lib/rag";
import { collection } from "@/lib/store";
import { impactCounter, type Assignment, type Professional } from "@/lib/probono";
import { isScored, type PortfolioEntry } from "@/lib/portfolio";
import {
  AiError,
  answerCashQuery,
  answerFromDocuments,
  checkWhiteFlagText,
  createAiProvider,
  draftMonthlySummary,
  draftWeeklyUpdate,
  findSimilarEntries,
  matchAssignment,
  normaliseAssignment,
  scorePortfolioEntry,
  type DashboardData,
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

/// Reads a repository document (progress file, MVP report) for the reporting tasks.
function readDoc(name: string): string {
  const path = resolve(process.cwd(), "../../docs", name);
  return existsSync(path) ? readFileSync(path, "utf8") : `(${name} not found)`;
}

/// Reads a document that may be absent (the Terms of Reference are held outside the
/// repository); an absent file contributes no passages rather than an error text.
function readOptionalDoc(name: string): string {
  const path = resolve(process.cwd(), "../../docs", name);
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

/// Gathers the dashboard data the reporting tasks summarise. The footprint comes from the
/// relayer when it is reachable; the rest from the off-chain stores.
async function dashboardData(): Promise<DashboardData> {
  let footprint: DashboardData["footprint"] = null;
  try {
    const res = await fetch(`${RELAYER_URL}/footprint`, { cache: "no-store" });
    if (res.ok) {
      const { totals } = (await res.json()) as { totals: { count: number; totalGasUsed: string; totalFeeWei: string } };
      footprint = totals;
    }
  } catch {
    footprint = null;
  }
  const entries = collection<PortfolioEntry>("portfolio").list();
  const assignments = collection<Assignment>("assignments").list();
  const professionals = collection<Professional>("professionals").list();
  return {
    asOf: new Date().toISOString().slice(0, 10),
    footprint,
    portfolio: entries.map((e) => ({ id: e.id, title: e.title, status: e.status, goNoGo: e.goNoGo, scored: isScored(e) })),
    proBono: impactCounter(assignments, professionals),
  };
}

/// The three sources the question box may read: the Terms of Reference when a local copy
/// exists, the progress file and the portfolio entries as short passages. Nothing else, by
/// the Product Owner's decision.
function documentPassages(): Passage[] {
  const portfolio = collection<PortfolioEntry>("portfolio")
    .list()
    .map((e, i) => ({
      id: `portfolio:${i + 1}`,
      source: "Problem portfolio",
      heading: `${e.id} ${e.title}`,
      text: `${e.torRef ? `Terms of Reference problem: ${e.torRef}.` : "New problem, not in the Terms of Reference."} Owner: ${e.owner || "not named"}. Status ${e.status}, ${e.goNoGo.replace("_", " ")}, priority ${e.priority}. ${e.description} Hypothesis: ${e.hypothesis} MVP scope: ${e.mvpScope} Notes: ${e.notes}`,
    }));
  return [...splitMarkdown("tor", readOptionalDoc("tor.md")), ...splitMarkdown("progress", readDoc("progress.md")), ...portfolio];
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
      case "portfolio-score": {
        const entry = collection<PortfolioEntry>("portfolio").get(asText(body.id, 32));
        if (!entry) return Response.json({ error: "unknown entry" }, { status: 404 });
        const evidence = typeof body.evidence === "string" && body.evidence.trim() ? body.evidence.slice(0, 8000) : readDoc("progress.md");
        return Response.json(await scorePortfolioEntry(provider, { entry, evidence }));
      }
      case "portfolio-similar": {
        const entries = collection<PortfolioEntry>("portfolio").list();
        const entry = entries.find((e) => e.id === body.id) ?? (body.entry as PortfolioEntry | undefined);
        if (!entry) return Response.json({ error: "entry is required" }, { status: 400 });
        return Response.json(await findSimilarEntries(provider, { entry, existing: entries }));
      }
      case "probono-match": {
        const assignment = collection<Assignment>("assignments").get(asText(body.id, 32));
        if (!assignment) return Response.json({ error: "unknown assignment" }, { status: 404 });
        return Response.json(await matchAssignment(provider, { assignment, pool: collection<Professional>("professionals").list() }));
      }
      case "probono-normalise":
        return Response.json(await normaliseAssignment(provider, asText(body.text, 4000)));
      case "report-weekly":
        return Response.json(await draftWeeklyUpdate(provider, { progress: readDoc("progress.md"), data: await dashboardData(), periodLabel: asText(body.periodLabel, 80) }));
      case "report-monthly":
        return Response.json(
          await draftMonthlySummary(provider, { progress: readDoc("progress.md"), mvpReport: readDoc("mvp-report.md"), data: await dashboardData(), periodLabel: asText(body.periodLabel, 80) }),
        );
      case "ask-docs": {
        const question = asText(body.question, 500);
        const passages = searchPassages(documentPassages(), question, 6);
        const answer = await answerFromDocuments(provider, { question, passages });
        return Response.json({ ...answer, passages });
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
