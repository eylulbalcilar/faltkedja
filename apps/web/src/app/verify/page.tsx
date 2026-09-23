// Public verifier: open to everyone, no login. Messages now; cash steps, supply custody
// and protection notifications are added as their modules are built.
import { CashLookup } from "@/components/CashLookup";
import { SupplyLookup } from "@/components/SupplyLookup";
import { WhiteFlagLookup } from "@/components/WhiteFlagLookup";
import { VerifierForm } from "@/components/VerifierForm";

export default function VerifyPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Public verifier</h1>
      <p className="mt-1 max-w-3xl text-sm text-muted">
        Check a record without contacting SRC: a message that claims to come from the Swedish Red Cross, the steps of a
        cash distribution, the custody of a supply item, or whether a site, team or convoy was under registered
        protection at a given time.
      </p>
      <div className="mt-6 max-w-3xl space-y-8">
        <div>
          <h2 className="mb-2 text-lg font-semibold">Message</h2>
          <VerifierForm />
        </div>
        <div>
          <h2 className="mb-2 text-lg font-semibold">Cash distribution</h2>
          <CashLookup />
        </div>
        <div>
          <h2 className="mb-2 text-lg font-semibold">Supply item</h2>
          <SupplyLookup />
        </div>
        <div>
          <h2 className="mb-2 text-lg font-semibold">Protection notification</h2>
          <WhiteFlagLookup />
        </div>
      </div>
    </section>
  );
}
