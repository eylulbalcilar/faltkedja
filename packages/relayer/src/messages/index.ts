// Off-chain index of published messages: the official text behind each on-chain hash,
// keyed by hash and by short code. The ledger proves a hash; this index lets a reader
// who only has a short code find the text, and lets the web app list what SRC has
// published. Kept as one JSON file for the prototype.
//
// Only texts whose hash is already published on-chain are accepted (checked by the
// route), so nobody can attach a text to a hash SRC never signed. Official crisis
// messages are public by nature and contain no personal data.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Hex } from "viem";
import { messageHash, normaliseShortCode, shortCode } from "./hash.js";

export type MessageEntry = {
  hash: Hex;
  shortCode: string;
  text: string;
  language: string;
  recordedAt: string;
};

export class MessageIndex {
  private readonly byHash = new Map<string, MessageEntry>();
  private readonly byCode = new Map<string, MessageEntry>();

  /// `file` is where entries are persisted. Null keeps everything in memory (tests).
  constructor(private readonly file: string | null) {
    if (file && existsSync(file)) {
      const entries = JSON.parse(readFileSync(file, "utf8")) as MessageEntry[];
      for (const entry of entries) this.put(entry);
    }
  }

  /// Records a text. The hash is computed here, never trusted from the client.
  add(text: string, language: string): MessageEntry {
    const hash = messageHash(text);
    const existing = this.byHash.get(hash);
    if (existing) return existing;
    const entry: MessageEntry = {
      hash,
      shortCode: shortCode(hash),
      text,
      language,
      recordedAt: new Date().toISOString(),
    };
    this.put(entry);
    this.persist();
    return entry;
  }

  get(hash: Hex): MessageEntry | undefined {
    return this.byHash.get(hash.toLowerCase());
  }

  getByShortCode(code: string): MessageEntry | undefined {
    return this.byCode.get(normaliseShortCode(code));
  }

  /// Newest first.
  list(): MessageEntry[] {
    return [...this.byHash.values()].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  }

  private put(entry: MessageEntry): void {
    this.byHash.set(entry.hash.toLowerCase(), entry);
    this.byCode.set(entry.shortCode, entry);
  }

  /// Writes the whole index atomically: temp file, then rename.
  private persist(): void {
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.list(), null, 2));
    renameSync(tmp, this.file);
  }
}
