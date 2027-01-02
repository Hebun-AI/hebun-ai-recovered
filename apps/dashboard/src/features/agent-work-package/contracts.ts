/*
 * agent-work-package/contracts.ts — AGENT-WORK-PACKAGE-1 vocabulary. Client-safe: types, constants, pure rules.
 *
 * A work package is what Hebun prepares so that a person decides instead of filling in a form: one agent, one work
 * item, the records that agent may be sent, a time, a call and a cost limit. It is a PROPOSAL read from the
 * authorities that own each part. It is stored nowhere, permits nothing and asks no model; approving it runs the
 * same writer and the same assignment a person reaches by hand, which check everything again.
 */
import type { TaskGrantCandidate, TaskGrantRunRefusal, TaskGrantWriteRefusal } from "@/features/agent-task-grant/contracts";
import type { DraftDeliveryView } from "@/features/agent-draft-check/contracts";
import type { AssignWorkDraftRefusal, AssignWorkDraftResult, WorkDraftView } from "@/features/agent-work/assign-work-draft.server";
import type { AgentWorkRole } from "@/features/agent-work/capabilities";
import type { ContentDestination, WorkArtifactType } from "@/features/work-artifacts/contracts";

/** TASK-OUTPUT-1 — four calls: each draft is written with one and checked with one, so a draft and one more try fit. */
export const PACKAGE_DEFAULTS = Object.freeze({ hours: 8, maxCalls: 4, maxCostMicroUsd: 250_000, artifactType: "operational-plan" as WorkArtifactType });

/**
 * What the agent is asked, in Hebun's own fixed words. It takes no argument ON PURPOSE: an instruction leaves for the
 * model as the person's conversation, so no title, reason or other record of the organization may be written into it
 * (EAI-SYSTEM-COPY-INTO-CONVERSATION-1). What the agent needs to know travels as a named record, or as words the
 * person types themselves.
 */
export const PACKAGE_INSTRUCTION =
  "Prepare the draft your role is responsible for, as the next step of this work. Use the records you were given. " +
  "Where they do not cover something, say what is missing instead of guessing. Keep the whole draft under 350 words, so " +
  "it is complete and can be reviewed in one sitting, and end with the questions the next step needs answered.";

/**
 * TASK-OUTPUT-1. The same for a task of an approved plan. The task names its result, so the agent is told to deliver that,
 * and not to end with questions for a next step: in TEST-2 an agent told so described the work instead of doing it.
 */
export const PLANNED_PACKAGE_INSTRUCTION =
  "Do the task below and write its finished result, not a plan for making it. Use the records you were given. Where they " +
  "do not cover something, name that in one line instead of guessing, and still deliver the rest. Keep the whole draft " +
  "under 350 words, so it is complete and can be reviewed in one sitting.";

export const MAX_PACKAGE_WORDS = 1_500;

/**
 * HEBY-COORDINATOR-1. What a plan says about one task, as the agent reads it. These are the words a person approved for
 * the agent, written from the goal they typed and read back from the plan; a register title is never put here.
 */
export const plannedTaskText = (step: { readonly title: string; readonly instruction: string }): string => `Your task: ${step.title}\n${step.instruction}`;

/** The whole instruction: Hebun's fixed words, then the approved plan's for this task, then the person's own. */
export const packageInstruction = (words: string, task: string | null): string => [task === null ? PACKAGE_INSTRUCTION : PLANNED_PACKAGE_INSTRUCTION, task ?? "", words.trim()].filter((part) => part !== "").join("\n\n");

/** Where one work item stands, read from its drafts and permissions. */
export type WorkStanding = "not-started" | "started" | "draft" | "done" | "closed";

/** HEBY-COORDINATOR-1. What the approved plan says about this work item. */
export interface PackageTask {
  readonly planId: string;
  readonly stepNo: number;
  readonly steps: number;
  /** Sent word for word. */
  readonly text: string;
  readonly artifactType: WorkArtifactType;
  readonly intendedDestination: ContentDestination | null;
  /** Earlier tasks whose drafts the plan wanted read here and that are not among the chosen records. */
  readonly missing: readonly string[];
}

/** Prepared reasons say who prepared them. The person reads them, may change them, and signs by clicking. */
export const PACKAGE_REASONS = Object.freeze({
  start: "Reason prepared by Hebun, confirmed by the person who approved: this agent needs only these records for this one task.",
  accept: "Reason prepared by Hebun, confirmed by the person who approved: this exact revision was read and is accepted for the next step.",
  stop: "Reason prepared by Hebun, confirmed by the person who clicked: this permission was stopped by that person.",
  acceptAnyway: "Reason prepared by Hebun, confirmed by the person who approved: Hebun's check found this draft does not fully deliver its task; the person read it and accepts it anyway.",
  askAgain: "Reason prepared by Hebun, confirmed by the person who clicked: this draft does not fully deliver its task",
  end: "Reason prepared by Hebun, confirmed by the person who approved: this agent's draft was accepted, so its permission is no longer needed.",
});

