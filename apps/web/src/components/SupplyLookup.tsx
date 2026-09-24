"use client";
// Public lookup of a supply item by reference or id: its custody history with locations.
import { useState } from "react";
import { supplyApi, ZERO_ADDRESS, type ItemView } from "@/lib/supplyApi";
import { formatChainTime } from "@/lib/verifyInput";
import { InlineError } from "./Feedback";

export function SupplyLookup() {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<ItemView | null>(null);

  async function lookup() {
    setBusy(true);
    setError(null);
    setView(null);
    try {
      setView(await supplyApi.get(key.trim()));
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
        className="flex gap-2 card p-4"
      >
        <input value={key} onChange={(e) => setKey(e.target.value)} placeholder="Item reference or id" className="input flex-1" />
        <button type="submit" disabled={busy || !key.trim()} className="btn btn-primary">
          {busy ? "Looking up" : "Look up"}
        </button>
      </form>
      <InlineError message={error} />
      {view ? (
        <div className="card p-4 text-sm">
          <p className="font-medium">
            {view.reference} <span className="text-muted">{view.description}, quantity {view.quantity}</span>
          </p>
          <p className="text-xs text-muted">
            {view.registered ? `Registered on the ledger ${formatChainTime(view.registeredAt)}. ` : "Not registered on the ledger. "}
            Custodian {view.custodian}
            {view.pendingCustodian !== ZERO_ADDRESS ? `, pending hand over to ${view.pendingCustodian}` : ""}.
          </p>
          <ol className="mt-2 space-y-1">
            {view.transfers.map((t) => (
              <li key={t.index} className="flex justify-between border-t border-line pt-1">
                <span>
                  {t.index + 1}. {t.location ?? "unknown location"} <span className="text-xs text-muted">{formatChainTime(t.handedOverAt)}</span>
                </span>
                <span className="text-xs">{t.status}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
