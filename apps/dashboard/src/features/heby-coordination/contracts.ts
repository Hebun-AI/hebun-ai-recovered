/*
 * heby-coordination/contracts.ts — HEBY-COORDINATOR-1 vocabulary. Client-safe: types, constants, pure rules.
 *
 * A person gives Heby one goal. A model proposes at most six ordered tasks for it and nothing more: it names no agent,
 * no record and no organization, because it is shown none. Hebun checks the proposal against the closed shape below,
 * finds the responsible agent from its own records, and a person edits and approves the result.
 */
import type { StartWorkPackageResult, WorkPackage, WorkStanding } from "@/features/agent-work-package/contracts";
import type { AgentWorkRole } from "@/features/agent-work/capabilities";
import { isContentDestination, isWorkArtifactType, type ContentDestination, type WorkArtifactType } from "@/features/work-artifacts/contracts";

export const MAX_PLAN_STEPS = 6;
/** What the model is asked for. Fewer than a plan may hold: a longer answer can be cut off by the output limit. */
export const MODEL_PLAN_STEPS = 4;
export const MAX_GOAL_LENGTH = 1_500;
export const MIN_GOAL_LENGTH = 10;
export const MAX_STEP_TITLE_LENGTH = 120;
export const MAX_STEP_INSTRUCTION_LENGTH = 600;

/**
 * The kinds of work the model may choose from, in Hebun's words, and the work-domain names each one stands for. The
 * match to an organization's own domains is made on the server after the answer; no domain of theirs is sent. The model
 * cannot know which kinds an organization has, so it names several, best first, and the first one that exists is used.
 * When none does, nothing is guessed: the person picks one.
 */
export const WORK_KINDS = Object.freeze({
  engineering: ["engineering", "product", "development", "software", "technology"],
  product: ["product", "engineering"],
  content: ["content", "marketing", "social-media", "communications"],
  marketing: ["marketing", "content", "growth"],
  sales: ["sales", "growth", "business-development"],
  research: ["research", "strategy"],
  support: ["support", "customer-success", "customer-support"],
  operations: ["operations"],
  finance: ["finance", "accounting"],
  legal: ["legal", "compliance"],
  people: ["people", "human-resources", "hr"],
  security: ["security"],
} as const);
export type WorkKind = keyof typeof WORK_KINDS;
const isWorkKind = (value: unknown): value is WorkKind => typeof value === "string" && Object.hasOwn(WORK_KINDS, value);

/** What one task says, whoever wrote it. Every word of it is shown to the person before anything is recorded. */
export interface PlanStepText {
  readonly title: string;
  readonly instruction: string;
  readonly artifactType: WorkArtifactType;
  readonly intendedDestination: ContentDestination | null;
  /** Numbers of earlier steps whose accepted drafts this one reads. Steps count from 1. */
  readonly uses: readonly number[];
}

/** A task as the person leaves it. Null: nobody was found, or none was chosen yet; such a plan cannot be approved. */
export interface PlanStepChoice extends PlanStepText {
  readonly workDomainId: string | null;
  readonly agentId: string | null;
}

export interface PlanStepReview extends PlanStepChoice {
  /** Everyone responsible for this kind of work. */
  readonly agents: readonly { readonly agentId: string; readonly name: string; readonly role: AgentWorkRole }[];
}

export interface PlanReview {
  readonly requestKey: string;
  readonly goal: string;
  readonly steps: readonly PlanStepReview[];
  readonly domains: readonly { readonly workDomainId: string; readonly name: string }[];
  /** What the first agent would be permitted; null while the first task has no agent. */
  readonly first: WorkPackage | null;
}

export type CoordinationRefusal =
  | "unauthenticated"
  | "not-the-governance-authority"
  | "invalid-goal"
  | "sensitive-text"
  | "model-unavailable"
  | "data-use-not-authorized"
  | "model-failed"
  | "unusable-answer"
  | "invalid-plan"
  | "agent-not-eligible"
  | "already-recorded-otherwise"
  | "work-not-recorded"
  | "persistence-unavailable";

export type PlanReviewResult = { readonly status: "review"; readonly review: PlanReview } | { readonly status: "refused"; readonly reason: CoordinationRefusal };

export type ApprovePlanResult =
  | { readonly status: "refused"; readonly reason: CoordinationRefusal }
  /** The plan and its tasks are on record; `start` is what starting the first one came to. */
  | { readonly status: "approved"; readonly planId: string; readonly start: StartWorkPackageResult };

export interface PlanProgressStep {
  readonly stepNo: number;
  readonly title: string;
  readonly workItemId: string;
  readonly agentName: string;
  readonly standing: WorkStanding;
}

export type PlanProgressRead =
  | { readonly status: "read"; readonly planId: string; readonly goal: string; readonly approvedAt: string; readonly steps: readonly PlanProgressStep[]; /** The first task that is not finished; null when all are. */ readonly current: string | null }
  | { readonly status: "refused"; readonly reason: "unauthenticated" | "not-the-governance-authority" | "plan-unresolved" }
  | { readonly status: "unavailable" };

