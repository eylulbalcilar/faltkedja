"use client";
// Reporting tab. Drafts the weekly update or the monthly management summary from the
// progress file and the dashboard data (an AI suggestion), lets the Product Owner edit
// the markdown, saves it signed, and offers the markdown file and a print view for PDF.
import { useCallback, useEffect, useState } from "react";
import type { Suggestion } from "@/lib/messagesApi";
import type { Report, ReportKind } from "@/lib/reporting";
import { useSession } from "@/lib/session";
import { getJson, postSigned } from "@/lib/signedRequest";
import { RequireRole } from "./RequireRole";
import { SuggestionLabel } from "./SuggestionLabel";

type ReportDraft = { title: string; markdown: string; openQuestions: string[]; decisionsNeeded: string[] };

export function ReportingTab() {
  const session = useSession();
  const [reports, setReports] = useState<Report[]>([]);
  const [kind, setKind] = useState<ReportKind>("weekly");
  const [periodLabel, setPeriodLabel] = useState("");
  const [draft, setDraft] = useState<Suggestion<ReportDraft> | null>(null);
  const [title, setTitle] = useState("");
  const [markdown, setMarkdown] = useState("");
  const [selected, setSelected] = useState<Report | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setReports((await getJson<{ reports: Report[] }>("/api/reports")).reports);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not load reports");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function generate() {
    if (!periodLabel.trim()) return setError("give the period a label, for example week 39 or September 2026");
    setBusy("draft");
    setError(null);
    try {
      const res = await fetch(`/api/ai/report-${kind}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ periodLabel }) });
      const json = (await res.json()) as Suggestion<ReportDraft> & { error?: string };
      if (!res.ok) throw new Error(json.error ?? "draft failed");
      setDraft(json);
      setTitle(json.content.title);
      setMarkdown(json.content.markdown);
    } catch (e) {
      setError(e instanceof Error ? e.message : "draft failed");
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    if (!session.account || !title.trim() || !markdown.trim()) return;
    setBusy("save");
    setError(null);
    try {
      const id = selected?.id ?? `${kind}-${periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      await postSigned("/api/reports", { report: { id, kind, periodLabel, title, markdown } }, session.account);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "save failed");
    } finally {
      setBusy(null);
    }
  }

  function open(report: Report) {
    setSelected(report);
    setKind(report.kind);
    setPeriodLabel(report.periodLabel);
    setTitle(report.title);
    setMarkdown(report.markdown);
    setDraft(null);
  }

  function downloadMarkdown() {
    const blob = new Blob([`# ${title}\n\n${markdown}\n`], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(selected?.id ?? `${kind}-${periodLabel}`).replace(/[^a-z0-9-]+/gi, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /// Opens a print-friendly window with the report; the browser's print dialog saves it as PDF.
  function printReport() {
    const w = window.open("", "_blank", "width=800,height=1000");
    if (!w) return;
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    w.document.write(`<!doctype html><html><head><title>${esc(title)}</title><style>body{font-family:system-ui,sans-serif;max-width:720px;margin:40px auto;line-height:1.5;color:#111}h1{font-size:22px}pre{white-space:pre-wrap;font:inherit}footer{margin-top:40px;font-size:12px;color:#666}</style></head><body><h1>${esc(title)}</h1><pre>${esc(markdown)}</pre><footer>Swedish Red Cross, Blockchain Exploration and Validation Stream. ${esc(periodLabel)}. Prototype data from a public testnet.</footer></body></html>`);
    w.document.close();
    w.focus();
    w.print();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Saved reports</h2>
        {error ? <p className="text-sm text-bad">{error}</p> : null}
        <ul className="space-y-1">
          {reports.length === 0 ? <li className="text-sm text-muted">No reports yet.</li> : null}
          {reports.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => open(r)} className={`w-full rounded border px-3 py-2 text-left text-sm ${selected?.id === r.id ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}>
                <span className="font-medium">{r.title}</span>
                <span className="ml-2 text-xs text-muted">
                  {r.kind}, {r.periodLabel}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => { setSelected(null); setTitle(""); setMarkdown(""); setDraft(null); }} className="rounded border border-line px-3 py-1 text-sm">
          New report
        </button>
      </section>

      <section className="space-y-3 lg:col-span-2">
        <h2 className="text-lg font-semibold">{selected ? "Edit report" : "New report"}</h2>
        <div className="space-y-3 rounded border border-line bg-surface p-4 text-sm">
          <div className="flex flex-wrap items-end gap-2">
            <label className="block">
              <span className="text-muted">Kind</span>
              <select value={kind} onChange={(e) => setKind(e.target.value as ReportKind)} disabled={!!selected} className="input mt-1 w-auto">
                <option value="weekly">Weekly update</option>
                <option value="monthly">Monthly management summary</option>
              </select>
            </label>
            <label className="block flex-1">
              <span className="text-muted">Period label</span>
              <input value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} placeholder="week 39, 2026 or September 2026" className="input mt-1" />
            </label>
            <button type="button" disabled={busy !== null} onClick={() => void generate()} className="rounded border border-line px-3 py-1 disabled:opacity-50">
              {busy === "draft" ? "Drafting" : "Draft with AI"}
            </button>
          </div>
          {draft ? (
            <SuggestionLabel>
              The draft below was written from the progress file and the dashboard data. Edit it before saving.
              {draft.content.decisionsNeeded.length ? <p className="mt-1 text-xs">Decisions needed: {draft.content.decisionsNeeded.join("; ")}</p> : null}
              {draft.content.openQuestions.length ? <p className="mt-1 text-xs text-muted">Open questions: {draft.content.openQuestions.join("; ")}</p> : null}
            </SuggestionLabel>
          ) : null}
          <label className="block">
            <span className="text-muted">Title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="input mt-1" />
          </label>
          <label className="block">
            <span className="text-muted">Markdown</span>
            <textarea rows={18} value={markdown} onChange={(e) => setMarkdown(e.target.value)} className="input mt-1 font-mono text-xs" />
          </label>
          <div className="flex flex-wrap gap-2">
            <RequireRole roles={["admin"]}>
              <button type="button" disabled={busy !== null || !title.trim() || !markdown.trim()} onClick={() => void save()} className="rounded bg-accent px-3 py-1 font-medium text-white disabled:opacity-50">
                {busy === "save" ? "Signing and saving" : "Save (signed)"}
              </button>
            </RequireRole>
            <button type="button" disabled={!markdown.trim()} onClick={downloadMarkdown} className="rounded border border-line px-3 py-1 disabled:opacity-50">
              Download markdown
            </button>
            <button type="button" disabled={!markdown.trim()} onClick={printReport} className="rounded border border-line px-3 py-1 disabled:opacity-50">
              Print or save as PDF
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
