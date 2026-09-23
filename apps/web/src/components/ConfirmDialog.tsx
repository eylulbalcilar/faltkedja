"use client";
// The one gate every on-chain write passes through. It lists exactly what will be
// recorded, names the role that signs, and needs an explicit click. Closing it without
// confirming sends nothing.
import { RoleBadge } from "./RoleBadge";
import type { RoleName } from "@/lib/roles";

export type ConfirmDialogProps = {
  open: boolean;
  title: string;
  role: RoleName;
  lines: Array<{ label: string; value: string }>;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({ open, title, role, lines, busy, onConfirm, onCancel }: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div className="w-full max-w-lg rounded-lg border border-line bg-surface p-5 shadow-lg">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted">
          This will be written to the public ledger and cannot be deleted. Signing as <RoleBadge role={role} />.
        </p>
        <dl className="mt-4 space-y-2">
          {lines.map((line) => (
            <div key={line.label} className="grid grid-cols-3 gap-2 text-sm">
              <dt className="text-muted">{line.label}</dt>
              <dd className="col-span-2 break-all font-mono">{line.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={busy} className="rounded border border-line px-3 py-1.5 text-sm">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="rounded bg-accent px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {busy ? "Signing and sending" : "Confirm and sign"}
          </button>
        </div>
      </div>
    </div>
  );
}
