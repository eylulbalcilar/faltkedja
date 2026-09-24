// Home: what the platform is, the three markers that carry the concept, the modules as a
// ruled list with their ToR reference and write roles, and how verification works.
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { LedgerMarker } from "@/components/LedgerMarker";
import { RoleBadge } from "@/components/RoleBadge";
import { deployment } from "@/lib/deployment";
import { MODULES } from "@/lib/modules";

export default function HomePage() {
  return (
    <div className="space-y-12">
      <section className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <div className="font-mono text-xs font-medium uppercase tracking-[0.06em] text-muted">Swedish Red Cross · Phase 1 prototype</div>
          <h1 className="t-display mt-2.5">One prototype platform, four SRC problems.</h1>
          <p className="mt-4 max-w-[var(--fk-max-reading)] text-sm leading-[22px] text-ink-2">
            Fältkedja tests blockchain against the problems in the Terms of Reference, section 2, so that SRC can say yes or no to
            blockchain as a work stream with evidence. Staff draft and decide on paper: warm, editable, private. A few things are
            ledger: ruled, numbered, permanent. The interface makes the moment something crosses from paper to ledger unmistakable.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/verify" className="btn btn-ink">
              Verify a record
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden />
            </Link>
            <Link href="/messages" className="btn btn-secondary">
              Open Verified Messages
            </Link>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
          <div className="card p-4">
            <LedgerMarker kind="ledger" />
            <p className="mt-3 text-sm leading-5 text-ink-2">Anchored on a public ledger, cannot be deleted. Hashes, addresses, amounts and times. Never a person.</p>
          </div>
          <div className="card p-4">
            <LedgerMarker kind="offchain" />
            <p className="mt-3 text-sm leading-5 text-ink-2">Held in the identity layer or the app. Recipient identity, message text, documents. Recipient identity stays off-chain.</p>
          </div>
          <div className="rounded-lg border-[1.5px] border-dashed border-ai-line bg-ai-tint p-4">
            <span className="font-mono text-[13px] font-medium text-ai">AI suggestion</span>
            <p className="mt-3 text-sm leading-5 text-ai">Dashed edge, cool tint. Unfinished by design. A person checks it; nothing is written until they confirm.</p>
          </div>
        </div>
      </section>

      <section>
        <div className="flex items-baseline justify-between border-b border-ink pb-3">
          <h2 className="t-h2">Modules</h2>
          <span className="font-mono text-xs text-muted">{MODULES.length} tabs, one public verifier</span>
        </div>
        <ol className="ruled">
          {MODULES.map((m, i) => (
            <li key={m.slug}>
              <Link href={`/${m.slug}`} className="grid grid-cols-[48px_minmax(0,1fr)] gap-4 py-4 text-ink no-underline transition-colors hover:bg-surface sm:grid-cols-[48px_minmax(0,1fr)_auto]">
                <span className="font-mono text-[13px] leading-[22px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-[15px] font-semibold">{m.title}</span>
                    <span className="font-mono text-xs text-muted">{m.tor ? `ToR ${m.tor}` : "beyond the ToR"}</span>
                  </div>
                  <p className="mt-0.5 max-w-[var(--fk-max-reading)] text-sm leading-5 text-ink-2">{m.summary}</p>
                </div>
                <div className="flex flex-wrap items-start gap-1.5 sm:justify-end">
                  {m.writeRoles.map((r) => (
                    <RoleBadge key={r} role={r} compact />
                  ))}
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        {[
          ["01", "Someone signs", "A staff member with a role signs in the browser. The relayer pays the gas; the ledger records the signer, not the relayer."],
          ["02", "The ledger keeps the proof", "Only a hash, an address, an amount or a time goes on the public ledger. What it means stays in SRC's own records."],
          ["03", "Anyone verifies", "A reader pastes the message or types the short code on the public verifier. Authentic, revoked or not found, in seconds, without contacting SRC."],
        ].map(([n, title, text]) => (
          <div key={n} className="border-t border-ink pt-4">
            <div className="font-mono text-xs text-muted">{n}</div>
            <h3 className="t-h3 mt-1">{title}</h3>
            <p className="mt-1 text-sm leading-5 text-ink-2">{text}</p>
          </div>
        ))}
      </section>

      <p className="font-mono text-xs text-muted">
        Contracts on Base Sepolia, chain {deployment.chainId}. Roles registry {deployment.roles}.
      </p>
    </div>
  );
}
