// Shared frame for a module tab: ToR reference and write roles as a mono label line, the
// title in display type, the summary at reading width, then the body. Until a module is
// built the body is an empty state.
import { PenLine } from "lucide-react";
import { EmptyState } from "./Feedback";
import { RoleBadge } from "./RoleBadge";
import type { ModuleDef } from "@/lib/modules";

export function ModulePage({ module, children }: { module: ModuleDef; children?: React.ReactNode }) {
  return (
    <section>
      <header className="mb-6 border-b border-line pb-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="font-mono text-xs font-medium uppercase tracking-[0.06em] text-muted">{module.tor ? `ToR ${module.tor}` : "Beyond the ToR"}</span>
          <span className="text-xs text-muted">Writes by</span>
          {module.writeRoles.map((r) => (
            <RoleBadge key={r} role={r} compact />
          ))}
        </div>
        <h1 className="t-display mt-2.5">{module.title}</h1>
        <p className="mt-2 max-w-[var(--fk-max-reading)] text-sm leading-[22px] text-ink-2">{module.summary}</p>
      </header>
      {children ?? <EmptyState icon={PenLine} title={`Built in step ${module.step}`} text="This module is next in the order of work. Its tab, roles and scope are already fixed." />}
    </section>
  );
}
