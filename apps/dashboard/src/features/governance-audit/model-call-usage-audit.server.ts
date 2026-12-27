/*
 * governance-audit/model-call-usage-audit.server.ts — what one model call CONSUMED (TD-11).
 *
 * The sibling of `external-ai-disclosure-audit.server.ts`. That row says a call was allowed out; this
 * one says what came of it, joined by `correlation_id`. The generator writes exactly one per admitted
 * live call, BEFORE the answer's validity matters: a paid answer that validation rejects still counts.
 *
 * Counts and closed codes only. No prompt, answer, evidence text, provider message or credential
 * exists in the shape, so none can be written. A count the provider did not report is null, never 0.
 * It is a different action from the disclosure, so the dispatch cap never counts it.
 */
import { randomUUID } from "node:crypto";
import { getControlPlaneDb, type ControlPlaneDatabase } from "@/db/client.server";
import { auditLog } from "@/db/schema/audit-log";

export const MODEL_CALL_USAGE_RECORDED = "external-ai.model-call.usage-recorded";
export const MODEL_CALL_USAGE_ENTITY_TYPE = "external-ai-model-call";
export const MODEL_CALL_USAGE_AUDIT_SOURCE = "heby-model-generation";

/**
 *   answered  — a usable answer came back
 *   rejected  — the provider answered and Hebun's validation refused the answer; tokens were spent
 *   failed    — no answer came back; whether the provider charged for it may be unknown
 *   not-sent  — refused locally after admission; nothing reached the provider
 */
export type ModelCallOutcome = "answered" | "rejected" | "failed" | "not-sent";

export interface ModelCallUsageEvidence {
  readonly tenantId: string;
  readonly actorUserId: string;
  readonly correlationId: string;
  readonly provider: string;
  readonly modelId: string;
  readonly purpose: string;
  readonly outcome: ModelCallOutcome;
  /** A closed connectivity code; null when the call was answered. */
  readonly failureCode: string | null;
  readonly inputTokens: number | null;
  readonly outputTokens: number | null;
  readonly cacheWriteTokens: number | null;
  readonly cacheReadTokens: number | null;
  readonly webSearches: number | null;
  /** Character counts of what was sent, by section. Sizes only: they show where input tokens go. */
  readonly sentChars: Readonly<Record<"instructions" | "grounding" | "material" | "history" | "prompt", number>>;
  /** AGENT-TASK-GRANT-1. The grant, work item and agent the call ran under. Ids only; absent when under none. */
  readonly taskGrant?: { readonly grantId: string; readonly workItemId: string; readonly agentId: string };
}

export type RecordModelCallUsage = (evidence: ModelCallUsageEvidence) => Promise<boolean>;

function resolveDbOrNull(): ControlPlaneDatabase | null {
  try {
    return getControlPlaneDb();
  } catch {
    return null;
  }
}

/** One row per call. Returns whether it is durable; never throws. */
export async function recordModelCallUsage(
  evidence: ModelCallUsageEvidence,
  deps: { readonly getDb?: () => ControlPlaneDatabase | null } = {},
): Promise<boolean> {
  if (typeof window !== "undefined") throw new Error("Model call usage audit is server-only.");
  const db = (deps.getDb ?? resolveDbOrNull)();
  if (!db) return false;
  const { tenantId, actorUserId, correlationId, ...measured } = evidence;
  try {
    await db.insert(auditLog).values({
      tenantId,
      actorType: "human",
      actorId: actorUserId,
      action: MODEL_CALL_USAGE_RECORDED,
      entityType: MODEL_CALL_USAGE_ENTITY_TYPE,
      entityId: randomUUID(),
      correlationId,
      occurredAt: new Date(),
      metadata: measured,
      result: evidence.outcome === "not-sent" ? "rejected" : "committed",
      simulation: false,
      source: MODEL_CALL_USAGE_AUDIT_SOURCE,
      authoritySource: "membership",
    });
    return true;
  } catch {
    return false;
  }
}
