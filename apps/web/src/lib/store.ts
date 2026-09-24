// Server-side JSON store for the off-chain modules (Problem Portfolio, Pro Bono Board,
// Reporting). One file per collection under apps/web/data, created from the matching
// seed file in apps/web/seed on first use. Files are small, so every call reads the
// file; writes are atomic (temp file, then rename). Nothing here is ever on-chain.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

export type WithId = { id: string };

export class JsonCollection<T extends WithId> {
  constructor(
    private readonly file: string,
    private readonly seedFile: string | null = null,
  ) {}

  private load(): T[] {
    if (existsSync(this.file)) return JSON.parse(readFileSync(this.file, "utf8")) as T[];
    if (this.seedFile && existsSync(this.seedFile)) return JSON.parse(readFileSync(this.seedFile, "utf8")) as T[];
    return [];
  }

  private save(items: T[]): void {
    mkdirSync(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(items, null, 2));
    renameSync(tmp, this.file);
  }

  list(): T[] {
    return this.load();
  }

  get(id: string): T | undefined {
    return this.load().find((i) => i.id === id);
  }

  /// Replaces the item with the same id or appends it, then persists.
  upsert(item: T): T {
    const items = this.load();
    const index = items.findIndex((i) => i.id === item.id);
    if (index === -1) items.push(item);
    else items[index] = item;
    this.save(items);
    return item;
  }

  remove(id: string): boolean {
    const items = this.load();
    const next = items.filter((i) => i.id !== id);
    if (next.length === items.length) return false;
    this.save(next);
    return true;
  }
}

/// Where the data and seed folders are. WEB_DATA_DIR lets tests and deployments move the
/// data folder; the seed folder always sits next to the app.
export function dataDir(): string {
  return process.env.WEB_DATA_DIR ? resolve(process.env.WEB_DATA_DIR) : resolve(process.cwd(), "data");
}

export function collection<T extends WithId>(name: string): JsonCollection<T> {
  return new JsonCollection<T>(resolve(dataDir(), `${name}.json`), resolve(process.cwd(), "seed", `${name}.json`));
}
