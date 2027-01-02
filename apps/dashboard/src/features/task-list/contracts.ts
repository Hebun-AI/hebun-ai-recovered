/*
 * task-list/contracts.ts — EXPERIENCE-2 T2a. What the Tasks screen asks for and is answered with. Client-safe.
 */
import type { DraftDelivery } from "@/features/agent-draft-check/contracts";
import type { TaskGrantStanding } from "@/features/agent-task-grant/contracts";
import type { WorkDeclaredState } from "@/features/organizational-work/work-contracts";
import type { StoredWorkArtifactType } from "@/features/work-artifacts/contracts";
import type { ArtifactRowReviewStatus } from "@/features/work-artifact-review/contracts";

/**
 * Where a task stands, in the order a person needs to see it. Derived on every read, never stored.
 *   needs-you    a draft waits for the person's decision, or for the changes they asked for
 *   failed       the permission is in force and the last thing recorded under it filed nothing
 *   started      a permission is in force and no draft came yet. It does not say that a call is running now.
 *   not-started  nobody permitted an agent to do it
 *   stopped      the permission was withdrawn or ran out, and no draft is left
 *   done         every draft is accepted; the person has not declared the work complete
 *   closed       declared complete by a person, or retired. Declared, not verified.
 */
export const TASK_STATES = ["needs-you", "failed", "started", "not-started", "stopped", "done", "closed"] as const;
export type TaskState = (typeof TASK_STATES)[number];

export const TASK_SORTS = ["attention", "newest", "activity"] as const;
export type TaskSort = (typeof TASK_SORTS)[number];

export const TASKS_PER_PAGE = 50;

export interface TaskListInput {
  /** None or empty: every state. */
  readonly states?: unknown;
  readonly agentId?: unknown;
  readonly planId?: unknown;
  readonly sort?: unknown;
  /** From 1. */
  readonly page?: unknown;
}

/** `name` is null when the record names an agent this organization no longer lists. */
export interface TaskAgent {
  readonly agentId: string;
  readonly name: string | null;
}

export interface TaskRow {
  readonly workItemId: string;
  readonly title: string;
  readonly state: TaskState;
  readonly declaredState: WorkDeclaredState;
  readonly recordedAt: string;
  readonly lastActivityAt: string;
  readonly agent: TaskAgent | null;
  readonly step: { readonly planId: string; readonly goal: string; readonly stepNo: number; readonly steps: number } | null;
  readonly permission: {
    readonly agentId: string;
    readonly standing: TaskGrantStanding;
    readonly notAfter: string;
    readonly calls: number;
    readonly maxCalls: number;
    /** The most the calls so far can have cost, as it was reserved. Not an invoice. */
    readonly reservedMicroUsd: number;
    readonly maxCostMicroUsd: number;
  } | null;
  /** Never its text. `delivers` is null when no check of this revision is on record. */
  readonly draft: {
    readonly artifactId: string;
    readonly title: string;
    readonly artifactType: StoredWorkArtifactType;
    readonly revisionNo: number;
    readonly author: "agent" | "human";
    readonly review: ArtifactRowReviewStatus;
    readonly delivers: DraftDelivery | null;
  } | null;
  /** The last thing recorded under that permission, when it filed nothing. Closed codes only. */
  readonly error: { readonly kind: "call-failed" | "check-unanswered" | "draft-refused"; readonly codes: readonly string[]; readonly at: string } | null;
}

export type TaskListRead =
  | { readonly status: "read"; readonly tasks: readonly TaskRow[]; readonly counts: Readonly<Record<TaskState, number>>; readonly total: number; readonly page: number; readonly pages: number }
  | { readonly status: "refused"; readonly reason: "unauthenticated" | "not-authorized" | "invalid-request" }
  /** Unknown, never "no tasks". */
  | { readonly status: "unavailable" };
