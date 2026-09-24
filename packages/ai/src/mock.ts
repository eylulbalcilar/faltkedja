// AiProvider that answers from canned objects, keyed by task name. Used in tests and when
// the platform runs without an API key. Answers are validated against the task schema so
// the mock cannot drift from what the real provider must return.
import { AiError, type AiProvider, type GenerateRequest } from "./types";

export class MockAiProvider implements AiProvider {
  readonly name = "mock" as const;
  readonly model = "mock";
  readonly calls: Array<{ task: string; system: string; user: string }> = [];

  constructor(private readonly answers: Record<string, unknown> = DEFAULT_ANSWERS) {}

  async generate<T>(request: GenerateRequest<T>): Promise<T> {
    this.calls.push({ task: request.task, system: request.system, user: request.user });
    const answer = this.answers[request.task];
    if (answer === undefined) throw new AiError(`mock has no answer for task ${request.task}`);
    const parsed = request.schema.safeParse(answer);
    if (!parsed.success) throw new AiError(`mock answer for ${request.task} does not match the schema`, parsed.error);
    return parsed.data;
  }
}

/// Plain, obviously canned answers so nobody mistakes them for a real assessment.
export const DEFAULT_ANSWERS: Record<string, unknown> = {
  "flag-fake-message": {
    verdict: "unclear",
    reasons: ["Mock provider: no assessment was made."],
    advice: "Verify the message by its proof on the public verifier. Only the on-chain proof decides authenticity.",
  },
  "draft-message": {
    text: "Mock draft. Replace with a real provider to get a suggestion.",
    notes: ["Mock provider: no draft was generated."],
  },
  "translate-message": {
    translations: [],
    notes: ["Mock provider: no translation was generated."],
  },
  "cash-anomalies": {
    overall: "review",
    findings: [],
    summary: "Mock provider: no analysis was made.",
  },
  "cash-donor-report": {
    title: "Mock report",
    report: "Mock provider: no report was generated.",
    figures: [],
    caveats: ["Mock provider."],
  },
  "cash-query": {
    answer: "Mock provider: no answer was generated.",
    referencedDistributions: [],
    confidence: "low",
  },
  "supply-inconsistencies": {
    overall: "review",
    findings: [],
    summary: "Mock provider: no comparison was made.",
  },
  "supply-shortages": {
    forecasts: [],
    summary: "Mock provider: no forecast was made.",
    dataGaps: ["Mock provider."],
  },
  "whiteflag-check": {
    overall: "revise",
    issues: [],
    suggestedText: "",
    summary: "Mock provider: no check was made.",
  },
  "portfolio-score": {
    scores: { problemFit: 3, technicalFeasibility: 3, conventionalComparison: 3, environmentalFootprint: 3, dataProtection: 3, humanitarianPrinciples: 3, operationalReadiness: 3 },
    reasoning: { problemFit: "Mock.", technicalFeasibility: "Mock.", conventionalComparison: "Mock.", environmentalFootprint: "Mock.", dataProtection: "Mock.", humanitarianPrinciples: "Mock.", operationalReadiness: "Mock." },
    evidenceNeeded: ["Mock provider: no assessment was made."],
    summary: "Mock provider: placeholder scores of 3.",
  },
  "portfolio-similar": { matches: [], summary: "Mock provider: no comparison was made." },
  "probono-match": { candidates: [], summary: "Mock provider: no matching was made." },
  "probono-normalise": { title: "", context: "", expectedOutcome: "", skillsRequired: [], estimatedHours: null, deadline: "", questionsForSubmitter: ["Mock provider: no normalisation was made."] },
  "report-weekly": { title: "Mock weekly update", markdown: "Mock provider: no draft was generated.", openQuestions: [], decisionsNeeded: [] },
  "report-monthly": { title: "Mock monthly summary", markdown: "Mock provider: no draft was generated.", openQuestions: [], decisionsNeeded: [] },
  "ask-docs": { answer: "Mock provider: no answer was generated.", citations: [], coverage: "not_in_sources" },
};
