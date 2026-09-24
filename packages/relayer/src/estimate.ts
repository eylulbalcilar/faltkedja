// Turns recorded gas into an energy and CO2 estimate. Every number here is a stated
// assumption with its source and the date it was read, not a measurement of this
// platform: the ToR asks for a documented answer to the environmental cost question, so
// the assumptions are written down where they are used and repeated in
// docs/mvp-report.md. Re-read the sources before a go or no-go decision.
import type { FootprintEntry } from "./footprint.js";

export const ASSUMPTIONS = {
  /// Ethereum after the Merge uses about 2,601 MWh a year (Crypto Carbon Ratings Institute,
  /// bottom-up study, the figure ethereum.org cites; read 2026-09-24). Divided by the gas the
  /// network processed over the last day, measured on 2026-09-24 by sampling 40 blocks across
  /// the day from a public node (average 31.4 million gas per block, 7,139 blocks a day,
  /// about 224 billion gas a day, 81.8 trillion a year), one unit of L1 gas is about
  /// 0.0000318 Wh. A Base transaction's share of Ethereum is the L1 data gas in its receipt.
  l1WhPerGas: 3.1797e-05,
  /// When a receipt carries no L1 figure, the average L1 data gas of this deployment's own
  /// receipts is assumed (4,687 units over 33 transactions on 2026-09-24).
  defaultL1GasPerTx: 4687,
  /// The Base sequencer set is assumed to draw about 1.5 kW of hardware (no published
  /// figure; the platform's own assumption) and served about 125 user operations a second
  /// over the past day (L2BEAT, read 2026-09-24), about 10.8 million a day, so one L2
  /// transaction is about 0.0033 Wh.
  l2WhPerTx: 0.00333,
  /// Global average carbon intensity of electricity, 445 g CO2 per kWh in 2024
  /// (International Energy Agency, Electricity 2025; forecast 400 by 2027), used because
  /// node operators sit in many countries.
  gramsCo2PerWh: 0.445,
  /// Reference points, widely cited orders of magnitude, for reading the numbers:
  /// a plain email about 1 Wh, a card payment about 1.5 Wh.
  emailWh: 1,
  cardPaymentWh: 1.5,
} as const;

export type Estimate = {
  count: number;
  wattHours: number;
  gramsCo2: number;
  wattHoursPerTx: number;
  equivalentEmails: number;
  equivalentCardPayments: number;
  entriesWithL1Data: number;
};

/// Energy for one transaction: its L2 share plus its L1 data share.
export function estimateEntryWh(e: Pick<FootprintEntry, "l1GasUsed">): number {
  const l1Gas = e.l1GasUsed !== null ? Number(e.l1GasUsed) : ASSUMPTIONS.defaultL1GasPerTx;
  return ASSUMPTIONS.l2WhPerTx + l1Gas * ASSUMPTIONS.l1WhPerGas;
}

export function estimate(entries: FootprintEntry[]): Estimate {
  const wattHours = entries.reduce((acc, e) => acc + estimateEntryWh(e), 0);
  const count = entries.length;
  return {
    count,
    wattHours: round(wattHours),
    gramsCo2: round(wattHours * ASSUMPTIONS.gramsCo2PerWh),
    wattHoursPerTx: count ? round(wattHours / count) : 0,
    equivalentEmails: round(wattHours / ASSUMPTIONS.emailWh),
    equivalentCardPayments: round(wattHours / ASSUMPTIONS.cardPaymentWh),
    entriesWithL1Data: entries.filter((e) => e.l1GasUsed !== null).length,
  };
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}