/** One proposed package. Every value is shown to the person and sent back as they left it. */
export interface WorkPackage {
  readonly workItemId: string;
  readonly workTitle: string;
  /** Everyone responsible for this work who has nothing open on it, so the person can choose another. */
  readonly agents: readonly { readonly agentId: string; readonly name: string; readonly role: AgentWorkRole }[];
  readonly agentId: string;
  readonly agentName: string;
  readonly agentReason: string;
  /** The role as it would be sent; null when the agent has none that may be sent. */
  readonly role: { readonly mandateId: string; readonly text: string } | null;
  /** Everything that may be chosen; `inputRefs` is what Hebun chose. */
  readonly candidates: readonly TaskGrantCandidate[];
  readonly inputRefs: readonly string[];
  /** Records of `candidates` that were not chosen because there were more than fit. */
  readonly leftOut: number;
  readonly knowledgeRead: boolean;
  readonly withheldDrafts: number;
  readonly draftTitle: string;
  readonly observedGrantRevision: number | null;
  /** Null when no plan opened this work. */
  readonly task: PackageTask | null;
}

/** A permission that is in force and has produced no draft yet: started, interrupted, or failed. */
export interface WorkPackageRun {
  readonly workItemId: string;
  readonly workTitle: string;
  readonly agentId: string;
  readonly agentName: string;
  /** False when the agent cannot take this work now: suspended, retired, or no longer responsible for it. */
  readonly mayAsk: boolean;
  readonly grantId: string;
  readonly includeRole: boolean;
  readonly inputTitles: readonly string[];
  readonly calls: number;
  readonly maxCalls: number;
  readonly reservedMicroUsd: number;
  readonly maxCostMicroUsd: number;
  readonly notAfter: string;
  /** A draft was paid for and is not filed yet: asking again with the same words finishes it. Nobody is shown it. */
  readonly paidDraftWaits: boolean;
  readonly draftTitle: string;
  readonly task: PackageTask | null;
}

export interface WorkPackageDraft extends WorkDraftView {
  readonly revisionId: string;
  readonly content: string;
  /** TASK-OUTPUT-1. Whether it delivers its task, as Hebun's check read it; null when no check is on record. Advice only. */
  readonly delivery: DraftDeliveryView | null;
  /** Whether Hebun can ask its author again by itself: a plan holds the task's words, and the permission has calls for a draft and its check. */
  readonly mayAskAgain: boolean;
}

/** What would come after this draft. The draft itself is among its records only when it may travel. */
export type WorkPackageNext =
  | { readonly status: "ready"; readonly package: WorkPackage; /** `meant`: this draft is supposed to reach that agent. */ readonly handoff: { readonly ref: string; readonly mayTravel: boolean; readonly meant: boolean }; readonly works: readonly { readonly workItemId: string; readonly title: string }[] }
  | { readonly status: "none" }
  | { readonly status: "plan-finished" }
  /** The plan's next task was started already. */
  | { readonly status: "plan-open"; readonly workItemId: string; readonly title: string }
  | { readonly status: "unavailable" };

export type WorkPackageRead =
  | { readonly status: "proposed"; readonly package: WorkPackage }
  | { readonly status: "started"; readonly run: WorkPackageRun }
  | {
      readonly status: "draft";
      readonly workItemId: string;
      readonly workTitle: string;
      readonly draft: WorkPackageDraft;
      readonly agents: WorkPackage["agents"];
      /** Agents that still hold a permission in force on this work. */
      readonly openPermissions: readonly { readonly agentId: string; readonly name: string }[];
      readonly next: WorkPackageNext | null;
    }
  | { readonly status: "none"; readonly reason: "no-responsible-agent" }
  | { readonly status: "refused"; readonly reason: AssignWorkDraftRefusal }
  | { readonly status: "unavailable" };

export type StartWorkPackageRefusal =
  | Exclude<AssignWorkDraftRefusal, TaskGrantRunRefusal>
  | TaskGrantWriteRefusal
  /** This agent already has a permission in force on this work: continue it, or end it first. */
  | "already-started"
  /** The draft title, type, destination or the person's own words are not usable. */
  | "invalid-package";

export type StartWorkPackageResult =
  /** Nothing was permitted and nothing was asked. */
  | { readonly status: "refused"; readonly reason: StartWorkPackageRefusal }
  /** The permission is recorded, and this is what the one run under it came to. */
  | { readonly status: "ran"; readonly run: AssignWorkDraftResult };

const words = (text: string): ReadonlySet<string> => new Set(text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 3));

/**
 * Which records a package names: the drafts handed over first, then public Knowledge in the room that is left. When
 * all of it does not fit, only records whose title shares a word with the work's title, most shared first; the rest
 * is counted, never dropped in silence. A plain word match, compared on the server and sent nowhere.
 */
export function choosePackageInputs(
  workTitle: string,
  handoffs: readonly string[],
  candidates: readonly TaskGrantCandidate[],
  room: number,
): { readonly inputRefs: readonly string[]; readonly leftOut: number } {
  const chosen = handoffs.slice(0, room);
  const knowledge = candidates.filter((candidate) => candidate.kind === "knowledge");
  const left = room - chosen.length;
  let picked = knowledge;
  if (knowledge.length > left) {
    const wanted = words(workTitle);
    const shared = (title: string) => [...words(title)].filter((word) => wanted.has(word)).length;
    picked = knowledge
      .filter((record) => shared(record.title) > 0)
      .sort((a, b) => shared(b.title) - shared(a.title))
      .slice(0, left);
  }
  return { inputRefs: [...chosen, ...picked.map((record) => record.ref)], leftOut: knowledge.length - picked.length + handoffs.length - chosen.length };
}
