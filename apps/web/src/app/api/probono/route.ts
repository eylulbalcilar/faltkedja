// Pro Bono Board API. GET returns assignments, professionals and the impact counter;
// POST upserts one item of either collection and needs an admin-signed request.
import { z } from "zod";
import { chainRoleReader, verifySignedRequest } from "@/lib/adminAuth";
import { ASSIGNMENT_STATUSES, impactCounter, ONBOARDING, SOURCES, type Assignment, type Professional } from "@/lib/probono";
import { collection } from "@/lib/store";

const assignmentSchema = z.object({
  id: z.string().min(1).max(32),
  title: z.string().min(1).max(200),
  context: z.string().max(4000),
  expectedOutcome: z.string().max(4000),
  skillsRequired: z.array(z.string().max(64)).max(20),
  estimatedHours: z.number().int().nonnegative().nullable(),
  deadline: z.string().max(32),
  submittedBy: z.string().max(120),
  supportNetwork: z.array(z.string().max(64)).max(12),
  status: z.enum(ASSIGNMENT_STATUSES),
  assignedTo: z.string().max(32).nullable(),
  hoursDelivered: z.number().nonnegative(),
  outcomeNote: z.string().max(2000),
});

const professionalSchema = z.object({
  id: z.string().min(1).max(32),
  alias: z.string().min(1).max(120),
  skills: z.array(z.string().max(64)).max(20),
  availability: z.string().max(200),
  source: z.enum(SOURCES),
  onboardingStatus: z.enum(ONBOARDING),
});

export async function GET(): Promise<Response> {
  const assignments = collection<Assignment>("assignments").list();
  const professionals = collection<Professional>("professionals").list();
  return Response.json({ assignments, professionals, impact: impactCounter(assignments, professionals) });
}

export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  const verified = await verifySignedRequest<{ collection: string; item: unknown }>(body, { hasRole: chainRoleReader() });
  if (!verified.ok) return Response.json({ error: verified.error }, { status: verified.status });
  const now = new Date().toISOString();
  if (verified.payload.collection === "assignments") {
    const parsed = assignmentSchema.safeParse(verified.payload.item);
    if (!parsed.success) return Response.json({ error: "invalid assignment", issues: parsed.error.issues }, { status: 400 });
    return Response.json({ item: collection<Assignment>("assignments").upsert({ ...parsed.data, updatedAt: now }) });
  }
  if (verified.payload.collection === "professionals") {
    const parsed = professionalSchema.safeParse(verified.payload.item);
    if (!parsed.success) return Response.json({ error: "invalid professional", issues: parsed.error.issues }, { status: 400 });
    return Response.json({ item: collection<Professional>("professionals").upsert({ ...parsed.data, updatedAt: now }) });
  }
  return Response.json({ error: "unknown collection" }, { status: 400 });
}
