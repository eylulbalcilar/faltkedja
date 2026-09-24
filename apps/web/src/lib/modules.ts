// The module tabs, in the order they appear, with the ToR reference and the roles that
// may write in each. Reading is open to every logged-in role; the public verifier is
// open to everyone without login.
import type { RoleName } from "./roles";

export type ModuleDef = {
  slug: string;
  title: string;
  tor: string | null;
  writeRoles: RoleName[];
  step: number;
  summary: string;
};

export const MODULES: ModuleDef[] = [
  {
    slug: "messages",
    title: "Verified Messages",
    tor: "2.1",
    writeRoles: ["communicator"],
    step: 5,
    summary: "Sign, publish and revoke official messages. Proof anchored on-chain, public verification without contacting SRC.",
  },
  {
    slug: "cash",
    title: "Cash Trail",
    tor: "2.2",
    writeRoles: ["programme", "partnerSociety"],
    step: 6,
    summary: "Allocation, financial service provider, partner and recipient steps as tamper-proof, time-stamped events. Recipient identity off-chain.",
  },
  {
    slug: "supply",
    title: "Supply Trail",
    tor: "2.4",
    writeRoles: ["logistics", "partnerSociety"],
    step: 7,
    summary: "Custody transfers from warehouse through partners to distribution points as a shared append-only record.",
  },
  {
    slug: "whiteflag",
    title: "White Flag Register",
    tor: "2.3",
    writeRoles: ["programme", "admin"],
    step: 8,
    summary: "Protected status and notifications for sites, teams and convoys, independently verifiable. Entry point compatible with the Japanese Red Cross White Flag Protocol.",
  },
  {
    slug: "portfolio",
    title: "Problem Portfolio",
    tor: null,
    writeRoles: ["admin"],
    step: 9,
    summary: "Living registry of ToR section 2 problems plus new ones, with the seven criteria scores.",
  },
  {
    slug: "probono",
    title: "Pro Bono Board",
    tor: null,
    writeRoles: ["admin"],
    step: 9,
    summary: "Assignments, professional pool, matching, status tracking and impact counter.",
  },
  {
    slug: "reporting",
    title: "Reporting",
    tor: null,
    writeRoles: ["admin"],
    step: 9,
    summary: "Weekly update and monthly management summary from the progress file and dashboard data.",
  },
  {
    slug: "admin",
    title: "Admin",
    tor: null,
    writeRoles: ["admin"],
    step: 10,
    summary: "Criteria matrix and go or no-go per entry, environmental counter with its assumptions, system status, role holders, questions over the stream's own documents.",
  },
];

export function findModule(slug: string): ModuleDef | undefined {
  return MODULES.find((m) => m.slug === slug);
}
