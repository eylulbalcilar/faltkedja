// Root layout: header with the product name and wallet panel, module tabs, page body.
// The session provider sits here so every page can read the active key and its roles.
import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { WalletPanel } from "@/components/WalletPanel";
import { SessionProvider } from "@/lib/session";

export const metadata: Metadata = {
  title: "Fältkedja",
  description: "SRC blockchain prototype platform. Testnet only.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <SessionProvider>
          <div className="mx-auto max-w-6xl px-4">
            <header className="flex flex-wrap items-center justify-between gap-3 py-4">
              <Link href="/" className="text-xl font-semibold">
                Fältkedja <span className="ml-2 rounded bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">Base Sepolia testnet</span>
              </Link>
              <WalletPanel />
            </header>
            <Nav />
            <main className="py-6">{children}</main>
            <footer className="border-t border-line py-4 text-xs text-muted">
              Swedish Red Cross, Blockchain Exploration and Validation Stream, Phase 1. Prototype on a public testnet: no
              production systems, no beneficiary data.
            </footer>
          </div>
        </SessionProvider>
      </body>
    </html>
  );
}
