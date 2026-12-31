/*
 * agent-task-grant/read-task-grant.server.ts — AGENT-TASK-GRANT-1. The one read of task data grants.
 *
 * Apart from the gate so that asking whether a grant is in force reaches no audit module: read-only
 * projections ask the data-use authorization, and must not reach the sink through it. Server-only.
 */
import { and, desc, eq } from "drizzle-orm";
import { getControlPlaneDb, type ControlPlaneDatabase } from "@/db/client.server";
import { agentTaskDataGrants } from "@/db/schema/agent-task-data-grant";
import { taskGrantStanding, type TaskGrantRecord, type TaskGrantRef, type TaskGrantState } from "./contracts";

type Reader = Pick<ControlPlaneDatabase, "select">;

export function toTaskGrantRecord(row: typeof agentTaskDataGrants.$inferSelect): TaskGrantRecord {
  return {
    grantId: row.id,
    grantRevision: row.grantRevision,
    state: row.state as TaskGrantState,
    workItemId: row.workItemId,
    agentId: row.agentId,
    includeRole: row.includeRole,
    roleMandateId: row.roleMandateId,
    inputRefs: row.inputRefs,
    notBefore: row.notBefore.toISOString(),
    notAfter: row.notAfter.toISOString(),
    maxCalls: row.maxCalls,
    maxCostMicroUsd: row.maxCostMicroUsd,
  };
}

/** The latest revision for one tenant's (work item, agent), whatever its state; null when none was ever recorded. */
export async function readLatestTaskGrant(
  reader: Reader,
  tenantId: string,
  workItemId: string,
  agentId: string,
): Promise<TaskGrantRecord | null> {
  const [row] = await reader
    .select()
    .from(agentTaskDataGrants)
    .where(
      and(
        eq(agentTaskDataGrants.tenantId, tenantId),
        eq(agentTaskDataGrants.workItemId, workItemId),
        eq(agentTaskDataGrants.agentId, agentId),
      ),
    )
    .orderBy(desc(agentTaskDataGrants.grantRevision))
    .limit(1);
  return row ? toTaskGrantRecord(row) : null;
}

/** The latest revision for EVERY agent that ever had a grant for this work item. Reads the grant table alone. */
export async function readLatestTaskGrantsOfWork(reader: Reader, tenantId: string, workItemId: string): Promise<readonly TaskGrantRecord[]> {
  const rows = await reader
    .select()
    .from(agentTaskDataGrants)
    .where(and(eq(agentTaskDataGrants.tenantId, tenantId), eq(agentTaskDataGrants.workItemId, workItemId)))
    .orderBy(desc(agentTaskDataGrants.grantRevision));
  return rows.filter((row, index) => rows.findIndex((other) => other.agentId === row.agentId) === index).map(toTaskGrantRecord);
}

/** One grant row by id, whatever its state; null when this tenant has none. */
export async function readTaskGrantById(reader: Reader, tenantId: string, grantId: string): Promise<TaskGrantRecord | null> {
  const [row] = await reader
    .select()
    .from(agentTaskDataGrants)
    .where(and(eq(agentTaskDataGrants.tenantId, tenantId), eq(agentTaskDataGrants.id, grantId)))
    .limit(1);
  return row ? toTaskGrantRecord(row) : null;
}

export async function readNamedGrantInForce(reader: Reader, tenantId: string, ref: TaskGrantRef, now: Date): Promise<TaskGrantRecord | null> {
  const latest = await readLatestTaskGrant(reader, tenantId, ref.workItemId, ref.agentId);
  return latest && latest.grantId === ref.grantId && taskGrantStanding(latest, now) === "in-force" ? latest : null;
}

/** The named grant when it is the one in force; null otherwise. Throws when it cannot be read. */
/**
 * AGENT-REVOCATION-1 — is this still the permission a person last gave this agent for this work? Asked when a
 * reply arrives: a permission withdrawn or replaced while the model was writing files nothing. The named row is
 * locked, and a new revision references it, so a withdrawal is either seen here or waits for the caller. The
 * clock is not asked: the permission was in force when the call went out, and its end is not a person's "no".
 */
export async function grantStillStandsWithin(tx: ControlPlaneDatabase, tenantId: string, ref: TaskGrantRef): Promise<boolean> {
  await tx
    .select({ id: agentTaskDataGrants.id })
    .from(agentTaskDataGrants)
    .where(and(eq(agentTaskDataGrants.tenantId, tenantId), eq(agentTaskDataGrants.id, ref.grantId)))
    .for("update");
  const latest = await readLatestTaskGrant(tx, tenantId, ref.workItemId, ref.agentId);
  return latest?.grantId === ref.grantId && latest.state === "active";
}

export async function readTaskGrantInForce(
  tenantId: string,
  ref: TaskGrantRef,
  deps: { readonly getDb?: () => ControlPlaneDatabase | null } = {},
): Promise<TaskGrantRecord | null> {
  const db = (deps.getDb ?? getControlPlaneDb)();
  if (!db) throw new Error("The task data grant could not be read.");
  return readNamedGrantInForce(db, tenantId, ref, new Date());
}
