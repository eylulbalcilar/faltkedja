// Footprint persistence and the energy estimate. The estimate test pins the arithmetic
// to the stated assumptions so a change in an assumption shows up as a test change.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ASSUMPTIONS, estimate, estimateEntryWh } from "../src/estimate.js";
import { Footprint } from "../src/footprint.js";

const TX_A = "0x1111111111111111111111111111111111111111111111111111111111111111" as const;
const TX_B = "0x2222222222222222222222222222222222222222222222222222222222222222" as const;

describe("Footprint", () => {
  let dir: string | null = null;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = null;
  });

  it("records once per hash, sums per module and survives a restart", () => {
    dir = mkdtempSync(join(tmpdir(), "footprint-"));
    const file = join(dir, "footprint.json");
    const fp = new Footprint(file);
    fp.record({ txHash: TX_A, module: "messages", gasUsed: 100n, effectiveGasPrice: 2n, l1GasUsed: 500n, l1FeeWei: 7n, blockNumber: 10n });
    fp.record({ txHash: TX_A, module: "messages", gasUsed: 999n, effectiveGasPrice: 2n });
    fp.record({ txHash: TX_B, module: "roles", gasUsed: 50n, effectiveGasPrice: 3n });
    fp.setScannedToBlock(12n);

    const again = new Footprint(file);
    expect(again.totals()).toEqual({ count: 2, totalGasUsed: 150n, totalFeeWei: 350n, totalL1GasUsed: 500n, totalL1FeeWei: 7n });
    expect(again.byModule().messages.count).toBe(1);
    expect(again.byModule().roles.totalFeeWei).toBe(150n);
    expect(again.getScannedToBlock()).toBe(12n);
    expect(again.has(TX_B.toUpperCase())).toBe(true);
    expect(again.list()[0].blockNumber).toBe(10n);
  });

  it("keeps everything in memory when no file is given", () => {
    const fp = new Footprint(null);
    fp.record({ txHash: TX_A, module: "cashTrail", gasUsed: 1n, effectiveGasPrice: 1n });
    expect(fp.totals().count).toBe(1);
    expect(fp.getScannedToBlock()).toBeNull();
  });
});

describe("estimate", () => {
  it("adds the L2 share and the L1 data share per transaction", () => {
    expect(estimateEntryWh({ l1GasUsed: 1000n })).toBeCloseTo(ASSUMPTIONS.l2WhPerTx + 1000 * ASSUMPTIONS.l1WhPerGas, 9);
    expect(estimateEntryWh({ l1GasUsed: null })).toBeCloseTo(ASSUMPTIONS.l2WhPerTx + ASSUMPTIONS.defaultL1GasPerTx * ASSUMPTIONS.l1WhPerGas, 9);
  });

  it("sums, converts to CO2 and gives reference points", () => {
    const fp = new Footprint(null);
    fp.record({ txHash: TX_A, module: "messages", gasUsed: 1n, effectiveGasPrice: 1n, l1GasUsed: 2000n });
    fp.record({ txHash: TX_B, module: "messages", gasUsed: 1n, effectiveGasPrice: 1n });
    const e = estimate(fp.list());
    const expectedWh = 2 * ASSUMPTIONS.l2WhPerTx + (2000 + ASSUMPTIONS.defaultL1GasPerTx) * ASSUMPTIONS.l1WhPerGas;
    expect(e.count).toBe(2);
    expect(e.wattHours).toBeCloseTo(expectedWh, 3);
    expect(e.gramsCo2).toBeCloseTo(expectedWh * ASSUMPTIONS.gramsCo2PerWh, 3);
    expect(e.wattHoursPerTx).toBeCloseTo(expectedWh / 2, 3);
    expect(e.equivalentEmails).toBeCloseTo(expectedWh / ASSUMPTIONS.emailWh, 3);
    expect(e.entriesWithL1Data).toBe(1);
    expect(estimate([]).wattHoursPerTx).toBe(0);
  });
});
