/*
 * agent-task-grant/task-grant-gate.server.ts — AGENT-TASK-GRANT-1. What the model gate asks about a grant.
 *
 * One question, answered from the database and never from the request: may one more call of this worst-case
 * cost go out under the grant now in force for this (work item, agent). It is asked inside the dispatch cap's locked transaction, which also writes the row it counts, so two
 * requests arriving together cannot both take the last call or the last cent.
 *
 * It holds no writer and reads no content. Server-only.
 */
import { and, eq } from "drizzle-orm";
import type { ControlPlaneDatabase } from "@/db/client.server";
import { agentTaskDataGrants } from "@/db/schema/agent-task-data-grant";
import { readTaskGrantCharges } from "@/features/governance-audit/task-grant-charges.server";
import { estimateModelCostUsd } from "@/features/heby-provider-ops/model-cost";
import type { ModelGenerationRequest } from "@/features/heby-runtime/contracts";
import type { TaskGrantRef } from "./contracts";
import { readNamedGrantInForce } from "./read-task-grant.server";

/** Whether one more call of this cost may go out, read on the transaction that will record it. */
export async function taskGrantAdmits(
  db: ControlPlaneDatabase,
  tenantId: string,
  ref: TaskGrantRef,
  costMicroUsd: number,
): Promise<boolean> {
  /*
   * A new revision names the one it ends, and that foreign key waits for this row lock. So a withdrawal and an
   * admission have an order: once the withdrawal is recorded, no call is admitted, and none is halfway through.
   */
  await db
    .select({ id: agentTaskDataGrants.id })
    .from(agentTaskDataGrants)
    .where(and(eq(agentTaskDataGrants.tenantId, tenantId), eq(agentTaskDataGrants.id, ref.grantId)))
    .for("update");
  /* Read after the lock was waited for, so a grant that ended during the wait is over. */
  const grant = await readNamedGrantInForce(db, tenantId, ref, new Date());
  if (!grant || !Number.isSafeInteger(costMicroUsd) || costMicroUsd < 1) return false;
  const used = await readTaskGrantCharges(db, tenantId, grant.grantId);
  return used.calls < grant.maxCalls && used.reservedMicroUsd + costMicroUsd <= grant.maxCostMicroUsd;
}

/** The fence, its note and the section headings the client adds around the content. */
const FRAMING_TOKENS = 2_000;

/**
 * The most one request can cost, in millionths of a dollar; null when the model has no known price or the
 * request searches the web. A token is at least one byte, so the byte count bounds the input tokens; they are
 * priced at the dearest input rate. Deliberately high: the limit must hold before the answer is known.
 */
export function worstCaseCostMicroUsd(request: ModelGenerationRequest, modelId: string, maxOutputTokens: number): number | null {
  if (request.webSearch) return null;
  const content = JSON.stringify([
    request.systemInstructions,
    request.userPrompt,
    request.evidence,
    request.material ?? [],
    request.history ?? [],
    request.answerSchema ?? null,
  ]);
  const usd = estimateModelCostUsd(modelId, {
    inputTokens: 0,
    cacheWriteTokens: Buffer.byteLength(content, "utf8") + FRAMING_TOKENS,
    cacheReadTokens: 0,
    outputTokens: maxOutputTokens,
    webSearches: 0,
  });
  return usd === null ? null : Math.ceil(usd * 1_000_000);
}
