"use client";
// Verified Messages tab (for the problem of verified crisis communication). A communicator writes a message, may ask the AI service
// for a draft, a check or translations (all shown as suggestions), sees the hash and
// short code the message will get, confirms in the dialog, signs in the browser and the
// relayer anchors the hash on-chain. Published messages are listed and can be revoked.
import { MessageSquareText } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { messageRegistryAbi } from "@/lib/abi";
import { deployment } from "@/lib/deployment";
import { messageHash } from "@/lib/messageHash";
import { aiApi, messagesApi, type Draft, type FakeFlag, type IndexedMessage, type Suggestion, type Translations } from "@/lib/messagesApi";
import { relayer } from "@/lib/relayer";
import { useSession } from "@/lib/session";
import { shortCode } from "@/lib/shortcode";
import { formatChainTime } from "@/lib/verifyInput";
import { signCall } from "@/lib/wallet";
import { ConfirmDialog } from "./ConfirmDialog";
import { HashDisplay } from "./HashDisplay";
import { EmptyState, ErrorBanner, InlineError } from "./Feedback";
import { Field, Panel, SectionHeading } from "./Kit";
import { RequireRole } from "./RequireRole";
import { StatusPill } from "./StatusPill";
import { SuggestionLabel } from "./SuggestionLabel";
import { TxStatus, type TxState } from "./TxStatus";

type Pending = { action: "publish" | "revoke"; hash: `0x${string}`; text: string; language: string } | null;

