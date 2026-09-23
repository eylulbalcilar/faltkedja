// Off-chain index for Supply Trail: the item record behind each on-chain item, the labels
// behind location hashes, and the planned route the AI compares with the actual custody
// chain. Everything here is about kits, boxes and sites; there is no personal data.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { keccak256, stringToBytes, type Hex } from "viem";
import { hashJson } from "../cash/hash.js";

export type ItemRecord = {
  id: Hex;
  reference: string;
  description: string;
  quantity: string;
  descriptionHash: Hex;
  /// Planned custody stops as location labels, in order, warehouse first.
  plan: string[];
  createdAt: string;
};

export type LocationRecord = { hash: Hex; label: string };

type Stored = { items: ItemRecord[]; locations: LocationRecord[] };

/// Item id from the logistics reference, so one reference maps to one item.
export function itemId(reference: string): Hex {
  return keccak256(stringToBytes(reference.trim()));
}

/// Location hash from its label. Locations are warehouses and distribution points.
export function locationHash(label: string): Hex {
  return hashJson({ location: label.trim() });
}

export class SupplyIndex {
  private readonly items = new Map<string, ItemRecord>();
  private readonly locations = new Map<string, LocationRecord>();

  constructor(private readonly file: string | null) {
    if (file && existsSync(file)) {
      const stored = JSON.parse(readFileSync(file, "utf8")) as Stored;
      for (const i of stored.items) this.items.set(i.id.toLowerCase(), i);
      for (const l of stored.locations) this.locations.set(l.hash.toLowerCase(), l);
    }
  }

  /// Creates the item record and the hash logistics signs into registerItem. Idempotent.
  createItem(input: { reference: string; description: string; quantity: bigint; plan: string[] }): ItemRecord {
    const id = itemId(input.reference);
    const existing = this.items.get(id.toLowerCase());
    if (existing) return existing;
    const record: ItemRecord = {
      id,
      reference: input.reference.trim(),
      description: input.description,
      quantity: input.quantity.toString(),
      descriptionHash: hashJson({ reference: input.reference.trim(), description: input.description, quantity: input.quantity.toString() }),
      plan: input.plan.map((p) => p.trim()).filter(Boolean),
      createdAt: new Date().toISOString(),
    };
    for (const label of record.plan) this.addLocation(label);
    this.items.set(id.toLowerCase(), record);
    this.persist();
    return record;
  }

  getItem(id: Hex): ItemRecord | undefined {
    return this.items.get(id.toLowerCase());
  }

  findByReference(reference: string): ItemRecord | undefined {
    return this.getItem(itemId(reference));
  }

  listItems(): ItemRecord[] {
    return [...this.items.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /// Registers a location label so its hash can be shown as text later.
  addLocation(label: string): LocationRecord {
    const record: LocationRecord = { hash: locationHash(label), label: label.trim() };
    if (!this.locations.has(record.hash.toLowerCase())) {
      this.locations.set(record.hash.toLowerCase(), record);
      this.persist();
    }
    return record;
  }

  locationLabel(hash: Hex): string | null {
    return this.locations.get(hash.toLowerCase())?.label ?? null;
  }

  private persist(): void {
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    const stored: Stored = { items: this.listItems(), locations: [...this.locations.values()] };
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(stored, null, 2));
    renameSync(tmp, this.file);
  }
}
