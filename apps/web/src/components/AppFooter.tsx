// Dark footer: the logo on a paper tile (the emblem is never recoloured), what the
// platform is, links to the modules and the public verifier, and the test network note.
import Link from "next/link";
import { MODULES } from "@/lib/modules";
import { Wordmark } from "./Wordmark";

const VERIFY = [
  { href: "/verify", label: "Check a message" },
  { href: "/verify", label: "Check a cash distribution" },
  { href: "/verify", label: "Check a supply item" },
  { href: "/verify", label: "Check a protection notification" },
];

export function AppFooter() {
  return (
    <footer className="px-3 pb-3 pt-16 sm:px-6">
      <div className="dark-block mx-auto max-w-[var(--fk-max-content)] px-6 py-10 sm:px-10 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)]">
          <div>
            <div className="inline-flex items-center gap-4 rounded-xl bg-paper px-4 py-3">
              <img src="/srk-logo-footer.svg" alt="Svenska Röda Korset, Swedish Red Cross" className="block h-8 w-auto" />
            </div>
            <div className="mt-6">
              <Wordmark tone="dark" className="text-[34px]" />
            </div>
            <p className="mt-2 max-w-[360px] text-sm leading-[22px] text-paper/70">
              Verified records for the Swedish Red Cross: official messages, cash assistance, supply logistics and protected sites.
            </p>
          </div>
          <div>
            <div className="t-label text-paper/60">Modules</div>
            <ul className="mt-3 space-y-2 text-sm">
              {MODULES.map((m) => (
                <li key={m.slug}>
                  <Link href={`/${m.slug}`} className="text-paper/85 no-underline hover:text-paper">
                    {m.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="t-label text-paper/60">Public verifier</div>
            <ul className="mt-3 space-y-2 text-sm">
              {VERIFY.map((v) => (
                <li key={v.label}>
                  <Link href={v.href} className="text-paper/85 no-underline hover:text-paper">
                    {v.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="t-label text-paper/60">Where the records live</div>
            <p className="mt-3 text-sm leading-[22px] text-paper/70">
              Proofs are anchored on a public ledger. Recipient identity, message texts and documents stay off-chain. Every AI output is a suggestion; nothing is written without a person confirming.
            </p>
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-paper/15 pt-5 text-[13px] text-paper/60">
          <span>Swedish Red Cross.</span>
          <span className="font-mono text-xs">Test network: no production systems, no beneficiary data.</span>
        </div>
      </div>
    </footer>
  );
}
