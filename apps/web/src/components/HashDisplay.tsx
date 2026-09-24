"use client";
// Hash display: the short code large, for reading aloud over the phone, and the full hash
// below in mono, grouped by eight, copyable. Three variants: full (a card), compact
// (lists), preview (live while typing, not yet written).
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import type { Hex } from "viem";
import { shortCode } from "@/lib/shortcode";

function useCopy() {
  const [copied, setCopied] = useState(false);
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }
  return { copied, copy };
}

function readAs(code: string): string {
  return code
    .replace("-", " ")
    .split(" ")
    .map((part) => part.split("").join(" "))
    .join(", ");
}

export function HashDisplay({ hash, label = "Short code", variant = "full" }: { hash: Hex; label?: string; variant?: "full" | "compact" | "preview" }) {
  const code = shortCode(hash);
  const { copied, copy } = useCopy();
  const hashCopy = useCopy();
  const grouped = hash.slice(2).match(/.{1,8}/g)?.join(" ") ?? hash;

  if (variant === "compact") {
    return (
      <span className="inline-flex items-center gap-2.5 font-mono text-sm">
        <span className="font-medium tracking-[0.06em]">{code}</span>
        <span className="text-muted">
          {hash.slice(0, 6)}…{hash.slice(-4)}
        </span>
        <button type="button" onClick={() => void hashCopy.copy(hash)} aria-label="Copy hash" title="Copy hash" className="text-muted">
          {hashCopy.copied ? <Check size={14} strokeWidth={1.75} /> : <Copy size={14} strokeWidth={1.75} />}
        </button>
      </span>
    );
  }

  if (variant === "preview") {
    return (
      <div className="rounded-lg border border-dashed border-line-strong bg-surface p-4">
        <div className="t-label">{label}</div>
        <div className="t-code mt-1 text-muted">{code}</div>
        <div className="mt-1 text-[13px] text-muted">Updates as you type. Changes if one character changes.</div>
      </div>
    );
  }

  return (
    <div className="card p-[18px]">
      <div className="t-label">{label}</div>
      <div className="mt-1.5 flex flex-wrap items-center gap-4">
        <span className="t-code text-[28px] leading-9">{code}</span>
        <button type="button" onClick={() => void copy(code)} className={`btn btn-secondary ${copied ? "border-ok-line bg-ok-tint text-ok" : ""}`}>
          {copied ? <Check size={16} strokeWidth={1.75} aria-hidden /> : <Copy size={16} strokeWidth={1.75} aria-hidden />}
          {copied ? "Copied" : "Copy code"}
        </button>
      </div>
      <div className="mt-1 text-[13px] text-muted">Read as: {readAs(code)}. The letters I, L, O and U are never used; 0 and 1 are digits.</div>
      <div className="t-label mt-5">Hash, keccak-256</div>
      <div className="well mt-1.5 flex items-start gap-3 p-3">
        <span className="flex-1 break-all font-mono text-sm leading-[22px] text-ink">0x{grouped}</span>
        <button type="button" onClick={() => void hashCopy.copy(hash)} aria-label="Copy hash" title="Copy hash" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-ink-2">
          {hashCopy.copied ? <Check size={16} strokeWidth={1.75} /> : <Copy size={16} strokeWidth={1.75} />}
        </button>
      </div>
    </div>
  );
}
