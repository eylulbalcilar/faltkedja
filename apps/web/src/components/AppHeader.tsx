"use client";
// App header: a floating glass bar with the logo on the left, the module tabs in a
// rounded pill in the middle, and the wallet on the right as one button that opens a
// small card (roles read from the ledger, address, copy, refresh, log out). The public
// verifier keeps its own dark button. On a phone the tabs scroll sideways under the bar.
// On the home page the bar is fixed so the cover photo runs underneath it.
import { ArrowUpRight, Check, Copy, KeyRound, LogOut, RefreshCw, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Hex } from "viem";
import { useSession } from "@/lib/session";
import { RoleBadge } from "./RoleBadge";

const TABS: Array<{ href: string; label: string }> = [
  { href: "/", label: "Home" },
  { href: "/messages", label: "Messages" },
  { href: "/cash", label: "Cash" },
  { href: "/supply", label: "Supply" },
  { href: "/whiteflag", label: "White Flag" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/probono", label: "Pro Bono" },
  { href: "/reporting", label: "Reporting" },
  { href: "/admin", label: "Admin" },
];

function truncate(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function AppHeader() {
  const pathname = usePathname();
  const session = useSession();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importValue, setImportValue] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function copyAddress() {
    if (!session.address) return;
    try {
      await navigator.clipboard.writeText(session.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const walletLabel = session.address
    ? session.loading
      ? "Reading roles"
      : `${truncate(session.address)} · ${session.roles.length} ${session.roles.length === 1 ? "role" : "roles"}`
    : "No key";

  // On the home page the bar floats over the full-bleed cover photo; elsewhere it sticks
  // to the top of the page above the content.
  const overlay = pathname === "/";

  return (
    <div className={`${overlay ? "fixed inset-x-0" : "sticky"} top-0 z-40 px-3 pt-3 sm:px-6`}>
      <header className="glass mx-auto flex h-[68px] max-w-[var(--fk-max-content)] items-center gap-3 rounded-2xl px-3 sm:px-4">
        <Link href="/" className="flex shrink-0 items-center gap-3">
          {/* The logo is used exactly as provided; the UI never redraws or recolours the emblem. */}
          <img src="/srk-logo.svg" alt="Svenska Röda Korset, Swedish Red Cross" className="block h-8 w-auto sm:h-9" />
          {/* The platform mark: a separate tile so the page reads as a platform built for the
              Swedish Red Cross, not as the organisation's own website. */}
          <span className="flex h-8 items-center rounded-md bg-accent px-2.5 text-[13px] font-semibold tracking-[-0.01em] text-white sm:h-9 sm:px-3 sm:text-[15px]" title="Fältkedja, a platform built for the Swedish Red Cross">
            Fältkedja
          </span>
        </Link>

        <nav className="mx-auto hidden items-center gap-0.5 rounded-full border border-line bg-surface/80 p-1 xl:flex" aria-label="Modules">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={isActive(t.href) ? "page" : undefined}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors ${isActive(t.href) ? "bg-accent text-white" : "text-ink-2 hover:bg-sunken hover:text-ink"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden h-7 items-center gap-1.5 whitespace-nowrap rounded-full border border-line-strong px-2.5 font-mono text-[11px] font-medium text-ink-2 md:inline-flex xl:hidden 2xl:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-warn" aria-hidden />
            Test network
          </span>
          <div className="relative" ref={cardRef}>
            <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="btn btn-secondary h-10 w-10 rounded-full px-0 sm:w-auto sm:pl-3 sm:pr-4 xl:w-10 xl:px-0 2xl:w-auto 2xl:pl-3 2xl:pr-4" aria-label={walletLabel}>
              <Wallet size={16} strokeWidth={1.75} aria-hidden />
              <span className="hidden whitespace-nowrap font-mono text-xs sm:inline xl:hidden 2xl:inline">{walletLabel}</span>
            </button>
            {open ? (
              <div className="float rise-in absolute right-0 top-12 w-[340px] max-w-[calc(100vw-24px)] rounded-2xl border border-line bg-surface p-5">
                {session.address ? (
                  <>
                    <div className="t-label">Browser key</div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="flex-1 break-all font-mono text-[13px] leading-5 text-ink">{session.address}</span>
                      <button type="button" onClick={() => void copyAddress()} className="btn btn-icon border border-line" aria-label="Copy address" title="Copy address">
                        {copied ? <Check size={16} strokeWidth={1.75} /> : <Copy size={16} strokeWidth={1.75} />}
                      </button>
                    </div>
                    <div className="t-label mt-4">Roles on the ledger</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {session.loading ? (
                        <span className="inline-block h-[30px] w-[140px] rounded-md bg-sunken" aria-label="reading roles" />
                      ) : session.roles.length ? (
                        session.roles.map((r) => <RoleBadge key={r} role={r} />)
                      ) : (
                        <span className="inline-flex h-[30px] items-center rounded-md border border-dashed border-line-strong px-2.5 text-sm text-muted">No roles on this key</span>
                      )}
                    </div>
                    {session.error ? <div className="mt-2 text-[13px] text-bad">{session.error}</div> : null}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => void session.refreshRoles()} className="btn btn-secondary">
                        <RefreshCw size={16} strokeWidth={1.75} aria-hidden />
                        Refresh
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          session.logout();
                          setOpen(false);
                        }}
                        className="btn btn-secondary"
                      >
                        <LogOut size={16} strokeWidth={1.75} aria-hidden />
                        Log out
                      </button>
                    </div>
                    <p className="mt-3 text-[13px] leading-[19px] text-ink-2">The key lives only in this browser. Logging out removes it from this device.</p>
                  </>
                ) : (
                  <>
                    <div className="t-label">No key in this browser</div>
                    <p className="mt-1.5 text-[13px] leading-[19px] text-ink-2">Create a key to act with a role, or import one. Testnet only; the key never leaves this browser.</p>
                    <button
                      type="button"
                      onClick={() => {
                        session.create();
                        setOpen(false);
                      }}
                      className="btn btn-ink mt-4 w-full"
                    >
                      <KeyRound size={16} strokeWidth={1.75} aria-hidden />
                      Create browser key
                    </button>
                    <form
                      className="mt-3 flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (/^0x[0-9a-fA-F]{64}$/.test(importValue)) {
                          session.importKey(importValue as Hex);
                          setImportValue("");
                          setOpen(false);
                        }
                      }}
                    >
                      <input value={importValue} onChange={(e) => setImportValue(e.target.value.trim())} placeholder="0x private key" className="input font-mono text-xs" aria-label="Private key" />
                      <button type="submit" className="btn btn-secondary">
                        Import
                      </button>
                    </form>
                  </>
                )}
              </div>
            ) : null}
          </div>
          <Link href="/verify" className={`btn h-10 w-10 shrink-0 whitespace-nowrap rounded-full px-0 sm:w-auto sm:px-4 ${isActive("/verify") ? "btn-ink" : "btn-primary"}`} aria-label="Public verifier">
            <span className="hidden sm:inline">Public verifier</span>
            <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden />
          </Link>
        </div>
      </header>
      <nav className="mx-auto mt-2 flex max-w-[var(--fk-max-content)] gap-1 overflow-x-auto pb-1 xl:hidden" aria-label="Modules">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} aria-current={isActive(t.href) ? "page" : undefined} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium ${isActive(t.href) ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-2"}`}>
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
