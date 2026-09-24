"use client";
// The single gate before any ledger write. It lists exactly what will be recorded, names
// the role that signs, and needs an explicit click. Closing it without confirming sends
// nothing. Escape cancels unless the write is already in flight.
import { Clock } from "lucide-react";
import { useEffect, useRef } from "react";
import { LedgerMarker } from "./LedgerMarker";
import { RoleBadge } from "./RoleBadge";
import type { RoleName } from "@/lib/roles";

export type ConfirmDialogProps = {
  open: boolean;
  title: string;
  role: RoleName;
  lines: Array<{ label: string; value: string }>;
  busy?: boolean;
  description?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({ open, title, role, lines, busy, description, onConfirm, onCancel }: ConfirmDialogProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!open) return;
    titleRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="float rise-in w-full max-w-[560px] overflow-hidden rounded-lg bg-surface">
        <div className="px-5 pt-5">
          <LedgerMarker kind="ledger" label="Public ledger write" />
          <h2 id="confirm-title" ref={titleRef} tabIndex={-1} className="t-h2 mt-2.5 outline-none">
            {title}
          </h2>
          <p className="mt-1.5 text-[13px] leading-[23px] text-ink-2">
            {description ?? "This will be written to the public ledger and cannot be deleted."}
          </p>
        </div>
        <dl className="ruled mx-5 mt-4 border-t border-line">
          <div className="kv items-center">
            <dt>Signing role</dt>
            <dd>
              <RoleBadge role={role} compact />
            </dd>
          </div>
          {lines.map((line) => (
            <div key={line.label} className="kv">
              <dt>{line.label}</dt>
              <dd className={/^0x[0-9a-fA-F]{64}$/.test(line.value) ? "font-mono text-[13px] leading-5" : /^[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(line.value) ? "font-mono text-[15px] font-medium tracking-[0.06em]" : ""}>{line.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 flex justify-end gap-2.5 border-t border-line bg-paper px-5 py-3">
          <button type="button" onClick={onCancel} disabled={busy} className="btn btn-secondary">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} className="btn btn-primary">
            {busy ? <Clock size={16} strokeWidth={1.75} aria-hidden /> : null}
            {busy ? "Signing and sending" : "Confirm and sign"}
          </button>
        </div>
      </div>
    </div>
  );
}
