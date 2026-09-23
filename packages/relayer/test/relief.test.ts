// Supply index: item ids and description hashes, location labels, planned routes, persistence.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hashJson } from "../src/cash/hash.js";
import { itemId, locationHash, SupplyIndex } from "../src/supply/index.js";

describe("SupplyIndex", () => {
  it("creates an item once per reference, hashes the record and registers plan locations", () => {
    const index = new SupplyIndex(null);
    const item = index.createItem({ reference: " KIT-1 ", description: "hygiene kits", quantity: 200n, plan: ["Warehouse", " Point A "] });
    expect(item.id).toBe(itemId("KIT-1"));
    expect(item.descriptionHash).toBe(hashJson({ reference: "KIT-1", description: "hygiene kits", quantity: "200" }));
    expect(item.plan).toEqual(["Warehouse", "Point A"]);
    expect(index.createItem({ reference: "KIT-1", description: "x", quantity: 1n, plan: [] })).toBe(item);
    expect(index.locationLabel(locationHash("Point A"))).toBe("Point A");
    expect(index.locationLabel(locationHash("elsewhere"))).toBeNull();
  });

  it("persists items and locations", () => {
    const dir = mkdtempSync(join(tmpdir(), "faltkedja-supply-"));
    try {
      const file = join(dir, "supply.json");
      const index = new SupplyIndex(file);
      const item = index.createItem({ reference: "KIT-2", description: "blankets", quantity: 50n, plan: [] });
      const location = index.addLocation("Warehouse Malmö");
      const reloaded = new SupplyIndex(file);
      expect(reloaded.findByReference("KIT-2")).toEqual(item);
      expect(reloaded.locationLabel(location.hash)).toBe("Warehouse Malmö");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
