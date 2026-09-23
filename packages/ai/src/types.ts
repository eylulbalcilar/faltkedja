// The provider interface the AI service is built on. A provider turns a system prompt,
// a user prompt and a schema into a typed object. The tasks in messages.ts never talk to
// a vendor SDK directly, so the provider can be swapped: Anthropic for the prototype, a
// Swedish sovereign cloud or a self-hosted model as the documented target.
import type { z } from "zod";

export type ProviderName = "anthropic" | "mock";

export type GenerateRequest<T> = {
  /// Name of the task, used by the mock to pick a canned answer and for logging.
  task: string;
  system: string;
  user: string;
  schema: z.ZodType<T>;
  /// Upper bound on output tokens. Tasks here are short, so the default is small.
  maxTokens?: number;
};

export interface AiProvider {
  readonly name: ProviderName;
  readonly model: string;
  generate<T>(request: GenerateRequest<T>): Promise<T>;
}

/// Thrown when the provider cannot give a usable answer (refusal, bad output, API error).
export class AiError extends Error {
  constructor(
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
  }
}
