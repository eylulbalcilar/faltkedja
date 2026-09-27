// Portfolio, pro bono and reporting tasks: prompts carry the data and the rules.
import { describe, expect, it } from "vitest";
import {
  CRITERIA,
  draftWeeklyUpdate,
  findSimilarEntries,
  matchAssignment,
  MockAiProvider,
  normaliseAssignment,
  scorePortfolioEntry,
  type PortfolioEntryInput,
} from "../src/index";

const entry: PortfolioEntryInput = {
  id: "crisis-communication",
  title: "Verified crisis communication",
  torRef: "Crisis communication problem in the Terms of Reference",
  description: "People cannot tell whether a message that claims to come from the Red Cross is real.",
  owner: "",
  hypothesis: "Signed messages anchored on a public ledger can be verified without contacting SRC.",
  mvpScope: "Sign, publish, revoke, public verifier.",
  priority: 1,
  status: "testing",
  supportNetwork: ["FIRSTBLOCK-ATHON mentors"],
};

describe("portfolio tasks", () => {
  it("scores all seven criteria and carries the entry and evidence in the prompt", async () => {
    const provider = new MockAiProvider();
    const result = await scorePortfolioEntry(provider, { entry, evidence: "12 tests passing; demo on Base Sepolia." });
    expect(Object.keys(result.content.scores).sort()).toEqual([...CRITERIA].sort());
    expect(provider.calls[0].user).toContain("Verified crisis communication");
    expect(provider.calls[0].user).toContain("demo on Base Sepolia");
    expect(provider.calls[0].system).toContain("Do not invent problems");
  });

  it("excludes the candidate itself from the existing entries", async () => {
    const provider = new MockAiProvider();
    await findSimilarEntries(provider, { entry, existing: [entry, { ...entry, id: "cash-assistance", title: "CVA transparency" }] });
    const user = provider.calls[0].user;
    expect(user.split("Verified crisis communication").length - 1).toBe(1);
    expect(user).toContain("CVA transparency");
  });
});

describe("pro bono and reporting tasks", () => {
  it("refers to professionals by alias and id", async () => {
    const provider = new MockAiProvider();
    await matchAssignment(provider, {
      assignment: { id: "A-1", title: "Build the MVP", context: "c", expectedOutcome: "o", skillsRequired: ["Solidity"], estimatedHours: null, deadline: "2027-03-31", supportNetwork: [] },
      pool: [{ id: "PR-1", alias: "Blockchain Product Owner", skills: ["Solidity"], availability: "full time", source: "independent", onboardingStatus: "active" }],
    });
    expect(provider.calls[0].user).toContain('PR-1 "Blockchain Product Owner"');
    expect(provider.calls[0].system).toContain("only by their alias and id");
    const normalised = await normaliseAssignment(provider, "We need someone to review our smart contracts before March.");
    expect(normalised.task).toBe("probono-normalise");
  });

  it("drafts a weekly update from the progress file and dashboard data", async () => {
    const provider = new MockAiProvider();
    const result = await draftWeeklyUpdate(provider, {
      progress: "## Done\n- step 1",
      data: { asOf: "2026-09-24", footprint: { count: 3, totalGasUsed: "1000", totalFeeWei: "5" }, portfolio: [{ id: "crisis-communication", title: "x", status: "testing", goNoGo: "pending", scored: false }], proBono: { assignments: 1, inProgress: 1, done: 0, hoursDelivered: 0, professionals: 1 } },
      periodLabel: "week 39",
    });
    expect(result.content.title).toBe("Mock weekly update");
    expect(provider.calls[0].user).toContain("3 relayed transactions");
    expect(provider.calls[0].user).toContain("- step 1");
  });
});
