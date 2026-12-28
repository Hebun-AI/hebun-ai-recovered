"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { field } from "@/components/layout/heby/agent-task-grant-panel";
import { ARTIFACT_TYPE_LABELS, ROLE_WORDING } from "@/components/layout/heby/heby-work-draft-affordance";
import { approveCoordinationPlanAction, proposeCoordinationPlanAction, readCoordinationPlanAction, reviewCoordinationPlanAction } from "@/app/(dashboard)/heby/coordination-plan-actions";
import type { WorkStanding } from "@/features/agent-work-package/contracts";
import {
  MAX_GOAL_LENGTH,
  MAX_STEP_INSTRUCTION_LENGTH,
  MAX_STEP_TITLE_LENGTH,
  MIN_GOAL_LENGTH,
  parsePlanChoices,
  withoutStep,
  type CoordinationRefusal,
  type PlanProgressRead,
  type PlanReview,
  type PlanStepReview,
} from "@/features/heby-coordination/contracts";
import { CONTENT_DESTINATION_LABELS, CONTENT_DESTINATIONS, WORK_ARTIFACT_TYPES, type ContentDestination, type WorkArtifactType } from "@/features/work-artifacts/contracts";
import { Package, WorkPackageCard, describePackageStart, packageKey, type StartInput } from "./work-package-card";

/*
 * HEBY-COORDINATOR-1 — one goal, the plan Heby proposes for it, and where an approved plan stands. The person reads and
 * edits every word before approving; what they approve is what the agents are told. Each later task is decided on the
 * released package card. Nothing runs without a click.
 */

const SECTION = "min-w-0 space-y-3 rounded-md border border-border bg-surface p-3 text-xs leading-5";

export const COORDINATION_REFUSAL_WORDING: Readonly<Record<CoordinationRefusal, string>> = {
  unauthenticated: "Your session has ended. Sign in again. Nothing was asked or recorded.",
  "not-the-governance-authority": "Only your organization’s Governance authority can plan work for agents. Nothing was asked or recorded.",
  "invalid-goal": `Write the goal in ${MIN_GOAL_LENGTH} to ${MAX_GOAL_LENGTH} characters. Nothing was asked.`,
  "sensitive-text": "The goal or a task holds contact details, a number that identifies someone, or a credential. Take it out first. Nothing was recorded.",
  "model-unavailable": "The model cannot be asked right now: it is switched off, not set up, or today’s limit is reached. Nothing was recorded.",
  "data-use-not-authorized": "Your organization’s data-use authorization does not let this goal reach the model. Nothing was sent.",
  "model-failed": "The model did not answer. Nothing was recorded. You can ask again; that is a new model call.",
  "unusable-answer": "The model’s answer was not a plan Hebun can use, or it was cut off, so it is not shown. Ask again with a smaller or more exact goal. That is a new model call.",
  "invalid-plan": "A task is incomplete: each one needs a title, an instruction, a kind of work, an agent and, for content, where it goes. Nothing was recorded.",
  "agent-not-eligible": "An agent in this plan is no longer responsible for its task. Nothing was recorded. Check the plan again.",
  "already-recorded-otherwise": "This proposal was already recorded as a plan, before your last changes. Your changes were not recorded and nothing was started. Open the plan under Latest plans, or ask for a new one.",
  "work-not-recorded": "The tasks could not be recorded, so none of them was. A kind of work may have been taken out of service. Check the plan again.",
  "persistence-unavailable": "Hebun could not read or write its records just now. Check Latest plans before you approve again.",
};

export const STANDING_WORDING: Readonly<Record<WorkStanding, string>> = {
  "not-started": "not started",
  started: "started, no draft yet",
  draft: "a draft waits for your decision",
  done: "draft accepted",
  closed: "closed",
};

/** The buttons are below a long plan and the message is above it, so a new message is brought into view. */
const reveal = (node: HTMLElement | null) => node?.scrollIntoView({ block: "nearest" });

const LOST = "The answer did not arrive. Nothing is repeated by itself.";

/* ═══ ONE TASK ═══════════════════════════════════════════════════════════════════════════════════ */

