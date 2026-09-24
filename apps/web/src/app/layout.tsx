// Root layout: fonts (IBM Plex, self hosted by the framework at build time), the app
// header with tabs and wallet, the page body, and the footer. The session provider sits
// here so every page can read the active key and its roles.
import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { SessionProvider } from "@/lib/session";

const plexSans = IBM_Plex_Sans({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"], variable: "--font-plex-sans", display: "swap" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"], variable: "--font-plex-mono", display: "swap" });
const plexArabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600"], variable: "--font-plex-arabic", display: "swap" });

export const metadata: Metadata = {
  title: "Fältkedja",
  description: "Verified records for the Swedish Red Cross: official messages, cash assistance, supply logistics and protected sites.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable} ${plexArabic.variable}`}>
      <body className="flex min-h-screen flex-col">
        <SessionProvider>
          <AppHeader />
          <main className="mx-auto w-full max-w-[var(--fk-max-content)] flex-1 px-3 pb-8 pt-6 sm:px-6 sm:pt-8">{children}</main>
          <AppFooter />
        </SessionProvider>
      </body>
    </html>
  );
}
