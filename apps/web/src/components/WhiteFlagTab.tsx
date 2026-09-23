"use client";
// White Flag Register tab (ToR 2.3). Programme staff draft a protection notification for
// a site, team or convoy, may ask the AI service to check it against the ToR
// requirements (a suggestion), then register it: the relayer signs the document with
// the platform's legal identity, the confirm dialog shows what goes on the ledger, the
// browser signs the register call and the relayer anchors it. Registered notifications
// can be checked at any moment in time and withdrawn by programme staff or the admin.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { whiteFlagRegistryAbi } from "@/lib/abi";
import { deployment } from "@/lib/deployment";
import type { Suggestion } from "@/lib/messagesApi";
import { relayer } from "@/lib/relayer";
import type { RoleName } from "@/lib/roles";
import { useSession } from "@/lib/session";
import { formatChainTime } from "@/lib/verifyInput";
import { signCall } from "@/lib/wallet";
import {
  ENTITY_ENUM,
  ENTITY_LABELS,
  toUnixSeconds,
  whiteflagAiApi,
  whiteflagApi,
  type EntityTypeName,
  type NotificationSummary,
  type NotificationView,
  type PreparedNotification,
  type WhiteFlagCheck,
} from "@/lib/whiteflagApi";
import { ConfirmDialog } from "./ConfirmDialog";
import { RequireRole } from "./RequireRole";
import { SuggestionLabel } from "./SuggestionLabel";
import { TxStatus, type TxState } from "./TxStatus";

type Pending =
  | { action: "register"; role: RoleName; prepared: PreparedNotification; lines: Array<{ label: string; value: string }> }
  | { action: "withdraw"; role: RoleName; id: `0x${string}`; lines: Array<{ label: string; value: string }> }
  | null;

