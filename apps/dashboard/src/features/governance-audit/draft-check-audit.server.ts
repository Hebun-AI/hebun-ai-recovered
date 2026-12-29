/*
 * governance-audit/draft-check-audit.server.ts — TASK-OUTPUT-1's audit sibling: what the check of an agent's draft came to.
 *
 * It decides nothing: the response validator withheld or passed the text before this is called. It appends to the SHARED
 * sink and creates no table. Closed codes and ids only: no task, draft, prompt or answer text exists in the shape, so none
 * can be written. The one reader lives beside it, because the row's shape is known here.
 */
import { randomUUID } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { getControlPlaneDb, type ControlPlaneDatabase } from "@/db/client.server";
import { auditLog } from "@/db/schema/audit-log";
import type { DraftDelivery, DraftDeliveryView, DraftGap, DraftVerdict } from "@/features/agent-draft-check/contracts";
import type { TaskGrantRef } from "@/features/agent-task-grant/contracts";

export const AGENT_DRAFT_CHECKED = "agent-draft.checked";
const AUDIT_ENTITY_TYPE = "agent-draft-check";
const AUDIT_SOURCE = "agent-draft-check";

export interface DraftCheckRecord {
  readonly tenantId: string;
  readonly actorUserId: string;
  /** Joins this row to the usage of the check's own call; null when no check was asked. */
  readonly checkCorrelationId: string | null;
  /** Whether the check's call came back with an answer: a check that never runs, and an answer nobody can read, must be visible in the record. */
  readonly answered: boolean;
  readonly taskGrant: TaskGrantRef;
  readonly verdict: DraftVerdict;
  /** `refused`: the text passed and another rule or a later step kept it from being filed. */
  readonly outcome: "filed" | "withheld" | "refused";
  /** The validator's closed codes when the text was withheld. */
  readonly codes: readonly string[];
  readonly artifact: { readonly artifactId: string; readonly revisionNo: number } | null;
}

type Db = Pick<ControlPlaneDatabase, "select" | "insert">;

function resolveDbOrNull(): ControlPlaneDatabase | null {
  try {
    return getControlPlaneDb();
  } catch {
    return null;
  }
}

/** One row for every agent answer, filed or not. Closed codes and ids only. Returns whether it is durable; never throws. */
export async function recordDraftCheck(record: DraftCheckRecord, deps: { readonly getDb?: () => ControlPlaneDatabase | null } = {}): Promise<boolean> {
  if (typeof window !== "undefined") throw new Error("Draft checks are server-only.");
  const db: Db | null = (deps.getDb ?? resolveDbOrNull)();
  if (!db) return false;
  const { tenantId, actorUserId, checkCorrelationId, answered, verdict, artifact, taskGrant, outcome, codes } = record;
  try {
    await db.insert(auditLog).values({
      tenantId,
      actorType: "human",
      actorId: actorUserId,
      action: AGENT_DRAFT_CHECKED,
      entityType: AUDIT_ENTITY_TYPE,
      entityId: randomUUID(),
      correlationId: checkCorrelationId ?? randomUUID(),
      occurredAt: new Date(),
      metadata: {
        ...verdict,
        check: checkCorrelationId === null ? "not-asked" : !answered ? "unanswered" : verdict.safety === "unknown" ? "unreadable" : "answered",
        outcome,
        codes,
        ...artifact,
        taskGrant: { grantId: taskGrant.grantId, workItemId: taskGrant.workItemId, agentId: taskGrant.agentId },
      },
      result: outcome === "filed" ? "committed" : "rejected",
      simulation: false,
      source: AUDIT_SOURCE,
      authoritySource: "membership",
    });
    return true;
  } catch {
    return false;
  }
}

/** What the check said about exactly this revision; null when none is on record. Throws on a failed read. */
export async function readDraftDelivery(db: Db, tenantId: string, artifactId: string, revisionNo: number): Promise<DraftDeliveryView | null> {
  const [row] = await db
    .select({ metadata: auditLog.metadata })
    .from(auditLog)
    .where(
      and(
        eq(auditLog.tenantId, tenantId),
        eq(auditLog.action, AGENT_DRAFT_CHECKED),
        sql`${auditLog.metadata}->>'artifactId' = ${artifactId}`,
        sql`${auditLog.metadata}->>'revisionNo' = ${String(revisionNo)}`,
      ),
    )
    .orderBy(desc(auditLog.occurredAt))
    .limit(1);
  if (!row) return null;
  const { delivers, gaps } = row.metadata as { readonly delivers: DraftDelivery; readonly gaps: readonly DraftGap[] };
  return { delivers, gaps };
}
