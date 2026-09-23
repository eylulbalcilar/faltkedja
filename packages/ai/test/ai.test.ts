// Tests for the AI service: the mock provider, the three message tasks, the factory, and
// the Anthropic provider against a fake HTTP layer (no network, no key).
import { describe, expect, it } from "vitest";
import {
  AiError,
  AnthropicProvider,
  createAiProvider,
  draftMessage,
  flagFakeMessage,
  MockAiProvider,
  SUGGESTION_LABEL,
  translateMessage,
} from "../src/index";

describe("MockAiProvider and tasks", () => {
  it("wraps every task result as a labelled suggestion", async () => {
    const provider = new MockAiProvider();
    const flag = await flagFakeMessage(provider, "Water at the church.");
    expect(flag.kind).toBe("suggestion");
    expect(flag.label).toBe(SUGGESTION_LABEL);
    expect(flag.label).toContain("until a person confirms");
    expect(flag.provider).toBe("mock");
    expect(flag.content.verdict).toBe("unclear");

    const draft = await draftMessage(provider, { brief: "Shelter open at the school.", language: "sv" });
    expect(draft.task).toBe("draft-message");
    const translations = await translateMessage(provider, { text: "x", languages: ["ar"] });
    expect(translations.content.translations).toEqual([]);
  });

  it("puts the input and the rules into the prompts", async () => {
    const provider = new MockAiProvider();
    await flagFakeMessage(provider, "Send your card number.");
    await draftMessage(provider, { brief: "Boil water.", language: "en", channel: "sms" });
    const [flag, draft] = provider.calls;
    expect(flag.user).toContain("Send your card number.");
    expect(flag.system).toContain("Only the on-chain proof does");
    expect(draft.user).toContain("Language: en");
    expect(draft.user).toContain("Channel: sms");
    expect(draft.system).toContain("Never include personal data");
  });

  it("strips em and en dashes from every string in a result", async () => {
    const provider = new MockAiProvider({
      "flag-fake-message": { verdict: "suspicious", reasons: ["asks for money \u2013 twice"], advice: "Do not pay\u2014verify first. A well\u2013known scam." },
    });
    const flag = await flagFakeMessage(provider, "x");
    expect(flag.content.reasons[0]).toBe("asks for money, twice");
    expect(flag.content.advice).toBe("Do not pay-verify first. A well-known scam.");
    expect(JSON.stringify(flag)).not.toMatch(/[\u2013\u2014]/);
  });

  it("rejects a canned answer that does not match the schema", async () => {
    const provider = new MockAiProvider({ "flag-fake-message": { verdict: "maybe" } });
    await expect(flagFakeMessage(provider, "x")).rejects.toBeInstanceOf(AiError);
  });
});

describe("createAiProvider", () => {
  it("defaults to mock, needs a key for anthropic, rejects unknown names", () => {
    expect(createAiProvider({}).name).toBe("mock");
    expect(() => createAiProvider({ AI_PROVIDER: "anthropic" })).toThrow(/ANTHROPIC_API_KEY/);
    expect(() => createAiProvider({ AI_PROVIDER: "other" })).toThrow(/unknown AI_PROVIDER/);
    const provider = createAiProvider({ AI_PROVIDER: "anthropic", ANTHROPIC_API_KEY: "k", ANTHROPIC_MODEL: "m" });
    expect(provider.name).toBe("anthropic");
    expect(provider.model).toBe("m");
  });
});

/// Fake Messages API: records the request and answers with the given text content.
function fakeApi(text: string, stopReason = "end_turn") {
  const requests: Array<Record<string, unknown>> = [];
  const fetchImpl = (async (_url: string | URL | Request, init?: RequestInit) => {
    requests.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    return new Response(
      JSON.stringify({
        id: "msg_1",
        type: "message",
        role: "assistant",
        model: "claude-opus-5",
        content: [{ type: "text", text }],
        stop_reason: stopReason,
        stop_sequence: null,
        usage: { input_tokens: 10, output_tokens: 10 },
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  }) as typeof fetch;
  return { fetchImpl, requests };
}

describe("AnthropicProvider", () => {
  it("sends system, user and a JSON output format, and returns the parsed object", async () => {
    const api = fakeApi(JSON.stringify({ verdict: "suspicious", reasons: ["asks for a card number"], advice: "Check the proof." }));
    const provider = new AnthropicProvider({ apiKey: "test", fetch: api.fetchImpl });
    const result = await flagFakeMessage(provider, "Send your card number.");
    expect(result.content.verdict).toBe("suspicious");
    expect(result.model).toBe("claude-opus-5");

    const [request] = api.requests;
    expect(request.model).toBe("claude-opus-5");
    expect(String(request.system)).toContain("Swedish Red Cross");
    expect((request.messages as Array<{ content: string }>)[0].content).toContain("Send your card number.");
    const outputConfig = request.output_config as { format: { type: string }; effort: string };
    expect(outputConfig.format.type).toBe("json_schema");
    expect(outputConfig.effort).toBe("medium");
  });

  it("turns a refusal into an AiError", async () => {
    const api = fakeApi("", "refusal");
    const provider = new AnthropicProvider({ apiKey: "test", fetch: api.fetchImpl });
    await expect(flagFakeMessage(provider, "x")).rejects.toThrow(/declined/);
  });

  it("turns an answer in the wrong shape into an AiError", async () => {
    const api = fakeApi(JSON.stringify({ verdict: "nope" }));
    const provider = new AnthropicProvider({ apiKey: "test", fetch: api.fetchImpl });
    await expect(flagFakeMessage(provider, "x")).rejects.toBeInstanceOf(AiError);
  });
});