function Step({
  step,
  stepNo,
  steps,
  domains,
  editing,
  onChange,
  onRemove,
}: {
  readonly step: PlanStepReview;
  readonly stepNo: number;
  readonly steps: readonly PlanStepReview[];
  readonly domains: PlanReview["domains"];
  readonly editing: boolean;
  readonly onChange: (change: Partial<PlanStepReview>) => void;
  readonly onRemove: () => void;
}) {
  const agent = step.agents.find((candidate) => candidate.agentId === step.agentId);
  if (!editing) {
    return (
      <li className="min-w-0 rounded border border-border bg-bg p-2">
        <p className="break-words font-medium text-fg">
          {stepNo}. {step.title}
        </p>
        <p className="whitespace-pre-wrap break-words text-fg-secondary">{step.instruction}</p>
        <p className="break-words text-fg-muted">
          {agent?.name ?? "No agent"} · {ARTIFACT_TYPE_LABELS[step.artifactType]}
          {step.intendedDestination ? ` for ${CONTENT_DESTINATION_LABELS[step.intendedDestination]}` : ""}
          {step.uses.length > 0 ? ` · reads the accepted draft of task ${step.uses.join(", ")}` : ""}
        </p>
        {agent ? null : (
          <p className="font-medium text-warning">
            {step.workDomainId === null ? "Hebun found no matching kind of work in your organization. Choose one under Edit." : "No agent in service is responsible for this kind of work. Choose another kind under Edit, or take the task out."}
          </p>
        )}
        {step.artifactType === "content-draft" && step.intendedDestination === null ? <p className="font-medium text-warning">Choose under Edit where this content is meant to go.</p> : null}
      </li>
    );
  }
  return (
    <li className="min-w-0 space-y-2 rounded border border-border bg-bg p-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-fg">Task {stepNo}</span>
        {steps.length > 1 ? (
          <Button type="button" size="sm" variant="ghost" onClick={onRemove}>
            Take out
          </Button>
        ) : null}
      </div>
      <input value={step.title} onChange={(event) => onChange({ title: event.target.value })} maxLength={MAX_STEP_TITLE_LENGTH} aria-label={`Title of task ${stepNo}`} className={`w-full ${field}`} />
      <textarea value={step.instruction} onChange={(event) => onChange({ instruction: event.target.value })} maxLength={MAX_STEP_INSTRUCTION_LENGTH} rows={3} aria-label={`What the agent is told for task ${stepNo}`} className={`w-full ${field}`} />
      <div className="flex min-w-0 flex-wrap gap-2">
        <select value={step.workDomainId ?? ""} onChange={(event) => onChange({ workDomainId: event.target.value || null, agentId: null })} aria-label={`Kind of work of task ${stepNo}`} className={field}>
          <option value="">Choose the kind of work</option>
          {domains.map((domain) => (
            <option key={domain.workDomainId} value={domain.workDomainId}>
              {domain.name}
            </option>
          ))}
        </select>
        {step.agents.length > 0 ? (
          <select value={step.agentId ?? ""} onChange={(event) => onChange({ agentId: event.target.value })} aria-label={`Agent of task ${stepNo}`} className={field}>
            {step.agents.map((candidate) => (
              <option key={candidate.agentId} value={candidate.agentId}>
                {candidate.name} ({ROLE_WORDING[candidate.role]})
              </option>
            ))}
          </select>
        ) : null}
        <select
          value={step.artifactType}
          onChange={(event) => onChange({ artifactType: event.target.value as WorkArtifactType, intendedDestination: null })}
          aria-label={`Draft type of task ${stepNo}`}
          className={field}
        >
          {WORK_ARTIFACT_TYPES.map((type) => (
            <option key={type} value={type}>
              {ARTIFACT_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
        {step.artifactType === "content-draft" ? (
          <select value={step.intendedDestination ?? ""} onChange={(event) => onChange({ intendedDestination: (event.target.value || null) as ContentDestination | null })} aria-label={`Where the content of task ${stepNo} goes`} className={field}>
            <option value="">Choose where it goes</option>
            {CONTENT_DESTINATIONS.map((value) => (
              <option key={value} value={value}>
                {CONTENT_DESTINATION_LABELS[value]}
              </option>
            ))}
          </select>
        ) : null}
      </div>
      {stepNo > 1 ? (
        <fieldset className="min-w-0">
          <legend className="text-fg">Reads the accepted draft of</legend>
          {steps.slice(0, stepNo - 1).map((earlier, index) => (
            <label key={index} className="flex min-w-0 items-start gap-2">
              <input
                type="checkbox"
                className="mt-1 size-4 shrink-0"
                checked={step.uses.includes(index + 1)}
                onChange={(event) => onChange({ uses: event.target.checked ? [...step.uses, index + 1] : step.uses.filter((used) => used !== index + 1) })}
              />
              <span className="min-w-0 break-words">
                {index + 1}. {earlier.title}
              </span>
            </label>
          ))}
        </fieldset>
      ) : null}
    </li>
  );
}

/* ═══ THE GOAL AND THE PROPOSED PLAN ═════════════════════════════════════════════════════════════ */

export function CoordinationGoal({ children }: { readonly children?: React.ReactNode }) {
  const router = useRouter();
  const [goal, setGoal] = useState("");
  const [review, setReview] = useState<PlanReview | null>(null);
  /** The person's unfinished edit. Null while the shown plan is the one Hebun checked. */
  const [edit, setEdit] = useState<readonly PlanStepReview[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const acting = useRef(false);

  const doing = (act: () => Promise<string | null>, lost: string) => {
    if (acting.current) return;
    acting.current = true;
    setMessage(null);
    start(async () => {
      setMessage(await act().catch(() => lost));
      acting.current = false;
    });
  };

  const propose = () =>
    doing(async () => {
      const result = await proposeCoordinationPlanAction({ goal });
      if (result.status === "refused") return COORDINATION_REFUSAL_WORDING[result.reason];
      setReview(result.review);
      setEdit(null);
      return null;
    }, `${LOST} The model may have been asked; nothing was recorded.`);

  /** The kind of work or the agent decides who may do it and what may be sent, so Hebun checks the plan again. */
  const check = (shown: PlanReview, steps: readonly PlanStepReview[]) =>
    doing(async () => {
      const result = await reviewCoordinationPlanAction({ requestKey: shown.requestKey, goal: shown.goal, steps });
      if (result.status === "refused") return COORDINATION_REFUSAL_WORDING[result.reason];
      setReview(result.review);
      setEdit(null);
      return null;
    }, `${LOST} Your changes are still here. Check them again.`);

  const change = (steps: readonly PlanStepReview[], index: number, next: Partial<PlanStepReview>) => {
    const changed = steps.map((step, at) => (at === index ? { ...step, ...next } : step));
    setEdit(changed);
    /* Another kind of work brings other agents: read them now, and keep the edit open. */
    if ("workDomainId" in next && review && parsePlanChoices(changed, false)) {
      doing(async () => {
        const result = await reviewCoordinationPlanAction({ requestKey: review.requestKey, goal: review.goal, steps: changed });
        if (result.status === "refused") return COORDINATION_REFUSAL_WORDING[result.reason];
        setEdit(result.review.steps);
        return null;
      }, `${LOST} Your changes are still here.`);
    }
  };

  const approve = (shown: PlanReview, input: StartInput) =>
    doing(async () => {
      const result = await approveCoordinationPlanAction({ requestKey: shown.requestKey, goal: shown.goal, steps: shown.steps, start: input });
      if (result.status === "refused") return COORDINATION_REFUSAL_WORDING[result.reason];
      router.push(`/heby?plan=${result.planId}`);
      const { first } = shown;
      return `The plan is recorded. ${describePackageStart(result.start, first?.agentName ?? "The first agent")}`;
    }, `${LOST} The plan may be recorded: approving this same plan again does not record it twice, and it would appear under Latest plans.`);

  const steps = edit ?? review?.steps ?? [];
  const ready = review && !edit && parsePlanChoices(review.steps, true) !== null ? review.first : null;

  return (
    <section aria-label="A goal for your agents" data-coordination-stage={review ? (edit ? "edit" : "review") : "goal"} className={SECTION}>
      <p className="text-sm font-medium text-fg">{review ? "Plan proposed by Heby" : "Give your agents a goal"}</p>
      {message ? (
        <p ref={reveal} role="status" className="break-words rounded border border-border bg-bg p-2 text-fg">
          {message}
        </p>
      ) : null}
      {review === null ? (
        <>
          <label className="block">
            <span className="text-fg">What should be finished when they are done?</span>
            <textarea value={goal} onChange={(event) => setGoal(event.target.value)} maxLength={MAX_GOAL_LENGTH} rows={4} disabled={pending} className={`mt-1 w-full ${field}`} />
          </label>
          <p className="text-fg-muted">One model call. Only these words are sent to it: no agent, record or name from your organization. You see the plan before anything is recorded or started.</p>
          <Button type="button" size="sm" disabled={pending || goal.trim().length < MIN_GOAL_LENGTH} onClick={propose}>
            {pending ? "Working…" : "Ask Heby for a plan"}
          </Button>
          {children}
        </>
      ) : (
        <>
          <p className="whitespace-pre-wrap break-words text-fg-secondary">Goal: {review.goal}</p>
          <fieldset disabled={pending} className="min-w-0 space-y-2">
            <ol className="min-w-0 space-y-2">
              {steps.map((step, index) => (
                <Step
                  key={index}
                  step={step}
                  stepNo={index + 1}
                  steps={steps}
                  domains={review.domains}
                  editing={edit !== null}
                  onChange={(next) => change(steps, index, next)}
                  onRemove={() => setEdit(withoutStep(steps, index + 1))}
                />
              ))}
            </ol>
            <div className="flex flex-wrap gap-2">
              {edit ? (
                <>
                  <Button type="button" size="sm" disabled={pending || parsePlanChoices(edit, false) === null} onClick={() => check(review, edit)}>
                    {pending ? "Working…" : "Use these changes"}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setEdit(null)}>
                    Drop them
                  </Button>
                </>
              ) : (
                <>
                  <Button type="button" size="sm" variant="outline" onClick={() => setEdit(review.steps)}>
                    Edit the tasks
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setReview(null)}>
                    Drop this plan
                  </Button>
                </>
              )}
            </div>
            {edit && parsePlanChoices(edit, false) === null ? <p className="text-warning">Every task needs a title and an instruction, without spaces before or after them.</p> : null}
          </fieldset>
          {ready ? (
            <section aria-label="First task" className="min-w-0 space-y-2 border-t border-border pt-2">
              <p className="font-medium text-fg">First: {ready.agentName}</p>
              <p className="text-fg-muted">
                Approving opens {steps.length === 1 ? "this task" : `these ${steps.length} tasks`} in your Work register. The titles and instructions above are what the agents are told. It permits only the first agent, only this; every
                later agent waits for your own permission.
              </p>
              <Package
                key={[packageKey(ready).replace(ready.workItemId, ""), ready.task?.text, ready.task?.artifactType, ready.task?.intendedDestination].join(" ")}
                pkg={ready}
                pending={pending}
                approve={`Approve the plan and start ${ready.agentName}`}
                alongside={[steps.length === 1 ? "this plan and its one task" : `this plan and its ${steps.length} tasks`]}
                onApprove={(input) => approve(review, input)}
                onAgent={(agentId) => check(review, review.steps.map((step, index) => (index === 0 ? { ...step, agentId } : step)))}
              />
            </section>
          ) : edit ? null : (
            <p className="font-medium text-warning">This plan cannot be approved yet. See the notes on its tasks.</p>
          )}
        </>
      )}
    </section>
  );
}

/* ═══ WHERE AN APPROVED PLAN STANDS ══════════════════════════════════════════════════════════════ */

export function CoordinationProgress({ planId, first }: { readonly planId: string; readonly first: PlanProgressRead }) {
  const [read, setRead] = useState(first);
  /** The task whose card is open. It stays while the person works on it, though the plan moves on around it. */
  const [shown, setShown] = useState(first.status === "read" ? first.current : null);
  const [pending, start] = useTransition();
  const again = useCallback(
    () =>
      start(async () => {
        setRead(await readCoordinationPlanAction({ planId }).catch(() => ({ status: "unavailable" }) as const));
      }),
    [planId],
  );

  if (read.status !== "read") {
    return (
      <section aria-label="Plan" data-coordination-stage={read.status} className={SECTION}>
        <p className="text-fg-secondary">
          {read.status === "unavailable"
            ? "Hebun could not read where this plan stands. This is unknown, not absent."
            : read.reason === "plan-unresolved"
              ? "That plan could not be found in your organization."
              : "Only your organization’s Governance authority can see and continue a plan for agents."}
        </p>
        {read.status === "unavailable" ? (
          <Button type="button" size="sm" variant="outline" disabled={pending} onClick={again}>
            Read again
          </Button>
        ) : null}
        <NewGoal />
      </section>
    );
  }
  return (
    <section aria-label="Plan" data-coordination-stage={read.current ? "running" : "finished"} className={SECTION}>
      <p className="text-sm font-medium text-fg">{read.current ? "Plan in progress" : "Plan finished"}</p>
      <p className="whitespace-pre-wrap break-words text-fg-secondary">Goal: {read.goal}</p>
      <ol className="min-w-0 space-y-1">
        {read.steps.map((step) => (
          <li key={step.workItemId} data-plan-step={step.standing} className="min-w-0 break-words">
            <button
              type="button"
              aria-pressed={step.workItemId === shown}
              onClick={() => setShown(step.workItemId)}
              className={`max-w-full text-left underline-offset-2 hover:underline ${step.workItemId === read.current ? "font-medium text-fg" : "text-fg-secondary"}`}
            >
              {step.stepNo}. {step.title}
            </button>{" "}
            <span className="text-fg-muted">
              · {step.agentName} · {STANDING_WORDING[step.standing]}
            </span>
          </li>
        ))}
      </ol>
      {shown ? (
        <WorkPackageCard key={shown} workItemId={shown} onActed={again} />
      ) : (
        <p className="text-fg">Every task has an accepted draft or was closed. Accepted drafts are in Operations. Whether the work itself is complete is yours to declare in the Work register.</p>
      )}
      <NewGoal />
    </section>
  );
}

function NewGoal() {
  return (
    <p>
      <Link href="/heby?plan=new" className="underline underline-offset-2">
        New goal and latest plans
      </Link>
    </p>
  );
}
