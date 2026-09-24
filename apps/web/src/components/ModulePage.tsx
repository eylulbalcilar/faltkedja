// Shared frame for a module tab: a section label with the ToR reference, the title in
// display type, the summary at reading width, the roles that write, then the body.
// Until a module is built the body is an empty state.
import { PenLine } from "lucide-react";
import { EmptyState } from "./Feedback";
import { RoleBadge } from "./RoleBadge";
import type { ModuleDef } from "@/lib/modules";

export function ModulePage({ module, children }: { module: ModuleDef; children?: React.ReactNode }) {
  return (
    <section>
      <header className="mb-8 grid gap-6 border-b border-line pb-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
        <div>
          <span className="section-label">{module.tor ? `ToR ${module.tor}` : "Beyond the ToR"}</span>
          <h1 className="t-display mt-4 text-[40px] leading-[1.05] sm:text-[48px]">{module.title}</h1>
        </div>
        <div>
          <p className="max-w-[var(--fk-max-reading)] text-sm leading-[22px] text-ink-2">{module.summary}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted">Writes by</span>
            {module.writeRoles.map((r) => (
              <RoleBadge key={r} role={r} compact />
            ))}
          </div>
        </div>
      </header>
      {children ?? <EmptyState icon={PenLine} title={`Built in step ${module.step}`} text="This module is next in the order of work. Its tab, roles and scope are already fixed." />}
    </section>
  );
}
