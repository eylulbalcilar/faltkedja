// The three markers of the concept: a filled square for what is on the public ledger, a
// hollow square for what is held off-chain, a dashed square for a draft not yet written.
// They work in grey scale, so no meaning depends on colour alone.
export type MarkerKind = "ledger" | "offchain" | "draft";

const LABEL: Record<MarkerKind, string> = { ledger: "On ledger", offchain: "Off-chain", draft: "Draft, not written" };

export function LedgerMarker({ kind, label, className = "" }: { kind: MarkerKind; label?: string; className?: string }) {
  const frame =
    kind === "ledger" ? "border-accent-line bg-accent-tint text-accent-text" : "border-line-strong bg-surface text-ink-2";
  const square = kind === "ledger" ? "bg-accent" : kind === "offchain" ? "border-[1.5px] border-ink-2" : "border-[1.5px] border-dashed border-ink-2";
  return (
    <span className={`inline-flex h-6 items-center gap-[7px] whitespace-nowrap rounded-md border px-2 font-mono text-xs font-medium ${frame} ${className}`}>
      <span className={`h-2 w-2 ${square}`} aria-hidden />
      {label ?? LABEL[kind]}
    </span>
  );
}
