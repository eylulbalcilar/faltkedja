// Progress of one relayed write as three determinate steps: signed in the browser, sent
// to the relayer, recorded on-chain. No spinners, no looping. Gas is shown on every write
// because it feeds the environmental counter.
import { ExternalLink } from "lucide-react";
import type { RelayResult } from "@/lib/relayer";

export type TxState =
  | { kind: "idle" }
  | { kind: "signing" }
  | { kind: "relaying" }
  | { kind: "confirmed"; result: RelayResult }
  | { kind: "error"; message: string };

const EXPLORER = "https://sepolia.basescan.org/tx/";

type StepState = "done" | "now" | "todo" | "ok" | "bad";

function Step({ label, state }: { label: string; state: StepState }) {
  const square =
    state === "done" ? "bg-ink border-ink" : state === "ok" ? "bg-ok border-ok" : state === "bad" ? "bg-bad border-bad" : state === "now" ? "bg-warn-tint border-warn" : "border-line-strong";
  const text = state === "todo" ? "text-muted" : "text-ink";
  const weight = state === "now" || state === "ok" || state === "bad" ? "font-semibold" : "";
  return (
    <div className={`flex min-h-[30px] items-center gap-2.5 text-sm ${text} ${weight}`}>
      <span className={`h-2.5 w-2.5 shrink-0 border-[1.5px] ${square}`} aria-hidden />
      {label}
    </div>
  );
}

export function TxStatus({ state }: { state: TxState }) {
  if (state.kind === "idle") return null;
  const steps: Array<[string, StepState]> =
    state.kind === "signing"
      ? [["Signing in browser", "now"], ["Sent to relayer", "todo"], ["Recorded on-chain", "todo"]]
      : state.kind === "relaying"
        ? [["Signed in browser", "done"], ["Sent to relayer", "now"], ["Recorded on-chain", "todo"]]
        : state.kind === "confirmed"
          ? [["Signed in browser", "done"], ["Sent to relayer", "done"], ["Recorded on-chain", "ok"]]
          : [["Signed in browser", "done"], ["Sent to relayer", "done"], ["Not recorded", "bad"]];
  const frame = state.kind === "confirmed" ? "border-ok-line" : state.kind === "error" ? "border-bad-line" : "border-line";
  return (
    <div className={`card rise-in p-4 ${frame}`} role="status" aria-live="polite">
      <div className="t-label font-mono normal-case tracking-normal">{state.kind === "confirmed" ? "recorded" : state.kind === "error" ? "not recorded" : state.kind}</div>
      <div className="mt-2">
        {steps.map(([label, s]) => (
          <Step key={label} label={label} state={s} />
        ))}
      </div>
      <div className={`mt-3 border-t border-line pt-3 font-mono text-xs leading-[19px] ${state.kind === "error" ? "text-bad" : state.kind === "confirmed" ? "text-ink" : "text-muted"}`}>
        {state.kind === "signing" ? (
          <>
            Waiting for the browser signature.
            <br />
            No gas needed for this step.
          </>
        ) : null}
        {state.kind === "relaying" ? (
          <>
            Relayer accepted the request.
            <br />
            Usually under 10 s on testnet.
          </>
        ) : null}
        {state.kind === "confirmed" ? (
          <>
            <a href={`${EXPLORER}${state.result.txHash}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
              tx {state.result.txHash.slice(0, 10)}…{state.result.txHash.slice(-4)}
              <ExternalLink size={12} strokeWidth={1.75} aria-hidden />
            </a>{" "}
            · block {state.result.blockNumber}
            <br />
            gas used {state.result.gasUsed}. Anyone can now verify it.
          </>
        ) : null}
        {state.kind === "error" ? (
          <>
            {state.message}
            <br />
            Nothing was written. gas used 0
          </>
        ) : null}
      </div>
    </div>
  );
}
