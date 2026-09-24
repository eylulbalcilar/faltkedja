"use client";
// Role gate: sits directly above the form it gates. When the session key does not hold
// one of the required roles, a notice explains which role is needed and the form stays
// visible but inert, so people can see what the role would let them do. Reading is never
// gated.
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
    ? `No key in this browser. Create or import a key that holds the ${need} role to write here.`
    : session.loading
      ? "Reading roles from the ledger."
      : `Your key ${session.address.slice(0, 6)}…${session.address.slice(-4)} does not hold it. You can read everything on this page. Ask an SRC admin to grant the role, then refresh.`;

  return (
    <div className="space-y-3">
      <div className="flex gap-3.5 rounded-lg border border-warn-line bg-warn-tint px-[18px] py-4 text-ink">
        <span className="pt-0.5 text-warn">
          <Lock size={20} strokeWidth={1.75} aria-hidden />
        </span>
        <div className="flex-1">
          <div className="text-[13px] font-semibold">Writing here needs the {need} role.</div>
          <div className="mt-0.5 text-[13px] leading-5 text-ink-2">{message}</div>
        </div>
        {session.address ? (
          <button type="button" onClick={() => void session.refreshRoles()} className="btn btn-secondary self-center border-warn-line">
            <RefreshCw size={16} strokeWidth={1.75} aria-hidden />
            Refresh roles
          </button>
        ) : null}
      </div>
      <div inert aria-hidden>
        {children}
      </div>
    </div>
  );
}
