"use client";
// Public lookup of a protection notification by reference or id, now or at a given
// moment: status, the notification text, and whether the legal identity signature
// checks out with the published public key. No login, no contact with SRC.
import { useState } from "react";
import { toUnixSeconds, whiteflagApi, ENTITY_LABELS, type NotificationView } from "@/lib/whiteflagApi";
import { formatChainTime } from "@/lib/verifyInput";
import { InlineError } from "./Feedback";
import { StatusPill } from "./StatusPill";

export function WhiteFlagLookup() {
  const [key, setKey] = useState("");
  const [atLocal, setAtLocal] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<NotificationView | null>(null);

  async function lookup() {
    setBusy(true);
    setError(null);
    setView(null);
    try {
      setView(await whiteflagApi.get(key.trim(), atLocal ? toUnixSeconds(atLocal) : undefined));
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
        className="flex flex-wrap gap-2 card p-4"
      >
        <input value={key} onChange={(e) => setKey(e.target.value)} placeholder="Notification reference or id" className="input flex-1" />
        <input type="datetime-local" value={atLocal} onChange={(e) => setAtLocal(e.target.value)} title="Status at this moment (empty for now)" className="input w-auto" />
        <button type="submit" disabled={busy || !key.trim()} className="btn btn-primary">
          {busy ? "Looking up" : "Look up"}
        </button>
      </form>
      <InlineError message={error} />
      {view ? (
        <div className="card p-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="font-medium">
              {view.reference}: {ENTITY_LABELS[view.entityType]} {view.entityLabel}
            </span>
            <StatusPill status={view.status} />
          </div>
          <p className="text-xs text-muted">{view.at === "now" ? "Status now." : `Status at ${formatChainTime(view.at)}.`}</p>
          <p className="mt-2 whitespace-pre-wrap">{view.document}</p>
          <p className="mt-1 text-xs text-muted">
            Valid {formatChainTime(view.validFrom)} to {view.validUntil === "0" ? "open-ended" : formatChainTime(view.validUntil)}.
            {view.registered ? ` Registered on the ledger ${formatChainTime(view.registeredAt)}.` : " Not registered on the ledger."}
            {view.withdrawnAt !== "0" ? ` Withdrawn ${formatChainTime(view.withdrawnAt)}.` : ""}
          </p>
          <p className="mt-1 text-xs">
            Legal identity signature: <StatusPill status={view.signatureCheck.state} />
            {view.signatureCheck.state === "verified" ? " Checked here with the identity's published public key; anyone can repeat this check." : null}
          </p>
        </div>
      ) : null}
    </div>
  );
}