export type PlanListRead =
  | { readonly status: "read"; readonly plans: readonly { readonly planId: string; readonly goal: string; readonly approvedAt: string }[] }
  | { readonly status: "unavailable" };

/* ═══ THE CLOSED SHAPE ═══════════════════════════════════════════════════════════════════════════ */

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const onlyKeys = (value: Record<string, unknown>, allowed: readonly string[]): boolean => Object.keys(value).every((key) => allowed.includes(key));
/* Line breaks are the only control characters an instruction may hold; a title is one line. */
const oneLine = (value: string): boolean => !/[\u0000-\u001f\u007f]/.test(value);
const plainText = (value: string): boolean => !/[\u0000-\u0009\u000b-\u001f\u007f]/.test(value);

const isText = (value: unknown, max: number, ok: (text: string) => boolean): value is string =>
  typeof value === "string" && value !== "" && value === value.trim() && value.length <= max && ok(value);

/** The words and the order of one task, or null. `stepNo` is its own number: it can only read earlier ones. */
function stepText(raw: Record<string, unknown>, stepNo: number, destinationMayBeOpen: boolean): PlanStepText | null {
  const { title, instruction, artifactType, uses } = raw;
  const intendedDestination = raw.intendedDestination ?? null;
  if (!isText(title, MAX_STEP_TITLE_LENGTH, oneLine) || !isText(instruction, MAX_STEP_INSTRUCTION_LENGTH, plainText)) return null;
  if (!isWorkArtifactType(artifactType)) return null;
  if (artifactType === "content-draft") {
    if (intendedDestination === null ? !destinationMayBeOpen : !isContentDestination(intendedDestination)) return null;
  } else if (intendedDestination !== null) return null;
  if (!Array.isArray(uses) || new Set(uses).size !== uses.length) return null;
  if (!uses.every((step) => Number.isSafeInteger(step) && step >= 1 && step < stepNo)) return null;
  return { title, instruction, artifactType, intendedDestination: intendedDestination as ContentDestination | null, uses: [...(uses as number[])].sort((a, b) => a - b) };
}

/** `work`: the kinds that fit the task, best first. */
export type ProposedStep = PlanStepText & { readonly work: readonly WorkKind[] };

const FENCE = /^```(?:json)?\s*([\s\S]*?)\s*```$/;

/**
 * A model's answer, or null. It is used whole or not at all: an extra key, a seventh step, an unknown kind of work or a
 * step that reads a later one refuses all of it, so nothing of a half-understood plan is ever shown.
 */
export function parseProposedPlan(answer: string): readonly ProposedStep[] | null {
  const trimmed = answer.trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(FENCE.exec(trimmed)?.[1] ?? trimmed);
  } catch {
    return null;
  }
  if (!isObject(parsed) || !onlyKeys(parsed, ["steps"]) || !Array.isArray(parsed.steps)) return null;
  if (parsed.steps.length < 1 || parsed.steps.length > MAX_PLAN_STEPS) return null;
  const steps: ProposedStep[] = [];
  for (const [index, raw] of parsed.steps.entries()) {
    if (!isObject(raw) || !onlyKeys(raw, ["title", "work", "artifactType", "intendedDestination", "instruction", "uses"])) return null;
    const work: readonly unknown[] = Array.isArray(raw.work) ? raw.work : [raw.work];
    if (work.length === 0 || !work.every(isWorkKind)) return null;
    const text = stepText(raw, index + 1, true);
    if (!text) return null;
    steps.push({ ...text, work });
  }
  return steps;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
const idOrNull = (value: unknown): value is string | null => value === null || isUuid(value);

/** The tasks as the person sent them back, checked again. `complete`: ready to be recorded, with nothing left open. */
export function parsePlanChoices(raw: unknown, complete: boolean): readonly PlanStepChoice[] | null {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > MAX_PLAN_STEPS) return null;
  const steps: PlanStepChoice[] = [];
  for (const [index, step] of raw.entries()) {
    const text = isObject(step) ? stepText(step, index + 1, !complete) : null;
    if (!text || !isObject(step) || !idOrNull(step.workDomainId) || !idOrNull(step.agentId)) return null;
    if (complete && (step.workDomainId === null || step.agentId === null)) return null;
    steps.push({ ...text, workDomainId: step.workDomainId, agentId: step.agentId });
  }
  return steps;
}

export const parseGoal = (value: unknown): string | null => {
  const goal = typeof value === "string" ? value.trim() : "";
  return goal.length >= MIN_GOAL_LENGTH && goal.length <= MAX_GOAL_LENGTH && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(goal) ? goal : null;
};

/** Without task `stepNo`: later ones move up, and nothing reads a task that is no longer there. */
export function withoutStep<Step extends PlanStepText>(steps: readonly Step[], stepNo: number): Step[] {
  return steps
    .filter((_, index) => index !== stepNo - 1)
    .map((step) => ({ ...step, uses: step.uses.filter((used) => used !== stepNo).map((used) => (used > stepNo ? used - 1 : used)) }));
}
