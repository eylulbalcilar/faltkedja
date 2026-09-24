// Pro Bono Board types, shared by the tab and the API route. Professionals are known by
// an alias, never a full name; the pool is a working list, not a personnel record.
export const ASSIGNMENT_STATUSES = ["open", "matched", "in_progress", "done"] as const;
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];

export const SOURCES = ["netlight_bench", "neuro_bench", "independent"] as const;
export type Source = (typeof SOURCES)[number];
export const SOURCE_LABELS: Record<Source, string> = { netlight_bench: "Netlight bench", neuro_bench: "Neuro bench", independent: "Independent" };

export const ONBOARDING = ["invited", "onboarded", "active", "paused"] as const;
export type Onboarding = (typeof ONBOARDING)[number];

export type Assignment = {
  id: string;
  title: string;
  context: string;
  expectedOutcome: string;
  skillsRequired: string[];
  estimatedHours: number | null;
  deadline: string;
  submittedBy: string;
  supportNetwork: string[];
  status: AssignmentStatus;
  assignedTo: string | null;
  hoursDelivered: number;
  outcomeNote: string;
  updatedAt: string;
};

export type Professional = {
  id: string;
  alias: string;
  skills: string[];
  availability: string;
  source: Source;
  onboardingStatus: Onboarding;
  updatedAt: string;
};

export type Impact = { assignments: number; inProgress: number; done: number; hoursDelivered: number; professionals: number };

/// The impact counter shown on the board: what the model has produced so far.
export function impactCounter(assignments: Assignment[], professionals: Professional[]): Impact {
  return {
    assignments: assignments.length,
    inProgress: assignments.filter((a) => a.status === "in_progress" || a.status === "matched").length,
    done: assignments.filter((a) => a.status === "done").length,
    hoursDelivered: assignments.reduce((sum, a) => sum + (a.hoursDelivered || 0), 0),
    professionals: professionals.length,
  };
}
