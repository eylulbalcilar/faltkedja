// Public entry of the AI service: the provider interface, both providers, the tasks and
// a factory that picks the provider from the environment.
// Imports here have no file extension on purpose: this package is consumed by the Next.js
// bundler as TypeScript source, and run by tsx and vitest, all of which resolve .ts directly.
import { AnthropicProvider } from "./anthropic";
import { MockAiProvider } from "./mock";
import type { AiProvider } from "./types";

export type { AiProvider, GenerateRequest, ProviderName } from "./types";
export { AiError } from "./types";
export { AnthropicProvider } from "./anthropic";
export { MockAiProvider, DEFAULT_ANSWERS } from "./mock";
export { SUGGESTION_LABEL, suggestion, withoutDashes, type Suggestion } from "./suggestion";
export {
  flagFakeMessage,
  draftMessage,
  translateMessage,
  FakeFlagSchema,
  DraftSchema,
  TranslationsSchema,
  type FakeFlag,
  type Draft,
  type Translations,
} from "./messages";
export {
  flagCashAnomalies,
  draftDonorReport,
  answerCashQuery,
  AnomaliesSchema,
  DonorReportSchema,
  QueryAnswerSchema,
  type Anomalies,
  type DonorReport,
  type QueryAnswer,
  type CashDistribution,
  type CashStep,
} from "./cash";
export {
  flagSupplyInconsistencies,
  forecastShortages,
  SupplyInconsistenciesSchema,
  ShortageForecastSchema,
  type SupplyInconsistencies,
  type ShortageForecast,
  type SupplyItem,
  type SupplyTransfer,
} from "./supply";
export { checkWhiteFlagText, WhiteFlagCheckSchema, type WhiteFlagCheck, type NotificationDraft } from "./whiteflag";
export {
  scorePortfolioEntry,
  findSimilarEntries,
  CRITERIA,
  CRITERION_LABELS,
  ScoreSuggestionSchema,
  SimilarEntriesSchema,
  type Criterion,
  type PortfolioEntryInput,
  type ScoreSuggestion,
  type SimilarEntries,
} from "./portfolio";
export {
  matchAssignment,
  normaliseAssignment,
  MatchSuggestionSchema,
  NormalisedAssignmentSchema,
  type AssignmentInput,
  type ProfessionalInput,
  type MatchSuggestion,
  type NormalisedAssignment,
} from "./probono";
export { draftWeeklyUpdate, draftMonthlySummary, ReportDraftSchema, type ReportDraft, type DashboardData } from "./reporting";
export { answerFromDocuments, DocAnswerSchema, type DocAnswer, type SourcePassage } from "./ask";

/// Builds the provider named by AI_PROVIDER ("anthropic" or "mock", default mock).
export function createAiProvider(env: NodeJS.ProcessEnv = process.env): AiProvider {
  const name = (env.AI_PROVIDER ?? "mock").toLowerCase();
  if (name === "mock") return new MockAiProvider();
  if (name !== "anthropic") throw new Error(`unknown AI_PROVIDER "${name}", expected anthropic or mock`);
  const apiKey = env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  return new AnthropicProvider({ apiKey, model: env.ANTHROPIC_MODEL || undefined });
}
