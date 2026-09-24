"use client";
// Role gate: sits directly above the form it gates. When the session key does not hold
// one of the required roles, a compact dashed strip says which role is needed and the
// form stays visible but inert, so people can see what the role would let them do.
// Reading is never gated.
import { Lock, RefreshCw } from "lucide-react";
import { useSession } from "@/lib/session";
import { hasAnyRole, ROLE_LABELS, type RoleName } from "@/lib/roles";

export function RequireRole({ roles, children, hideWhenGated = false }: { roles: RoleName[]; children: React.ReactNode; hideWhenGated?: boolean }) {
  const session = useSession();
  const held = !!session.address && !session.loading && hasAnyRole(session.roles, roles);
  if (held) return <>{children}</>;
  if (hideWhenGated) return null;

  const need = roles.map((r) => ROLE_LABELS[r]).join(" or ");
  const message = !session.address
    ? "No key in this browser yet. Use the wallet button in the header."
    : session.loading
      ? "Reading roles from the ledger."
      : `Your key ${session.address.slice(0, 6)}…${session.address.slice(-4)} does not hold it. Ask an SRC admin to grant it, then refresh.`;

  return (
    <div className="space-y-3">
      <div className="gate" role="note">
        <span className="text-warn">
          <Lock size={15} strokeWidth={1.75} aria-hidden />
        </span>
        <span className="min-w-0 flex-1 leading-[18px]">
          <span className="font-semibold text-ink">Needs the {need} role.</span> {message}
        </span>
        {session.address ? (
          <button type="button" onClick={() => void session.refreshRoles()} className="btn btn-quiet h-7 min-h-0 rounded-full px-2.5 text-xs" aria-label="Refresh roles">
            <RefreshCw size={14} strokeWidth={1.75} aria-hidden />
            Refresh
          </button>
        ) : null}
      </div>
      <div inert aria-hidden>
        {children}
      </div>
    </div>
  );
}
