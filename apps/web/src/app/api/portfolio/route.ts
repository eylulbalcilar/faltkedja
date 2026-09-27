// Problem Portfolio API. GET lists entries; POST upserts one entry and needs a request
// signed by an address holding the admin role on-chain.
import { z } from "zod";
import { chainRoleReader, verifySignedRequest } from "@/lib/adminAuth";
import { CRITERIA, GO_NO_GO, PORTFOLIO_STATUSES, type PortfolioEntry } from "@/lib/portfolio";
import { collection } from "@/lib/store";

const entrySchema = z.object({
  id: z.string().min(1).max(32),
  title: z.string().min(1).max(200),
  torRef: z.string().max(120),
  description: z.string().max(4000),
  owner: z.string().max(200),
  hypothesis: z.string().max(4000),
  mvpScope: z.string().max(4000),
  priority: z.number().int().min(1).max(9),
  status: z.enum(PORTFOLIO_STATUSES),
  supportNetwork: z.array(z.string().max(64)).max(12),
  scores: z.object(Object.fromEntries(CRITERIA.map((c) => [c, z.number().int().min(1).max(5).nullable()])) as Record<(typeof CRITERIA)[number], z.ZodNullable<z.ZodNumber>>),
  goNoGo: z.enum(GO_NO_GO),
  notes: z.string().max(4000),
});

export async function GET(): Promise<Response> {
  return Response.json({ entries: collection<PortfolioEntry>("portfolio").list() });
}

export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  const verified = await verifySignedRequest<{ entry: unknown }>(body, { hasRole: chainRoleReader() });
  if (!verified.ok) return Response.json({ error: verified.error }, { status: verified.status });
  const parsed = entrySchema.safeParse(verified.payload?.entry);
  if (!parsed.success) return Response.json({ error: "invalid entry", issues: parsed.error.issues }, { status: 400 });
  const saved = collection<PortfolioEntry>("portfolio").upsert({ ...parsed.data, updatedAt: new Date().toISOString() });
  return Response.json({ entry: saved });
}
