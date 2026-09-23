"use client";
// Shows a 32-byte hash with its short code and a copy button. The short code is what a
// person can read out or type on a low-bandwidth connection; the full hash is the proof.
import { useState } from "react";
import type { Hex } from "viem";
import { shortCode } from "@/lib/shortcode";

export function HashDisplay({ hash, label = "Hash" }: { hash: Hex; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="rounded border border-line bg-surface p-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-xs uppercase tracking-wide text-muted">{label}</span>
        <span className="font-mono text-lg font-semibold tracking-widest">{shortCode(hash)}</span>
      </div>
      <div className="mt-1 flex items-center gap-2">
        <code className="break-all font-mono text-xs text-muted">{hash}</code>
        <button type="button" onClick={copy} className="shrink-0 text-xs text-accent underline">
          {copied ? "copied" : "copy"}
        </button>
      </div>
    </div>
  );
}
