"use client";
// Pro Bono Board tab. Assignments in the ToR structure (context, expected outcome,
// skills required, effort, deadline) plus the submitting colleague and support network;
// a professional pool by alias; matching and status tracking; an impact counter. Admin
// writes are signed by the browser key. AI can suggest matches and normalise a request.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { Suggestion } from "@/lib/messagesApi";
import { SUPPORT_NETWORK } from "@/lib/portfolio";
import { ASSIGNMENT_STATUSES, ONBOARDING, SOURCE_LABELS, SOURCES, type Assignment, type Impact, type Professional } from "@/lib/probono";
import { useSession } from "@/lib/session";
import { getJson, postSigned } from "@/lib/signedRequest";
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
    <div className="space-y-6">
      {board ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {[
            ["Assignments", board.impact.assignments],
            ["In progress", board.impact.inProgress],
            ["Done", board.impact.done],
            ["Hours delivered", board.impact.hoursDelivered],
            ["Professionals", board.impact.professionals],
          ].map(([label, value]) => (
            <div key={label} className="rounded border border-line bg-surface p-3">
              <div className="text-2xl font-semibold">{value}</div>
              <div className="text-xs text-muted">{label}</div>
            </div>
          ))}
        </div>
      ) : null}
      {error ? <p className="text-sm text-bad">{error}</p> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Assignments</h2>
            <RequireRole roles={["admin"]}>
              <button type="button" onClick={() => setAssignment(blankAssignment())} className="rounded border border-line px-3 py-1 text-sm">
                New assignment
              </button>
            </RequireRole>
          </div>
          <ul className="space-y-1">
            {board?.assignments.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => { setAssignment({ ...a }); setMatch(null); }} className={`w-full rounded border px-3 py-2 text-left text-sm ${assignment?.id === a.id ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}>
                  <span className="font-medium">
                    {a.id} {a.title}
                  </span>
                  <span className="ml-2 text-xs text-muted">
                    {a.status.replace("_", " ")}
                    {a.assignedTo ? `, ${board.professionals.find((p) => p.id === a.assignedTo)?.alias ?? a.assignedTo}` : ""}
                    {a.deadline ? `, due ${a.deadline}` : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <RequireRole roles={["admin"]}>
            <div className="space-y-2 rounded border border-line bg-surface p-4 text-sm">
              <h3 className="font-semibold">Normalise a colleague's request</h3>
              <textarea rows={3} value={rawRequest} onChange={(e) => setRawRequest(e.target.value)} placeholder="Paste the request as the colleague wrote it" className="input" />
              <button type="button" disabled={!rawRequest.trim() || aiBusy !== null} onClick={() => void runAi("normalise", () => post<Suggestion<Normalised>>("/api/ai/probono-normalise", { text: rawRequest }), setNormalised)} className="rounded border border-line px-3 py-1 disabled:opacity-50">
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
            </div>
          </RequireRole>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{assignment ? assignment.title || "New assignment" : "Assignment"}</h2>
          {assignment ? (
            <div className="space-y-2 rounded border border-line bg-surface p-4 text-sm">
              <div className="grid grid-cols-2 gap-2">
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
              <div className="grid grid-cols-3 gap-2">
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
                    <label key={n} className="flex items-center gap-1 text-xs">
                      <input type="checkbox" checked={assignment.supportNetwork.includes(n)} onChange={(e) => setA("supportNetwork", e.target.checked ? [...assignment.supportNetwork, n] : assignment.supportNetwork.filter((x) => x !== n))} />
                      {n}
                    </label>
                  ))}
                </div>
              </Field>
              <div className="grid grid-cols-3 gap-2">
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
              <div className="flex flex-wrap gap-2">
                <RequireRole roles={["admin"]}>
                  <button type="button" disabled={saving} onClick={() => void saveAssignment()} className="rounded bg-accent px-3 py-1 font-medium text-white disabled:opacity-50">
                    {saving ? "Signing and saving" : "Save (signed)"}
                  </button>
                </RequireRole>
                {assignment.updatedAt ? (
                  <button type="button" disabled={aiBusy !== null} onClick={() => void runAi("match", () => post<Suggestion<Match>>("/api/ai/probono-match", { id: assignment.id }), setMatch)} className="rounded border border-line px-3 py-1 disabled:opacity-50">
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
            </div>
          ) : (
            <p className="text-sm text-muted">Select an assignment.</p>
          )}

          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Professional pool</h2>
            <RequireRole roles={["admin"]}>
              <button type="button" onClick={() => setProfessional(blankProfessional())} className="rounded border border-line px-3 py-1 text-sm">
                New professional
              </button>
            </RequireRole>
          </div>
          <ul className="space-y-1">
            {board?.professionals.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => setProfessional({ ...p })} className={`w-full rounded border px-3 py-2 text-left text-sm ${professional?.id === p.id ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}>
                  <span className="font-medium">{p.alias}</span>
                  <span className="ml-2 text-xs text-muted">
                    {SOURCE_LABELS[p.source]}, {p.onboardingStatus}, {p.skills.join(", ") || "no skills listed"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {professional ? (
            <div className="space-y-2 rounded border border-line bg-surface p-4 text-sm">
              <p className="text-xs text-muted">Use an alias or a role label, not a full name. The pool is a working list, not a personnel record.</p>
              <div className="grid grid-cols-2 gap-2">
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
              <div className="grid grid-cols-3 gap-2">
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
                <button type="button" disabled={saving} onClick={() => void saveProfessional()} className="rounded bg-accent px-3 py-1 font-medium text-white disabled:opacity-50">
                  {saving ? "Signing and saving" : "Save (signed)"}
                </button>
              </RequireRole>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-muted">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
