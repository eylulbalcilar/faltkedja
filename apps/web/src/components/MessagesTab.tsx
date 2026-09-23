"use client";
// Verified Messages tab (ToR 2.1). A communicator writes a message, may ask the AI service
// for a draft, a check or translations (all shown as suggestions), sees the hash and
// short code the message will get, confirms in the dialog, signs in the browser and the
// relayer anchors the hash on-chain. Published messages are listed and can be revoked.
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
import { RequireRole } from "./RequireRole";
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
      await refresh();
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
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Compose</h2>
        <RequireRole roles={["communicator"]}>
          <div className="space-y-3 rounded border border-line bg-surface p-4">
            <label className="block text-sm">
              <span className="text-muted">Brief for a draft (optional)</span>
              <textarea
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                rows={2}
                placeholder="Shelter opens 18:00 at Storgatan school, bring ID, pets allowed."
                className="mt-1 w-full rounded border border-line p-2 text-sm"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <label className="flex items-center gap-1">
                <span className="text-muted">Language</span>
                <input value={language} onChange={(e) => setLanguage(e.target.value)} className="w-16 rounded border border-line px-2 py-1" />
              </label>
              <button
                type="button"
                disabled={!brief.trim() || aiBusy !== null}
                onClick={() => void runAi("draft", () => aiApi.draft(brief, language), setDraft)}
                className="rounded border border-line px-3 py-1 disabled:opacity-50"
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

            <label className="block text-sm">
              <span className="text-muted">Message text (this exact text is what readers verify)</span>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={5}
                className="mt-1 w-full rounded border border-line p-2 font-mono text-sm"
              />
            </label>
            {hash ? <HashDisplay hash={hash} label="Hash this message will get" /> : null}

            <div className="flex flex-wrap gap-2 text-sm">
              <button
                type="button"
                disabled={!hash || aiBusy !== null}
                onClick={() => void runAi("flag", () => aiApi.flag(text), setFlag)}
                className="rounded border border-line px-3 py-1 disabled:opacity-50"
              >
                {aiBusy === "flag" ? "Checking" : "Check draft with AI"}
              </button>
              <input value={languages} onChange={(e) => setLanguages(e.target.value)} className="w-32 rounded border border-line px-2 py-1" />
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
                className="rounded border border-line px-3 py-1 disabled:opacity-50"
              >
                {aiBusy === "translate" ? "Translating" : "Translate with AI"}
              </button>
              <button
                type="button"
                disabled={!hash || tx.kind === "signing" || tx.kind === "relaying"}
                onClick={() => hash && setPending({ action: "publish", hash, text, language })}
                className="rounded bg-accent px-3 py-1 font-medium text-white disabled:opacity-50"
              >
                Publish
              </button>
            </div>
            {aiError ? <p className="text-sm text-bad">{aiError}</p> : null}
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
              <div className="rounded border border-warn/30 bg-warn-soft p-3 text-sm text-warn">
                The proof is on-chain but the text is not in the index yet ({unrecorded.error}).
                <button
                  type="button"
                  onClick={() => void recordText(unrecorded.text, unrecorded.language).then(refresh)}
                  className="ml-2 underline"
                >
                  Record the text again
                </button>
              </div>
            ) : null}
          </div>
        </RequireRole>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Published</h2>
        {listError ? <p className="text-sm text-bad">{listError}</p> : null}
        {messages.length === 0 && !listError ? <p className="text-sm text-muted">Nothing published yet.</p> : null}
        <ul className="space-y-2">
          {messages.map((m) => (
            <li key={m.hash} className="rounded border border-line bg-surface p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-base font-semibold tracking-widest">{m.shortCode}</span>
                <StatusPill status={m.status} />
              </div>
              <p className="mt-1 whitespace-pre-wrap">{m.text}</p>
              <p className="mt-1 text-xs text-muted">
                {m.language}. Published {formatChainTime(m.publishedAt)}
                {m.status === "revoked" ? `, revoked ${formatChainTime(m.revokedAt)}` : ""}.
              </p>
              {m.status === "authentic" ? (
                <RequireRole roles={["communicator"]}>
                  <button
                    type="button"
                    onClick={() => setPending({ action: "revoke", hash: m.hash, text: m.text, language: m.language })}
                    className="mt-2 text-xs text-accent underline"
                  >
                    Revoke
                  </button>
                </RequireRole>
              ) : null}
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

export function StatusPill({ status }: { status: IndexedMessage["status"] }) {
  const style =
    status === "authentic"
      ? "bg-ok-soft text-ok"
      : status === "revoked"
        ? "bg-warn-soft text-warn"
        : "bg-bad-soft text-bad";
  const label = status === "authentic" ? "Authentic" : status === "revoked" ? "Revoked" : "Not found";
  return <span className={`rounded px-2 py-0.5 text-xs font-medium ${style}`}>{label}</span>;
}
