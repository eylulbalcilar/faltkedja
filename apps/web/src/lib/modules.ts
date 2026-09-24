// The module tabs, in the order they appear, with the group they belong to and the roles that
// may write in each. Reading is open to every logged-in role; the public verifier is
// open to everyone without login.
import type { RoleName } from "./roles";

export type ModuleDef = {
  slug: string;
  title: string;
  /// Which part of the organisation the module serves; shown as the label above its title.
  group: "Field operations" | "Programme office";
  writeRoles: RoleName[];
  step: number;
  summary: string;
};

export const MODULES: ModuleDef[] = [
  {
    slug: "messages",
    title: "Verified Messages",
    group: "Field operations",
    writeRoles: ["communicator"],
    step: 5,
    summary: "Sign, publish and revoke official messages. Proof anchored on-chain, public verification without contacting SRC.",
  },
  {
    slug: "cash",
    title: "Cash Trail",
    group: "Field operations",
    writeRoles: ["programme", "partnerSociety"],
    step: 6,
    summary: "Allocation, financial service provider, partner and recipient steps as tamper-proof, time-stamped events. Recipient identity off-chain.",
  },
  {
    slug: "supply",
    title: "Supply Trail",
    group: "Field operations",
    writeRoles: ["logistics", "partnerSociety"],
    step: 7,
    summary: "Custody transfers from warehouse through partners to distribution points as a shared append-only record.",
  },
  {
    slug: "whiteflag",
    title: "White Flag Register",
    group: "Field operations",
    writeRoles: ["programme", "admin"],
    step: 8,
    summary: "Protected status and notifications for sites, teams and convoys, independently verifiable. Entry point compatible with the Japanese Red Cross White Flag Protocol.",
  },
  {
    slug: "portfolio",
    title: "Problem Portfolio",
    group: "Programme office",
    writeRoles: ["admin"],
    step: 9,
    summary: "Living registry of the problems under assessment, with the seven criteria scores and the go or no-go per entry.",
  },
  {
    slug: "probono",
    title: "Pro Bono Board",
    group: "Programme office",
    writeRoles: ["admin"],
    step: 9,
    summary: "Assignments, professional pool, matching, status tracking and impact counter.",
  },
  {
    slug: "reporting",
    title: "Reporting",
    group: "Programme office",
    writeRoles: ["admin"],
    step: 9,
    summary: "Weekly update and monthly management summary from the progress log and the dashboard data.",
  },
  {
    slug: "admin",
    title: "Admin",
    group: "Programme office",
    writeRoles: ["admin"],
    step: 10,
    summary: "Criteria matrix and go or no-go per entry, environmental counter with its assumptions, system status, role holders, questions over the programme's own documents.",
  },
];

export function findModule(slug: string): ModuleDef | undefined {
  return MODULES.find((m) => m.slug === slug);
}
