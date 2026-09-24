// Public verifier: open to everyone, no login. Messages now; cash steps, supply custody
// and protection notifications are added as their modules are built.
import { CashLookup } from "@/components/CashLookup";
import { SupplyLookup } from "@/components/SupplyLookup";
import { WhiteFlagLookup } from "@/components/WhiteFlagLookup";
import { VerifierForm } from "@/components/VerifierForm";

export default function VerifyPage() {
  return (
    <section className="mx-auto max-w-[var(--fk-max-verifier)]">
      <div className="font-mono text-xs font-medium uppercase tracking-[0.06em] text-muted">No login. Nothing you paste is stored.</div>
      <h1 className="t-display mt-2.5">Public verifier</h1>
      <p className="mt-2 text-sm leading-[22px] text-ink-2">
        Check a record without contacting SRC: a message that claims to come from the Swedish Red Cross, the steps of a
        cash distribution, the custody of a supply item, or whether a site, team or convoy was under registered
        protection at a given time.
      </p>
      <div className="mt-8 space-y-10">
        <div>
          <h2 className="t-h2 mb-3 border-b border-ink pb-2">Message</h2>
          <VerifierForm />
        </div>
        <div>
          <h2 className="t-h2 mb-3 border-b border-ink pb-2">Cash distribution</h2>
          <CashLookup />
        </div>
        <div>
          <h2 className="t-h2 mb-3 border-b border-ink pb-2">Supply item</h2>
          <SupplyLookup />
        </div>
        <div>
          <h2 className="t-h2 mb-3 border-b border-ink pb-2">Protection notification</h2>
          <WhiteFlagLookup />
        </div>
      </div>
    </section>
  );
}
