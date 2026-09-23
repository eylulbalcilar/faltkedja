"use client";
// Login panel for the prototype wallet: create a browser key, import one, or log out.
// Shows the address and the on-chain roles it holds so the user knows what they can do.
import { useState } from "react";
import type { Hex } from "viem";
import { useSession } from "@/lib/session";
import { RoleBadge } from "./RoleBadge";

export function WalletPanel() {
  const session = useSession();
  const [importValue, setImportValue] = useState("");
  const [showImport, setShowImport] = useState(false);

  if (!session.address) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">Not logged in.</span>
        <button type="button" onClick={session.create} className="rounded bg-accent px-3 py-1 text-white">
          Create browser key
        </button>
        <button type="button" onClick={() => setShowImport((v) => !v)} className="rounded border border-line px-3 py-1">
          Import key
        </button>
        {showImport ? (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (/^0x[0-9a-fA-F]{64}$/.test(importValue)) {
                session.importKey(importValue as Hex);
                setImportValue("");
                setShowImport(false);
              }
            }}
          >
            <input
              value={importValue}
              onChange={(e) => setImportValue(e.target.value.trim())}
              placeholder="0x private key (testnet only)"
              className="w-72 rounded border border-line px-2 py-1 font-mono text-xs"
            />
            <button type="submit" className="rounded border border-line px-3 py-1">
              Use
            </button>
          </form>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <code className="font-mono text-xs">{session.address}</code>
      {session.loading ? (
        <span className="text-muted">reading roles</span>
      ) : session.roles.length ? (
        session.roles.map((r) => <RoleBadge key={r} role={r} />)
      ) : (
        <span className="text-muted">no role yet, ask the SRC admin</span>
      )}
      {session.error ? <span className="text-bad">{session.error}</span> : null}
      <button type="button" onClick={() => void session.refreshRoles()} className="text-accent underline">
        refresh
      </button>
      <button type="button" onClick={session.logout} className="text-muted underline">
        log out
      </button>
    </div>
  );
}
