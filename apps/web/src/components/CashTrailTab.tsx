"use client";
// Cash Trail tab (ToR 2.2). Programme staff open a distribution and record the financial
// service provider step; the partner society records partner and recipient steps. Each
// step is prepared off-chain by the relayer (recipient records go to the identity vault),
// confirmed in the dialog, signed in the browser and anchored by the relayer. The timeline
// reads the ledger merged with the public step detail. AI buttons return suggestions.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { Hex } from "viem";
import { cashTrailRegistryAbi } from "@/lib/abi";
import {
  cashAiApi,
  cashApi,
  formatAmount,
  STEP_ENUM,
  STEP_LABELS,
  type Anomalies,
  type DistributionSummary,
  type DistributionView,
  type DonorReport,
  type QueryAnswer,
  type StepTypeName,
} from "@/lib/cashApi";
import { deployment } from "@/lib/deployment";
import type { Suggestion } from "@/lib/messagesApi";
import { relayer } from "@/lib/relayer";
import { hasAnyRole, type RoleName } from "@/lib/roles";
import { useSession } from "@/lib/session";
import { formatChainTime } from "@/lib/verifyInput";
import { signCall } from "@/lib/wallet";
import { ConfirmDialog } from "./ConfirmDialog";
import { RequireRole } from "./RequireRole";
import { SuggestionLabel } from "./SuggestionLabel";
import { TxStatus, type TxState } from "./TxStatus";

type Pending =
  | { action: "open"; role: RoleName; id: Hex; reference: string; allocationHash: Hex; amountMinor: bigint; currency: string }
  | { action: "step"; role: RoleName; id: Hex; reference: string; stepType: Exclude<StepTypeName, "allocation">; payloadHash: Hex; amountMinor: bigint; currency: string }
  | null;

/// Which role records which step, mirroring CashTrailRegistry._roleFor.
const STEP_ROLE: Record<Exclude<StepTypeName, "allocation">, RoleName> = {
  financial_service_provider: "programme",
  partner: "partnerSociety",
  recipient: "partnerSociety",
};

/// Major units typed by a person ("1500.50") to minor units for the contract.
function toMinor(input: string): bigint | null {
  const m = input.trim().match(/^(\d+)(?:[.,](\d{1,2}))?$/);
  if (!m) return null;
  return BigInt(m[1]) * 100n + BigInt((m[2] ?? "").padEnd(2, "0"));
}

