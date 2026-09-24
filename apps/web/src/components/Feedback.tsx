// Small feedback pieces of the system: data cards for counters, empty states, error and
// warning banners, and static skeletons (no shimmer; shapes match the rows they replace).
import { TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function DataCard({ label, value, sub, icon: Icon, mono = false }: { label: string; value: ReactNode; sub?: ReactNode; icon?: LucideIcon; mono?: boolean }) {
  return (
    <div className="card p-[18px]">
      <div className="t-label flex items-center gap-1.5">
        {Icon ? <Icon size={14} strokeWidth={1.75} aria-hidden /> : null}
        {label}
      </div>
      <div className={`mt-1.5 ${mono ? "font-mono text-2xl font-medium leading-[34px]" : "text-[26px] font-semibold leading-[34px] tracking-[-0.01em]"}`}>{value}</div>
      {sub ? <div className="text-[13px] text-muted">{sub}</div> : null}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon?: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line-strong p-8 text-center">
      {Icon ? (
        <div className="flex justify-center text-muted">
          <Icon size={24} strokeWidth={1.75} aria-hidden />
        </div>
      ) : null}
      <div className="mt-2 text-sm font-semibold">{title}</div>
      {text ? <div className="mx-auto mt-1 max-w-[300px] text-[13px] leading-5 text-ink-2">{text}</div> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function ErrorBanner({ title, text, tone = "bad" }: { title: string; text?: ReactNode; tone?: "bad" | "warn" }) {
  const frame = tone === "bad" ? "border-bad-line bg-bad-tint" : "border-warn-line bg-warn-tint";
  const icon = tone === "bad" ? "text-bad" : "text-warn";
  return (
    <div className={`flex gap-3 rounded-lg border px-4 py-3.5 ${frame}`} role="alert">
      <span className={`pt-0.5 ${icon}`}>
        <TriangleAlert size={18} strokeWidth={1.75} aria-hidden />
      </span>
      <div>
        <div className="text-[13px] font-semibold text-ink">{title}</div>
        {text ? <div className="text-[13px] leading-5 text-ink-2">{text}</div> : null}
      </div>
    </div>
  );
}

/// Shows an error string the way the product does: title "Not recorded" or "Could not
/// load", the message as the text. Renders nothing when there is no error.
export function InlineError({ message, title = "Something went wrong" }: { message: string | null; title?: string }) {
  if (!message) return null;
  return <ErrorBanner title={title} text={message} />;
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  const widths = ["70%", "55%", "64%", "48%", "60%"];
  return (
    <div className="card ruled" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3.5 px-4 py-3.5">
          <span className="h-3 w-7 rounded-sm bg-sunken" />
          <div className="flex-1">
            <div className="h-3 rounded-sm bg-sunken" style={{ width: widths[i % widths.length] }} />
            <div className="mt-2 h-2.5 w-2/5 rounded-sm bg-sunken" />
          </div>
          <span className="h-6 w-[72px] rounded-full bg-sunken" />
        </div>
      ))}
    </div>
  );
}
