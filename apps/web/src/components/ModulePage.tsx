// Shared frame for a module tab: title, ToR reference, who may write, and the body.
// Until a module is built (steps 5 to 10) the body is a short placeholder.
import { RoleBadge } from "./RoleBadge";
import { RequireRole } from "./RequireRole";
import type { ModuleDef } from "@/lib/modules";

export function ModulePage({ module, children }: { module: ModuleDef; children?: React.ReactNode }) {
  return (
    <section>
      <header className="mb-4">
        <h1 className="text-2xl font-semibold">{module.title}</h1>
        <p className="mt-1 text-sm text-muted">
          {module.tor ? `ToR ${module.tor}. ` : "Beyond the ToR. "}
          {module.summary}
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-1 text-xs text-muted">
          Writes by {module.writeRoles.map((r) => <RoleBadge key={r} role={r} />)}
        </p>
      </header>
      {children ?? (
        <div className="rounded border border-dashed border-line bg-surface p-6 text-sm text-muted">
          <p>This module is built in step {module.step} of the order of work.</p>
          <div className="mt-3">
            <RequireRole roles={module.writeRoles}>
              <p className="text-ok">Your key holds a role that can write here once the module is built.</p>
            </RequireRole>
          </div>
        </div>
      )}
    </section>
  );
}
