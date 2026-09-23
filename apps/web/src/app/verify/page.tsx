// Public verifier: open to everyone, no login. Step 5 fills this with the lookup of a
// message, a cash step, a supply custody transfer or a protection notification.
export default function VerifyPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Public verifier</h1>
      <p className="mt-1 max-w-3xl text-sm text-muted">
        Check whether a message, a cash distribution step, a supply item custody transfer or a protection notification
        is recorded, from this one screen, without contacting SRC. No login.
      </p>
      <div className="mt-6 rounded border border-dashed border-line bg-surface p-6 text-sm text-muted">
        Built in step 5 of the order of work, starting with verified messages by hash or short code.
      </div>
    </section>
  );
}