export function WhiteFlagTab() {
  const session = useSession();
  const [list, setList] = useState<NotificationSummary[]>([]);
  const [selected, setSelected] = useState<NotificationView | null>(null);
  const [atLocal, setAtLocal] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [tx, setTx] = useState<TxState>({ kind: "idle" });

  const [reference, setReference] = useState("");
  const [entityType, setEntityType] = useState<EntityTypeName>("site");
  const [entityLabel, setEntityLabel] = useState("");
  const [document, setDocument] = useState("");
  const [externalRef, setExternalRef] = useState("");
  const [validFromLocal, setValidFromLocal] = useState("");
  const [validUntilLocal, setValidUntilLocal] = useState("");

  const [aiBusy, setAiBusy] = useState(false);
  const [check, setCheck] = useState<Suggestion<WhiteFlagCheck> | null>(null);
  const [preparing, setPreparing] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setList(await whiteflagApi.list());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not load notifications");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function select(key: string, at?: string) {
    try {
      setSelected(await whiteflagApi.get(key, at));
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not load notification");
    }
  }

  const draft = () => ({
    entityType,
    entityLabel,
    document,
    externalRef,
    validFrom: toUnixSeconds(validFromLocal),
    validUntil: toUnixSeconds(validUntilLocal),
  });

  async function runCheck() {
    setAiBusy(true);
    setError(null);
    try {
      setCheck(await whiteflagAiApi.check(draft()));
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI check failed");
    } finally {
      setAiBusy(false);
    }
  }

  /// Creates the record, has it signed by the legal identity, opens the confirm dialog.
  async function prepareRegister() {
    const d = draft();
    if (!reference.trim() || !entityLabel.trim() || !document.trim() || d.validFrom === "0") {
      return setError("reference, entity label, text and a valid-from time are required");
    }
    setPreparing(true);
    setError(null);
    try {
      const prepared = await whiteflagApi.create({ reference, ...d });
      setPending({
        action: "register",
        role: "programme",
        prepared,
        lines: [
          { label: "Reference", value: prepared.reference },
          { label: "Entity", value: `${ENTITY_LABELS[prepared.entityType]}: ${prepared.entityLabel}` },
          { label: "Valid", value: `${formatChainTime(prepared.validFrom)} to ${prepared.validUntil === "0" ? "open-ended" : formatChainTime(prepared.validUntil)}` },
          { label: "Protection hash", value: prepared.protectionHash },
          { label: "External ref", value: prepared.externalRef || "none" },
          { label: "Legal identity signature", value: prepared.signature ? `${prepared.signature.provider}, ${prepared.signatureCheck.state}` : "none" },
        ],
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not prepare");
    } finally {
      setPreparing(false);
    }
  }

  async function confirmPending() {
    if (!pending || !session.account) return;
    setTx({ kind: "signing" });
    try {
      const common = { account: session.account, to: deployment.whiteFlagRegistry, abi: whiteFlagRegistryAbi } as const;
      const signed =
        pending.action === "register"
          ? await signCall({
              ...common,
              functionName: "register",
              args: [
                pending.prepared.id,
                ENTITY_ENUM[pending.prepared.entityType],
                pending.prepared.entityId,
                pending.prepared.protectionHash,
                pending.prepared.externalRefHash,
                BigInt(pending.prepared.validFrom),
                BigInt(pending.prepared.validUntil),
              ],
              description: "Register protection notification",
            })
          : await signCall({ ...common, functionName: "withdraw", args: [pending.id], description: "Withdraw notification" });
      setTx({ kind: "relaying" });
      const result = await relayer.relay(signed.body);
      setTx({ kind: "confirmed", result });
      const id = pending.action === "register" ? pending.prepared.id : pending.id;
      setPending(null);
      if (pending.action === "register") {
        setReference("");
        setEntityLabel("");
        setDocument("");
        setExternalRef("");
        setCheck(null);
      }
      await new Promise((r) => setTimeout(r, 2000));
      await refresh();
      await select(id);
    } catch (e) {
      setTx({ kind: "error", message: e instanceof Error ? e.message : "failed" });
      setPending(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Notifications</h2>
        {error ? <p className="text-sm text-bad">{error}</p> : null}
        <ul className="space-y-1">
          {list.length === 0 ? <li className="text-sm text-muted">No notifications yet.</li> : null}
          {list.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => void select(n.id)}
                className={`w-full rounded border px-3 py-2 text-left text-sm ${selected?.id === n.id ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}
              >
                <span className="font-medium">{n.reference}</span>
                <span className="ml-2 text-muted">
                  {ENTITY_LABELS[n.entityType]}: {n.entityLabel}
                </span>
                <span className="ml-2 text-xs text-muted">{n.registered ? n.status.replace("_", " ") : "not registered on-chain"}</span>
              </button>
            </li>
          ))}
        </ul>

        <RequireRole roles={["programme"]}>
          <Panel title="Register a protection notification (programme)">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Reference">
                <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="WF-2026-001" className="input" />
              </Field>
              <Field label="Entity type">
                <select value={entityType} onChange={(e) => setEntityType(e.target.value as EntityTypeName)} className="input">
                  {(["site", "team", "convoy"] as const).map((t) => (
                    <option key={t} value={t}>
                      {ENTITY_LABELS[t]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Entity label (a site, team or convoy name, never a person)">
              <input value={entityLabel} onChange={(e) => setEntityLabel(e.target.value)} placeholder="Field hospital north" className="input" />
            </Field>
            <Field label="Notification text (what is protected, from when, on what basis; no names of individuals)">
              <textarea value={document} onChange={(e) => setDocument(e.target.value)} rows={4} className="input" />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Valid from">
                <input type="datetime-local" value={validFromLocal} onChange={(e) => setValidFromLocal(e.target.value)} className="input" />
              </Field>
              <Field label="Valid until (empty for open-ended)">
                <input type="datetime-local" value={validUntilLocal} onChange={(e) => setValidUntilLocal(e.target.value)} className="input" />
              </Field>
            </div>
            <Field label="White Flag Protocol reference (optional)">
              <input value={externalRef} onChange={(e) => setExternalRef(e.target.value)} placeholder="protocol identifier, if any" className="input" />
            </Field>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={aiBusy || !document.trim()} onClick={() => void runCheck()} className="rounded border border-line px-3 py-1 text-sm disabled:opacity-50">
                {aiBusy ? "Checking" : "Check text with AI"}
              </button>
              <button type="button" disabled={preparing} onClick={() => void prepareRegister()} className="rounded bg-accent px-3 py-1 text-sm font-medium text-white disabled:opacity-50">
                {preparing ? "Signing with legal identity" : "Register"}
              </button>
            </div>
            {check ? (
              <SuggestionLabel>
                <p>
                  Overall: <strong>{check.content.overall.replace("_", " ")}</strong>. {check.content.summary}
                </p>
                <ul className="mt-1 list-disc pl-5 text-xs">
                  {check.content.issues.map((i, idx) => (
                    <li key={idx}>
                      {i.requirement} ({i.severity}): {i.explanation}
                    </li>
                  ))}
                </ul>
                {check.content.suggestedText ? (
                  <>
                    <p className="mt-2 whitespace-pre-wrap text-xs">{check.content.suggestedText}</p>
                    <button type="button" onClick={() => setDocument(check.content.suggestedText)} className="mt-1 text-xs text-accent underline">
                      Use the suggested text (you can still edit it)
                    </button>
                  </>
                ) : null}
              </SuggestionLabel>
            ) : null}
            <TxStatus state={tx} />
          </Panel>
        </RequireRole>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">{selected ? `Notification: ${selected.reference}` : "Notification"}</h2>
        {!selected ? <p className="text-sm text-muted">Select a notification.</p> : null}
        {selected ? (
          <>
            <div className="rounded border border-line bg-surface p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium">
                  {ENTITY_LABELS[selected.entityType]}: {selected.entityLabel}
                </span>
                <StatusPill status={selected.status} />
              </div>
              <p className="mt-1 whitespace-pre-wrap">{selected.document}</p>
              <p className="mt-1 text-xs text-muted">
                Valid {formatChainTime(selected.validFrom)} to {selected.validUntil === "0" ? "open-ended" : formatChainTime(selected.validUntil)}.
                {selected.registered ? ` Registered ${formatChainTime(selected.registeredAt)}.` : " Not registered on-chain yet."}
                {selected.withdrawnAt !== "0" ? ` Withdrawn ${formatChainTime(selected.withdrawnAt)}.` : ""}
                {selected.externalRef ? ` Protocol reference ${selected.externalRef}.` : ""}
              </p>
              <p className="mt-1 text-xs">
                Legal identity signature: <SignatureState state={selected.signatureCheck.state} /> {selected.signatureCheck.legalId ? <code className="font-mono text-muted">{selected.signatureCheck.legalId}</code> : null}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">Status at</span>
              <input type="datetime-local" value={atLocal} onChange={(e) => setAtLocal(e.target.value)} className="input w-auto" />
              <button type="button" onClick={() => void select(selected.id, atLocal ? toUnixSeconds(atLocal) : undefined)} className="rounded border border-line px-3 py-1">
                Check
              </button>
              <span className="text-xs text-muted">{selected.at === "now" ? "showing status now" : `showing status at ${formatChainTime(selected.at)}`}</span>
            </div>
            {selected.registered && selected.withdrawnAt === "0" ? (
              <RequireRole roles={["programme", "admin"]}>
                <button
                  type="button"
                  onClick={() => setPending({ action: "withdraw", role: "programme", id: selected.id, lines: [{ label: "Reference", value: selected.reference }, { label: "Action", value: "withdraw the notification; the record stays" }] })}
                  className="rounded border border-line px-3 py-1 text-sm"
                >
                  Withdraw
                </button>
              </RequireRole>
            ) : null}
          </>
        ) : null}
      </section>

      <ConfirmDialog
        open={pending !== null}
        title={pending?.action === "register" ? "Register notification on the ledger" : "Withdraw notification"}
        role={pending?.role ?? "programme"}
        busy={tx.kind === "signing" || tx.kind === "relaying"}
        lines={pending?.lines ?? []}
        onConfirm={() => void confirmPending()}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}

export function StatusPill({ status }: { status: NotificationView["status"] }) {
  const style = status === "active" ? "bg-ok-soft text-ok" : status === "not_found" || status === "withdrawn" ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn";
  return <span className={`rounded px-2 py-0.5 text-xs font-medium ${style}`}>{status.replace(/_/g, " ")}</span>;
}

export function SignatureState({ state }: { state: NotificationView["signatureCheck"]["state"] }) {
  const style = state === "verified" ? "bg-ok-soft text-ok" : state === "invalid" ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn";
  return <span className={`rounded px-2 py-0.5 text-xs font-medium ${style}`}>{state.replace(/_/g, " ")}</span>;
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2 rounded border border-line bg-surface p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
