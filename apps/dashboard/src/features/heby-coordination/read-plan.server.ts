/*
 * heby-coordination/read-plan.server.ts — HEBY-COORDINATOR-1. The only reads of the two plan tables. Every one names the
 * tenant in its predicate and throws when the database cannot answer: an unread plan is never "no plan".
 *
 * Server-only.
 */
import { and, asc, desc, eq } from "drizzle-orm";
import type { ControlPlaneDatabase } from "@/db/client.server";
import { coordinationPlans, coordinationPlanSteps } from "@/db/schema/coordination-plan";
import type { ContentDestination, WorkArtifactType } from "@/features/work-artifacts/contracts";

type Db = Pick<ControlPlaneDatabase, "select">;

export interface RecordedPlanStep {
  readonly planId: string;
  readonly stepNo: number;
  readonly workItemId: string;
  readonly agentId: string;
  readonly title: string;
  readonly instruction: string;
  readonly artifactType: WorkArtifactType;
  readonly intendedDestination: ContentDestination | null;
  readonly uses: readonly number[];
}

export async function readPlanSteps(db: Db, tenantId: string, planId: string): Promise<readonly RecordedPlanStep[]> {
  const rows = await db
    .select()
    .from(coordinationPlanSteps)
    .where(and(eq(coordinationPlanSteps.tenantId, tenantId), eq(coordinationPlanSteps.planId, planId)))
    .orderBy(asc(coordinationPlanSteps.stepNo));
  return rows.map((row) => ({
    planId: row.planId,
    stepNo: row.stepNo,
    workItemId: row.workItemId,
    agentId: row.agentId,
    title: row.title,
    instruction: row.instruction,
    /* Closed by the table's own CHECKs. */
    artifactType: row.artifactType as WorkArtifactType,
    intendedDestination: row.intendedDestination as ContentDestination | null,
    uses: row.usesSteps,
  }));
}

/** The plan a work item was opened by, in order, or an empty list when no plan opened it. */
export async function readPlanOfWork(db: Db, tenantId: string, workItemId: string): Promise<readonly RecordedPlanStep[]> {
  const [step] = await db
    .select({ planId: coordinationPlanSteps.planId })
    .from(coordinationPlanSteps)
    .where(and(eq(coordinationPlanSteps.tenantId, tenantId), eq(coordinationPlanSteps.workItemId, workItemId)))
    .limit(1);
  return step ? readPlanSteps(db, tenantId, step.planId) : [];
}

/** Every work item of this organization that a plan opened. */
export async function readPlannedWorkIds(db: Db, tenantId: string): Promise<ReadonlySet<string>> {
  const rows = await db.select({ id: coordinationPlanSteps.workItemId }).from(coordinationPlanSteps).where(eq(coordinationPlanSteps.tenantId, tenantId));
  return new Set(rows.map((row) => row.id));
}

const planColumns = { planId: coordinationPlans.id, goal: coordinationPlans.goal, approvedAt: coordinationPlans.approvedAt };

export async function readPlan(db: Db, tenantId: string, planId: string) {
  const [plan] = await db.select(planColumns).from(coordinationPlans).where(and(eq(coordinationPlans.tenantId, tenantId), eq(coordinationPlans.id, planId))).limit(1);
  return plan ?? null;
}

export async function readPlanIdByRequest(db: Db, tenantId: string, requestKey: string): Promise<string | null> {
  const [plan] = await db.select({ planId: coordinationPlans.id }).from(coordinationPlans).where(and(eq(coordinationPlans.tenantId, tenantId), eq(coordinationPlans.requestKey, requestKey))).limit(1);
  return plan?.planId ?? null;
}

export async function readLatestPlans(db: Db, tenantId: string, limit: number) {
  return db.select(planColumns).from(coordinationPlans).where(eq(coordinationPlans.tenantId, tenantId)).orderBy(desc(coordinationPlans.approvedAt)).limit(limit);
}
