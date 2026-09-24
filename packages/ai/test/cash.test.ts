// Cash Trail AI tasks: prompts carry the ledger data and the rules, results are labelled.
import { describe, expect, it } from "vitest";
import { answerCashQuery, draftDonorReport, flagCashAnomalies, MockAiProvider, type CashDistribution } from "../src/index";

const distribution: CashDistribution = {
  id: "0x01",
  reference: "CVA-2026-001",
  currency: "SEK",
  notes: "winter cash",
  opened: true,
  openedAt: "1790000000",
  steps: [
    { index: 0, stepType: "allocation", actor: "0xaaa", amount: "100000", recordedAt: "1790000000", detail: null },
    { index: 1, stepType: "recipient", actor: "0xbbb", amount: "2500", recordedAt: "1790003600", detail: { batch: "B1" } },
  ],
};

describe("cash AI tasks", () => {
  it("describes the distribution in the prompt without inventing fields", async () => {
    const provider = new MockAiProvider();
    const result = await flagCashAnomalies(provider, distribution);
    expect(result.kind).toBe("suggestion");
    expect(result.content.overall).toBe("review");
    const call = provider.calls[0];
    expect(call.user).toContain("CVA-2026-001");
    expect(call.user).toContain("step 2 recipient amount=25.00 SEK at=2026-09-21 15:13 UTC");
    expect(call.system).toContain("Recipient identity is never in the data");
    expect(call.system).toContain("Do not use em dashes");
  });

  it("drafts a donor report and answers a query over several distributions", async () => {
    const provider = new MockAiProvider();
    const report = await draftDonorReport(provider, distribution);
    expect(report.task).toBe("cash-donor-report");
    const answer = await answerCashQuery(provider, { question: "How much reached recipients?", distributions: [distribution] });
    expect(answer.content.confidence).toBe("low");
    expect(provider.calls[1].user).toContain("How much reached recipients?");
    expect(provider.calls[1].user).toContain("Distribution CVA-2026-001");
  });
});
