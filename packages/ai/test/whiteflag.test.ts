// White Flag text check: the prompt carries the ToR requirements and the draft.
import { describe, expect, it } from "vitest";
import { checkWhiteFlagText, MockAiProvider } from "../src/index";

describe("checkWhiteFlagText", () => {
  it("passes the draft and the requirements to the model and labels the result", async () => {
    const provider = new MockAiProvider();
    const result = await checkWhiteFlagText(provider, {
      entityType: "site",
      entityLabel: "Field hospital north",
      document: "Field hospital north is a protected medical facility.",
      validFrom: "1790000000",
      validUntil: "0",
      externalRef: "",
    });
    expect(result.kind).toBe("suggestion");
    expect(result.content.overall).toBe("revise");
    const call = provider.calls[0];
    expect(call.user).toContain("Entity label: Field hospital north");
    expect(call.user).toContain("0 means open-ended");
    expect(call.system).toContain("no names of individuals");
    expect(call.system).toContain("neutrality");
  });
});
