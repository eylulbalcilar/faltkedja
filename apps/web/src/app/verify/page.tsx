// Public verifier: open to everyone, no login. Messages now; cash steps, supply custody
// and protection notifications are added as their modules are built.
import { VerifierForm } from "@/components/VerifierForm";

export default function VerifyPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Public verifier</h1>
      <p className="mt-1 max-w-3xl text-sm text-muted">
        Check whether a message that claims to come from the Swedish Red Cross is authentic, without contacting SRC.
        Cash distribution steps, supply item custody and protection notifications will be checkable from this same
        screen as those modules are built.
      </p>
      <div className="mt-6 max-w-3xl">
        <VerifierForm />
      </div>
    </section>
  );
}
