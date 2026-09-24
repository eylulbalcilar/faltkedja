// Reporting API. GET lists saved reports; POST saves one (admin-signed).
import { z } from "zod";
import { chainRoleReader, verifySignedRequest } from "@/lib/adminAuth";
import type { Report } from "@/lib/reporting";
import { collection } from "@/lib/store";

const reportSchema = z.object({
  id: z.string().min(1).max(64),
  kind: z.enum(["weekly", "monthly"]),
  periodLabel: z.string().min(1).max(80),
  title: z.string().min(1).max(200),
  markdown: z.string().min(1).max(40000),
});

export async function GET(): Promise<Response> {
  const reports = collection<Report>("reports").list().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return Response.json({ reports });
}

export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  const verified = await verifySignedRequest<{ report: unknown }>(body, { hasRole: chainRoleReader() });
  if (!verified.ok) return Response.json({ error: verified.error }, { status: verified.status });
  const parsed = reportSchema.safeParse(verified.payload?.report);
  if (!parsed.success) return Response.json({ error: "invalid report", issues: parsed.error.issues }, { status: 400 });
  const existing = collection<Report>("reports").get(parsed.data.id);
  const saved = collection<Report>("reports").upsert({ ...parsed.data, createdAt: existing?.createdAt ?? new Date().toISOString() });
  return Response.json({ report: saved });
}