export function CashTrailTab() {
  const session = useSession();
  const [list, setList] = useState<DistributionSummary[]>([]);
  const [selected, setSelected] = useState<DistributionView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [tx, setTx] = useState<TxState>({ kind: "idle" });

  // Open form.
  const [reference, setReference] = useState("");
  const [currency, setCurrency] = useState("SEK");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");

  // Step form.
  const [stepType, setStepType] = useState<Exclude<StepTypeName, "allocation">>("financial_service_provider");
  const [stepAmount, setStepAmount] = useState("");
  const [detailA, setDetailA] = useState("");
  const [detailB, setDetailB] = useState("");
  const [recipientRef, setRecipientRef] = useState("");
  const [recipientNote, setRecipientNote] = useState("");

  // AI.
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [anomalies, setAnomalies] = useState<Suggestion<Anomalies> | null>(null);
  const [report, setReport] = useState<Suggestion<DonorReport> | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Suggestion<QueryAnswer> | null>(null);

  const refresh = useCallback(async (keepSelected = true) => {
    try {
      const items = await cashApi.list();
      setList(items);
      if (keepSelected && selected) setSelected(await cashApi.get(selected.id));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not load distributions");
    }
  }, [selected]);

  useEffect(() => {
    void refresh(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function select(id: Hex) {
    try {
      setSelected(await cashApi.get(id));
      setAnomalies(null);
      setReport(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not load distribution");
    }
  }

  /// Creates the allocation record with the relayer and opens the confirm dialog.
  async function prepareOpen() {
    const amountMinor = toMinor(amount);
    if (!reference.trim() || amountMinor === null) return setError("reference and a valid amount are required");
    try {
      const record = await cashApi.create({ reference, currency, notes });
      setPending({ action: "open", role: "programme", id: record.id, reference: record.reference, allocationHash: record.allocationHash, amountMinor, currency: record.currency });
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not prepare");
    }
  }

  /// Prepares one step with the relayer and opens the confirm dialog.
  async function prepareStep() {
    if (!selected) return;
    const amountMinor = toMinor(stepAmount);
    if (amountMinor === null) return setError("a valid amount is required");
    const detail: Record<string, string> = {};
    if (stepType === "financial_service_provider") {
      if (detailA) detail.provider = detailA;
      if (detailB) detail.transferReference = detailB;
    } else if (stepType === "partner") {
      if (detailA) detail.partnerReference = detailA;
      if (detailB) detail.note = detailB;
    } else if (detailA) {
      detail.batch = detailA;
    }
    const recipient = stepType === "recipient" ? { reference: recipientRef, note: recipientNote } : undefined;
    if (stepType === "recipient" && !recipientRef.trim()) return setError("a recipient reference is required; it is stored off-chain only");
    try {
      const prepared = await cashApi.prepare(selected.id, { stepType, detail, recipient });
      setPending({ action: "step", role: STEP_ROLE[stepType], id: selected.id, reference: selected.reference, stepType, payloadHash: prepared.payloadHash, amountMinor, currency: selected.currency });
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not prepare");
    }
  }

  async function confirmPending() {
    if (!pending || !session.account) return;
    setTx({ kind: "signing" });
    try {
      const signed =
        pending.action === "open"
          ? await signCall({
              account: session.account,
              to: deployment.cashTrailRegistry,
              abi: cashTrailRegistryAbi,
              functionName: "openDistribution",
              args: [pending.id, pending.allocationHash, pending.amountMinor],
              description: "Open distribution",
            })
          : await signCall({
              account: session.account,
              to: deployment.cashTrailRegistry,
              abi: cashTrailRegistryAbi,
              functionName: "recordStep",
              args: [pending.id, STEP_ENUM[pending.stepType], pending.payloadHash, pending.amountMinor],
              description: "Record step",
            });
      setTx({ kind: "relaying" });
      const result = await relayer.relay(signed.body);
      setTx({ kind: "confirmed", result });
      const id = pending.id;
      setPending(null);
      setStepAmount("");
      setDetailA("");
      setDetailB("");
      setRecipientRef("");
      setRecipientNote("");
      await new Promise((r) => setTimeout(r, 2000));
      await refresh(false);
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

  const stepTypesForRole = (["financial_service_provider", "partner", "recipient"] as const).filter((t) =>
    hasAnyRole(session.roles, [STEP_ROLE[t]]),
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Distributions</h2>
        {error ? <p className="text-sm text-bad">{error}</p> : null}
        <ul className="space-y-1">
          {list.length === 0 ? <li className="text-sm text-muted">No distributions yet.</li> : null}
          {list.map((d) => (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => void select(d.id)}
                className={`w-full rounded border px-3 py-2 text-left text-sm ${selected?.id === d.id ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}
              >
                <span className="font-medium">{d.reference}</span>
                <span className="ml-2 text-muted">{d.currency}</span>
                <span className="ml-2 text-xs text-muted">{d.opened ? `${d.stepCount} steps` : "not opened on-chain"}</span>
              </button>
            </li>
          ))}
        </ul>

        <RequireRole roles={["programme"]}>
          <Panel title="Open a distribution (programme)">
            <Field label="Programme reference">
              <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="CVA-2026-001" className="input" />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Currency">
                <input value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} maxLength={3} className="input" />
              </Field>
              <Field label="Allocated amount">
                <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="100000.00" className="input" />
              </Field>
            </div>
            <Field label="Notes (public, no personal data)">
              <input value={notes} onChange={(e) => setNotes(e.target.value)} className="input" />
            </Field>
            <button type="button" onClick={() => void prepareOpen()} className="rounded bg-accent px-3 py-1 text-sm font-medium text-white">
              Open
            </button>
          </Panel>
        </RequireRole>

        <Panel title="Ask about the distributions">
          <div className="flex gap-2">
            <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="How much has reached recipients this week?" className="input flex-1" />
            <button type="button" disabled={!question.trim() || aiBusy !== null} onClick={() => void runAi("query", () => cashAiApi.query(question), setAnswer)} className="rounded border border-line px-3 py-1 text-sm disabled:opacity-50">
              {aiBusy === "query" ? "Asking" : "Ask AI"}
            </button>
          </div>
          {answer ? (
            <SuggestionLabel>
              <p>{answer.content.answer}</p>
              <p className="mt-1 text-xs text-muted">
                Confidence {answer.content.confidence}. Used: {answer.content.referencedDistributions.join(", ") || "none"}.
              </p>
            </SuggestionLabel>
          ) : null}
        </Panel>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">{selected ? `Timeline: ${selected.reference}` : "Timeline"}</h2>
        {!selected ? <p className="text-sm text-muted">Select a distribution.</p> : null}
        {selected ? (
          <>
            <p className="text-xs text-muted">
              {selected.currency}. Allocation hash <code className="font-mono">{selected.allocationHash.slice(0, 18)}...</code>.{" "}
              {selected.opened ? `Opened ${formatChainTime(selected.openedAt)}.` : "Not opened on-chain yet."}
            </p>
            <ol className="space-y-2">
              {selected.steps.map((s) => (
                <li key={s.index} className="rounded border border-line bg-surface p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">
                      {s.index}. {STEP_LABELS[s.stepType]}
                    </span>
                    <span className="font-mono">{formatAmount(s.amount, selected.currency)}</span>
                  </div>
                  <p className="text-xs text-muted">
                    {formatChainTime(s.recordedAt)} by <code className="font-mono">{s.actor.slice(0, 10)}...</code>
                  </p>
                  {s.detail && Object.keys(s.detail).length ? (
                    <p className="mt-1 text-xs">
                      {Object.entries(s.detail)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(", ")}
                    </p>
                  ) : null}
                  {s.stepType === "recipient" ? <p className="mt-1 text-xs text-muted">Recipient record held off-chain in the identity layer. Only a salted hash is on the ledger.</p> : null}
                </li>
              ))}
            </ol>

            {selected.opened && stepTypesForRole.length ? (
              <Panel title="Record a step">
                <Field label="Step">
                  <select value={stepType} onChange={(e) => setStepType(e.target.value as Exclude<StepTypeName, "allocation">)} className="input">
                    {stepTypesForRole.map((t) => (
                      <option key={t} value={t}>
                        {STEP_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={`Amount (${selected.currency})`}>
                  <input value={stepAmount} onChange={(e) => setStepAmount(e.target.value)} placeholder="2500.00" className="input" />
                </Field>
                {stepType === "financial_service_provider" ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Provider">
                      <input value={detailA} onChange={(e) => setDetailA(e.target.value)} className="input" />
                    </Field>
                    <Field label="Transfer reference">
                      <input value={detailB} onChange={(e) => setDetailB(e.target.value)} className="input" />
                    </Field>
                  </div>
                ) : null}
                {stepType === "partner" ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Partner reference">
                      <input value={detailA} onChange={(e) => setDetailA(e.target.value)} className="input" />
                    </Field>
                    <Field label="Note (public)">
                      <input value={detailB} onChange={(e) => setDetailB(e.target.value)} className="input" />
                    </Field>
                  </div>
                ) : null}
                {stepType === "recipient" ? (
                  <>
                    <Field label="Batch (public)">
                      <input value={detailA} onChange={(e) => setDetailA(e.target.value)} className="input" />
                    </Field>
                    <div className="rounded border border-warn/30 bg-warn-soft p-2 text-xs text-warn">
                      Recipient record: stored off-chain in the identity layer, never on the ledger.
                      <div className="mt-1 grid grid-cols-2 gap-2">
                        <input value={recipientRef} onChange={(e) => setRecipientRef(e.target.value)} placeholder="recipient reference" className="input" />
                        <input value={recipientNote} onChange={(e) => setRecipientNote(e.target.value)} placeholder="note" className="input" />
                      </div>
                    </div>
                  </>
                ) : null}
                <button type="button" onClick={() => void prepareStep()} className="rounded bg-accent px-3 py-1 text-sm font-medium text-white">
                  Record
                </button>
              </Panel>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={aiBusy !== null} onClick={() => void runAi("anomalies", () => cashAiApi.anomalies(selected.id), setAnomalies)} className="rounded border border-line px-3 py-1 text-sm disabled:opacity-50">
                {aiBusy === "anomalies" ? "Checking" : "Check for anomalies with AI"}
              </button>
              <button type="button" disabled={aiBusy !== null} onClick={() => void runAi("report", () => cashAiApi.report(selected.id), setReport)} className="rounded border border-line px-3 py-1 text-sm disabled:opacity-50">
                {aiBusy === "report" ? "Drafting" : "Draft donor report with AI"}
              </button>
            </div>
            {anomalies ? (
              <SuggestionLabel>
                <p>
                  Overall: <strong>{anomalies.content.overall}</strong>. {anomalies.content.summary}
                </p>
                <ul className="mt-1 list-disc pl-5 text-xs">
                  {anomalies.content.findings.map((f, i) => (
                    <li key={i}>
                      {f.kind} (steps {f.steps.join(", ") || "none"}): {f.explanation}
                    </li>
                  ))}
                </ul>
              </SuggestionLabel>
            ) : null}
            {report ? (
              <SuggestionLabel>
                <p className="font-semibold">{report.content.title}</p>
                <p className="mt-1 whitespace-pre-wrap">{report.content.report}</p>
                <dl className="mt-2 grid grid-cols-2 gap-1 text-xs">
                  {report.content.figures.map((f) => (
                    <div key={f.label}>
                      <dt className="text-muted">{f.label}</dt>
                      <dd>{f.value}</dd>
                    </div>
                  ))}
                </dl>
                {report.content.caveats.map((c) => (
                  <p key={c} className="mt-1 text-xs text-muted">
                    {c}
                  </p>
                ))}
              </SuggestionLabel>
            ) : null}
            <TxStatus state={tx} />
          </>
        ) : null}
      </section>

      <ConfirmDialog
        open={pending !== null}
        title={pending?.action === "open" ? "Open distribution on the ledger" : "Record step on the ledger"}
        role={pending?.role ?? "programme"}
        busy={tx.kind === "signing" || tx.kind === "relaying"}
        lines={
          pending
            ? pending.action === "open"
              ? [
                  { label: "Reference", value: pending.reference },
                  { label: "Amount", value: formatAmount(pending.amountMinor.toString(), pending.currency) },
                  { label: "Allocation hash", value: pending.allocationHash },
                ]
              : [
                  { label: "Distribution", value: pending.reference },
                  { label: "Step", value: STEP_LABELS[pending.stepType] },
                  { label: "Amount", value: formatAmount(pending.amountMinor.toString(), pending.currency) },
                  { label: "Payload hash", value: pending.payloadHash },
                ]
            : []
        }
        onConfirm={() => void confirmPending()}
        onCancel={() => setPending(null)}
      />
    </div>
  );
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
