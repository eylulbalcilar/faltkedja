"use client";
// Wraps a write action: renders its children only when the session holds one of the
// required roles, otherwise explains which role is needed. Reading is never gated.
import { useSession } from "@/lib/session";
import { hasAnyRole, type RoleName } from "@/lib/roles";
import { RoleBadge } from "./RoleBadge";

export function RequireRole({ roles, children }: { roles: RoleName[]; children: React.ReactNode }) {
  const session = useSession();
  if (!session.address) {
    return <p className="text-sm text-muted">Log in with a key that holds a role to write here.</p>;
  }
  if (session.loading) return <p className="text-sm text-muted">Reading roles.</p>;
  if (!hasAnyRole(session.roles, roles)) {
    return (
      <p className="flex flex-wrap items-center gap-1 text-sm text-muted">
        Writing here needs {roles.map((r) => <RoleBadge key={r} role={r} />)}. Your key does not hold it.
      </p>
    );
  }
  return <>{children}</>;
}
