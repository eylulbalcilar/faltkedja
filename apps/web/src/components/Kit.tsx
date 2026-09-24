// Working kit for the module pages. Every tab is built from the same few pieces so the
// pages read as one product: a numbered section heading, a panel with a header, a form
// field with a mono label, an entry row that can be selected, tag chips, score dots and
// a strip of counters.
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { StatusPill } from "./StatusPill";

/// Section heading: a mono number and kicker above the title, an optional count and an
/// optional action on the right, ruled underneath.
export function SectionHeading({ num, title, count, action }: { num: string; title: string; count?: number; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-line pb-3">
      <div>
        <div className="kicker">
          {num}
          {count !== undefined ? ` · ${count}` : ""}
        </div>
        <h2 className="t-h2 mt-1">{title}</h2>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/// Panel: a card with a titled header (kicker above the title) and a padded body.
export function Panel({ title, kicker, actions, children }: { title: string; kicker?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          {kicker ? <div className="kicker">{kicker}</div> : null}
          <h3 className="text-[15px] font-semibold leading-5 text-ink">{title}</h3>
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      <div className="panel-body text-sm">{children}</div>
    </div>
  );
}

/// Form field: mono label, the control, an optional hint under it.
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="f-label">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs leading-4 text-muted">{hint}</span> : null}
    </label>
  );
}

/// Entry row: one selectable item in a list. Code in mono on the left, title, a meta
/// line, optional tags and status, a chevron on the right.
export function EntryRow({
  selected = false,
  onClick,
  code,
  title,
  meta,
  tags,
  status,
  aside,
}: {
  selected?: boolean;
  onClick: () => void;
  code?: string;
  title: string;
  meta?: ReactNode;
  tags?: string[];
  status?: string;
  aside?: ReactNode;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} className={`entry ${selected ? "is-selected" : ""}`}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {code ? <span className="font-mono text-xs font-medium tracking-[0.02em] text-accent-text">{code}</span> : null}
            <span className="text-[15px] font-semibold leading-5 text-ink">{title}</span>
          </div>
          {meta ? <div className="mt-1 text-[13px] leading-5 text-ink-2">{meta}</div> : null}
          {tags?.length || status ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {status ? <StatusPill status={status} /> : null}
              {tags?.map((t) => (
                <span key={t} className="tag">
                  {t}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2 self-center">
          {aside ? <span className="kicker">{aside}</span> : null}
          <ChevronRight size={16} strokeWidth={1.75} className={selected ? "text-accent" : "text-muted"} aria-hidden />
        </div>
      </div>
    </button>
  );
}

/// Tag chip for skills, routes and other short lists.
export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}

/// Score dots: value out of max, filled dots for the score and the number beside them.
export function Dots({ value, max = 5, label }: { value: number | null; max?: number; label?: string }) {
  const filled = value === null ? 0 : Math.round(value);
  return (
    <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
      {label ? <span>{label}</span> : null}
      <span className="dots" aria-hidden>
        {Array.from({ length: max }).map((_, i) => (
          <i key={i} className={i < filled ? "on" : ""} />
        ))}
      </span>
      <span>{value === null ? "not scored" : `${value}/${max}`}</span>
    </span>
  );
}

/// Stat strip: counters side by side with rules between them.
export function StatStrip({ children, columns }: { children: ReactNode; columns: number }) {
  return (
    <div className="stat-strip" style={{ "--cols": columns } as React.CSSProperties}>
      {children}
    </div>
  );
}

/// One counter in a stat strip.
export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="stat">
      <div className="kicker">{label}</div>
      <div className="stat-value">{value}</div>
      {sub ? <div className="mt-1 text-xs leading-4 text-muted">{sub}</div> : null}
    </div>
  );
}
