// Message hashing, short codes and the index. The hash vector here is shared with the
// web app's test so both sides always compute the same hash for the same text.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { canonicalMessage, messageHash, normaliseShortCode, shortCode } from "../src/messages/hash.js";
import { MessageIndex } from "../src/messages/index.js";

const VECTOR_TEXT = "  Evacuate to the school on Storgatan.\r\nWater at the church.  ";
const VECTOR_CANONICAL = "Evacuate to the school on Storgatan.\nWater at the church.";

describe("message hash", () => {
  it("canonicalises whitespace and line endings", () => {
    expect(canonicalMessage(VECTOR_TEXT)).toBe(VECTOR_CANONICAL);
    expect(messageHash(VECTOR_TEXT)).toBe(messageHash(VECTOR_CANONICAL));
  });

  it("matches the shared test vector", () => {
    // The same literal is asserted in apps/web/test/lib.test.ts.
    expect(messageHash(VECTOR_TEXT)).toBe("0x16a5f154319ef63408c0046fbee3506f08d4646ae231dbc5fa43b6d199817fdf");
  });

  it("derives a short code and normalises typed codes", () => {
    const code = shortCode(messageHash(VECTOR_CANONICAL));
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
    expect(normaliseShortCode(code.toLowerCase().replace("-", " "))).toBe(code);
    expect(normaliseShortCode("o1il abcd")).toBe("0111-ABCD");
  });
});

describe("MessageIndex", () => {
  let dir: string | null = null;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = null;
  });

  it("adds once per hash and finds by hash or short code", () => {
    const index = new MessageIndex(null);
    const a = index.add("Water at the church.", "en");
    const again = index.add("Water at the church.", "en");
    expect(again).toBe(a);
    expect(index.get(a.hash)).toBe(a);
    expect(index.getByShortCode(a.shortCode.toLowerCase())).toBe(a);
    expect(index.list()).toHaveLength(1);
  });

  it("persists to a JSON file and reloads it", () => {
    dir = mkdtempSync(join(tmpdir(), "faltkedja-"));
    const file = join(dir, "nested", "messages.json");
    const index = new MessageIndex(file);
    const entry = index.add("Shelter open at the school.", "sv");
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual([entry]);

    const reloaded = new MessageIndex(file);
    expect(reloaded.get(entry.hash)).toEqual(entry);
    expect(reloaded.getByShortCode(entry.shortCode)).toEqual(entry);
  });
});
