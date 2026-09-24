// The Fältkedja wordmark: a heavy geometric face, navy with a red umlaut on paper, white
// with a light red umlaut on navy. Text, not an image, so it scales with its container.
// The emblem of the Swedish Red Cross is never part of it.
export function Wordmark({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  const ink = tone === "dark" ? "text-white" : "text-navy";
  const red = tone === "dark" ? "var(--fk-mark-red-on-dark)" : "var(--fk-mark-red)";
  return (
    <span className={`inline-block whitespace-nowrap font-[var(--font-wordmark)] font-extrabold leading-none tracking-[-0.045em] ${ink} ${className}`} aria-label="Fältkedja">
      F<span style={{ color: red }}>ä</span>ltkedja
    </span>
  );
}

/// Square mark for favicons and small places: navy tile with the red umlaut letter.
export function Mark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center justify-center rounded-[22%] bg-navy font-[var(--font-wordmark)] font-extrabold leading-none ${className}`} aria-hidden>
      <span style={{ color: "var(--fk-mark-red-on-dark)" }}>ä</span>
    </span>
  );
}
