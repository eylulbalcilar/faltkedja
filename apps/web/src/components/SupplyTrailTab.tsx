"use client";
// Supply Trail tab (for the problem of supply distribution). Logistics registers an item with its planned route; the
// current custodian hands it over to a logistics or partner society address at a named
// location; the receiver accepts, or the custodian cancels. Every write goes through the
// confirm dialog, browser signature and relayer. The timeline reads the ledger merged
// with location labels. AI buttons return suggestions.
import { PackageCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { isAddress, type Address, type Hex } from "viem";
import { supplyTrailRegistryAbi } from "@/lib/abi";
import { deployment } from "@/lib/deployment";
import type { Suggestion } from "@/lib/messagesApi";
import { relayer } from "@/lib/relayer";
import { supplyAiApi, supplyApi, ZERO_ADDRESS, type ItemSummary, type ItemView, type SupplyInconsistencies, type ShortageForecast } from "@/lib/supplyApi";
import type { RoleName } from "@/lib/roles";
import { useSession } from "@/lib/session";
import { formatChainTime } from "@/lib/verifyInput";
import { signCall } from "@/lib/wallet";
import { ConfirmDialog } from "./ConfirmDialog";
import { EmptyState, InlineError } from "./Feedback";
import { EntryRow, Field, Panel, SectionHeading } from "./Kit";
import { RequireRole } from "./RequireRole";
import { StatusPill } from "./StatusPill";
import { SuggestionLabel } from "./SuggestionLabel";
import { Timeline } from "./Timeline";
import { TxStatus, type TxState } from "./TxStatus";

type Pending =
  | { action: "register"; role: RoleName; id: Hex; reference: string; descriptionHash: Hex; quantity: bigint; lines: Array<{ label: string; value: string }> }
  | { action: "handOver"; role: RoleName; id: Hex; to: Address; locationHash: Hex; lines: Array<{ label: string; value: string }> }
  | { action: "accept" | "cancel"; role: RoleName; id: Hex; lines: Array<{ label: string; value: string }> }
  | null;

export function SupplyTrailTab() {
  const session = useSession();
  const [list, setList] = useState<ItemSummary[]>([]);
  const [selected, setSelected] = useState<ItemView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [tx, setTx] = useState<TxState>({ kind: "idle" });

  const [reference, setReference] = useState("");
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("");
  const [plan, setPlan] = useState("");

  const [receiver, setReceiver] = useState("");
  const [location, setLocation] = useState("");

  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [inconsistencies, setInconsistencies] = useState<Suggestion<SupplyInconsistencies> | null>(null);
  const [shortages, setShortages] = useState<Suggestion<ShortageForecast> | null>(null);

  const refresh = useCallback(async () => {
    try {
      setList(await supplyApi.list());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not load items");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function select(id: Hex) {
    try {
      setSelected(await supplyApi.get(id));
      setInconsistencies(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not load item");
    }
  }

  async function prepareRegister() {
    if (!reference.trim() || !description.trim() || !/^\d+$/.test(quantity) || BigInt(quantity) === 0n) {
      return setError("reference, description and a whole positive quantity are required");
    }
    try {
      const record = await supplyApi.create({ reference, description, quantity, plan: plan.split(",").map((p) => p.trim()).filter(Boolean) });
      setPending({
        action: "register",
        role: "logistics",
        id: record.id,
        reference: record.reference,
        descriptionHash: record.descriptionHash,
        quantity: BigInt(record.quantity),
        lines: [
          { label: "Reference", value: record.reference },
          { label: "Description", value: record.description },
          { label: "Quantity", value: record.quantity },
          { label: "Description hash", value: record.descriptionHash },
        ],
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not prepare");
    }
  }

  async function prepareHandOver() {
    if (!selected) return;
    if (!isAddress(receiver)) return setError("receiver must be an address");
    if (!location.trim()) return setError("a location is required");
    try {
      if (!(await supplyApi.canReceive(receiver))) return setError("the receiver holds neither the logistics nor the partner society role");
      const loc = await supplyApi.location(location);
      setPending({
        action: "handOver",
        role: "logistics",
        id: selected.id,
        to: receiver as Address,
        locationHash: loc.hash,
        lines: [
          { label: "Item", value: selected.reference },
          { label: "To", value: receiver },
          { label: "Location", value: loc.label },
          { label: "Location hash", value: loc.hash },
        ],
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not prepare");
    }
  }

  async function confirmPending() {
    if (!pending || !session.account) return;
    setTx({ kind: "signing" });
    try {
      const common = { account: session.account, to: deployment.supplyTrailRegistry, abi: supplyTrailRegistryAbi } as const;
      const signed =
        pending.action === "register"
          ? await signCall({ ...common, functionName: "registerItem", args: [pending.id, pending.descriptionHash, pending.quantity], description: "Register item" })
          : pending.action === "handOver"
            ? await signCall({ ...common, functionName: "handOver", args: [pending.id, pending.to, pending.locationHash], description: "Hand over" })
            : pending.action === "accept"
              ? await signCall({ ...common, functionName: "accept", args: [pending.id], description: "Accept custody" })
              : await signCall({ ...common, functionName: "cancelHandOver", args: [pending.id], description: "Cancel hand over" });
      setTx({ kind: "relaying" });
      const result = await relayer.relay(signed.body);
      setTx({ kind: "confirmed", result });
      const id = pending.id;
      // Clear the form that was just confirmed so the next entry starts empty.
      if (pending.action === "register") {
        setReference("");
        setDescription("");
        setQuantity("");
        setPlan("");
      }
      setPending(null);
      setReceiver("");
      setLocation("");
      await new Promise((r) => setTimeout(r, 2000));
      await refresh();
      await select(id);
    } catch (e) {
      setTx({ kind: "error", message: e instanceof Error ? e.message : "failed" });
      setPending(null);
    }
  }

  async function runAi<T>(name: string, task: () => Promise<T>, store: (v: T) => void) {
    setAiBusy(name);
    setError(null);
    try {
      store(await task());
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI request failed");
    } finally {
      setAiBusy(null);
    }
  }

  const me = session.address?.toLowerCase();
  const isCustodian = !!selected && !!me && selected.custodian.toLowerCase() === me;
  const isPendingReceiver = !!selected && !!me && selected.pendingCustodian.toLowerCase() === me;
  const hasPending = !!selected && selected.pendingCustodian !== ZERO_ADDRESS;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="space-y-4">
        <SectionHeading num="01" title="Items" count={list.length} />
        <InlineError message={error} />
        <ul className="space-y-2">
          {list.length === 0 ? <li className="text-sm text-muted">No items yet.</li> : null}
          {list.map((i) => (
            <li key={i.id}>
              <EntryRow
                selected={selected?.id === i.id}
                onClick={() => void select(i.id)}
                code={i.reference}
                title={i.description}
                meta={i.registered ? `${i.transferCount} ${i.transferCount === 1 ? "transfer" : "transfers"} on the ledger` : "not registered on-chain"}
                status={i.registered && i.pendingCustodian !== ZERO_ADDRESS ? "pending" : undefined}
                tags={[`qty ${i.quantity}`, ...i.plan.slice(0, 2)]}
              />
            </li>
          ))}
        </ul>

        <RequireRole roles={["logistics"]}>
          <Panel title="Register an item" kicker="Logistics">
            <Field label="Reference">
              <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="KIT-2026-0001" className="input" />
            </Field>
            <Field label="Description (public)">
              <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="hygiene kit batch" className="input" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Quantity">
                <input value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="200" className="input" />
              </Field>
              <Field label="Planned route (comma separated)">
                <input value={plan} onChange={(e) => setPlan(e.target.value)} placeholder="Warehouse Stockholm, Distribution point A" className="input" />
              </Field>
            </div>
            <button type="button" onClick={() => void prepareRegister()} className="btn btn-primary rounded-full">
              Register
            </button>
          </Panel>
        </RequireRole>

        <Panel title="Shortage forecast" kicker="AI suggestion">
          <button type="button" disabled={aiBusy !== null} onClick={() => void runAi("shortages", () => supplyAiApi.shortages(), setShortages)} className="btn btn-ai rounded-full">
            {aiBusy === "shortages" ? "Forecasting" : "Forecast shortages with AI"}
          </button>
          {shortages ? (
            <SuggestionLabel>
              <p>{shortages.content.summary}</p>
              <ul className="mt-1 list-disc pl-5 text-xs">
                {shortages.content.forecasts.map((f) => (
                  <li key={f.location}>
                    <strong>{f.location}</strong>, risk {f.risk}: {f.reasoning} ({f.itemsAffected.join(", ") || "no items"})
                  </li>
                ))}
              </ul>
              {shortages.content.dataGaps.map((g) => (
                <p key={g} className="mt-1 text-xs text-muted">
                  {g}
                </p>
              ))}
            </SuggestionLabel>
          ) : null}
        </Panel>
      </section>

      <section className="space-y-4">
        <SectionHeading num="02" title={selected ? selected.reference : "Custody"} />
        {!selected ? <EmptyState icon={PackageCheck} title="No item selected" text="Pick an item to follow its custody from the warehouse to the distribution point." /> : null}
        {selected ? (
          <>
            <div className="card px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[15px] font-semibold text-ink">{selected.description}</span>
                <span className="tag">qty {selected.quantity}</span>
                <span className="ml-auto font-mono text-[11px] text-muted">{selected.registered ? `registered ${formatChainTime(selected.registeredAt)}` : "not registered on-chain yet"}</span>
              </div>
              <dl className="ruled mt-2 border-t border-line text-[13px]">
                <div className="kv">
                  <dt>Planned route</dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {selected.plan.length ? (
                      selected.plan.map((stop) => (
                        <span key={stop} className="tag">
                          {stop}
                        </span>
                      ))
                    ) : (
                      <span className="text-muted">none</span>
                    )}
                  </dd>
                </div>
                <div className="kv">
                  <dt>Custodian</dt>
                  <dd className="font-mono text-xs">{selected.custodian}</dd>
                </div>
                {hasPending ? (
                  <div className="kv">
                    <dt>Pending hand over</dt>
                    <dd className="font-mono text-xs">{selected.pendingCustodian}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
            <Timeline
              entries={selected.transfers.map((t) => ({
                index: `#${String(t.index + 1).padStart(2, "0")}`,
                type: t.location ?? "Unknown location",
                actor: `${t.from.slice(0, 6)}…${t.from.slice(-4)} to ${t.to.slice(0, 6)}…${t.to.slice(-4)}`,
                detail: `Handed over ${formatChainTime(t.handedOverAt)}${t.status === "accepted" ? `, accepted ${formatChainTime(t.acceptedAt)}` : ""}${t.status === "cancelled" ? `, cancelled ${formatChainTime(t.cancelledAt)}` : ""}.`,
                trailing: <StatusPill status={t.status} />,
                time: formatChainTime(t.handedOverAt),
              }))}
              next={hasPending ? `Waiting for ${selected.pendingCustodian.slice(0, 6)}…${selected.pendingCustodian.slice(-4)} to accept.` : selected.plan.length > selected.transfers.filter((t) => t.status === "accepted").length ? `Next planned stop: ${selected.plan[selected.transfers.filter((t) => t.status === "accepted").length] ?? "none"}.` : undefined}
              empty="No custody transfers yet. The registering logistics account holds the item."
            />

            {selected.registered && isCustodian && !hasPending ? (
              <Panel title="Hand over" kicker="You are the custodian">
                <Field label="Receiver address (logistics or partner society)">
                  <input value={receiver} onChange={(e) => setReceiver(e.target.value.trim())} placeholder="0x..." className="input font-mono" />
                </Field>
                <Field label="Location (warehouse or distribution point)">
                  <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Warehouse Stockholm" className="input" />
                </Field>
                <button type="button" onClick={() => void prepareHandOver()} className="btn btn-primary rounded-full">
                  Hand over
                </button>
              </Panel>
            ) : null}
            {selected.registered && isCustodian && hasPending ? (
              <button
                type="button"
                onClick={() => setPending({ action: "cancel", role: "logistics", id: selected.id, lines: [{ label: "Item", value: selected.reference }, { label: "Action", value: "cancel the pending hand over" }] })}
                className="btn btn-danger rounded-full"
              >
                Cancel pending hand over
              </button>
            ) : null}
            {selected.registered && isPendingReceiver ? (
              <button
                type="button"
                onClick={() => setPending({ action: "accept", role: "partnerSociety", id: selected.id, lines: [{ label: "Item", value: selected.reference }, { label: "Action", value: "accept custody" }] })}
                className="btn btn-primary rounded-full"
              >
                Accept custody
              </button>
            ) : null}

            <button type="button" disabled={aiBusy !== null} onClick={() => void runAi("inconsistencies", () => supplyAiApi.inconsistencies(selected.id), setInconsistencies)} className="btn btn-ai rounded-full">
              {aiBusy === "inconsistencies" ? "Comparing" : "Compare plan and actual with AI"}
            </button>
            {inconsistencies ? (
              <SuggestionLabel>
                <p>
                  Overall: <strong>{inconsistencies.content.overall}</strong>. {inconsistencies.content.summary}
                </p>
                <ul className="mt-1 list-disc pl-5 text-xs">
                  {inconsistencies.content.findings.map((f, i) => (
                    <li key={i}>
                      {f.kind} (transfers {f.transfers.join(", ") || "none"}): {f.explanation}
                    </li>
                  ))}
                </ul>
              </SuggestionLabel>
            ) : null}
            <TxStatus state={tx} />
          </>
        ) : null}
      </section>

      <ConfirmDialog
        open={pending !== null}
        title={
          pending?.action === "register" ? "Register item on the ledger" : pending?.action === "handOver" ? "Hand over custody" : pending?.action === "accept" ? "Accept custody" : "Cancel hand over"
        }
        role={pending?.role ?? "logistics"}
        busy={tx.kind === "signing" || tx.kind === "relaying"}
        lines={pending?.lines ?? []}
        onConfirm={() => void confirmPending()}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
