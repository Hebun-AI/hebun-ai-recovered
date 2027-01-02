"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  TASK_GRANT_WRITE_WORDING,
  TaskGrantChoices,
  TaskGrantSummary,
  field,
  isEmptyScope,
  usd,
  withdrawTaskGrant,
  type TaskGrantChoice,
} from "@/components/layout/heby/agent-task-grant-panel";
import {
  ARTIFACT_TYPE_LABELS,
  ASSIGN_REFUSAL_WORDING,
  LINK_REFUSAL_WORDING,
  REVIEW_WORDING,
  ROLE_WORDING,
  ReviseWorkDraft,
  STALE_WORDING,
  describeAssignment,
  describeRevision,
} from "@/components/layout/heby/heby-work-draft-affordance";
import { acceptArtifactRevisionAction, requestArtifactRevisionChangesAction } from "@/app/(dashboard)/operations/actions";
import { declareWorkReferenceAction } from "@/app/(dashboard)/director/work/actions";
import { continueWorkPackageAction, readWorkPackageAction, reviseWorkDraftAction, startWorkPackageAction } from "@/app/(dashboard)/heby/work-state-origination-actions";
import {
  MAX_PACKAGE_WORDS,
  PACKAGE_DEFAULTS,
  PACKAGE_INSTRUCTION,
  PACKAGE_REASONS,
  PLANNED_PACKAGE_INSTRUCTION,
  type PackageTask,
  type StartWorkPackageRefusal,
  type StartWorkPackageResult,
  type WorkPackage,
  type WorkPackageRead,
  type WorkPackageRun,
} from "@/features/agent-work-package/contracts";
import {
  CONTENT_DESTINATION_LABELS,
  CONTENT_DESTINATIONS,
  WORK_ARTIFACT_TYPES,
  type ContentDestination,
  type WorkArtifactType,
} from "@/features/work-artifacts/contracts";
import { GAP_REQUEST, GAP_WORDING, isInsufficient, type DraftDeliveryView } from "@/features/agent-draft-check/contracts";
import { utcInstant } from "@/lib/format";

/*
 * AGENT-WORK-PACKAGE-1 — the person decides; Hebun has filled in the rest. One card for any agent and any work item:
 * it shows the prepared package, what an interrupted one left, or the draft to decide on together with the next package.
 *
 * Every act is the person's click through the door that already owns it, and one click that does several says each of
 * them first. Nothing runs by itself: no act follows an agent's answer until the person has read it and clicked.
 */

export const PACKAGE_REFUSAL_WORDING: Readonly<Record<StartWorkPackageRefusal, string>> = {
  ...ASSIGN_REFUSAL_WORDING,
  ...TASK_GRANT_WRITE_WORDING,
  "already-started": "This agent already has a permission in force for this work. Continue it or stop it first. Nothing was asked twice.",
  "invalid-package": "The draft's title, type or destination, or the words you added, cannot be used. Nothing was changed.",
};

const LOST = "The answer did not arrive, so Hebun read the records again. Nothing is repeated by itself.";
const ALSO_LINKS = " It also records the draft as this work’s evidence.";
/** Long button words wrap instead of leaving a narrow screen. */
const WRAPS = "h-auto min-h-9 max-w-full py-1.5 whitespace-normal";

/** `continued`: the permission was there before this click, so the click did not record one. */
export function describePackageStart(result: StartWorkPackageResult, agentName: string, continued = false): string {
  if (result.status === "refused") return PACKAGE_REFUSAL_WORDING[result.reason];
  if (result.run.status === "prepared") return `${agentName} wrote the draft. Read it below and decide. Nothing was sent or published.`;
  if (result.run.status === "prepared-stale") return `${agentName} wrote the draft, but ${STALE_WORDING[result.run.reason] ?? result.run.reason}. The draft is in Operations; check that before you decide on it.`;
  return `${continued ? "" : "The permission is recorded. "}${describeAssignment(result.run, agentName)}`;
}

/* ═══ WHAT ONE RUN WRITES ════════════════════════════════════════════════════════════════════════ */

interface RunChoice {
  readonly draftTitle: string;
  readonly artifactType: WorkArtifactType;
  readonly destination: ContentDestination | "";
}

/** What the plan says it writes, or Hebun's default. */
const proposedRun = (draftTitle: string, task: PackageTask | null): RunChoice => ({
  draftTitle,
  artifactType: task?.artifactType ?? PACKAGE_DEFAULTS.artifactType,
  destination: task?.intendedDestination ?? "",
});

const runReady = (run: RunChoice): boolean => run.draftTitle.trim() !== "" && (run.artifactType !== "content-draft" || run.destination !== "");

const runFields = (run: RunChoice, words: string) => ({
  draftTitle: run.draftTitle,
  artifactType: run.artifactType,
  ...(run.artifactType === "content-draft" ? { intendedDestination: run.destination } : {}),
  words,
});

