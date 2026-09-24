// The document question task: passages go in with their ids, the answer comes back as a
// suggestion, and citations the passages do not contain are dropped.
import { describe, expect, it } from "vitest";
import { answerFromDocuments, MockAiProvider } from "../src/index";

const PASSAGES = [
  { id: "tor:3", source: "Terms of Reference", heading: "2.1", text: "Fake messages spread during a crisis." },
  { id: "progress:8", source: "Progress", heading: "step 5", text: "Verified Messages demonstrated on Base Sepolia." },
];

describe("answerFromDocuments", () => {
  it("passes every passage with its id to the model and labels the answer", async () => {
    const provider = new MockAiProvider();
    const result = await answerFromDocuments(provider, { question: "Was 2.1 demonstrated?", passages: PASSAGES });
    expect(result.kind).toBe("suggestion");
    expect(result.task).toBe("ask-docs");
    expect(result.content.coverage).toBe("not_in_sources");
    expect(provider.calls[0].user).toContain("[tor:3]");
    expect(provider.calls[0].user).toContain("[progress:8]");
    expect(provider.calls[0].system).toContain("only the passages given");
  });

  it("keeps only citations that name a given passage", async () => {
    const provider = new MockAiProvider({ "ask-docs": { answer: "Yes, on Base Sepolia.", citations: ["progress:8", "made-up:1"], coverage: "answered" } });
    const result = await answerFromDocuments(provider, { question: "Was 2.1 demonstrated?", passages: PASSAGES });
    expect(result.content.citations).toEqual(["progress:8"]);
  });
});
