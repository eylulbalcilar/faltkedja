"use client";
// Session state for the whole app: which browser key is active and which on-chain roles
// it holds. Roles are read from the FaltkedjaRoles contract, never from a database, so
// what the UI shows is exactly what the contracts will accept.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPublicClient, http, type Address, type Hex } from "viem";
import { baseSepolia, foundry } from "viem/chains";
import type { PrivateKeyAccount } from "viem/accounts";
import { deployment } from "./deployment";
import { readRoles, rolesAbi, type RoleName } from "./roles";
import { accountFromKey, clearKey, createKey, loadStoredKey, storeKey } from "./wallet";

export type Session = {
  account: PrivateKeyAccount | null;
  address: Address | null;
  roles: RoleName[];
  loading: boolean;
  error: string | null;
  create: () => void;
  importKey: (key: Hex) => void;
  logout: () => void;
  refreshRoles: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? "84532");
const publicClient = createPublicClient({
  chain: chainId === foundry.id ? foundry : baseSepolia,
  transport: http(process.env.NEXT_PUBLIC_RPC_URL ?? "https://sepolia.base.org"),
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [key, setKey] = useState<Hex | null>(null);
  const [roles, setRoles] = useState<RoleName[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const account = useMemo(() => (key ? accountFromKey(key) : null), [key]);

  // Load the stored key once, in the browser only.
  useEffect(() => {
    setKey(loadStoredKey());
  }, []);

  const refreshRoles = useCallback(async () => {
    if (!account) {
      setRoles([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const held = await readRoles(
        ({ role, account: who }) =>
          publicClient.readContract({ address: deployment.roles, abi: rolesAbi, functionName: "hasRole", args: [role, who] }),
        account.address,
      );
      setRoles(held);
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not read roles");
      setRoles([]);
    } finally {
      setLoading(false);
    }
  }, [account]);

  useEffect(() => {
    void refreshRoles();
  }, [refreshRoles]);

  const value = useMemo<Session>(
    () => ({
      account,
      address: account?.address ?? null,
      roles,
      loading,
      error,
      create: () => {
        const fresh = createKey();
        storeKey(fresh);
        setKey(fresh);
      },
      importKey: (imported) => {
        storeKey(imported);
        setKey(imported);
      },
      logout: () => {
        clearKey();
        setKey(null);
      },
      refreshRoles,
    }),
    [account, roles, loading, error, refreshRoles],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession must be used inside SessionProvider");
  return session;
}
