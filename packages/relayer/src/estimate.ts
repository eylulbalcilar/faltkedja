// Turns recorded gas into an energy and CO2 estimate. Every number here is a stated
// working assumption, not a measurement: the ToR asks for a documented answer to the
// environmental cost question, so the assumptions are written down where they are used
// and repeated in docs/mvp-report.md. They are to be replaced with the current figures
// from the sources named before the go/no-go decision.
import type { FootprintEntry } from "./footprint.js";

export const ASSUMPTIONS = {
  /// Ethereum after the Merge uses roughly 2,600 MWh a year (Crypto Carbon Ratings
  /// Institute) over roughly 39 trillion units of gas a year, so one unit of L1 gas
  /// costs about 0.000066 Wh. Base posts its data to Ethereum, and a Base transaction's
  /// share of that is its L1 data gas as reported in the receipt.
  l1WhPerGas: 0.000066,
  /// When a receipt carries no L1 figure, a typical small Base transaction is assumed
  /// to carry about 2,500 units of L1 data gas.
  defaultL1GasPerTx: 2500,
  /// The Base sequencer set is assumed to draw about 1.5 kW of hardware and to serve
  /// about 7 million transactions a day, so one L2 transaction costs about 0.005 Wh.
  l2WhPerTx: 0.005,
  /// Global average carbon intensity of electricity, about 0.45 kg CO2 per kWh
  /// (International Energy Agency), used because node operators sit in many countries.
  gramsCo2PerWh: 0.45,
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
