/*
 * governance-audit/task-grant-charges.server.ts — AGENT-TASK-GRANT-1. What a task data grant has spent, read
 * from the rows Hebun already writes: the `external-ai.disclosure.authorized` row IS the charge, as it is for
 * the dispatch cap. Reads only; it decides nothing.
 */
import { and, count, desc, eq, sql } from "drizzle-orm";
import type { ControlPlaneDatabase } from "@/db/client.server";
import { auditLog } from "@/db/schema/audit-log";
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
