// Progress of one relayed write, from signing to confirmation, with the gas it used.
// The gas figure feeds the environmental counter, so it is shown on every write.
import type { RelayResult } from "@/lib/relayer";

export type TxState =
  | { kind: "idle" }
  | { kind: "signing" }
  | { kind: "relaying" }
  | { kind: "confirmed"; result: RelayResult }
  | { kind: "error"; message: string };

const EXPLORER = "https://sepolia.basescan.org/tx/";

export function TxStatus({ state }: { state: TxState }) {
  switch (state.kind) {
    case "idle":
      return null;
    case "signing":
      return <p className="text-sm text-muted">Signing in the browser, no gas needed.</p>;
    case "relaying":
      return <p className="text-sm text-muted">Sent to the relayer, waiting for the block.</p>;
    case "confirmed":
      return (
        <div className="rounded border border-ok/30 bg-ok-soft p-3 text-sm text-ok">
          <div className="font-semibold">Recorded on-chain.</div>
          <div className="mt-1 font-mono text-xs">
            <a href={`${EXPLORER}${state.result.txHash}`} target="_blank" rel="noreferrer" className="underline">
              {state.result.txHash}
            </a>
          </div>
          <div className="mt-1 text-xs">
            Block {state.result.blockNumber}, {state.result.gasUsed} gas.
          </div>
        </div>
      );
    case "error":
      return (
        <div className="rounded border border-bad/30 bg-bad-soft p-3 text-sm text-bad">
          <span className="font-semibold">Not recorded.</span> {state.message}
        </div>
      );
  }
}
