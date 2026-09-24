// Role badge: a two letter code chip in ink plus the role name, read from the ledger.
// Used in the header, on module headers, in the confirm dialog and on role gates.
import { ROLE_LABELS, type RoleName } from "@/lib/roles";

export const ROLE_CODES: Record<RoleName, string> = {
  admin: "AD",
  communicator: "CM",
  logistics: "LG",
  programme: "PR",
  partnerSociety: "PS",
};

export function RoleBadge({ role, compact = false }: { role: RoleName; compact?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-md border border-line-strong bg-surface font-medium text-ink ${compact ? "h-6 pl-[3px] pr-2 text-xs" : "h-[30px] pl-1 pr-2.5 text-sm"}`}
    >
      <span className={`inline-flex items-center justify-center rounded-sm bg-navy font-mono font-semibold tracking-[0.04em] text-paper ${compact ? "h-[18px] min-w-6 text-[10px]" : "h-[22px] min-w-7 text-[11px]"}`}>
        {ROLE_CODES[role]}
      </span>
      {ROLE_LABELS[role]}
    </span>
  );
}
