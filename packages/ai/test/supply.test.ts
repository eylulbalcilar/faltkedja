// Supply Trail AI tasks: prompts carry plan and custody data, results are labelled.
import { describe, expect, it } from "vitest";
import { flagSupplyInconsistencies, forecastShortages, MockAiProvider, type SupplyItem } from "../src/index";

const item: SupplyItem = {
  id: "0x01",
  reference: "KIT-2026-0001",
  description: "hygiene kit batch",
  quantity: "200",
  plan: ["Warehouse Stockholm", "Distribution point A"],
  registered: true,
  registeredAt: "1790000000",
  custodian: "0xbbb",
  pendingCustodian: "0x0000000000000000000000000000000000000000",
  transfers: [{ index: 0, from: "0xaaa", to: "0xbbb", location: "Warehouse Stockholm", handedOverAt: "1790000100", acceptedAt: "1790000200", cancelledAt: "0", status: "accepted" }],
};

describe("supply AI tasks", () => {
  it("puts the plan and the transfers into the prompt", async () => {
    const provider = new MockAiProvider();
    const result = await flagSupplyInconsistencies(provider, item);
    expect(result.kind).toBe("suggestion");
    const call = provider.calls[0];
    expect(call.user).toContain("Planned route: Warehouse Stockholm > Distribution point A");
    expect(call.user).toContain('transfer 1 accepted from 0xaaa to 0xbbb at location "Warehouse Stockholm" handedOver=2026-09-21 14:15 UTC');
    expect(call.system).toContain("Do not invent items");
  });

  it("forecasts shortages over several items", async () => {
    const provider = new MockAiProvider();
    const result = await forecastShortages(provider, [item]);
    expect(result.task).toBe("supply-shortages");
    expect(result.content.dataGaps).toEqual(["Mock provider."]);
    expect(provider.calls[0].user).toContain("Item KIT-2026-0001");
  });
});
