"use client";
// Problem Portfolio tab. A living registry of the problems the Terms of Reference list plus new ones,
// with the seven criteria scores and the go/no-go status per entry. Reading is open;
// editing needs the admin role and every save is signed by the browser key. AI can
// suggest preliminary scores and point out similar entries; the Product Owner decides.
import { ListChecks } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { Suggestion } from "@/lib/messagesApi";
import {
  averageScore,
  CRITERIA,
  CRITERION_LABELS,
  emptyScores,
  GO_NO_GO,
  PORTFOLIO_STATUSES,
  SUPPORT_NETWORK,
  type Criterion,
  type PortfolioEntry,
} from "@/lib/portfolio";
import { useSession } from "@/lib/session";
import { getJson, postSigned } from "@/lib/signedRequest";
import { EmptyState, InlineError } from "./Feedback";
import { Dots, EntryRow, Field, Panel, SectionHeading } from "./Kit";
import { RequireRole } from "./RequireRole";
import { SuggestionLabel } from "./SuggestionLabel";

type ScoreSuggestion = { scores: Record<Criterion, number>; reasoning: Record<Criterion, string>; evidenceNeeded: string[]; summary: string };
type SimilarEntries = { matches: Array<{ id: string; similarity: string; reason: string }>; summary: string };

function blankEntry(): PortfolioEntry {
  return {
    id: "",
    title: "",
    torRef: "",
    description: "",
    owner: "",
    hypothesis: "",
    mvpScope: "",
    priority: 3,
    status: "assessed",
    supportNetwork: [],
    scores: emptyScores(),
    goNoGo: "pending",
    notes: "",
    updatedAt: "",
  };
}

