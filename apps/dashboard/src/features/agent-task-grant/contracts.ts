/*
 * agent-task-grant/contracts.ts — AGENT-TASK-GRANT-1 vocabulary. Client-safe: constants, types, pure rules.
 *
 * A task data grant is a person's permission for ONE agent to have NAMED records sent to the external model
 * for ONE work item, until a time, within a call and a cost limit. It widens nothing an agent may do.
 *
 * Where a grant was ever recorded for a (work item, agent), assigning that work to that agent and asking it to
 * revise its draft run ONLY under it: when the grant has expired or was withdrawn the agent is not asked, and
 * never falls back to the wider ordinary context. Other doors (Operations, research, scheduled tasks, work-state proposals) never
 * read a grant and gain nothing from one; they stay under the organization's own authorization.
 */

export const AGENT_TASK_GRANT_SUBJECT_TYPE = "agent_task_data_grant" as const;
export const AGENT_TASK_GRANT_DOMAIN = "agent-task-data-grant" as const;
export const AGENT_TASK_GRANT_AUTHORIZE_DECISION_TYPE = "approve" as const;
export const AGENT_TASK_GRANT_WITHDRAW_DECISION_TYPE = "revoke" as const;
/* Never `membership-authorized` or "authority revoked": a grant gives and takes nobody's authority. */
export const AGENT_TASK_GRANT_AUTHORIZED_OUTCOME = "agent-task-data-grant-authorized" as const;
export const AGENT_TASK_GRANT_WITHDRAWN_OUTCOME = "agent-task-data-grant-withdrawn" as const;

export const TASK_GRANT_HOURS = [1, 8, 24] as const;
export const MAX_TASK_GRANT_INPUTS = 5;
export const MAX_TASK_GRANT_CALLS = 10;
/** Millionths of a US dollar. */
export const MAX_TASK_GRANT_COST_MICRO_USD = 1_000_000;
/** A longer record is refused, never cut: the person chose the whole version. */
export const MAX_TASK_GRANT_INPUT_CHARACTERS = 12_000;

export type TaskGrantState = "active" | "withdrawn";

export interface TaskGrantRecord {
  readonly grantId: string;
  readonly grantRevision: number;
  readonly state: TaskGrantState;
  readonly workItemId: string;
  readonly agentId: string;
  readonly includeRole: boolean;
  readonly roleMandateId: string | null;
  readonly inputRefs: readonly string[];
  readonly notBefore: string;
  readonly notAfter: string;
  readonly maxCalls: number;
  readonly maxCostMicroUsd: number;
}

/** The grant a model request names. A lookup key: the gate reads the grant again and trusts none of this. */
export interface TaskGrantRef {
  readonly grantId: string;
  readonly workItemId: string;
  readonly agentId: string;
}

export interface TaskGrantUsage {
  /** Calls admitted under this grant. Charged when allowed out, never refunded. */
  readonly calls: number;
  /** The worst-case cost reserved for those calls. */
  readonly reservedMicroUsd: number;
}

export type TaskGrantStanding = "in-force" | "not-started" | "expired" | "withdrawn";

export function taskGrantStanding(grant: Pick<TaskGrantRecord, "state" | "notBefore" | "notAfter">, now: Date): TaskGrantStanding {
  if (grant.state !== "active") return "withdrawn";
  const [from, until] = [Date.parse(grant.notBefore), Date.parse(grant.notAfter)];
  /* An unreadable time compares false both ways, so it is asked as "is it inside", never "is it outside". */
  if (!(now.getTime() < until)) return "expired";
  return now.getTime() >= from ? "in-force" : "not-started";
}

const KNOWLEDGE_REF = /^knowledge\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

export const formatKnowledgeVersionRef = (knowledgeNodeId: string): string => `knowledge/${knowledgeNodeId}`;

/** The exact Knowledge version a reference names, or null. One canonical spelling; nothing is trimmed or guessed. */
export function parseKnowledgeVersionRef(value: unknown): string | null {
  return typeof value === "string" ? (KNOWLEDGE_REF.exec(value)?.[1] ?? null) : null;
}

/**
 * AGENT-WORK-PACKAGE-1. What one started package run was looking at. The run is refused unless the permission in
 * force is this one and has let out exactly this many calls, so one click can pay for at most one call.
 */
export interface TaskGrantRunKey {
  readonly grantId: string;
  readonly calls: number;
}

/** Why a granted task may not run. Every one is answered before the model is asked. */
export type TaskGrantRunRefusal =
  | "task-grant-unavailable"
  | "task-grant-not-started"
  | "task-grant-expired"
  | "task-grant-withdrawn"
  | "task-grant-limit-reached"
  /** The agent's role text was revised after the grant; the new text was never agreed to. */
  | "task-grant-role-changed"
  /** The draft to revise was not written by this agent: another author's text travels only as a named, accepted record. */
  | "task-grant-draft-not-own"
  /** The draft to revise is not on record as written under a grant for this work that named nothing more than this one. */
  | "task-grant-draft-origin"
  /** A named record is retired, no longer accepted, superseded, no longer cleared, holds sensitive text, or is a draft whose origin is not verified. */
  | "task-grant-input-not-sendable";

export type TaskGrantWriteRefusal =
  | "unauthenticated"
  | "not-the-governance-authority"
  | "justification-required"
  | "invalid-grant"
  /** Neither the role nor any record is named, and the person did not say that is what they want. */
  | "empty-scope-unconfirmed"
  | "input-not-sendable"
  /** The role the person read is not the agent's role now, or the agent has none that may be sent. */
  | "role-changed"
  | "stale-grant-revision"
  | "concurrent-grant-change"
  | "no-active-grant"
  /** AGENT-REVOCATION-1 — a suspended or retired agent is given nothing; withdrawing from one always works. */
  | "agent-not-in-service"
  | "persistence-unavailable";

export type TaskGrantWriteResult =
  | { readonly status: "recorded"; readonly grant: TaskGrantRecord }
  | { readonly status: "refused"; readonly reason: TaskGrantWriteRefusal };

/** `withdrawn` counts what did end when another permission of the same work could not be ended. */
export type TaskGrantWithdrawResult =
  | { readonly status: "withdrawn"; readonly grants: readonly TaskGrantRecord[] }
  | { readonly status: "refused"; readonly reason: TaskGrantWriteRefusal; readonly withdrawn: number };

/** What a person chooses from. Titles are for the person; only the reference is stored. */
export interface TaskGrantCandidate {
  readonly ref: string;
  readonly kind: "knowledge" | "work-artifact";
  readonly title: string;
}

export interface TaskGrantLastCall {
  readonly inputTokens: number | null;
  readonly outputTokens: number | null;
  /** From list prices; null when the model or a count is unknown. */
  readonly estimatedCostUsd: number | null;
}

export type TaskGrantPanel =
  | {
      readonly status: "read";
      readonly grant: TaskGrantRecord | null;
      readonly standing: TaskGrantStanding | null;
      readonly usage: TaskGrantUsage | null;
      readonly lastCall: TaskGrantLastCall | null;
      /** The role as it would be sent, with the exact mandate revision it belongs to. */
      readonly role: { readonly mandateId: string; readonly text: string } | null;
      readonly candidates: readonly TaskGrantCandidate[];
      /** False: public Knowledge could not be read, so none being listed says nothing about whether any exists. */
      readonly knowledgeRead: boolean;
      /** Accepted drafts not offered: too long, holding sensitive text, or of unverified origin. */
      readonly withheldDrafts: number;
    }
  | { readonly status: "refused"; readonly reason: "unauthenticated" | "not-the-governance-authority" }
  | { readonly status: "unavailable" };
