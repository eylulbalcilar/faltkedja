"use client";
// Admin dashboard. Read-only view of the stream: the criteria matrix from the portfolio
// (scores are edited on the Portfolio tab, never here), the environmental counter from
// the relayer's footprint with its stated assumptions, the system status, who holds
// which role on the ledger, and a question box over the ToR, the progress file and the
// portfolio. Every AI answer is a suggestion with its source passages beside it.
import { Activity, Leaf, MessageCircleQuestion, ShieldCheck, Table2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { adminApi, formatEth, formatNumber, type DocAnswerResponse, type FootprintView, type RoleHoldersView, type StatusView } from "@/lib/adminApi";
import { averageScore, CRITERIA, CRITERION_LABELS, type PortfolioEntry } from "@/lib/portfolio";
import { ALL_ROLES, ROLE_LABELS } from "@/lib/roles";
import { getJson } from "@/lib/signedRequest";
import { formatChainTime } from "@/lib/verifyInput";
import { EmptyState, ErrorBanner } from "./Feedback";
import { Dots, Panel, SectionHeading, Stat, StatStrip } from "./Kit";
import { RoleBadge } from "./RoleBadge";
import { StatusPill } from "./StatusPill";
import { SuggestionLabel } from "./SuggestionLabel";

const EXPLORER = "https://sepolia.basescan.org/tx/";

const MODULE_LABELS: Record<string, string> = {
  messages: "Verified Messages",
  cashTrail: "Cash Trail",
  supplyTrail: "Supply Trail",
  whiteFlag: "White Flag Register",
  roles: "Role grants",
  forwarder: "Forwarder",
  deploy: "Deployment",
};

export function AdminTab() {
  const [entries, setEntries] = useState<PortfolioEntry[]>([]);
  const [footprint, setFootprint] = useState<FootprintView | null>(null);
  const [status, setStatus] = useState<StatusView | null>(null);
  const [holders, setHolders] = useState<RoleHoldersView | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<DocAnswerResponse | null>(null);

  const load = useCallback(async () => {
    const tasks: Array<[string, () => Promise<void>]> = [
      ["portfolio", async () => setEntries((await getJson<{ entries: PortfolioEntry[] }>("/api/portfolio")).entries)],
      ["footprint", async () => setFootprint(await adminApi.footprint())],
      ["status", async () => setStatus(await adminApi.status())],
      ["roles", async () => setHolders(await adminApi.roleHolders())],
    ];
    const next: Record<string, string> = {};
    await Promise.all(
      tasks.map(async ([name, task]) => {
        try {
          await task();
        } catch (e) {
          next[name] = e instanceof Error ? e.message : "failed";
        }
      }),
    );
    setErrors(next);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function ask() {
    if (!question.trim()) return;
    setAsking(true);
    setErrors((e) => ({ ...e, ask: "" }));
    try {
      setAnswer(await adminApi.askDocs(question));
    } catch (e) {
      setErrors((prev) => ({ ...prev, ask: e instanceof Error ? e.message : "failed" }));
    } finally {
      setAsking(false);
    }
  }

  const scored = entries.filter((e) => averageScore(e) !== null).length;
  const go = entries.filter((e) => e.goNoGo === "go").length;

  /// Error text with a retry, since the public RPC node behind the relayer rate limits
  /// bursts and a second read usually succeeds.
  const retry = (message: string) => (
    <span>
      {message}.{" "}
      <button type="button" onClick={() => void load()} className="font-medium text-ink underline">
        Try again
      </button>
    </span>
  );

  return (
    <div className="space-y-10">
      {footprint ? (
        <StatStrip columns={5}>
          <Stat label="Transactions" value={formatNumber(footprint.totals.count)} sub="on the public ledger since deployment" />
          <Stat label="Gas used" value={formatNumber(footprint.totals.totalGasUsed)} sub={`${formatEth(footprint.totals.totalFeeWei)} ETH in fees`} />
          <Stat label="Energy, estimate" value={`${footprint.estimate.wattHours} Wh`} sub={`${footprint.estimate.wattHoursPerTx} Wh per transaction`} />
          <Stat label="CO2, estimate" value={`${footprint.estimate.gramsCo2} g`} sub={`about ${footprint.estimate.equivalentEmails} emails`} />
          <Stat label="Portfolio" value={`${scored} / ${entries.length}`} sub={`scored, ${go} go`} />
        </StatStrip>
      ) : null}

      <section className="space-y-4">
        <SectionHeading num="01" title="Criteria matrix" count={entries.length} action={<Link href="/portfolio" className="btn btn-secondary rounded-full no-underline">Edit scores on the portfolio</Link>} />
        {errors.portfolio ? <ErrorBanner title="Could not load the portfolio" text={retry(errors.portfolio)} /> : null}
        {entries.length ? (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-line">
                  <th className="kicker px-4 py-3 text-left font-normal">Entry</th>
                  {CRITERIA.map((c) => (
                    <th key={c} className="kicker px-2 py-3 text-center font-normal" title={CRITERION_LABELS[c]}>
                      {SHORT[c]}
                    </th>
                  ))}
                  <th className="kicker px-2 py-3 text-center font-normal">Avg</th>
                  <th className="kicker px-4 py-3 text-left font-normal">Decision</th>
                </tr>
              </thead>
              <tbody className="ruled">
                {entries.map((e) => (
                  <tr key={e.id} className="hover:bg-sunken/60">
                    <td className="px-4 py-3">
                      <Link href="/portfolio" className="no-underline">
                        <span className="font-mono text-xs font-medium text-accent-text">{e.id}</span> <span className="font-medium text-ink">{e.title}</span>
                      </Link>
                      <div className="mt-0.5 text-xs text-muted">{e.torRef ? "From the Terms of Reference" : "New problem"} · {e.status}</div>
                    </td>
                    {CRITERIA.map((c) => (
                      <td key={c} className="px-2 py-3 text-center">
                        <ScoreCell value={e.scores[c]} />
                      </td>
                    ))}
                    <td className="px-2 py-3 text-center font-mono font-medium text-ink">{averageScore(e) ?? "·"}</td>
                    <td className="px-4 py-3">
                      <StatusPill status={e.goNoGo} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={Table2} title="No portfolio entries" text="Entries and their scores are created on the Portfolio tab." />
        )}
        <p className="text-xs leading-4 text-muted">Scores 1 (weak) to 5 (strong) per criterion, set on the Portfolio tab. Columns: {CRITERIA.map((c) => `${SHORT[c]} ${CRITERION_LABELS[c].toLowerCase()}`).join(", ")}.</p>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-4">
          <SectionHeading num="02" title="Environmental counter" />
          {errors.footprint ? <ErrorBanner title="Relayer not reachable" text={retry(errors.footprint)} /> : null}
          {footprint ? (
            <>
              <Panel title="Where the gas goes" kicker="Per module, since deployment">
                <dl className="ruled -mx-[18px] -mt-[14px] px-[18px]">
                  {Object.entries(footprint.byModule)
                    .sort((a, b) => b[1].count - a[1].count)
                    .map(([m, t]) => (
                      <div key={m} className="kv">
                        <dt>{MODULE_LABELS[m] ?? m}</dt>
                        <dd className="flex flex-wrap items-baseline gap-x-3">
                          <span className="font-medium text-ink">{t.count} tx</span>
                          <span className="font-mono text-xs text-muted">{formatNumber(t.totalGasUsed)} gas</span>
                          <span className="font-mono text-xs text-muted">{formatEth(t.totalFeeWei)} ETH</span>
                        </dd>
                      </div>
                    ))}
                </dl>
              </Panel>
              <Panel title="How the estimate is made" kicker="Sourced assumptions, not measurements of this platform" actions={<Leaf size={16} strokeWidth={1.75} className="text-muted" aria-hidden />}>
                <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-5 text-ink-2">
                  <li>Each transaction costs its share of the Base sequencer, {footprint.assumptions.l2WhPerTx} Wh (1.5 kW of hardware assumed, about 125 user operations a second on Base over the past day, L2BEAT, read 2026-09-24), plus its share of Ethereum for the data it posts: {footprint.assumptions.l1WhPerGas} Wh per unit of L1 gas, from Ethereum's consumption of about 2,601 MWh a year (Crypto Carbon Ratings Institute, cited by ethereum.org) over about 81.8 trillion gas a year, measured from the chain on 2026-09-24.</li>
                  <li>The L1 data gas comes from each receipt ({footprint.estimate.entriesWithL1Data} of {footprint.estimate.count} have it); otherwise {footprint.assumptions.defaultL1GasPerTx} units are assumed, this deployment's own average.</li>
                  <li>CO2 uses the global average of {footprint.assumptions.gramsCo2PerWh} g per Wh, 445 g per kWh in 2024 (International Energy Agency, Electricity 2025), since nodes run in many countries.</li>
                  <li>Reference points: a plain email about {footprint.assumptions.emailWh} Wh, a card payment about {footprint.assumptions.cardPaymentWh} Wh. This deployment so far equals about {footprint.estimate.equivalentCardPayments} card payments.</li>
                  <li>Sources and dates are in the MVP report; they are to be read again before a go or no-go decision.</li>
                </ul>
              </Panel>
            </>
          ) : null}
        </section>

        <section className="space-y-4">
          <SectionHeading num="03" title="Recent transactions" count={footprint?.entries.length} />
          {footprint?.entries.length ? (
            <div className="card ruled">
              {footprint.entries.slice(0, 12).map((e) => (
                <a key={e.txHash} href={`${EXPLORER}${e.txHash}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-4 py-2.5 text-[13px] no-underline hover:bg-sunken/60">
                  <span className="w-[150px] shrink-0 truncate font-medium text-ink">{MODULE_LABELS[e.module] ?? e.module}</span>
                  <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted">{e.txHash}</span>
                  <span className="shrink-0 font-mono text-xs text-ink-2">{formatNumber(e.gasUsed)} gas</span>
                  {e.blockNumber ? <span className="tag">block {e.blockNumber}</span> : null}
                </a>
              ))}
            </div>
          ) : footprint ? (
            <EmptyState icon={Activity} title="No transactions recorded" text="Run the relayer's sync-footprint script to read the history from the chain." />
          ) : null}
        </section>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-4">
          <SectionHeading num="04" title="System status" />
          {errors.status ? <ErrorBanner title="Relayer not reachable" text={retry(errors.status)} /> : null}
          {status ? (
            <Panel title={status.ok ? "Relayer up" : "Relayer degraded"} kicker={`Checked ${formatChainTime(String(Math.floor(new Date(status.checkedAt).getTime() / 1000)))}`} actions={<StatusPill status={status.ok ? "active" : "invalid"} label={status.ok ? "Up" : "Down"} />}>
              <dl className="ruled -mx-[18px] -mt-[14px] px-[18px]">
                <Row label="Chain" value={`Test network, chain ${status.chainId}, block ${formatNumber(status.blockNumber)}`} />
                <Row label="Relayer wallet" value={<code className="font-mono text-xs">{status.relayer.address}</code>} sub={`${formatEth(status.relayer.balanceWei)} ETH for gas`} />
                <Row label="Identity layer" value={status.identity === "neuro" ? "Neuro sandbox, legal identity signatures" : "Local mock provider"} />
                <Row label="AI service" value="Anthropic API, every output a suggestion" />
                {(["forwarder", "roles", "messageRegistry", "cashTrailRegistry", "supplyTrailRegistry", "whiteFlagRegistry"] as const).map((k) => (
                  <Row key={k} label={CONTRACT_LABELS[k]} value={<code className="font-mono text-xs">{String(status.contracts[k])}</code>} />
                ))}
              </dl>
            </Panel>
          ) : null}
        </section>

        <section className="space-y-4">
          <SectionHeading num="05" title="Role holders" />
          {errors.roles ? <ErrorBanner title="Could not read role events" text={retry(errors.roles)} /> : null}
          {holders ? (
            <Panel title="Read from the ledger" kicker={`RoleGranted and RoleRevoked events to block ${formatNumber(holders.scannedToBlock)}`} actions={<ShieldCheck size={16} strokeWidth={1.75} className="text-muted" aria-hidden />}>
              <dl className="ruled -mx-[18px] -mt-[14px] px-[18px]">
                {ALL_ROLES.map((r) => (
                  <div key={r} className="kv">
                    <dt>
                      <RoleBadge role={r} compact />
                    </dt>
                    <dd className="space-y-1">
                      {holders.holders[r]?.length ? (
                        holders.holders[r].map((a) => (
                          <code key={a} className="block font-mono text-xs">
                            {a}
                          </code>
                        ))
                      ) : (
                        <span className="text-muted">nobody</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="text-xs leading-4 text-muted">Granting and revoking roles stays with the admin key outside the app until real role holders are named ({ROLE_LABELS.admin} decision).</p>
            </Panel>
          ) : null}
        </section>
      </div>

      <section className="space-y-4">
        <SectionHeading num="06" title="Ask the documents" />
        <Panel title="Question over the programme documents" kicker="AI suggestion with its sources" actions={<MessageCircleQuestion size={16} strokeWidth={1.75} className="text-muted" aria-hidden />}>
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              void ask();
            }}
          >
            <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="What is decided about data protection for cash distributions?" className="input flex-1" aria-label="Question" />
            <button type="submit" disabled={asking || !question.trim()} className="btn btn-ai rounded-full">
              {asking ? "Reading" : "Ask AI"}
            </button>
          </form>
          {errors.ask ? <ErrorBanner title="AI request failed" text={errors.ask} /> : null}
          {answer ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <SuggestionLabel>
                <div className="flex items-center gap-2">
                  <StatusPill status={answer.content.coverage === "answered" ? "found" : answer.content.coverage === "partial" ? "pending" : "not_found"} label={COVERAGE[answer.content.coverage]} />
                </div>
                <p className="mt-2 whitespace-pre-wrap leading-[22px]">{answer.content.answer}</p>
                {answer.content.citations.length ? (
                  <p className="mt-2 font-mono text-[11px] text-muted">cites {answer.content.citations.join(", ")}</p>
                ) : null}
              </SuggestionLabel>
              <div>
                <div className="kicker mb-2">Passages given to the model</div>
                <ol className="ruled rounded-[var(--fk-radius-md)] border border-line">
                  {answer.passages.map((p) => (
                    <li key={p.id} className={`px-3 py-2 text-xs leading-4 ${answer.content.citations.includes(p.id) ? "bg-ai-tint/60" : ""}`}>
                      <div className="font-mono text-[11px] text-muted">
                        {p.id} · {p.source} · {p.heading}
                      </div>
                      <p className="mt-1 line-clamp-4 text-ink-2">{p.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ) : null}
        </Panel>
      </section>
    </div>
  );
}

const SHORT: Record<(typeof CRITERIA)[number], string> = {
  problemFit: "Fit",
  technicalFeasibility: "Tech",
  conventionalComparison: "Conv",
  environmentalFootprint: "Env",
  dataProtection: "Data",
  humanitarianPrinciples: "Hum",
  operationalReadiness: "Ops",
};

const CONTRACT_LABELS = {
  forwarder: "Forwarder",
  roles: "Roles",
  messageRegistry: "Message registry",
  cashTrailRegistry: "Cash trail registry",
  supplyTrailRegistry: "Supply trail registry",
  whiteFlagRegistry: "White flag registry",
} as const;

const COVERAGE = { answered: "Answered from sources", partial: "Partly covered", not_in_sources: "Not in the sources" } as const;

function ScoreCell({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted">·</span>;
  return (
    <span className="inline-flex flex-col items-center gap-1">
      <span className="font-mono text-sm font-medium text-ink">{value}</span>
      <Dots value={value} />
    </span>
  );
}

function Row({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="kv">
      <dt>{label}</dt>
      <dd>
        {value}
        {sub ? <div className="text-xs text-muted">{sub}</div> : null}
      </dd>
    </div>
  );
}
