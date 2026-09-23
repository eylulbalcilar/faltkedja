"use client";
// Public lookup of a cash distribution by programme reference or id: the ledger's step
// list with public detail. No login. Recipient records are never shown.
import { useState } from "react";
import { cashApi, formatAmount, STEP_LABELS, type DistributionView } from "@/lib/cashApi";
import { formatChainTime } from "@/lib/verifyInput";

export function CashLookup() {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<DistributionView | null>(null);

  async function lookup() {
    setBusy(true);
    setError(null);
    setView(null);
    try {
      setView(await cashApi.get(key.trim()));
    } catch (e) {
      setError(e instanceof Error ? e.message : "lookup failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void lookup();
        }}
        className="flex gap-2 rounded border border-line bg-surface p-4"
      >
        <input value={key} onChange={(e) => setKey(e.target.value)} placeholder="Programme reference or distribution id" className="input flex-1" />
        <button type="submit" disabled={busy || !key.trim()} className="rounded bg-accent px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
          {busy ? "Looking up" : "Look up"}
        </button>
      </form>
      {error ? <p className="text-sm text-bad">{error}</p> : null}
      {view ? (
        <div className="rounded border border-line bg-surface p-4 text-sm">
          <p className="font-medium">
            {view.reference} <span className="text-muted">{view.currency}</span>
          </p>
          <p className="text-xs text-muted">{view.opened ? `Opened on the ledger ${formatChainTime(view.openedAt)}.` : "Not opened on the ledger."}</p>
          <ol className="mt-2 space-y-1">
            {view.steps.map((s) => (
              <li key={s.index} className="flex justify-between border-t border-line pt-1">
                <span>
                  {s.index}. {STEP_LABELS[s.stepType]} <span className="text-xs text-muted">{formatChainTime(s.recordedAt)}</span>
                </span>
                <span className="font-mono">{formatAmount(s.amount, view.currency)}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
