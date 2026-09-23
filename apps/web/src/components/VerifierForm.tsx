"use client";
// Public verifier for messages. Anyone pastes the text they received, or types the short
// code or hash, and gets authentic, revoked or not found with the signing role and time.
// The text is hashed in the browser; only the hash leaves it. No login, no contact with
// SRC. The AI check is optional and shown as a suggestion.
import { useState } from "react";
import { aiApi, messagesApi, type FakeFlag, type IndexedMessage, type Suggestion, type VerifiedMessage } from "@/lib/messagesApi";
import { RelayerError } from "@/lib/relayer";
import { shortCode } from "@/lib/shortcode";
import { classifyVerifyInput, formatChainTime } from "@/lib/verifyInput";
import { HashDisplay } from "./HashDisplay";
import { StatusPill } from "./MessagesTab";
import { SuggestionLabel } from "./SuggestionLabel";

type Result = { verified: VerifiedMessage; official: IndexedMessage | null; pastedText: string | null };

export function VerifierForm() {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [flag, setFlag] = useState<Suggestion<FakeFlag> | null>(null);
  const [flagBusy, setFlagBusy] = useState(false);

  async function check() {
    const parsed = classifyVerifyInput(input);
    if (!parsed) return;
    setBusy(true);
    setError(null);
    setResult(null);
    setFlag(null);
    try {
      let official: IndexedMessage | null = null;
      let verified: VerifiedMessage;
      if (parsed.kind === "code") {
        try {
          official = await messagesApi.lookup(parsed.code);
        } catch (e) {
          if (e instanceof RelayerError && e.status === 404) {
            setResult({
              verified: { hash: "0x", status: "not_found", role: null, signer: null, publishedAt: "0", revokedAt: "0" },
              official: null,
              pastedText: null,
            });
            return;
          }
          throw e;
        }
        verified = official;
      } else {
        verified = await messagesApi.verify(parsed.hash);
        official = await messagesApi.lookup(parsed.hash).catch(() => null);
      }
      setResult({ verified, official, pastedText: parsed.kind === "text" ? parsed.text : null });
    } catch (e) {
      setError(e instanceof Error ? e.message : "check failed");
    } finally {
      setBusy(false);
    }
  }

  async function runFlag(text: string) {
    setFlagBusy(true);
    try {
      setFlag(await aiApi.flag(text));
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI check failed");
    } finally {
      setFlagBusy(false);
    }
  }

  const status = result?.verified.status;

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void check();
        }}
        className="space-y-2 rounded border border-line bg-surface p-4"
      >
        <label className="block text-sm">
          <span className="text-muted">Paste the message exactly as you received it, or type its short code or hash</span>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={4}
            className="mt-1 w-full rounded border border-line p-2 font-mono text-sm"
          />
        </label>
        <button type="submit" disabled={busy || !input.trim()} className="rounded bg-accent px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
          {busy ? "Checking" : "Check"}
        </button>
        <p className="text-xs text-muted">The text is hashed in your browser. Only the hash is looked up. Nothing you paste is stored.</p>
      </form>

      {error ? <p className="text-sm text-bad">{error}</p> : null}

      {result ? (
        <div className="space-y-3 rounded border border-line bg-surface p-4">
          <div className="flex items-center gap-3">
            <StatusPill status={result.verified.status} />
            <span className="text-sm text-muted">
              {status === "authentic" ? "Published by an SRC communicator and not revoked." : null}
              {status === "revoked" ? "Was published by an SRC communicator but has been revoked. Do not act on it." : null}
              {status === "not_found" ? "No SRC communicator anchored this exact text. A single changed word makes a message not found." : null}
            </span>
          </div>
          {status !== "not_found" ? (
            <dl className="grid grid-cols-3 gap-1 text-sm">
              <dt className="text-muted">Signing role</dt>
              <dd className="col-span-2">{result.verified.role}</dd>
              <dt className="text-muted">Signer</dt>
              <dd className="col-span-2 break-all font-mono text-xs">{result.verified.signer}</dd>
              <dt className="text-muted">Published</dt>
              <dd className="col-span-2">{formatChainTime(result.verified.publishedAt)}</dd>
              {status === "revoked" ? (
                <>
                  <dt className="text-muted">Revoked</dt>
                  <dd className="col-span-2">{formatChainTime(result.verified.revokedAt)}</dd>
                </>
              ) : null}
            </dl>
          ) : null}
          {result.official ? (
            <div>
              <p className="text-xs uppercase tracking-wide text-muted">Official text on record</p>
              <p className="mt-1 whitespace-pre-wrap rounded border border-line p-2 text-sm">{result.official.text}</p>
              <p className="mt-1 text-xs text-muted">Short code {result.official.shortCode}, language {result.official.language}.</p>
            </div>
          ) : null}
          {result.verified.hash !== "0x" ? <HashDisplay hash={result.verified.hash} label="Hash checked" /> : null}
          {status === "not_found" && result.verified.hash !== "0x" ? (
            <p className="text-xs text-muted">Short code of what you pasted: {shortCode(result.verified.hash)}. Compare it with the code SRC published.</p>
          ) : null}
          {result.pastedText ? (
            <div>
              <button type="button" disabled={flagBusy} onClick={() => void runFlag(result.pastedText!)} className="rounded border border-line px-3 py-1 text-sm disabled:opacity-50">
                {flagBusy ? "Checking with AI" : "Does this look like a scam? Ask the AI"}
              </button>
              {flag ? (
                <div className="mt-2">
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
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
