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
    content: withoutDashes(content),
  };
}

/// The product never shows em or en dashes (a repository convention). Models still produce them
/// now and then, so every string in a result is rewritten: a spaced dash becomes a comma,
/// an unspaced one a hyphen.
export function withoutDashes<T>(value: T): T {
  if (typeof value === "string") {
    return value.replace(/\s*[\u2013\u2014]\s*/g, (m) => (/\s/.test(m) ? ", " : "-")) as T;
  }
  if (Array.isArray(value)) return value.map(withoutDashes) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withoutDashes(v)])) as T;
  }
  return value;
}
