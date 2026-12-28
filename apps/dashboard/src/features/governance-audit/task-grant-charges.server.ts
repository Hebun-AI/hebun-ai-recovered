/*
 * governance-audit/task-grant-charges.server.ts — AGENT-TASK-GRANT-1. What a task data grant has spent, read
 * from the rows Hebun already writes: the `external-ai.disclosure.authorized` row IS the charge, as it is for
 * the dispatch cap. Reads only; it decides nothing.
 */
import { and, count, desc, eq, sql } from "drizzle-orm";
import type { ControlPlaneDatabase } from "@/db/client.server";
import { auditLog } from "@/db/schema/audit-log";
import { messages } from "@/db/schema/conversation";
import { workArtifactRevisions } from "@/db/schema/work-artifact";
import { EXTERNAL_AI_DISCLOSURE_AUTHORIZED } from "./external-ai-disclosure-audit.server";
import { MODEL_CALL_USAGE_RECORDED } from "./model-call-usage-audit.server";

type Reader = Pick<ControlPlaneDatabase, "select">;

const underGrant = (tenantId: string, action: string, grantId: string) =>
  and(eq(auditLog.tenantId, tenantId), eq(auditLog.action, action), sql`${auditLog.metadata}->'taskGrant'->>'grantId' = ${grantId}`);

export async function readTaskGrantCharges(
  db: Reader,
  tenantId: string,
  grantId: string,
): Promise<{ readonly calls: number; readonly reservedMicroUsd: number }> {
  const [row] = await db
    .select({ calls: count(), reserved: sql<string>`coalesce(sum((${auditLog.metadata}->'taskGrant'->>'reservedCostMicroUsd')::bigint), 0)` })
    .from(auditLog)
    .where(underGrant(tenantId, EXTERNAL_AI_DISCLOSURE_AUTHORIZED, grantId));
  return { calls: Number(row!.calls), reservedMicroUsd: Number(row!.reserved) };
}

/** The usage row of the grant's latest call, as recorded; null when none was measured. */
export async function readTaskGrantLastUsage(db: Reader, tenantId: string, grantId: string): Promise<Record<string, unknown> | null> {
  const [row] = await db
    .select({ metadata: auditLog.metadata })
    .from(auditLog)
    .where(underGrant(tenantId, MODEL_CALL_USAGE_RECORDED, grantId))
    .orderBy(desc(auditLog.occurredAt))
    .limit(1);
  return (row?.metadata as Record<string, unknown> | undefined) ?? null;
}

/**
 * The grant the model call behind one stored message ran under, with the text that call returned. Null when
 * the call ran under none, or the record does not name exactly one call: absence of proof, never proof.
 */
export async function readTaskGrantOfMessage(
  db: Reader,
  tenantId: string,
  messageId: string,
): Promise<{ readonly grantId: string; readonly content: string } | null> {
  const calls = await db
    .select({ content: messages.content, grantId: sql<string | null>`${auditLog.metadata}->'taskGrant'->>'grantId'` })
    .from(messages)
    .innerJoin(auditLog, and(eq(auditLog.tenantId, messages.tenantId), eq(auditLog.correlationId, messages.correlationId)))
    .where(
      and(
        eq(messages.tenantId, tenantId),
        eq(messages.id, messageId),
        eq(messages.origin, "model"),
        eq(auditLog.action, EXTERNAL_AI_DISCLOSURE_AUTHORIZED),
      ),
    )
    .limit(2);
  const [call] = calls;
  return calls.length === 1 && call?.grantId ? { grantId: call.grantId, content: call.content } : null;
}

export interface GrantedDraft {
  readonly artifactId: string;
  readonly grantId: string;
}

/**
 * AGENT-WORK-PACKAGE-1. Every draft a model call wrote under a grant of this work item, by whichever agent; or
 * whether this one draft was ever written under any grant, whatever work it is linked to now.
 * The link is the call's own record, so a draft whose answer never reached the person's screen is found too.
 */
export async function readDraftsWrittenUnderGrants(db: Pick<ControlPlaneDatabase, "selectDistinct">, tenantId: string, of: { readonly workItemId: string } | { readonly artifactId: string }): Promise<readonly GrantedDraft[]> {
  return db
    .selectDistinct({ artifactId: workArtifactRevisions.artifactId, grantId: sql<string>`${auditLog.metadata}->'taskGrant'->>'grantId'` })
    .from(auditLog)
    .innerJoin(messages, and(eq(messages.tenantId, auditLog.tenantId), eq(messages.correlationId, auditLog.correlationId), eq(messages.origin, "model")))
    .innerJoin(workArtifactRevisions, and(eq(workArtifactRevisions.tenantId, messages.tenantId), eq(workArtifactRevisions.sourceMessageId, messages.id)))
    .where(
      and(
        eq(auditLog.tenantId, tenantId),
        eq(auditLog.action, EXTERNAL_AI_DISCLOSURE_AUTHORIZED),
        "workItemId" in of ? sql`${auditLog.metadata}->'taskGrant'->>'workItemId' = ${of.workItemId}` : and(eq(workArtifactRevisions.artifactId, of.artifactId), sql`${auditLog.metadata}->'taskGrant' is not null`),
      ),
    );
}
