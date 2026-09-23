// Every result the AI service returns is wrapped as a Suggestion. The wrapper carries the
// label the UI shows and the provider and model that produced it, so a reader always
// knows the content came from a model and that a person decides what happens next.

export const SUGGESTION_LABEL =
  "AI suggestion. Check it before you use it; nothing is published or written on-chain until a person confirms.";

export type Suggestion<T> = {
  kind: "suggestion";
  label: string;
  task: string;
  provider: string;
  model: string;
  generatedAt: string;
  content: T;
};

export function suggestion<T>(task: string, provider: { name: string; model: string }, content: T): Suggestion<T> {
  return {
    kind: "suggestion",
    label: SUGGESTION_LABEL,
    task,
    provider: provider.name,
    model: provider.model,
    generatedAt: new Date().toISOString(),
    content,
  };
}
