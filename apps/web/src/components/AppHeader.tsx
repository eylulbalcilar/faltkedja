"use client";
// App header: logo, product name, testnet tag, the "acting as" panel (roles read from the
// ledger, address, copy, refresh, log out) or the no-key actions, and the primary tabs
// with the public verifier set apart on the right. On a phone the tabs scroll sideways.
import { Check, Copy, KeyRound, LogOut, RefreshCw, Search, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { Hex } from "viem";
import { useSession } from "@/lib/session";
import { RoleBadge } from "./RoleBadge";

const TABS: Array<{ href: string; label: string }> = [
  { href: "/", label: "Home" },
  { href: "/messages", label: "Verified Messages" },
  { href: "/cash", label: "Cash Trail" },
  { href: "/supply", label: "Supply Trail" },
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
  const [copied, setCopied] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [importValue, setImportValue] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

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

  function submitImport() {
    if (/^0x[0-9a-fA-F]{64}$/.test(importValue)) {
      session.importKey(importValue as Hex);
      setImportValue("");
      setShowImport(false);
    }
  }

  const actingAs = session.address ? (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-paper py-[3px] pl-3 pr-[3px]">
      <span className="whitespace-nowrap text-xs text-muted">Acting as</span>
      {session.loading ? (
        <span className="inline-block h-6 w-[120px] rounded-md bg-sunken" aria-label="reading roles" />
      ) : session.roles.length ? (
        session.roles.map((r) => <RoleBadge key={r} role={r} compact />)
      ) : (
        <span className="inline-flex h-6 items-center rounded-md border border-dashed border-line-strong px-2 text-xs text-muted">No roles on this key</span>
      )}
      <span className="whitespace-nowrap font-mono text-[13px] text-ink-2" title={session.address}>
        {truncate(session.address)}
      </span>
      <div className="flex gap-0.5">
        <button type="button" onClick={() => void copyAddress()} className="btn btn-icon" aria-label="Copy address" title="Copy address">
          {copied ? <Check size={16} strokeWidth={1.75} /> : <Copy size={16} strokeWidth={1.75} />}
        </button>
        <button type="button" onClick={() => void session.refreshRoles()} className="btn btn-icon" aria-label="Refresh roles from ledger" title="Refresh roles from ledger">
          <RefreshCw size={16} strokeWidth={1.75} />
        </button>
      </div>
      <button type="button" onClick={session.logout} className="flex h-8 items-center gap-1.5 border-l border-line px-3 text-[13px] font-medium text-ink-2">
        <LogOut size={14} strokeWidth={1.75} aria-hidden />
        Log out
      </button>
    </div>
  ) : (
    <div className="flex flex-wrap items-center gap-2">
      {showImport ? (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submitImport();
          }}
        >
          <input value={importValue} onChange={(e) => setImportValue(e.target.value.trim())} placeholder="0x private key, testnet only" className="input w-72 font-mono text-xs" aria-label="Private key" />
          <button type="submit" className="btn btn-secondary">
            Use
          </button>
        </form>
      ) : (
        <>
          <span className="text-[13px] text-muted">No key in this browser</span>
          <button type="button" onClick={() => setShowImport(true)} className="btn btn-secondary">
            Import key
          </button>
          <button type="button" onClick={session.create} className="btn btn-ink">
            <KeyRound size={16} strokeWidth={1.75} aria-hidden />
            Create browser key
          </button>
        </>
      )}
    </div>
  );

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-[var(--fk-max-content)] items-center gap-3 px-4 sm:gap-5 sm:px-8">
        <Link href="/" className="flex items-center gap-3 sm:gap-5">
          {/* The logo is used exactly as provided; the UI never redraws or recolours the emblem. */}
          <img src="/srk-logo.svg" alt="Svenska Röda Korset, Swedish Red Cross" className="block h-[22px] w-auto" />
          <span className="h-7 w-px bg-line" aria-hidden />
          <span className="text-[15px] font-semibold text-ink">Fältkedja</span>
        </Link>
        <span className="hidden h-6 items-center gap-1.5 whitespace-nowrap rounded-md border border-line-strong px-2 font-mono text-xs font-medium text-ink-2 md:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-warn" aria-hidden />
          Base Sepolia testnet
        </span>
        <div className="flex-1" />
        <div className="hidden md:block">{actingAs}</div>
        <button type="button" onClick={() => setPanelOpen((v) => !v)} className="flex h-11 w-11 items-center justify-center rounded-md border border-line md:hidden" aria-label="Wallet" aria-expanded={panelOpen}>
          <Wallet size={18} strokeWidth={1.75} />
        </button>
      </div>
      {panelOpen ? (
        <div className="border-t border-line px-4 py-3 md:hidden">
          {actingAs}
          <div className="mt-2 inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-ink-2">
            <span className="h-1.5 w-1.5 rounded-full bg-warn" aria-hidden />
            Base Sepolia testnet
          </div>
        </div>
      ) : null}
      <nav className="mx-auto flex max-w-[var(--fk-max-content)] items-stretch gap-0.5 overflow-x-auto px-2 sm:px-5" aria-label="Modules">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} className={`tab ${isActive(t.href) ? "is-active" : ""}`} aria-current={isActive(t.href) ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
        <div className="flex-1" />
        <Link href="/verify" className={`my-[5px] ml-2 flex items-center gap-2 whitespace-nowrap rounded-md border border-ink px-3 text-[13px] font-medium ${isActive("/verify") ? "bg-ink text-paper" : "bg-surface text-ink"}`}>
          <Search size={16} strokeWidth={1.75} aria-hidden />
          Public verifier
        </Link>
      </nav>
    </header>
  );
}