export function PortfolioTab() {
  const session = useSession();
  const [entries, setEntries] = useState<PortfolioEntry[]>([]);
  const [draft, setDraft] = useState<PortfolioEntry | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [score, setScore] = useState<Suggestion<ScoreSuggestion> | null>(null);
  const [similar, setSimilar] = useState<Suggestion<SimilarEntries> | null>(null);

  const refresh = useCallback(async () => {
    try {
      setEntries((await getJson<{ entries: PortfolioEntry[] }>("/api/portfolio")).entries);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not load the portfolio");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  function open(entry: PortfolioEntry) {
    setDraft({ ...entry, scores: { ...entry.scores } });
    setScore(null);
    setSimilar(null);
  }

  async function save() {
    if (!draft || !session.account) return;
    if (!draft.id.trim() || !draft.title.trim()) return setError("id and title are required");
    setSaving(true);
    setError(null);
    try {
      const { updatedAt: _u, ...entry } = draft;
      await postSigned("/api/portfolio", { entry }, session.account);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "save failed");
    } finally {
      setSaving(false);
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

  async function post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const json = (await res.json()) as T & { error?: string };
    if (!res.ok) throw new Error(json.error ?? "request failed");
    return json;
  }

  const set = <K extends keyof PortfolioEntry>(key: K, value: PortfolioEntry[K]) => draft && setDraft({ ...draft, [key]: value });

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="space-y-4">
        <SectionHeading
          num="01"
          title="Entries"
          count={entries.length}
          action={
            <RequireRole roles={["admin"]} hideWhenGated>
              <button type="button" onClick={() => open(blankEntry())} className="btn btn-secondary rounded-full">
                New entry
              </button>
            </RequireRole>
          }
        />
        <InlineError message={error} />
        <ul className="space-y-2">
          {entries.map((e) => (
            <li key={e.id}>
              <EntryRow
                selected={draft?.id === e.id}
                onClick={() => open(e)}
                code={e.id}
                title={e.title}
                meta={
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>{e.torRef ? "From the Terms of Reference" : "New problem"}</span>
                    <Dots value={averageScore(e)} label="score" />
                  </span>
                }
                status={e.status}
                tags={[e.goNoGo.replace("_", " "), e.owner || "owner not named"]}
                aside={`P${e.priority}`}
              />
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <SectionHeading num="02" title={draft ? draft.title || "New entry" : "Entry"} />
        {!draft ? <EmptyState icon={ListChecks} title="No entry selected" text="Pick a problem from the registry to read it, score it against the seven criteria or record the go or no-go decision." /> : null}
        {draft ? (
          <Panel title={draft.updatedAt ? "Edit entry" : "New entry"} kicker={draft.id || "Unsaved"}>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Id">
                <input value={draft.id} onChange={(e) => set("id", e.target.value)} disabled={!!draft.updatedAt} className="input" />
              </Field>
              <Field label="Problem in the Terms of Reference (blank for a new problem)">
                <input value={draft.torRef} onChange={(e) => set("torRef", e.target.value)} className="input" />
              </Field>
              <Field label="Priority (1 highest)">
                <input type="number" min={1} max={9} value={draft.priority} onChange={(e) => set("priority", Number(e.target.value) || 1)} className="input" />
              </Field>
            </div>
            <Field label="Title">
              <input value={draft.title} onChange={(e) => set("title", e.target.value)} className="input" />
            </Field>
            <Field label="Description (the problem today)">
              <textarea rows={3} value={draft.description} onChange={(e) => set("description", e.target.value)} className="input" />
            </Field>
            <Field label="Owner (internal problem owner, role or team)">
              <input value={draft.owner} onChange={(e) => set("owner", e.target.value)} className="input" />
            </Field>
            <Field label="Hypothesis">
              <textarea rows={2} value={draft.hypothesis} onChange={(e) => set("hypothesis", e.target.value)} className="input" />
            </Field>
            <Field label="Pilot scope">
              <textarea rows={2} value={draft.mvpScope} onChange={(e) => set("mvpScope", e.target.value)} className="input" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Status">
                <select value={draft.status} onChange={(e) => set("status", e.target.value as PortfolioEntry["status"])} className="input">
                  {PORTFOLIO_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Go / no-go">
                <select value={draft.goNoGo} onChange={(e) => set("goNoGo", e.target.value as PortfolioEntry["goNoGo"])} className="input">
                  {GO_NO_GO.map((g) => (
                    <option key={g} value={g}>
                      {g.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Support network">
              <div className="flex flex-wrap gap-2">
                {SUPPORT_NETWORK.map((n) => (
                  <label key={n} className={`tag cursor-pointer ${draft.supportNetwork.includes(n) ? "border-navy bg-navy text-white" : ""}`}>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={draft.supportNetwork.includes(n)}
                      onChange={(e) => set("supportNetwork", e.target.checked ? [...draft.supportNetwork, n] : draft.supportNetwork.filter((x) => x !== n))}
                    />
                    {n}
                  </label>
                ))}
              </div>
            </Field>
            <div>
              <div className="flex items-center justify-between">
                <span className="f-label mb-0">Seven criteria, 1 weak to 5 strong</span>
                <Dots value={averageScore(draft)} label="average" />
              </div>
              <div className="ruled mt-2 rounded-[var(--fk-radius-md)] border border-line">
                {CRITERIA.map((c) => (
                  <label key={c} className="flex items-center justify-between gap-3 px-3 py-2 text-[13px]">
                    <span className="text-ink-2">{CRITERION_LABELS[c]}</span>
                    <span className="flex items-center gap-3">
                      <Dots value={draft.scores[c]} />
                      <select
                        value={draft.scores[c] ?? ""}
                        onChange={(e) => set("scores", { ...draft.scores, [c]: e.target.value === "" ? null : Number(e.target.value) })}
                        className="input h-8 min-h-0 w-[72px] py-0"
                      >
                        <option value="">none</option>
                        {[1, 2, 3, 4, 5].map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <Field label="Notes">
              <textarea rows={2} value={draft.notes} onChange={(e) => set("notes", e.target.value)} className="input" />
            </Field>
            <div className="flex flex-wrap gap-2 border-t border-line pt-4">
              <RequireRole roles={["admin"]}>
                <button type="button" disabled={saving} onClick={() => void save()} className="btn btn-primary rounded-full">
                  {saving ? "Signing and saving" : "Save (signed)"}
                </button>
              </RequireRole>
              {draft.updatedAt ? (
                <>
                  <button type="button" disabled={aiBusy !== null} onClick={() => void runAi("score", () => post<Suggestion<ScoreSuggestion>>("/api/ai/portfolio-score", { id: draft.id }), setScore)} className="btn btn-ai rounded-full">
                    {aiBusy === "score" ? "Scoring" : "Suggest scores with AI"}
                  </button>
                  <button type="button" disabled={aiBusy !== null} onClick={() => void runAi("similar", () => post<Suggestion<SimilarEntries>>("/api/ai/portfolio-similar", { id: draft.id }), setSimilar)} className="btn btn-ai rounded-full">
                    {aiBusy === "similar" ? "Comparing" : "Find similar entries with AI"}
                  </button>
                </>
              ) : null}
            </div>
            {score ? (
              <SuggestionLabel>
                <p>{score.content.summary}</p>
                <ul className="mt-1 list-disc pl-5 text-xs">
                  {CRITERIA.map((c) => (
                    <li key={c}>
                      {CRITERION_LABELS[c]}: <strong>{score.content.scores[c]}</strong>. {score.content.reasoning[c]}
                    </li>
                  ))}
                </ul>
                {score.content.evidenceNeeded.length ? <p className="mt-1 text-xs text-muted">Evidence needed: {score.content.evidenceNeeded.join("; ")}</p> : null}
                <button type="button" onClick={() => set("scores", { ...score.content.scores })} className="mt-1 text-xs text-accent underline">
                  Apply these scores to the form (you still save them yourself)
                </button>
              </SuggestionLabel>
            ) : null}
            {similar ? (
              <SuggestionLabel>
                <p>{similar.content.summary}</p>
                <ul className="mt-1 list-disc pl-5 text-xs">
                  {similar.content.matches.map((m) => (
                    <li key={m.id}>
                      {m.id}, {m.similarity}: {m.reason}
                    </li>
                  ))}
                </ul>
              </SuggestionLabel>
            ) : null}
          </Panel>
        ) : null}
      </section>
    </div>
  );
}
