"use client";
// Pro Bono Board tab. Assignments in the ToR structure (context, expected outcome,
// skills required, effort, deadline) plus the submitting colleague and support network;
// a professional pool by alias; matching and status tracking; an impact counter. Admin
// writes are signed by the browser key. AI can suggest matches and normalise a request.
import { Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { Suggestion } from "@/lib/messagesApi";
import { SUPPORT_NETWORK } from "@/lib/portfolio";
import { ASSIGNMENT_STATUSES, ONBOARDING, SOURCE_LABELS, SOURCES, type Assignment, type Impact, type Professional } from "@/lib/probono";
import { useSession } from "@/lib/session";
import { getJson, postSigned } from "@/lib/signedRequest";
import { EmptyState, InlineError } from "./Feedback";
import { EntryRow, Field, Panel, SectionHeading, Stat, StatStrip } from "./Kit";
import { RequireRole } from "./RequireRole";
import { SuggestionLabel } from "./SuggestionLabel";

type Board = { assignments: Assignment[]; professionals: Professional[]; impact: Impact };
type Match = { candidates: Array<{ professionalId: string; alias: string; fit: string; reason: string; gaps: string[] }>; summary: string };
type Normalised = { title: string; context: string; expectedOutcome: string; skillsRequired: string[]; estimatedHours: number | null; deadline: string; questionsForSubmitter: string[] };

const blankAssignment = (): Assignment => ({
  id: "",
  title: "",
  context: "",
  expectedOutcome: "",
  skillsRequired: [],
  estimatedHours: null,
  deadline: "",
  submittedBy: "",
  supportNetwork: [],
  status: "open",
  assignedTo: null,
  hoursDelivered: 0,
  outcomeNote: "",
  updatedAt: "",
});

const blankProfessional = (): Professional => ({ id: "", alias: "", skills: [], availability: "", source: "independent", onboardingStatus: "invited", updatedAt: "" });

export function ProBonoTab() {
  const session = useSession();
  const [board, setBoard] = useState<Board | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [professional, setProfessional] = useState<Professional | null>(null);
  const [rawRequest, setRawRequest] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [match, setMatch] = useState<Suggestion<Match> | null>(null);
  const [normalised, setNormalised] = useState<Suggestion<Normalised> | null>(null);

  const refresh = useCallback(async () => {
    try {
      setBoard(await getJson<Board>("/api/probono"));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not load the board");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function saveAssignment() {
    if (!assignment || !session.account) return;
    if (!assignment.id.trim() || !assignment.title.trim()) return setError("id and title are required");
    setSaving(true);
    setError(null);
    try {
      const { updatedAt: _u, ...item } = assignment;
      await postSigned("/api/probono", { collection: "assignments", item }, session.account);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "save failed");
    } finally {
      setSaving(false);
    }
  }

  async function saveProfessional() {
    if (!professional || !session.account) return;
    if (!professional.id.trim() || !professional.alias.trim()) return setError("id and alias are required");
    setSaving(true);
    setError(null);
    try {
      const { updatedAt: _u, ...item } = professional;
      await postSigned("/api/probono", { collection: "professionals", item }, session.account);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "save failed");
    } finally {
      setSaving(false);
    }
  }

  async function post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const json = (await res.json()) as T & { error?: string };
    if (!res.ok) throw new Error(json.error ?? "request failed");
    return json;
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

  const setA = <K extends keyof Assignment>(key: K, value: Assignment[K]) => assignment && setAssignment({ ...assignment, [key]: value });
  const setP = <K extends keyof Professional>(key: K, value: Professional[K]) => professional && setProfessional({ ...professional, [key]: value });
  const list = (v: string) => v.split(",").map((s) => s.trim()).filter(Boolean);

  return (
    <div className="space-y-8">
      {board ? (
        <StatStrip columns={5}>
          <Stat label="Assignments" value={board.impact.assignments} sub="open, matched or done" />
          <Stat label="In progress" value={board.impact.inProgress} sub="matched and started" />
          <Stat label="Done" value={board.impact.done} sub="with an outcome note" />
          <Stat label="Hours delivered" value={board.impact.hoursDelivered} sub="across all assignments" />
          <Stat label="Professionals" value={board.impact.professionals} sub="in the pool, by alias" />
        </StatStrip>
      ) : null}
      <InlineError message={error} />

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-4">
          <SectionHeading
            num="01"
            title="Assignments"
            count={board?.assignments.length}
            action={
              <RequireRole roles={["admin"]} hideWhenGated>
                <button type="button" onClick={() => setAssignment(blankAssignment())} className="btn btn-secondary rounded-full">
                  New assignment
                </button>
              </RequireRole>
            }
          />
          <ul className="space-y-2">
            {board?.assignments.map((a) => (
              <li key={a.id}>
                <EntryRow
                  selected={assignment?.id === a.id}
                  onClick={() => {
                    setAssignment({ ...a });
                    setMatch(null);
                  }}
                  code={a.id}
                  title={a.title}
                  meta={[a.assignedTo ? board.professionals.find((p) => p.id === a.assignedTo)?.alias ?? a.assignedTo : "nobody assigned", a.deadline ? `due ${a.deadline}` : "no deadline", a.estimatedHours ? `${a.estimatedHours} h estimated` : null].filter(Boolean).join(" · ")}
                  status={a.status}
                  tags={a.skillsRequired.slice(0, 3)}
                />
              </li>
            ))}
          </ul>

          <RequireRole roles={["admin"]}>
            <Panel title="Normalise a colleague's request" kicker="Intake">
              <textarea rows={3} value={rawRequest} onChange={(e) => setRawRequest(e.target.value)} placeholder="Paste the request as the colleague wrote it" className="input" />
              <button type="button" disabled={!rawRequest.trim() || aiBusy !== null} onClick={() => void runAi("normalise", () => post<Suggestion<Normalised>>("/api/ai/probono-normalise", { text: rawRequest }), setNormalised)} className="btn btn-ai">
                {aiBusy === "normalise" ? "Normalising" : "Normalise with AI"}
              </button>
              {normalised ? (
                <SuggestionLabel>
                  <p className="font-medium">{normalised.content.title}</p>
                  <p className="text-xs">Context: {normalised.content.context}</p>
                  <p className="text-xs">Expected outcome: {normalised.content.expectedOutcome}</p>
                  <p className="text-xs">Skills: {normalised.content.skillsRequired.join(", ") || "none"}. Hours: {normalised.content.estimatedHours ?? "not set"}. Deadline: {normalised.content.deadline || "not set"}.</p>
                  {normalised.content.questionsForSubmitter.length ? <p className="text-xs text-muted">Ask the submitter: {normalised.content.questionsForSubmitter.join("; ")}</p> : null}
                  <button
                    type="button"
                    onClick={() => setAssignment({ ...blankAssignment(), ...normalised.content })}
                    className="mt-1 text-xs text-accent underline"
                  >
                    Use as a new assignment (you fill the id and save)
                  </button>
                </SuggestionLabel>
              ) : null}
            </Panel>
          </RequireRole>
        </section>

        <section className="space-y-4">
          <SectionHeading num="02" title={assignment ? assignment.title || "New assignment" : "Assignment"} />
          {assignment ? (
            <Panel title={assignment.updatedAt ? "Edit assignment" : "New assignment"} kicker={assignment.id || "Unsaved"}>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Id">
                  <input value={assignment.id} onChange={(e) => setA("id", e.target.value)} disabled={!!assignment.updatedAt} className="input" />
                </Field>
                <Field label="Title">
                  <input value={assignment.title} onChange={(e) => setA("title", e.target.value)} className="input" />
                </Field>
              </div>
              <Field label="Context">
                <textarea rows={2} value={assignment.context} onChange={(e) => setA("context", e.target.value)} className="input" />
              </Field>
              <Field label="Expected outcome">
                <textarea rows={2} value={assignment.expectedOutcome} onChange={(e) => setA("expectedOutcome", e.target.value)} className="input" />
              </Field>
              <Field label="Skills required (comma separated)">
                <input value={assignment.skillsRequired.join(", ")} onChange={(e) => setA("skillsRequired", list(e.target.value))} className="input" />
              </Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Estimated hours">
                  <input type="number" min={0} value={assignment.estimatedHours ?? ""} onChange={(e) => setA("estimatedHours", e.target.value === "" ? null : Number(e.target.value))} className="input" />
                </Field>
                <Field label="Deadline">
                  <input type="date" value={assignment.deadline} onChange={(e) => setA("deadline", e.target.value)} className="input" />
                </Field>
                <Field label="Submitted by (role or team)">
                  <input value={assignment.submittedBy} onChange={(e) => setA("submittedBy", e.target.value)} className="input" />
                </Field>
              </div>
              <Field label="Support network">
                <div className="flex flex-wrap gap-2">
                  {SUPPORT_NETWORK.map((n) => (
                    <label key={n} className={`tag cursor-pointer ${assignment.supportNetwork.includes(n) ? "border-navy bg-navy text-white" : ""}`}>
                      <input type="checkbox" className="sr-only" checked={assignment.supportNetwork.includes(n)} onChange={(e) => setA("supportNetwork", e.target.checked ? [...assignment.supportNetwork, n] : assignment.supportNetwork.filter((x) => x !== n))} />
                      {n}
                    </label>
                  ))}
                </div>
              </Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Status">
                  <select value={assignment.status} onChange={(e) => setA("status", e.target.value as Assignment["status"])} className="input">
                    {ASSIGNMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Assigned to">
                  <select value={assignment.assignedTo ?? ""} onChange={(e) => setA("assignedTo", e.target.value || null)} className="input">
                    <option value="">nobody</option>
                    {board?.professionals.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.alias}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Hours delivered">
                  <input type="number" min={0} value={assignment.hoursDelivered} onChange={(e) => setA("hoursDelivered", Number(e.target.value) || 0)} className="input" />
                </Field>
              </div>
              <Field label="Outcome note">
                <textarea rows={2} value={assignment.outcomeNote} onChange={(e) => setA("outcomeNote", e.target.value)} className="input" />
              </Field>
              <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                <RequireRole roles={["admin"]}>
                  <button type="button" disabled={saving} onClick={() => void saveAssignment()} className="btn btn-primary rounded-full">
                    {saving ? "Signing and saving" : "Save (signed)"}
                  </button>
                </RequireRole>
                {assignment.updatedAt ? (
                  <button type="button" disabled={aiBusy !== null} onClick={() => void runAi("match", () => post<Suggestion<Match>>("/api/ai/probono-match", { id: assignment.id }), setMatch)} className="btn btn-ai rounded-full">
                    {aiBusy === "match" ? "Matching" : "Suggest matches with AI"}
                  </button>
                ) : null}
              </div>
              {match ? (
                <SuggestionLabel>
                  <p>{match.content.summary}</p>
                  <ul className="mt-1 list-disc pl-5 text-xs">
                    {match.content.candidates.map((c) => (
                      <li key={c.professionalId}>
                        <strong>{c.alias}</strong> ({c.fit}): {c.reason}
                        {c.gaps.length ? ` Gaps: ${c.gaps.join(", ")}.` : ""}
                      </li>
                    ))}
                  </ul>
                </SuggestionLabel>
              ) : null}
            </Panel>
          ) : (
            <EmptyState icon={Users} title="No assignment selected" text="Pick one from the list to edit it, match it with a professional or track its outcome." />
          )}

          <SectionHeading
            num="03"
            title="Professional pool"
            count={board?.professionals.length}
            action={
              <RequireRole roles={["admin"]} hideWhenGated>
                <button type="button" onClick={() => setProfessional(blankProfessional())} className="btn btn-secondary rounded-full">
                  New professional
                </button>
              </RequireRole>
            }
          />
          <ul className="space-y-2">
            {board?.professionals.map((p) => (
              <li key={p.id}>
                <EntryRow
                  selected={professional?.id === p.id}
                  onClick={() => setProfessional({ ...p })}
                  title={p.alias}
                  meta={`${SOURCE_LABELS[p.source]} · ${p.onboardingStatus}${p.availability ? ` · ${p.availability}` : ""}`}
                  tags={p.skills.slice(0, 4)}
                />
              </li>
            ))}
          </ul>
          {professional ? (
            <Panel title={professional.updatedAt ? "Edit professional" : "New professional"} kicker="Alias or role label, never a full name">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Id">
                  <input value={professional.id} onChange={(e) => setP("id", e.target.value)} disabled={!!professional.updatedAt} className="input" />
                </Field>
                <Field label="Alias">
                  <input value={professional.alias} onChange={(e) => setP("alias", e.target.value)} className="input" />
                </Field>
              </div>
              <Field label="Skills (comma separated)">
                <input value={professional.skills.join(", ")} onChange={(e) => setP("skills", list(e.target.value))} className="input" />
              </Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Availability">
                  <input value={professional.availability} onChange={(e) => setP("availability", e.target.value)} className="input" />
                </Field>
                <Field label="Source">
                  <select value={professional.source} onChange={(e) => setP("source", e.target.value as Professional["source"])} className="input">
                    {SOURCES.map((s) => (
                      <option key={s} value={s}>
                        {SOURCE_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Onboarding">
                  <select value={professional.onboardingStatus} onChange={(e) => setP("onboardingStatus", e.target.value as Professional["onboardingStatus"])} className="input">
                    {ONBOARDING.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <RequireRole roles={["admin"]}>
                <button type="button" disabled={saving} onClick={() => void saveProfessional()} className="btn btn-primary rounded-full">
                  {saving ? "Signing and saving" : "Save (signed)"}
                </button>
              </RequireRole>
            </Panel>
          ) : null}
        </section>
      </div>
    </div>
  );
}