function RunFields({ run, onRun }: { readonly run: RunChoice; readonly onRun: (run: RunChoice) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <select value={run.artifactType} onChange={(event) => onRun({ ...run, artifactType: event.target.value as WorkArtifactType })} aria-label="Draft type" className={field}>
        {WORK_ARTIFACT_TYPES.map((type) => (
          <option key={type} value={type}>
            {ARTIFACT_TYPE_LABELS[type]}
          </option>
        ))}
      </select>
      {run.artifactType === "content-draft" ? (
        <select value={run.destination} onChange={(event) => onRun({ ...run, destination: event.target.value as ContentDestination | "" })} aria-label="Where the content is meant to go" className={field}>
          <option value="">Choose where it goes</option>
          {CONTENT_DESTINATIONS.map((value) => (
            <option key={value} value={value}>
              {CONTENT_DESTINATION_LABELS[value]}
            </option>
          ))}
        </select>
      ) : null}
      <input value={run.draftTitle} onChange={(event) => onRun({ ...run, draftTitle: event.target.value })} aria-label="Draft title" className={`w-full flex-1 basis-48 ${field}`} />
    </div>
  );
}

function OwnWords({ instruction, setInstruction }: { readonly instruction: string; readonly setInstruction: (typed: string) => void }) {
  return (
    <textarea
      value={instruction}
      onChange={(event) => setInstruction(event.target.value)}
      maxLength={MAX_PACKAGE_WORDS}
      placeholder="Add your own words for the agent (optional)"
      aria-label="Your own words for the agent"
      rows={3}
      className={`w-full ${field}`}
    />
  );
}

/* `instruction` holds only what the person types: it leaves for the model as their conversation, so no record is copied in. */
/** Exactly what the agent is told, word for word. */
function Instruction({ instruction, task }: { readonly instruction: string; readonly task: PackageTask | null }) {
  return (
    <>
      <p className="break-words">{task ? PLANNED_PACKAGE_INSTRUCTION : PACKAGE_INSTRUCTION}</p>
      {task ? <p className="mt-1 whitespace-pre-wrap break-words">{task.text}</p> : null}
      {instruction.trim() ? <p className="mt-1 whitespace-pre-wrap break-words">{instruction.trim()}</p> : null}
      {task ? (
        <p className="mt-1 text-fg-muted">The task comes from the plan you approve for it. You can add your own words under Edit.</p>
      ) : (
        <p className="mt-1 text-fg-muted">
          The work item’s title is not sent. If the agent needs more than its role and these records say, add it in your own words under Edit.
        </p>
      )}
    </>
  );
}

function Row({ name, children }: { readonly name: string; readonly children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="font-medium text-fg">{name}</dt>
      <dd className="min-w-0 break-words text-fg-secondary">{children}</dd>
    </div>
  );
}

/* ═══ THE PACKAGE ════════════════════════════════════════════════════════════════════════════════ */

export const packageKey = (pkg: WorkPackage): string => [pkg.workItemId, pkg.agentId, pkg.role?.mandateId, ...pkg.candidates.map((candidate) => candidate.ref).sort()].join(" ");

export type StartInput = Parameters<typeof startWorkPackageAction>[0];

