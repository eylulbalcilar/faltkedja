// Records the gas and fee of every relayed transaction. This is the raw data for the
// environmental counter (the environmental footprint criterion): the estimate module turns gas into energy and
// CO2 figures and the admin dashboard shows them. Persisted to a JSON file so a restart
// keeps the history; null keeps it in memory for tests. Base is an OP Stack chain, so a
// receipt also carries the L1 data share (l1GasUsed, l1Fee) when the node reports it.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export type ModuleName = "messages" | "cashTrail" | "supplyTrail" | "whiteFlag" | "roles" | "forwarder" | "deploy";

export type FootprintEntry = {
  txHash: `0x${string}`;
  module: ModuleName;
  blockNumber: bigint | null;
  gasUsed: bigint;
  effectiveGasPrice: bigint;
  feeWei: bigint;
  l1GasUsed: bigint | null;
  l1FeeWei: bigint | null;
  recordedAt: string;
};

export type FootprintTotals = {
  count: number;
  totalGasUsed: bigint;
  totalFeeWei: bigint;
  totalL1GasUsed: bigint;
  totalL1FeeWei: bigint;
};

type Stored = {
  scannedToBlock: string | null;
  entries: Array<Record<string, string | null>>;
};

export class Footprint {
  private entries: FootprintEntry[] = [];
  /// Last block the chain scan (sync) covered, so the next scan continues from there.
  private scannedToBlock: bigint | null = null;

  constructor(private readonly file: string | null = null) {
    if (file && existsSync(file)) {
      const stored = JSON.parse(readFileSync(file, "utf8")) as Stored;
      this.scannedToBlock = stored.scannedToBlock ? BigInt(stored.scannedToBlock) : null;
      this.entries = stored.entries.map(fromStored);
    }
  }

  /// Adds one transaction. Called by the relayer after the receipt arrives and by the
  /// chain scan. A hash already recorded is ignored so a scan never double counts.
  record(entry: Omit<FootprintEntry, "feeWei" | "recordedAt" | "blockNumber" | "l1GasUsed" | "l1FeeWei"> & Partial<Pick<FootprintEntry, "blockNumber" | "l1GasUsed" | "l1FeeWei">>): FootprintEntry {
    const existing = this.entries.find((e) => e.txHash.toLowerCase() === entry.txHash.toLowerCase());
    if (existing) return existing;
    const full: FootprintEntry = {
      txHash: entry.txHash,
      module: entry.module,
      blockNumber: entry.blockNumber ?? null,
      gasUsed: entry.gasUsed,
      effectiveGasPrice: entry.effectiveGasPrice,
      feeWei: entry.gasUsed * entry.effectiveGasPrice,
      l1GasUsed: entry.l1GasUsed ?? null,
      l1FeeWei: entry.l1FeeWei ?? null,
      recordedAt: new Date().toISOString(),
    };
    this.entries.push(full);
    this.save();
    return full;
  }

  has(txHash: string): boolean {
    return this.entries.some((e) => e.txHash.toLowerCase() === txHash.toLowerCase());
  }

  /// All entries, oldest first.
  list(): FootprintEntry[] {
    return [...this.entries];
  }

  /// Sums for the dashboard counter.
  totals(): FootprintTotals {
    return sum(this.entries);
  }

  /// Sums per module, so the dashboard can show where the gas goes.
  byModule(): Record<string, FootprintTotals> {
    const out: Record<string, FootprintTotals> = {};
    for (const e of this.entries) out[e.module] = sum(this.entries.filter((x) => x.module === e.module));
    return out;
  }

  getScannedToBlock(): bigint | null {
    return this.scannedToBlock;
  }

  setScannedToBlock(block: bigint): void {
    this.scannedToBlock = block;
    this.save();
  }

  private save(): void {
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    const stored: Stored = {
      scannedToBlock: this.scannedToBlock?.toString() ?? null,
      entries: this.entries.map(toStored),
    };
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(stored, null, 2));
    renameSync(tmp, this.file);
  }
}

function sum(entries: FootprintEntry[]): FootprintTotals {
  return entries.reduce<FootprintTotals>(
    (acc, e) => ({
      count: acc.count + 1,
      totalGasUsed: acc.totalGasUsed + e.gasUsed,
      totalFeeWei: acc.totalFeeWei + e.feeWei,
      totalL1GasUsed: acc.totalL1GasUsed + (e.l1GasUsed ?? 0n),
      totalL1FeeWei: acc.totalL1FeeWei + (e.l1FeeWei ?? 0n),
    }),
    { count: 0, totalGasUsed: 0n, totalFeeWei: 0n, totalL1GasUsed: 0n, totalL1FeeWei: 0n },
  );
}

function toStored(e: FootprintEntry): Record<string, string | null> {
  return {
    txHash: e.txHash,
    module: e.module,
    blockNumber: e.blockNumber?.toString() ?? null,
    gasUsed: e.gasUsed.toString(),
    effectiveGasPrice: e.effectiveGasPrice.toString(),
    feeWei: e.feeWei.toString(),
    l1GasUsed: e.l1GasUsed?.toString() ?? null,
    l1FeeWei: e.l1FeeWei?.toString() ?? null,
    recordedAt: e.recordedAt,
  };
}

function fromStored(s: Record<string, string | null>): FootprintEntry {
  return {
    txHash: s.txHash as `0x${string}`,
    module: s.module as ModuleName,
    blockNumber: s.blockNumber ? BigInt(s.blockNumber) : null,
    gasUsed: BigInt(s.gasUsed ?? "0"),
    effectiveGasPrice: BigInt(s.effectiveGasPrice ?? "0"),
    feeWei: BigInt(s.feeWei ?? "0"),
    l1GasUsed: s.l1GasUsed ? BigInt(s.l1GasUsed) : null,
    l1FeeWei: s.l1FeeWei ? BigInt(s.l1FeeWei) : null,
    recordedAt: s.recordedAt ?? "",
  };
}
