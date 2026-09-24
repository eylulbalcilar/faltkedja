// Problem Portfolio types and constants, shared by the tab and the API route.
export const CRITERIA = [
  "problemFit",
  "technicalFeasibility",
  "conventionalComparison",
  "environmentalFootprint",
  "dataProtection",
  "humanitarianPrinciples",
  "operationalReadiness",
] as const;
export type Criterion = (typeof CRITERIA)[number];

export const CRITERION_LABELS: Record<Criterion, string> = {
  problemFit: "Problem fit",
  technicalFeasibility: "Technical feasibility",
  conventionalComparison: "Comparison with conventional alternatives",
  environmentalFootprint: "Environmental footprint",
  dataProtection: "Data protection",
  humanitarianPrinciples: "Alignment with humanitarian principles",
  operationalReadiness: "Operational readiness",
};

export const PORTFOLIO_STATUSES = ["assessed", "building", "testing", "validated", "invalidated"] as const;
export type PortfolioStatus = (typeof PORTFOLIO_STATUSES)[number];

export const GO_NO_GO = ["pending", "go", "no_go"] as const;
export type GoNoGo = (typeof GO_NO_GO)[number];

/// Values for the support network field, from the FIRSTBLOCK-ATHON ecosystem.
export const SUPPORT_NETWORK = ["Neuro", "Enclave", "FIRSTBLOCK-ATHON mentors", "AI Institutet", "BloXcel", "Blockchain Sweden", "Kaupr", "Netlight"] as const;

export type PortfolioEntry = {
  id: string;
  title: string;
  torRef: string;
  description: string;
  owner: string;
  hypothesis: string;
  mvpScope: string;
  priority: number;
  status: PortfolioStatus;
  supportNetwork: string[];
  scores: Record<Criterion, number | null>;
  goNoGo: GoNoGo;
  notes: string;
  updatedAt: string;
};

export function emptyScores(): Record<Criterion, number | null> {
  return Object.fromEntries(CRITERIA.map((c) => [c, null])) as Record<Criterion, number | null>;
}

export function isScored(entry: PortfolioEntry): boolean {
  return CRITERIA.every((c) => entry.scores[c] !== null);
}

export function averageScore(entry: PortfolioEntry): number | null {
  const values = CRITERIA.map((c) => entry.scores[c]).filter((v): v is number => v !== null);
  if (!values.length) return null;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}