/** Mount with `packageKey`: edits stay while the same things are offered, and never carry over to anything else. */
export function Package({
  pkg,
  works,
  pending,
  blocked = null,
  approve,
  alongside,
  onApprove,
  onAgent,
  onWork,
  onReject,
}: {
  readonly pkg: WorkPackage;
  /** Other work this could be for; absent when the work item is fixed. */
  readonly works?: readonly { readonly workItemId: string; readonly title: string }[];
  readonly pending: boolean;
  /** Why the button cannot be used yet, when the reason lies outside this package. */
  readonly blocked?: string | null;
  /** The approving button's words, given the agent. */
  readonly approve: string;
  /** What else that one click records, said before it. */
  readonly alongside: readonly string[];
  readonly onApprove: (input: StartInput) => void;
  readonly onAgent: (agentId: string) => void;
  readonly onWork?: (workItemId: string) => void;
  readonly onReject?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [choice, setChoice] = useState<TaskGrantChoice>({
    includeRole: pkg.role !== null,
    refs: pkg.inputRefs,
    hours: PACKAGE_DEFAULTS.hours,
    maxCalls: PACKAGE_DEFAULTS.maxCalls,
    maxCostMicroUsd: PACKAGE_DEFAULTS.maxCostMicroUsd,
    emptyConfirmed: false,
  });
  const [run, setRun] = useState<RunChoice>(() => proposedRun(pkg.draftTitle, pkg.task));
  const [instruction, setInstruction] = useState("");
  const [justification, setJustification] = useState<string>(PACKAGE_REASONS.start);
  const titleOf = (ref: string) => pkg.candidates.find((candidate) => candidate.ref === ref)?.title ?? ref;
  const ready = runReady(run) && justification.trim().length >= 24 && (!isEmptyScope(choice) || choice.emptyConfirmed);

  return (
    <fieldset disabled={pending} className="min-w-0 space-y-2" data-work-package={pkg.workItemId}>
      <dl className="grid min-w-0 gap-2 sm:grid-cols-2">
        <Row name={pkg.task ? `Task ${pkg.task.stepNo} of ${pkg.task.steps}` : "Task"}>{pkg.workTitle}</Row>
        <Row name="Agent">
          {pkg.agentName}
          <span className="block text-fg-muted">{pkg.agentReason}</span>
        </Row>
        <Row name="Data it may be sent">
          <ul className="list-disc pl-4">
            <li>{choice.includeRole && pkg.role ? `Its role: ${pkg.role.text}` : "Not its role"}</li>
            {choice.refs.map((ref) => (
              <li key={ref}>{titleOf(ref)}</li>
            ))}
            {choice.refs.length === 0 ? <li>No record</li> : null}
          </ul>
          {pkg.leftOut > 0 ? (
            <span className="block text-fg-muted">
              {pkg.leftOut === 1 ? "1 more record was" : `${pkg.leftOut} more records were`} not chosen: only five fit, and titles were compared with the task’s. See Edit.
            </span>
          ) : null}
        </Row>
        <Row name="Limits">
          {choice.hours === 1 ? "1 hour" : `${choice.hours} hours`} · at most {choice.maxCalls === 1 ? "1 model call" : `${choice.maxCalls} model calls`} · at most {usd(choice.maxCostMicroUsd)}
          {run.artifactType === "content-draft" ? null : <span className="block text-fg-muted">One call writes a draft. A second one sends that draft back to the model to check it.</span>}
        </Row>
        <Row name="It writes">
          {ARTIFACT_TYPE_LABELS[run.artifactType]} “{run.draftTitle}”
          <span className="block text-fg-muted">A draft for you to read. It sends and publishes nothing.</span>
        </Row>
      </dl>
      {pkg.task && pkg.task.missing.length > 0 ? (
        <p role="note" className="break-words font-medium text-warning">
          The plan wants this agent to read the draft of {pkg.task.missing.map((title) => `“${title}”`).join(", ")}, and it is not among the records: it is not accepted yet, or it may not be sent.
        </p>
      ) : null}
      <details className="min-w-0 rounded border border-border bg-bg">
        <summary className="cursor-pointer px-2 py-1.5 text-fg-secondary">What it is asked, word for word{instruction.trim() ? " (with your words)" : ""}</summary>
        <div className="border-t border-border p-2 text-fg-secondary">
          <Instruction instruction={instruction} task={pkg.task} />
        </div>
      </details>

      {editing ? (
        <div className="min-w-0 space-y-2 rounded border border-border bg-bg p-2" data-work-package-edit>
          {works && onWork ? (
            <label className="block">
              <span className="text-fg">Task</span>
              <select value={pkg.workItemId} onChange={(event) => onWork(event.target.value)} className={`mt-1 block w-full ${field}`}>
                {works.map((work) => (
                  <option key={work.workItemId} value={work.workItemId}>
                    {work.title}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {pkg.agents.length > 1 ? (
            <label className="block">
              <span className="text-fg">Agent</span>
              <select value={pkg.agentId} onChange={(event) => onAgent(event.target.value)} className={`mt-1 block w-full ${field}`}>
                {pkg.agents.map((agent) => (
                  <option key={agent.agentId} value={agent.agentId}>
                    {agent.name} ({ROLE_WORDING[agent.role]})
                  </option>
                ))}
              </select>
              <span className="block text-fg-muted">Another task or agent brings a newly prepared package; other changes here are not kept.</span>
            </label>
          ) : null}
          <TaskGrantChoices agentName={pkg.agentName} offered={pkg} choice={choice} onChange={setChoice} titleOf={titleOf} extra="the instruction above" />
          <RunFields run={run} onRun={setRun} />
          <OwnWords instruction={instruction} setInstruction={setInstruction} />
          <label className="block">
            <span className="text-fg">Reason recorded with this permission</span>
            <textarea value={justification} onChange={(event) => setJustification(event.target.value)} rows={2} className={`mt-1 w-full ${field}`} />
          </label>
        </div>
      ) : null}

      <TaskGrantSummary agentName={pkg.agentName} offered={pkg} choice={choice} onChange={setChoice} titleOf={titleOf} />
      <div className="text-fg-muted">
        <p>One click records, in this order:</p>
        <ol className="list-decimal pl-4">
          {[...alongside, `your permission above, with the reason: “${justification.trim()}”`, `then asks ${pkg.agentName} once`].map((step) => (
            <li key={step} className="break-words">
              {step}
            </li>
          ))}
        </ol>
      </div>
      {blocked ? <p className="font-medium text-warning">{blocked}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          className={WRAPS}
          disabled={pending || !ready || blocked !== null}
          onClick={() =>
            onApprove({
              workItemId: pkg.workItemId,
              agentId: pkg.agentId,
              roleMandateId: choice.includeRole && pkg.role ? pkg.role.mandateId : null,
              inputRefs: choice.refs,
              hours: choice.hours,
              maxCalls: choice.maxCalls,
              maxCostMicroUsd: choice.maxCostMicroUsd,
              justification,
              observedGrantRevision: pkg.observedGrantRevision,
              emptyScopeConfirmed: choice.emptyConfirmed,
              ...runFields(run, instruction),
            })
          }
        >
          {pending ? "Working…" : approve}
        </Button>
        <Button type="button" size="sm" variant="outline" className="h-auto min-h-9" aria-expanded={editing} onClick={() => setEditing(!editing)}>
          {editing ? "Close edit" : "Edit"}
        </Button>
        {onReject ? (
          <Button type="button" size="sm" variant="ghost" className="h-auto min-h-9" onClick={onReject}>
            Reject
          </Button>
        ) : null}
      </div>
    </fieldset>
  );
}

/* ═══ A PACKAGE THAT WAS STARTED AND HAS NO DRAFT ════════════════════════════════════════════════ */

function Started({
  run,
  pending,
  onContinue,
  onStop,
  onReread,
}: {
  readonly run: WorkPackageRun;
  readonly pending: boolean;
  readonly onContinue: (input: Parameters<typeof continueWorkPackageAction>[0]) => void;
  readonly onStop: () => void;
  readonly onReread: () => void;
}) {
  const [fields, setFields] = useState<RunChoice>(() => proposedRun(run.draftTitle, run.task));
  const [instruction, setInstruction] = useState("");
  const left = run.maxCalls - run.calls;
  return (
    <fieldset disabled={pending} className="min-w-0 space-y-2">
      <p className="text-fg">
        {run.agentName} has your permission for “{run.workTitle}” and there is no draft of theirs to decide on. {run.calls} of {run.maxCalls} calls used, {usd(run.reservedMicroUsd)} of{" "}
        {usd(run.maxCostMicroUsd)} set aside. The permission ends {utcInstant(run.notAfter)}.
      </p>
      <p className="break-words text-fg-secondary">
        It may be sent: {[...(run.includeRole ? ["its role"] : []), ...run.inputTitles].join("; ") || "no role and no records"}.
      </p>
      <p className="text-fg-muted">
        Drafts a person rewrote are in{" "}
        <Link href="/operations" className="underline underline-offset-2">
          Operations
        </Link>
        . {run.calls === 0 ? "No call was made yet." : "The last call brought no draft, its draft was retired or rewritten by a person, or the agent is still writing."} If it may still be writing, wait and read again. Hebun does not ask again by itself.
      </p>
      {run.paidDraftWaits ? (
        <p className="break-words text-fg-secondary">
          A draft is already paid for and is not shown, because it is not checked or not filed yet. Asked again with the same words, Hebun finishes it instead of paying for a new one.
          {left <= 0 ? " No call is left: it can be finished only if its check has already answered." : ""}
        </p>
      ) : null}
      {!run.mayAsk ? (
        <p className="font-medium text-warning">
          This agent cannot be asked now: it is suspended, retired, or no longer responsible for this work. Stop this permission to choose another agent.
        </p>
      ) : left > 0 || run.paidDraftWaits ? (
        <details className="rounded border border-border bg-bg">
          <summary className="cursor-pointer px-2 py-1.5 text-fg-secondary">What it is asked and writes</summary>
          <div className="space-y-2 border-t border-border p-2">
            <Instruction instruction={instruction} task={run.task} />
            <p className="text-fg-muted">Words you added the first time are not kept; add them again if you want them.</p>
            <RunFields run={fields} onRun={setFields} />
            <OwnWords instruction={instruction} setInstruction={setInstruction} />
          </div>
        </details>
      ) : (
        <p className="font-medium text-warning">No call is left. Stop this permission to get a new package.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {run.mayAsk && (left > 0 || run.paidDraftWaits) ? (
          <Button
            type="button"
            size="sm"
            className={WRAPS}
            disabled={pending || !runReady(fields)}
            onClick={() => onContinue({ workItemId: run.workItemId, agentId: run.agentId, grantId: run.grantId, observedCalls: run.calls, ...runFields(fields, instruction) })}
          >
            {pending ? "Working…" : left <= 0 ? "Finish the paid draft (no new call)" : `Ask ${run.agentName} ${run.calls === 0 ? "now" : "again"} (${left === 1 ? "1 call" : `${left} calls`} left)`}
          </Button>
        ) : null}
        <Button type="button" size="sm" variant="outline" className="h-auto min-h-9" onClick={onReread}>
          Read again
        </Button>
        <Button type="button" size="sm" variant="ghost" className="h-auto min-h-9" onClick={onStop}>
          Stop and withdraw the permission
        </Button>
      </div>
      <p className="break-words text-fg-muted">Stopping records: “{PACKAGE_REASONS.stop}”</p>
    </fieldset>
  );
}

/* ═══ WHAT THE CHECK SAID ════════════════════════════════════════════════════════════════════════ */

const gapsOf = (delivery: DraftDeliveryView): string => delivery.gaps.map((gap) => GAP_WORDING[gap]).join("; ");
/** Governance records why; the agent is asked in Hebun's fixed words for the same gaps. */
const askAgainReason = (delivery: DraftDeliveryView): string => `${PACKAGE_REASONS.askAgain}: ${gapsOf(delivery)}.`;
const askAgainWords = (delivery: DraftDeliveryView): string => ["Hebun's check found that this draft does not fully deliver its task.", ...delivery.gaps.map((gap) => GAP_REQUEST[gap])].join(" ");

function Delivery({ delivery }: { readonly delivery: DraftDeliveryView | null }) {
  if (isInsufficient(delivery)) {
    return (
      <p role="note" className="break-words font-medium text-warning">
        Hebun’s check: this draft delivers {delivery.delivers === "partly" ? "only part of its task" : "not what its task asks for"}: {gapsOf(delivery)}. The next agent would start from it as it is.
      </p>
    );
  }
  return <p className="text-fg-muted">{delivery?.delivers === "yes" ? "Hebun’s check: this draft delivers what its task asks for. The check can be wrong; you decide." : "There is no answer from Hebun’s check on whether this draft delivers its task. Judge that yourself."}</p>;
}

/* ═══ THE CARD ═══════════════════════════════════════════════════════════════════════════════════ */

type DraftRead = Extract<WorkPackageRead, { status: "draft" }>;
/** The agent a view is about: its draft's author, its permission's holder, or the one proposed. */
const shownAgent = (read: WorkPackageRead): string | null =>
  read.status === "started" ? read.run.agentId : read.status === "proposed" ? read.package.agentId : read.status === "draft" && read.draft.author.kind === "agent" ? read.draft.author.agentId : null;
/** A step the records refused, in the words shown to the person. */
class Stopped extends Error {}

/** `onActed`: called after an act was read back, so a page around the card can read its own part again. */
export function WorkPackageCard({ workItemId: first, onActed }: { readonly workItemId: string; readonly onActed?: () => void }) {
  const [asked, setAsked] = useState<Parameters<typeof readWorkPackageAction>[0]>({ workItemId: first });
  const [read, setRead] = useState<WorkPackageRead | null>(null);
  /** Counts reads, so a form about a draft or a run shown again after an act starts from what is on record now. */
  const [reads, setReads] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);
  const [changes, setChanges] = useState<string | null>(null);
  const [acceptReason, setAcceptReason] = useState<string>(PACKAGE_REASONS.accept);
  /** The revision the person said they accept although the check found it insufficient. */
  const [acceptedAnyway, setAcceptedAnyway] = useState<string | null>(null);
  const [pending, start] = useTransition();
  /** Set at the click itself: a second click before the buttons are disabled is ignored, not sent and refused. */
  const acting = useRef(false);
  /** A draft was accepted in this act: the agent chosen before it no longer decides what is shown. */
  const settled = useRef(false);
  const card = useRef<HTMLElement>(null);

  const load = useCallback(async (input: Parameters<typeof readWorkPackageAction>[0]) => {
    const answer = await readWorkPackageAction(input).catch(() => ({ status: "unavailable" }) as const);
    setAsked(input);
    setRead(answer);
    setReads((count) => count + 1);
  }, []);

  useEffect(() => {
    let live = true;
    readWorkPackageAction({ workItemId: first })
      .catch(() => ({ status: "unavailable" }) as const)
      .then((answer) => {
        if (live) setRead(answer);
      });
    return () => {
      live = false;
    };
  }, [first]);

  /** One act at a time; afterwards the records are read again, whatever came of it. `act` returns the work to show. */
  const doing = (act: () => Promise<{ readonly told: string; readonly show?: typeof asked }>, lostAt: () => typeof asked | null = () => null) => {
    if (acting.current) return;
    acting.current = true;
    settled.current = false;
    start(async () => {
      setMessage(null);
      /* The same view, with the task and agent the person chose, unless the act moved on to another. */
      let show = asked;
      try {
        const done = await act();
        setMessage(done.told);
        show = done.show ?? show;
        setChanges(null);
        setAcceptReason(PACKAGE_REASONS.accept);
      } catch (error) {
        setMessage(error instanceof Stopped ? error.message : LOST);
        /* Only when the start is on record there: otherwise the accepted draft stays here, ready to be handed over. */
        const there = error instanceof Stopped ? null : lostAt();
        const answer = there && (await readWorkPackageAction(there).catch(() => null));
        if (there && answer && shownAgent(answer) === there.agentId && answer.status !== "proposed") show = there;
        else if (there && (!answer || answer.status === "unavailable")) setMessage(`${LOST} Whether the next task started could not be read. This is unknown: read it again before starting anything.`);
      }
      /* Until a draft is accepted, the person stays with the agent they chose. */
      if (settled.current && show === asked) show = { ...asked, agentId: undefined };
      await load(show);
      onActed?.();
      acting.current = false;
      card.current?.scrollIntoView({ block: "start" });
    });
  };

  const choose = (change: Partial<typeof asked>) => start(async () => load({ ...asked, ...change }));

  /** The draft becomes this work's evidence by the person's own click, after reading it; never by the agent's answer. */
  const link = async (at: DraftRead): Promise<void> => {
    if (at.draft.declaredAt !== null) return;
    const linked = await declareWorkReferenceAction({ workItemId: at.workItemId, kind: "work-artifact", referentId: at.draft.artifactId });
    if (linked.status !== "recorded" && linked.reason !== "reference-already-declared") {
      throw new Stopped(`Stopped: the draft was not linked, and nothing after that was done. ${LINK_REFUSAL_WORDING[linked.reason] ?? `(${linked.reason})`}`);
    }
  };

  const authorId = (at: DraftRead) => (at.draft.author.kind === "agent" ? at.draft.author.agentId : null);
  const holdsPermission = (at: DraftRead) => at.openPermissions.some((open) => open.agentId === authorId(at));

  /** The person's reason, and before it that the check found the draft insufficient: the record never leaves that out. */
  const reasonFor = (at: DraftRead): string => {
    if (!isInsufficient(at.draft.delivery)) return acceptReason;
    return acceptReason === PACKAGE_REASONS.accept ? PACKAGE_REASONS.acceptAnyway : `${PACKAGE_REASONS.acceptAnyway} ${acceptReason}`;
  };

  /** One click: the change request with the check's reasons, then the same agent once, under the permission it holds. */
  const askAgain = async (at: DraftRead, delivery: DraftDeliveryView, agentId: string, author: string): Promise<string> => {
    await link(at);
    const requested = await requestArtifactRevisionChangesAction({ artifactId: at.draft.artifactId, revisionId: at.draft.revisionId, justification: askAgainReason(delivery) });
    if (requested.status !== "reviewed") throw new Stopped(`Your change request was not recorded (${requested.reason}). No agent was asked.`);
    const revised = await reviseWorkDraftAction({
      workItemId: at.workItemId,
      artifactId: at.draft.artifactId,
      agentId,
      prompt: askAgainWords(delivery),
      expectedRevisionNo: requested.revisionNo,
      reviewBasisDecisionId: requested.decisionId,
    });
    return `Your change request is recorded. ${describeRevision(revised, author)}`;
  };

  /** Each step is recorded on its own and is safe to repeat; the first one refused stops the rest. */
  const accept = async (at: DraftRead): Promise<string> => {
    await link(at);
    if (at.draft.review !== "accepted") {
      const accepted = await acceptArtifactRevisionAction({ artifactId: at.draft.artifactId, revisionId: at.draft.revisionId, justification: reasonFor(at), insufficientAccepted: isInsufficient(at.draft.delivery) && acceptedAnyway === at.draft.revisionId });
      if (accepted.status !== "reviewed") throw new Stopped(`Stopped: the draft was not accepted (${accepted.reason}). No agent was asked.`);
    }
    settled.current = true;
    const told = at.draft.review === "accepted" ? "" : `You accepted revision ${at.draft.revisionNo}.`;
    if (holdsPermission(at)) {
      const ended = await withdrawTaskGrant({ workItemId: at.workItemId, agentId: authorId(at), justification: PACKAGE_REASONS.end });
      if (!ended.ended) throw new Stopped(`The draft is accepted, but Hebun could not confirm that its permission ended, so the next agent was not asked. ${ended.told}`);
    }
    return holdsPermission(at) ? `${told} The permission of the draft’s author ended.`.trim() : told;
  };

  const begin = async (pkg: WorkPackage, input: StartInput, before = ""): Promise<{ told: string; show?: typeof asked }> => {
    const result = await startWorkPackageAction(input);
    /* Refused: nothing was started there, so the person stays where the next package is offered again. */
    const told = describePackageStart(result, pkg.agentName);
    if (result.status === "refused") return { told: `${before}${pkg.agentName} was not started. ${told} If what may be sent has changed, your edits were reset: read the selection again before approving.` };
    return { told: `${before}${told}`, show: { workItemId: pkg.workItemId, agentId: pkg.agentId } };
  };

  const steps = (at: DraftRead): string[] => [
    ...(at.draft.declaredAt === null ? ["the draft as this work’s evidence"] : []),
    ...(at.draft.review === "accepted" ? [] : [`your acceptance of revision ${at.draft.revisionNo}, with the reason: “${reasonFor(at).trim()}”`]),
    ...(holdsPermission(at) ? ["the end of its author’s permission"] : []),
  ];

  let body: React.ReactNode;
  if (read === null) body = <p className="text-fg-muted">Hebun is preparing this task…</p>;
  else if (read.status === "unavailable") {
    body = (
      <div className="space-y-2">
        <p className="text-fg-secondary">Hebun could not read where this task stands, so nothing is offered. This is unknown, not absent: read again before asking an agent.</p>
        <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => choose({})}>
          Read again
        </Button>
      </div>
    );
  } else if (read.status === "refused") body = <p className="text-fg-secondary">{read.reason === "not-authorized" ? "Only your organization’s Governance authority can approve a task for an agent." : ASSIGN_REFUSAL_WORDING[read.reason]}</p>;
  else if (read.status === "none") {
    body = (
      <p className="text-fg-secondary">
        No agent in service is responsible for this work and free to take it. An agent’s responsibility is set in its mandate on{" "}
        <Link href="/agents" className="underline underline-offset-2">
          Agents
        </Link>
        .
      </p>
    );
  } else if (read.status === "started") {
    body = (
      <Started
        key={`${read.run.grantId}:${reads}`}
        run={read.run}
        pending={pending}
        onContinue={(input) => doing(async () => ({ told: describePackageStart(await continueWorkPackageAction(input), read.run.agentName, true) }))}
        onStop={() => doing(async () => ({ told: (await withdrawTaskGrant({ workItemId: read.run.workItemId, agentId: read.run.agentId, justification: PACKAGE_REASONS.stop })).told }))}
        onReread={() => choose({})}
      />
    );
  } else if (read.status === "proposed") {
    const { package: pkg } = read;
    body = rejected ? (
      <div className="space-y-2">
        <p className="text-fg">You rejected this package. Nothing was permitted, asked or recorded.</p>
        <Button type="button" size="sm" variant="outline" onClick={() => setRejected(false)}>
          Show it again
        </Button>
      </div>
    ) : (
      <Package
        key={packageKey(pkg)}
        pkg={pkg}
        pending={pending}
        approve={`Approve and start ${pkg.agentName}`}
        alongside={[]}
        onApprove={(input) => doing(() => begin(pkg, input))}
        onAgent={(agentId) => choose({ agentId })}
        onReject={() => setRejected(true)}
      />
    );
  } else {
    const at = read;
    const { draft, next } = at;
    const accepted = draft.review === "accepted";
    const author = draft.author.kind === "agent" ? (draft.author.name ?? "An agent no longer listed") : "A person";
    const ready = next?.status === "ready" ? next : null;
    const insufficient = !accepted && isInsufficient(draft.delivery) ? draft.delivery : null;
    const needsWord = insufficient !== null && acceptedAnyway !== draft.revisionId;
    const again = authorId(at);
    body = (
      <div className="min-w-0 space-y-3">
        <div className="space-y-1">
          <p className="break-words text-fg">
            {author} wrote “{draft.title}” for “{at.workTitle}” · revision {draft.revisionNo} · {accepted ? "accepted" : REVIEW_WORDING[draft.review]}
          </p>
          <div tabIndex={0} role="region" aria-label="The draft" className="max-h-96 overflow-y-auto rounded border border-border bg-bg p-2 whitespace-pre-wrap break-words text-fg">
            {draft.content}
          </div>
          {draft.author.kind === "agent" ? <Delivery delivery={draft.delivery} /> : null}
        </div>
        {!at.agents.some((agent) => agent.agentId === authorId(at)) ? (
          <p role="note" className="break-words font-medium text-warning">
            {author} is no longer responsible for this work, so this draft may no longer fit it. Accept it only if you still want it.
          </p>
        ) : null}
        {draft.review === "unknown" ? <p className="text-fg-secondary">The review of this draft could not be read, so no decision is offered. This is unknown, not absent.</p> : null}
        {draft.review === "changes-requested" ? (
          draft.declaredAt === null ? (
            <Button type="button" size="sm" className={WRAPS} disabled={pending} onClick={() => doing(async () => (await link(at), { told: "You linked the draft to this work." }))}>
              Link this draft to the work, so it can be revised
            </Button>
          ) : (
            <ReviseWorkDraft
              key={`${draft.artifactId}:${draft.revisionNo}`}
              workItemId={at.workItemId}
              draft={draft}
              agents={at.agents}
              grantRefresh={reads}
              onWithdrawn={() => choose({})}
              onDone={async (told) => {
                setMessage(told);
                await load(asked);
              }}
            />
          )
        ) : null}

        {draft.review === "awaiting-review" ? (
          <div className="space-y-2">
            {insufficient ? (
              <>
                {again && draft.mayAskAgain ? (
                  <div className="space-y-1">
                    <Button type="button" size="sm" className={WRAPS} disabled={pending} onClick={() => doing(async () => ({ told: await askAgain(at, insufficient, again, author) }))}>
                      {pending ? "Working…" : `Ask ${author} again for what is missing`}
                    </Button>
                    <p className="break-words text-fg-muted">
                      Records {draft.declaredAt === null ? "the draft as this work’s evidence and " : ""}a change request with the reason: “{askAgainReason(insufficient)}” Then asks {author} once, under the permission it has, with the task and these words: “{askAgainWords(insufficient)}”
                    </p>
                  </div>
                ) : (
                  <p className="break-words text-fg-muted">To have it done again, ask for changes below and tell the agent in your own words what the result must contain.</p>
                )}
                <label className="flex items-start gap-2 text-fg">
                  <input type="checkbox" className="mt-1" checked={!needsWord} disabled={pending} onChange={(event) => setAcceptedAnyway(event.target.checked ? draft.revisionId : null)} />
                  <span>I read what is missing and accept this draft anyway.</span>
                </label>
              </>
            ) : null}
            <details className="rounded border border-border bg-bg">
              <summary className="cursor-pointer px-2 py-1.5 text-fg-secondary">Reason recorded with your acceptance</summary>
              <textarea value={acceptReason} onChange={(event) => setAcceptReason(event.target.value)} aria-label="Reason recorded with your acceptance" rows={2} disabled={pending} className={`w-full ${field}`} />
            </details>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant={ready || insufficient ? "outline" : "primary"}
                className="h-auto min-h-9"
                disabled={pending || needsWord || acceptReason.trim().length < 24}
                onClick={() => doing(async () => ({ told: await accept(at) }))}
              >
                {ready ? "Accept only" : "Accept this draft"}
              </Button>
              <Button type="button" size="sm" variant="outline" className="h-auto min-h-9" disabled={pending} aria-expanded={changes !== null} onClick={() => setChanges(changes === null ? "" : null)}>
                Ask for changes
              </Button>
            </div>
            <p className="break-words text-fg-muted">Accepting records {steps(at).join("; ")}.</p>
            {changes !== null ? (
              <div className="space-y-1.5">
                <textarea value={changes} onChange={(event) => setChanges(event.target.value)} placeholder="What must change? At least 24 characters. This is kept as your decision and is not sent to the agent." aria-label="What must change" rows={3} disabled={pending} className={`w-full ${field}`} />
                {draft.declaredAt === null ? <p className="text-fg-muted">Your request is recorded with this draft.{ALSO_LINKS}</p> : null}
                <Button
                  type="button"
                  size="sm"
                  disabled={pending || changes.trim().length < 24}
                  onClick={() =>
                    doing(async () => {
                      await link(at);
                      const asked = await requestArtifactRevisionChangesAction({ artifactId: draft.artifactId, revisionId: draft.revisionId, justification: changes });
                      if (asked.status !== "reviewed") throw new Stopped(`Your change request was not recorded (${asked.reason}).`);
                      return { told: "Your change request is recorded. Ask the agent to revise below." };
                    })
                  }
                >
                  Record the change request
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {accepted && holdsPermission(at) ? (
          <Button type="button" size="sm" variant="outline" className={WRAPS} disabled={pending} onClick={() => doing(async () => ({ told: await accept(at) }))}>
            End {author}’s permission{draft.declaredAt === null ? " and link this draft to the work" : ""}
          </Button>
        ) : null}

        {ready ? (
          <section aria-label="Next task" className="min-w-0 space-y-2 border-t border-border pt-2">
            <p className="font-medium text-fg">Next: {ready.package.agentName}</p>
            {ready.handoff.mayTravel || !ready.handoff.meant ? null : (
              <p role="note" className="font-medium text-warning">
                This draft cannot be handed over: it is too long, holds contact details or a credential, or its origin is not verified. The next agent would not see it.
              </p>
            )}
            <Package
              key={packageKey(ready.package)}
              pkg={ready.package}
              works={ready.works}
              pending={pending}
              blocked={needsWord ? "Hebun’s check found this draft insufficient. Ask again, or say above that you accept it anyway." : !accepted && acceptReason.trim().length < 24 ? "The reason recorded with your acceptance needs at least 24 characters." : null}
              approve={accepted ? `Approve and start ${ready.package.agentName}` : `Accept this draft and start ${ready.package.agentName}`}
              alongside={steps(at)}
              onApprove={(input) => {
                let reached: typeof asked | null = null;
                doing(
                  async () => {
                    const before = accepted && steps(at).length === 0 ? "" : `${await accept(at)} `;
                    reached = { workItemId: ready.package.workItemId, agentId: ready.package.agentId };
                    return begin(ready.package, input, before);
                  },
                  () => reached,
                );
              }}
              onAgent={(nextAgentId) => choose({ nextWorkItemId: ready.package.workItemId, nextAgentId })}
              onWork={(nextWorkItemId) => choose({ nextWorkItemId, nextAgentId: undefined })}
            />
          </section>
        ) : next?.status === "plan-finished" ? (
          <p className="text-fg">{accepted ? "This plan is finished: every task has an accepted draft or was closed." : "This is the last open task of the plan. Accepting this draft finishes it."}</p>
        ) : next?.status === "plan-open" ? (
          <p className="break-words text-fg-secondary">
            The plan’s next task was started already:{" "}
            <Link href={`/heby?workItem=${next.workItemId}`} className="underline underline-offset-2">
              {next.title}
            </Link>
          </p>
        ) : next?.status === "none" ? (
          <div className="space-y-1">
            <p className="text-fg-muted">{asked.nextWorkItemId ? "No responsible agent is free to take the task you chose." : "Hebun has no next task to propose. It looked at recorded follow-ups and the open tasks closest to this one, and skipped tasks where a draft or a permission is still open."}</p>
            {asked.nextWorkItemId ? (
              <button type="button" className="underline underline-offset-2" disabled={pending} onClick={() => choose({ nextWorkItemId: undefined, nextAgentId: undefined })}>
                Show Hebun’s own proposal
              </button>
            ) : null}
          </div>
        ) : next?.status === "unavailable" ? (
          <p className="text-fg-secondary">The next task could not be prepared right now. You can still decide on this draft.</p>
        ) : null}
      </div>
    );
  }

  return (
    <section ref={card} aria-label="Task package" data-work-package-stage={read?.status ?? "reading"} className="mt-2 min-w-0 scroll-mt-20 space-y-2 rounded-md border border-border bg-surface p-2.5 text-xs leading-5">
      <p className="text-sm font-medium text-fg">{read?.status === "draft" ? "Your decision on this draft" : read?.status === "started" ? "Started task" : "Task prepared by Hebun"}</p>
      {message ? (
        <p role="status" className="break-words rounded border border-border bg-bg p-2 text-fg">
          {message}
        </p>
      ) : null}
      {read && asked.agentId && shownAgent(read) !== null && shownAgent(read) !== asked.agentId ? (
        <p role="note" className="text-warning">The agent you chose cannot take this work now, so Hebun shows {read.status === "proposed" ? "another agent’s package" : "what is open on it"} instead.</p>
      ) : null}
      {body}
      {asked.workItemId !== first ? (
        <p>
          <Link href={`/heby?workItem=${asked.workItemId}`} className="underline underline-offset-2">
            Open this work item
          </Link>
        </p>
      ) : null}
    </section>
  );
}
