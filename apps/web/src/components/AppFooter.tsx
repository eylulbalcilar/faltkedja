// Dark footer: the logo on a paper tile (the emblem is never recoloured), what the
// platform is, links to the modules and the documents, and the testnet note.
import Link from "next/link";
import { MODULES } from "@/lib/modules";

const DOCS = [
  { href: "https://github.com/eylulbalcilar/faltkedja/blob/main/docs/tor.md", label: "Terms of Reference" },
  { href: "https://github.com/eylulbalcilar/faltkedja/blob/main/docs/mvp-report.md", label: "MVP report" },
  { href: "https://github.com/eylulbalcilar/faltkedja/blob/main/docs/progress.md", label: "Progress" },
  { href: "https://github.com/eylulbalcilar/faltkedja", label: "Source code" },
];

export function AppFooter() {
  return (
    <footer className="px-3 pb-3 pt-16 sm:px-6">
      <div className="dark-block mx-auto max-w-[var(--fk-max-content)] px-6 py-10 sm:px-10 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)]">
          <div>
            <div className="inline-flex items-center gap-4 rounded-xl bg-paper px-4 py-3">
              <img src="/srk-logo-footer.svg" alt="Svenska Röda Korset, Swedish Red Cross" className="block h-6 w-auto" />
            </div>
            <div className="mt-5 text-2xl font-semibold tracking-[-0.02em]">Fältkedja</div>
            <p className="mt-2 max-w-[360px] text-sm leading-[22px] text-paper/70">
              SRC blockchain prototype platform. Phase 1 of the Blockchain Exploration and Validation Stream, October 2026 to March 2027.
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
            <div className="t-label text-paper/60">Documents</div>
            <ul className="mt-3 space-y-2 text-sm">
              {DOCS.map((d) => (
                <li key={d.href}>
                  <a href={d.href} target="_blank" rel="noreferrer" className="text-paper/85 no-underline hover:text-paper">
                    {d.label}
                  </a>
                </li>
              ))}
              <li>
                <Link href="/verify" className="text-paper/85 no-underline hover:text-paper">
                  Public verifier
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <div className="t-label text-paper/60">Where the records live</div>
            <p className="mt-3 text-sm leading-[22px] text-paper/70">
              Proofs are anchored on Base Sepolia, a public testnet. Recipient identity, message texts and documents stay off-chain. Every AI output is a suggestion; nothing is written without a person confirming.
            </p>
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-paper/15 pt-5 text-[13px] text-paper/60">
          <span>Swedish Red Cross, Blockchain Exploration and Validation Stream, Phase 1.</span>
          <span className="font-mono text-xs">Prototype on a public testnet: no production systems, no beneficiary data.</span>
        </div>
      </div>
    </footer>
  );
}
