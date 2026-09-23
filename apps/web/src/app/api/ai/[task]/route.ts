// Server-side AI route. The browser never holds the API key: it posts the text here, this
// handler runs the task through the AI service and returns the labelled suggestion.
// Tasks: flag (fake message check), draft, translate.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { AiError, createAiProvider, draftMessage, flagFakeMessage, translateMessage } from "@faltkedja/ai";

// The AI service's own .env is the single place for the provider setting and key.
const AI_ENV = resolve(process.cwd(), "../../packages/ai/.env");
if (!process.env.AI_PROVIDER && existsSync(AI_ENV)) process.loadEnvFile(AI_ENV);

const provider = createAiProvider();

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
