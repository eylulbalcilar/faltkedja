// Status pill: an icon plus a word, always. The pill shape is reserved for status, so a
// rounded capsule anywhere in the product means "this is a state". Colour is paired with
// an icon and a word so the meaning survives grey scale.
import { Ban, Check, Circle, CircleDot, Clock, Search, ShieldCheck, type LucideIcon } from "lucide-react";

export type PillTone = "ok" | "bad" | "warn" | "neutral";

const TONE_CLASS: Record<PillTone, string> = {
  ok: "bg-ok-tint border-ok-line text-ok",
  bad: "bg-bad-tint border-bad-line text-bad",
  warn: "bg-warn-tint border-warn-line text-warn",
  neutral: "bg-sunken border-line-strong text-ink-2",
};

/// Every status string the product uses, mapped to tone, icon and the word shown.
const STATUS: Record<string, { tone: PillTone; icon: LucideIcon; label: string }> = {
  authentic: { tone: "ok", icon: ShieldCheck, label: "Authentic" },
  revoked: { tone: "bad", icon: Ban, label: "Revoked" },
  not_found: { tone: "neutral", icon: Search, label: "Not found" },
  active: { tone: "ok", icon: Check, label: "Active" },
  not_yet_valid: { tone: "warn", icon: Clock, label: "Not yet valid" },
  expired: { tone: "warn", icon: Clock, label: "Expired" },
  withdrawn: { tone: "bad", icon: Ban, label: "Withdrawn" },
  pending: { tone: "warn", icon: Clock, label: "Pending" },
  accepted: { tone: "ok", icon: Check, label: "Accepted" },
  cancelled: { tone: "bad", icon: Ban, label: "Cancelled" },
  found: { tone: "ok", icon: Check, label: "Found" },
  assessed: { tone: "neutral", icon: Circle, label: "Assessed" },
  building: { tone: "neutral", icon: CircleDot, label: "Building" },
  testing: { tone: "neutral", icon: CircleDot, label: "Testing" },
  validated: { tone: "ok", icon: Check, label: "Validated" },
  invalidated: { tone: "bad", icon: Ban, label: "Invalidated" },
  go: { tone: "ok", icon: Check, label: "Go" },
  no_go: { tone: "bad", icon: Ban, label: "No go" },
  open: { tone: "neutral", icon: Circle, label: "Open" },
  matched: { tone: "warn", icon: Clock, label: "Matched" },
  in_progress: { tone: "neutral", icon: CircleDot, label: "In progress" },
  done: { tone: "ok", icon: Check, label: "Done" },
  verified: { tone: "ok", icon: ShieldCheck, label: "Verified" },
  invalid: { tone: "bad", icon: Ban, label: "Invalid" },
  not_verifiable: { tone: "warn", icon: Clock, label: "Not verifiable" },
  none: { tone: "neutral", icon: Circle, label: "No signature" },
};

export function StatusPill({ status, label }: { status: string; label?: string }) {
  const s = STATUS[status] ?? { tone: "neutral" as PillTone, icon: Circle, label: status.replace(/_/g, " ") };
  const Icon = s.icon;
  return (
    <span className={`inline-flex h-[26px] items-center gap-1.5 whitespace-nowrap rounded-full border pl-2 pr-2.5 text-[13px] font-medium ${TONE_CLASS[s.tone]}`}>
      <Icon size={14} strokeWidth={1.75} aria-hidden />
      {label ?? s.label}
    </span>
  );
}
