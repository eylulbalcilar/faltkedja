// Home: what the platform is and the list of modules with their ToR reference and
// build step, so a visitor sees the whole scope on one screen.
import Link from "next/link";
import { RoleBadge } from "@/components/RoleBadge";
import { MODULES } from "@/lib/modules";
import { deployment } from "@/lib/deployment";

export default function HomePage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">One prototype platform, four SRC problems</h1>
      <p className="mt-2 max-w-3xl text-sm text-muted">
        Fältkedja tests blockchain against the problems in the Terms of Reference, section 2, so that SRC can say yes or
        no to blockchain as a work stream with evidence. Every module is a tab. Anyone can verify a record on the public
        verifier without contacting SRC.
      </p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {MODULES.map((m) => (
          <li key={m.slug} className="rounded border border-line bg-surface p-4">
            <Link href={`/${m.slug}`} className="font-medium hover:underline">
              {m.title}
            </Link>
            <span className="ml-2 text-xs text-muted">{m.tor ? `ToR ${m.tor}` : "beyond the ToR"}</span>
            <p className="mt-1 text-sm text-muted">{m.summary}</p>
            <p className="mt-2 flex flex-wrap gap-1">
              {m.writeRoles.map((r) => (
                <RoleBadge key={r} role={r} />
              ))}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-xs text-muted">
        Contracts on Base Sepolia, chain {deployment.chainId}. Roles contract{" "}
        <code className="font-mono">{deployment.roles}</code>.
      </p>
    </section>
  );
}
