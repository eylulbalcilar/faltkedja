// AiProvider backed by the Anthropic API. Uses structured outputs so the model answers in
// the task's schema and the caller gets a typed object, never free text to parse.
// The API key stays on the server; this module is never imported by browser code.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { AiError, type AiProvider, type GenerateRequest } from "./types";

export type AnthropicProviderOptions = {
  apiKey: string;
  model?: string;
  /// Injectable for tests, so the provider can be exercised against a fake HTTP layer.
  fetch?: typeof fetch;
};

export class AnthropicProvider implements AiProvider {
  readonly name = "anthropic" as const;
  readonly model: string;
  private readonly client: Anthropic;

  constructor(options: AnthropicProviderOptions) {
    this.model = options.model ?? "claude-opus-5";
    this.client = new Anthropic({ apiKey: options.apiKey, fetch: options.fetch, maxRetries: 2 });
  }

  /// One request: the schema is sent as the output format so the model answers in JSON
  /// of that shape. The stop reason is checked before the text is parsed, so a refusal or
  /// a cut-off answer is reported as such and never as a parse error.
  async generate<T>(request: GenerateRequest<T>): Promise<T> {
    let response: Anthropic.Message;
    try {
      response = await this.client.messages.create({
        model: this.model,
        max_tokens: request.maxTokens ?? 1000,
        system: request.system,
        messages: [{ role: "user", content: request.user }],
        output_config: { format: zodOutputFormat(request.schema), effort: "medium" },
      });
    } catch (error) {
      if (error instanceof Anthropic.AuthenticationError) throw new AiError("Anthropic API key rejected", error);
      if (error instanceof Anthropic.RateLimitError) throw new AiError("Anthropic rate limit, try again later", error);
      if (error instanceof Anthropic.APIError) throw new AiError(`Anthropic API error ${error.status}`, error);
      throw new AiError("Anthropic request failed", error);
    }
    if (response.stop_reason === "refusal") throw new AiError("the model declined this request");
    if (response.stop_reason === "max_tokens") throw new AiError("the answer was cut off, raise maxTokens");

    const text = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === "text")
      .map((block) => block.text)
      .join("");
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch (error) {
      throw new AiError(`task ${request.task}: the answer was not valid JSON`, error);
    }
    const parsed = request.schema.safeParse(json);
    if (!parsed.success) throw new AiError(`task ${request.task}: the answer did not match the expected shape`, parsed.error);
    return parsed.data;
  }
}
