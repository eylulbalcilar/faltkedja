// Home: a photo hero with the one sentence that matters, why the platform exists with the
// four promises it keeps, the modules as photo cards, and a dark call to action for the
// public verifier. Nothing here claims more than the platform does.
import { ArrowRight, ArrowUpRight, Globe, Lock, PenLine, Sparkles } from "lucide-react";
import Link from "next/link";
import { RoleBadge } from "@/components/RoleBadge";
import { deployment } from "@/lib/deployment";
import { MODULES } from "@/lib/modules";

// Card photos in module order (messages, cash, supply, white flag, portfolio, pro bono,
// reporting, admin); the cover and the call to action use the two sharpest files.
const PHOTOS = ["/img/care.jpg", "/img/delegate.jpg", "/img/warehouse.jpg", "/img/riverside.jpg", "/img/comfort.jpg", "/img/volunteers.jpg", "/img/field.jpg", "/img/supplies.jpg"];

// Why the platform exists, said once, plus the four promises it keeps. Each promise is a
// design decision that is already built, not an aspiration.
const PROMISES = [
  [PenLine, "Signed by a person", "Every record is signed by the Red Cross role responsible for it, on their own device. No anonymous writes, no back office edits."],
  [Lock, "Nothing personal on the ledger", "The ledger holds a fingerprint of the record and the time. Names, texts and bank details stay with the Red Cross."],
  [Globe, "Open to anyone", "Partners, donors, journalists and the public verify a record without an account and without asking us."],
  [Sparkles, "AI only suggests", "Drafts, checks and translations are labelled as suggestions. Nothing is published until a person confirms it."],
] as const;

export default function HomePage() {
  return (
    <div className="space-y-20 sm:space-y-28">
      {/* Full-bleed cover: spans the viewport edge to edge and runs under the floating header. */}
      <section className="photo-panel is-light full-bleed -mt-6 min-h-[640px] rounded-none sm:-mt-8 sm:min-h-[760px]">
        <img src="/img/stretcher.jpg" alt="" className="object-[center_40%]" />
        <div className="content mx-auto flex min-h-[640px] max-w-[var(--fk-max-content)] flex-col justify-end px-3 pb-10 pt-32 sm:min-h-[760px] sm:px-6 sm:pb-16 sm:pt-40">
          <span className="section-label on-dark">
            Swedish Red Cross<span className="hidden sm:inline"> · Verified records</span>
          </span>
          <h1 className="t-hero mt-5 max-w-[14ch] text-white">Every official record, verifiable without asking us.</h1>
          <p className="mt-5 max-w-[520px] text-base leading-6 text-white/85">
            Fältkedja gives the Swedish Red Cross one place to sign official messages, follow cash and supplies to the people they
            are meant for, and register protected sites, so anyone can check a record without asking us.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/verify" className="btn btn-paper btn-lg rounded-full">
              Verify a record
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-white">
                <ArrowUpRight size={14} strokeWidth={2} aria-hidden />
              </span>
            </Link>
            <Link href="/messages" className="btn btn-lg rounded-full border-white/40 bg-white/10 text-white hover:bg-white/20">
              Open the platform
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <div>
          <span className="section-label">Why Fältkedja</span>
          <h2 className="t-display mt-5 text-[36px] leading-[1.08] sm:text-[44px]">Trust you can check, not just promise.</h2>
          <p className="mt-5 max-w-[var(--fk-max-reading)] text-base leading-7 text-ink-2">
            In a crisis the Swedish Red Cross sends messages, moves cash and supplies and places people under protection.
            Until now, proving that any of it really happened meant a phone call and someone&apos;s word. Fältkedja records
            each of those moments on a public ledger the moment it happens, signed by the person responsible, so the proof
            stands on its own.
          </p>
          <Link href="/verify" className="btn btn-navy btn-lg mt-8 rounded-full">
            Check a record now
            <ArrowUpRight size={16} strokeWidth={2} aria-hidden />
          </Link>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {PROMISES.map(([Icon, title, text]) => (
            <li key={title} className="card lift p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-navy text-white">
                <Icon size={20} strokeWidth={1.75} aria-hidden />
              </span>
              <h3 className="t-h2 mt-5">{title}</h3>
              <p className="mt-2 text-sm leading-[22px] text-ink-2">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m, i) => (
            <li key={m.slug}>
              <Link href={`/${m.slug}`} className="card lift block overflow-hidden rounded-[var(--fk-radius-xl)] text-ink no-underline">
                <div className="relative aspect-[4/3] overflow-hidden bg-sunken">
                  <img src={PHOTOS[i % PHOTOS.length]} alt="" className="absolute inset-0 h-full w-full object-cover" />
                </div>
                <div className="p-5">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                    <span>{m.group}</span>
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
        <img src="/img/secondhand.jpg" alt="" className="object-[center_35%]" />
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
        Records on a public test network, chain {deployment.chainId}. Roles registry {deployment.roles}.
      </p>
    </div>
  );
}
