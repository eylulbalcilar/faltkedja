// Retrieval for the admin question box: markdown splitting and BM25 ranking.
import { describe, expect, it } from "vitest";
import { searchPassages, splitMarkdown, tokenize } from "@/lib/rag";

const DOC = `# Terms of Reference

## 2.1 Verified crisis communication

Fake messages in the name of the Red Cross spread during a crisis. The public cannot check whether a message is authentic.

## 2.2 Cash and voucher assistance

Reconciliation of cash distributions takes weeks. Steps are recorded in spreadsheets by several parties.

## 4 Criteria

Each MVP is evaluated against seven criteria: problem fit, technical feasibility, comparison with conventional alternatives, environmental footprint, data protection, humanitarian principles and operational readiness.
`;

describe("splitMarkdown", () => {
  it("makes one passage per section with its heading and a stable id", () => {
    const passages = splitMarkdown("tor", DOC);
    expect(passages.map((p) => p.heading)).toEqual(["2.1 Verified crisis communication", "2.2 Cash and voucher assistance", "4 Criteria"]);
    expect(passages[0].id).toBe("tor:1");
    expect(passages[0].source).toBe("tor");
    expect(passages[1].text).toContain("spreadsheets");
  });

  it("cuts long sections at sentence ends", () => {
    const long = `# Long\n\n${"This is a sentence about supply items. ".repeat(60)}`;
    const passages = splitMarkdown("x", long);
    expect(passages.length).toBeGreaterThan(1);
    for (const p of passages) expect(p.text.length).toBeLessThanOrEqual(760);
  });
});

describe("searchPassages", () => {
  const passages = splitMarkdown("tor", DOC);

  it("ranks the passage that shares the most terms first and drops unrelated ones", () => {
    const hits = searchPassages(passages, "How long does reconciliation of cash distributions take?");
    expect(hits[0].heading).toBe("2.2 Cash and voucher assistance");
    expect(hits.every((h) => h.score > 0)).toBe(true);
    expect(hits.find((h) => h.heading === "2.1 Verified crisis communication")).toBeUndefined();
  });

  it("matches plural and singular forms and ignores stop words", () => {
    expect(tokenize("the steps of a distribution and its distributions")).toEqual(["step", "distribution", "distribution"]);
    const hits = searchPassages(passages, "which criteria evaluate an MVP");
    expect(hits[0].heading).toBe("4 Criteria");
  });

  it("returns nothing for an empty or unrelated question", () => {
    expect(searchPassages(passages, "")).toEqual([]);
    expect(searchPassages(passages, "zebra")).toEqual([]);
  });
});
