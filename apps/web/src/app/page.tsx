// Home: a photo hero with the one sentence that matters, an about statement with the
// numbers of the prototype, the four principles, the modules as photo cards, and a dark
// call to action for the public verifier. Wording follows the ToR and the product
// definition; nothing here claims more than the prototype does.
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { RoleBadge } from "@/components/RoleBadge";
import { deployment } from "@/lib/deployment";
import { MODULES } from "@/lib/modules";

const PHOTOS = ["/img/comfort.jpg", "/img/secondhand.jpg", "/img/supply.jpg", "/img/riverside.jpg", "/img/volunteers.jpg"];

const PRINCIPLES = [
  ["01", "Public ledger", "Proofs are anchored on a public ledger. They cannot be deleted and anyone can verify them without contacting SRC."],
  ["02", "Identity off-chain", "Recipient identity, names and locations of individuals never go on-chain. They live in the identity layer, behind a hash."],
  ["03", "Human confirmation", "Every ledger write passes one confirm dialog that shows exactly what will be recorded and which role signs."],
  ["04", "AI as suggestion", "Every AI output is labelled as a suggestion. A person checks it; nothing is published until they confirm."],
];

export default function HomePage() {
  return (
    <div className="space-y-20 sm:space-y-28">
      <section className="photo-panel min-h-[560px] sm:min-h-[640px]">
        <img src="/img/volunteers.jpg" alt="" className="object-[center_55%]" />
        <div className="content flex min-h-[560px] flex-col justify-end p-6 sm:min-h-[640px] sm:p-12 lg:p-16">
          <span className="section-label on-dark">
            Phase 1 prototype<span className="hidden sm:inline"> · Base Sepolia testnet</span>
          </span>
          <h1 className="t-hero mt-5 max-w-[14ch] text-white">Every official record, verifiable without asking us.</h1>
          <p className="mt-5 max-w-[520px] text-base leading-6 text-white/85">
            Fältkedja tests blockchain against four operational problems of the Swedish Red Cross, so that SRC can say yes or no
            to blockchain as a work stream with evidence.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/verify" className="btn btn-paper btn-lg rounded-full">
              Verify a record
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-paper">
                <ArrowUpRight size={14} strokeWidth={2} aria-hidden />
              </span>
            </Link>
            <Link href="/messages" className="btn btn-lg rounded-full border-white/40 bg-white/10 text-white hover:bg-white/20">
              Open the platform
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <div>
          <span className="section-label">About</span>
          <p className="t-statement mt-6 text-ink">
            One prototype platform. Four problems from the Terms of Reference. Every design decision on data protection and
            humanitarian principles written down as it is made.
          </p>
        </div>
        <div className="flex flex-col justify-between gap-8">
          <p className="text-sm leading-[22px] text-ink-2">
            Staff draft and decide on paper: warm, editable, private. A few things are ledger: ruled, numbered, permanent. The
            interface makes the moment something crosses from paper to ledger unmistakable.
          </p>
          <dl className="grid grid-cols-2 gap-6">
            {[
              ["4", "problems from the ToR, section 2"],
              ["6", "contracts live on Base Sepolia"],
              ["5", "roles, read from the ledger"],
              ["1", "public verifier, no login"],
            ].map(([n, label]) => (
              <div key={label} className="border-t border-ink pt-3">
                <dt className="t-stat">{n}</dt>
                <dd className="mt-1 text-[13px] leading-[18px] text-muted">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="grid gap-6 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4">
        {PRINCIPLES.map(([n, title, text]) => (
          <div key={n}>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-xs text-muted">{n}.</span>
              <h3 className="t-h3">{title}</h3>
            </div>
            <p className="mt-2 text-[13px] leading-5 text-ink-2">{text}</p>
          </div>
        ))}
      </section>

      <section>
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="section-label">Modules</span>
            <h2 className="t-display mt-4">Eight tabs, one public verifier.</h2>
          </div>
          <p className="max-w-[380px] text-sm leading-[22px] text-ink-2">Four modules answer the ToR problems. Three keep the stream itself honest: the portfolio, the pro bono board, the reports.</p>
        </div>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m, i) => (
            <li key={m.slug}>
              <Link href={`/${m.slug}`} className="card lift block overflow-hidden rounded-[var(--fk-radius-xl)] text-ink no-underline">
                <div className="relative aspect-[4/3] overflow-hidden bg-sunken">
                  {m.tor ? <img src={PHOTOS[i % PHOTOS.length]} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 bg-ink" />}
                  {!m.tor ? (
                    <div className="absolute inset-0 flex items-end p-5 text-paper">
                      <span className="t-display text-paper/90">{String(i + 1).padStart(2, "0")}</span>
                    </div>
                  ) : null}
                </div>
                <div className="p-5">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                    <span>{m.tor ? `ToR ${m.tor}` : "beyond the ToR"}</span>
                    <span aria-hidden>·</span>
                    <span>step {m.step}</span>
                  </div>
                  <h3 className="t-h2 mt-2">{m.title}</h3>
                  <p className="mt-1.5 text-sm leading-5 text-ink-2">{m.summary}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    {m.writeRoles.map((r) => (
                      <RoleBadge key={r} role={r} compact />
                    ))}
                    <span className="ml-auto inline-flex items-center gap-1 text-[13px] font-medium text-ink">
                      Open
                      <ArrowRight size={14} strokeWidth={1.75} aria-hidden />
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="photo-panel min-h-[360px]">
        <img src="/img/secondhand.jpg" alt="" className="object-[center_40%]" />
        <div className="content flex min-h-[360px] flex-col justify-center gap-6 p-8 sm:flex-row sm:items-center sm:justify-between sm:p-12">
          <div className="max-w-[560px]">
            <span className="section-label on-dark">Public verifier</span>
            <h2 className="t-display mt-4 text-white">Received a message? Check it in seconds.</h2>
            <p className="mt-3 text-base leading-6 text-white/85">Paste the text or type the eight character code. Authentic, revoked or not found, with the signing role and time. No login, nothing you paste is stored.</p>
          </div>
          <Link href="/verify" className="btn btn-paper btn-lg shrink-0 rounded-full">
            Open the verifier
            <ArrowUpRight size={16} strokeWidth={2} aria-hidden />
          </Link>
        </div>
      </section>

      <p className="font-mono text-xs text-muted">
        Contracts on Base Sepolia, chain {deployment.chainId}. Roles registry {deployment.roles}.
      </p>
    </div>
  );
}
