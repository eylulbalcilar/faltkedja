// Records the gas and fee of every relayed transaction. This is the raw data for the
// environmental counter (ToR criterion 4): the admin dashboard turns gas into an energy
// estimate later. Kept in memory for the prototype; a restart clears it.

export type FootprintEntry = {
  txHash: `0x${string}`;
  module: string;
  gasUsed: bigint;
  effectiveGasPrice: bigint;
  feeWei: bigint;
  recordedAt: string;
};

export type FootprintTotals = {
  count: number;
  totalGasUsed: bigint;
  totalFeeWei: bigint;
};

export class Footprint {
  private readonly entries: FootprintEntry[] = [];

  /// Adds one transaction. Called by the relayer after the receipt arrives.
  record(entry: Omit<FootprintEntry, "feeWei" | "recordedAt">): FootprintEntry {
    const full: FootprintEntry = {
      ...entry,
      feeWei: entry.gasUsed * entry.effectiveGasPrice,
      recordedAt: new Date().toISOString(),
    };
    this.entries.push(full);
    return full;
  }

  /// All entries, oldest first.
  list(): FootprintEntry[] {
    return [...this.entries];
  }

  /// Sums for the dashboard counter.
  totals(): FootprintTotals {
    return this.entries.reduce<FootprintTotals>(
      (acc, e) => ({
        count: acc.count + 1,
        totalGasUsed: acc.totalGasUsed + e.gasUsed,
        totalFeeWei: acc.totalFeeWei + e.feeWei,
      }),
      { count: 0, totalGasUsed: 0n, totalFeeWei: 0n },
    );
  }
}
