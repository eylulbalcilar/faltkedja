// A ruled ledger of events: index, type, actor, UTC time, value, detail. Used for cash
// distribution steps and supply custody transfers. An optional last line names what is
// expected next.
import type { ReactNode } from "react";
import { LedgerMarker } from "./LedgerMarker";

export type TimelineEntry = {
  index: string;
  type: string;
  actor?: string;
  detail?: ReactNode;
  amount?: string;
  time?: string;
  offChain?: boolean;
  trailing?: ReactNode;
  isNew?: boolean;
};

export function Timeline({ entries, next, empty = "Nothing recorded yet." }: { entries: TimelineEntry[]; next?: string; empty?: string }) {
  return (
    <div className="card ruled">
      {entries.length === 0 ? <div className="px-5 py-4 text-sm text-muted">{empty}</div> : null}
      {entries.map((e) => (
        <div key={e.index} className={`grid grid-cols-[48px_minmax(0,1fr)_auto] gap-4 px-5 py-3.5 ${e.isNew ? "row-new" : ""}`}>
          <span className="font-mono text-[13px] leading-[22px] text-muted">{e.index}</span>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[13px] font-semibold">{e.type}</span>
              {e.actor ? <span className="font-mono text-xs text-muted">by {e.actor}</span> : null}
              {e.trailing}
            </div>
            {e.detail ? <div className="mt-0.5 text-sm leading-5 text-ink-2">{e.detail}</div> : null}
            {e.offChain ? <LedgerMarker kind="offchain" label="Off-chain record held in the identity layer" className="mt-2 border-0 bg-transparent px-0" /> : null}
          </div>
          <div className="text-right">
            {e.amount ? <div className="font-mono text-sm font-medium leading-[22px]">{e.amount}</div> : null}
            {e.time ? <div className="font-mono text-xs leading-4 text-muted">{e.time}</div> : null}
          </div>
        </div>
      ))}
      {next ? (
        <div className="flex items-center gap-2 px-5 py-3.5 text-sm text-muted">
          <span className="h-2.5 w-2.5 border-[1.5px] border-dashed border-line-strong" aria-hidden />
          {next}
        </div>
      ) : null}
    </div>
  );
}