export function MessagesTab() {
  const session = useSession();
  const [text, setText] = useState("");
  const [language, setLanguage] = useState("sv");
  const [brief, setBrief] = useState("");
  const [languages, setLanguages] = useState("en, ar");
  const [flag, setFlag] = useState<Suggestion<FakeFlag> | null>(null);
  const [draft, setDraft] = useState<Suggestion<Draft> | null>(null);
  const [translations, setTranslations] = useState<Suggestion<Translations> | null>(null);
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [tx, setTx] = useState<TxState>({ kind: "idle" });
  const [messages, setMessages] = useState<IndexedMessage[]>([]);
  const [listError, setListError] = useState<string | null>(null);
  // A message whose hash is on-chain but whose text could not be recorded yet.
  const [unrecorded, setUnrecorded] = useState<{ text: string; language: string; error: string } | null>(null);

  const hash = text.trim() ? messageHash(text) : null;

  const refresh = useCallback(async () => {
    try {
      setMessages(await messagesApi.list());
      setListError(null);
    } catch (e) {
      setListError(e instanceof Error ? e.message : "could not load messages");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /// Runs one AI task and stores its suggestion. Errors are shown, never hidden.
  async function runAi<T>(name: string, task: () => Promise<T>, store: (v: T) => void) {
    setAiBusy(name);
    setAiError(null);
    try {
      store(await task());
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "AI request failed");
    } finally {
      setAiBusy(null);
    }
  }

  /// Signs and relays the pending action after the user confirmed in the dialog.
  async function confirmPending() {
    if (!pending || !session.account) return;
    const { action, hash: target, text: body, language: lang } = pending;
    setTx({ kind: "signing" });
    try {
      const signed = await signCall({
        account: session.account,
        to: deployment.messageRegistry,
        abi: messageRegistryAbi,
        functionName: action,
        args: [target],
        description: action === "publish" ? "Publish message" : "Revoke message",
      });
      setTx({ kind: "relaying" });
      const result = await relayer.relay(signed.body);
      setTx({ kind: "confirmed", result });
      setPending(null);
      if (action === "publish") {
        setText("");
        setFlag(null);
        await recordText(body, lang);
      }
      // The list reads each message's status from the chain through a public node that can lag
      // a few seconds behind the confirmed block, so refresh after a short pause and once more later.
      await new Promise((r) => setTimeout(r, 2000));
      await refresh();
      setTimeout(() => void refresh(), 6000);
    } catch (e) {
      setTx({ kind: "error", message: e instanceof Error ? e.message : "failed" });
      setPending(null);
    }
  }

  /// Stores the official text in the index. The proof is already on-chain at this point,
  /// so a failure here is reported separately and can be retried without signing again.
  async function recordText(body: string, lang: string) {
    try {
      await messagesApi.record(body, lang);
      setUnrecorded(null);
    } catch (e) {
      setUnrecorded({ text: body, language: lang, error: e instanceof Error ? e.message : "failed" });
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="space-y-4">
        <SectionHeading num="01" title="Compose" />
        <RequireRole roles={["communicator"]}>
          <Panel title="New official message" kicker="Communicator">
            <Field label="Brief for a draft (optional)">
              <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={2} placeholder="Shelter opens 18:00 at Storgatan school, bring ID, pets allowed." className="input" />
            </Field>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <label className="flex items-center gap-2">
                <span className="f-label mb-0">Language</span>
                <input value={language} onChange={(e) => setLanguage(e.target.value)} className="input w-16" aria-label="Language code" />
              </label>
              <button
                type="button"
                disabled={!brief.trim() || aiBusy !== null}
                onClick={() => void runAi("draft", () => aiApi.draft(brief, language), setDraft)}
                className="btn btn-ai rounded-full"
              >
                {aiBusy === "draft" ? "Drafting" : "Draft with AI"}
              </button>
            </div>
            {draft ? (
              <SuggestionLabel>
                <p className="whitespace-pre-wrap">{draft.content.text}</p>
                {draft.content.notes.length ? (
                  <ul className="mt-2 list-disc pl-5 text-xs text-muted">
                    {draft.content.notes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                ) : null}
                <button type="button" onClick={() => setText(draft.content.text)} className="mt-2 text-xs text-accent underline">
                  Use this text (you can still edit it)
                </button>
              </SuggestionLabel>
            ) : null}

            <Field label="Message text (this exact text is what readers verify)">
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} className="input font-mono" />
            </Field>
            {hash ? <HashDisplay hash={hash} label="Hash this message will get" /> : null}

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm">
              <button
                type="button"
                disabled={!hash || aiBusy !== null}
                onClick={() => void runAi("flag", () => aiApi.flag(text), setFlag)}
                className="btn btn-ai rounded-full"
              >
                {aiBusy === "flag" ? "Checking" : "Check draft with AI"}
              </button>
              <input value={languages} onChange={(e) => setLanguages(e.target.value)} className="input w-28" aria-label="Target languages" />
              <button
                type="button"
                disabled={!hash || aiBusy !== null}
                onClick={() =>
                  void runAi(
                    "translate",
                    () => aiApi.translate(text, languages.split(",").map((l) => l.trim()).filter(Boolean)),
                    setTranslations,
                  )
                }
                className="btn btn-ai rounded-full"
              >
                {aiBusy === "translate" ? "Translating" : "Translate with AI"}
              </button>
              <button
                type="button"
                disabled={!hash || tx.kind === "signing" || tx.kind === "relaying"}
                onClick={() => hash && setPending({ action: "publish", hash, text, language })}
                className="btn btn-primary rounded-full"
              >
                Publish
              </button>
            </div>
            <InlineError message={aiError} title="AI request failed" />
            {flag ? (
              <SuggestionLabel>
                <p>
                  Verdict: <strong>{flag.content.verdict}</strong>
                </p>
                <ul className="mt-1 list-disc pl-5 text-xs">
                  {flag.content.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <p className="mt-1 text-xs text-muted">{flag.content.advice}</p>
              </SuggestionLabel>
            ) : null}
            {translations ? (
              <SuggestionLabel>
                {translations.content.translations.map((t) => (
                  <div key={t.language} className="mt-1 border-t border-line pt-1">
                    <span className="text-xs uppercase text-muted">{t.language}</span>
                    <p className="whitespace-pre-wrap">{t.text}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setText(t.text);
                        setLanguage(t.language);
                      }}
                      className="text-xs text-accent underline"
                    >
                      Use as a new message in {t.language}
                    </button>
                  </div>
                ))}
                {translations.content.notes.map((n) => (
                  <p key={n} className="mt-1 text-xs text-muted">
                    {n}
                  </p>
                ))}
              </SuggestionLabel>
            ) : null}
            <TxStatus state={tx} />
            {unrecorded ? (
              <ErrorBanner
                tone="warn"
                title="Proof on-chain, text not recorded yet"
                text={
                  <span>
                    {unrecorded.error}.{" "}
                    <button type="button" onClick={() => void recordText(unrecorded.text, unrecorded.language).then(refresh)} className="font-medium text-ink underline">
                      Record the text again
                    </button>
                  </span>
                }
              />
            ) : null}
          </Panel>
        </RequireRole>
      </section>

      <section className="space-y-4">
        <SectionHeading num="02" title="Published" count={messages.length} />
        <InlineError message={listError} title="Could not load" />
        {messages.length === 0 && !listError ? <EmptyState icon={MessageSquareText} title="Nothing published yet" text="Messages published by a communicator appear here with their short code and status." /> : null}
        <ul className="space-y-2">
          {messages.map((m) => (
            <li key={m.hash} className="card p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-lg font-semibold tracking-[0.18em] text-ink">{m.shortCode}</span>
                <StatusPill status={m.status} />
              </div>
              <p className="mt-2 whitespace-pre-wrap leading-[22px] text-ink">{m.text}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <span className="tag">{m.language}</span>
                <span className="font-mono text-[11px] text-muted">
                  published {formatChainTime(m.publishedAt)}
                  {m.status === "revoked" ? `, revoked ${formatChainTime(m.revokedAt)}` : ""}
                </span>
                {m.status === "authentic" ? (
                  <RequireRole roles={["communicator"]} hideWhenGated>
                    <button type="button" onClick={() => setPending({ action: "revoke", hash: m.hash, text: m.text, language: m.language })} className="btn btn-danger ml-auto h-7 min-h-0 rounded-full px-3 text-xs">
                      Revoke
                    </button>
                  </RequireRole>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <ConfirmDialog
        open={pending !== null}
        title={pending?.action === "revoke" ? "Revoke this message" : "Publish this message"}
        role="communicator"
        busy={tx.kind === "signing" || tx.kind === "relaying"}
        lines={
          pending
            ? [
                { label: "Action", value: pending.action },
                { label: "Short code", value: shortCode(pending.hash) },
                { label: "Hash", value: pending.hash },
                { label: "Text", value: pending.text.length > 160 ? `${pending.text.slice(0, 160)}...` : pending.text },
              ]
            : []
        }
        onConfirm={() => void confirmPending()}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}

