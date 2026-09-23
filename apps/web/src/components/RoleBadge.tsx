// Small label for a role, used next to addresses and on module headers so a reader
// always sees which SRC role acted or is required.
import { ROLE_LABELS, type RoleName } from "@/lib/roles";

export function RoleBadge({ role }: { role: RoleName }) {
  return (
    <span className="inline-block rounded border border-line bg-surface px-2 py-0.5 text-xs font-medium text-ink">
      {ROLE_LABELS[role]}
    </span>
  );
}
