"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  grantAgentTaskDataAction,
  readAgentTaskGrantPanelAction,
} from "@/app/(dashboard)/heby/work-state-origination-actions";
import {
  MAX_TASK_GRANT_CALLS,
  MAX_TASK_GRANT_INPUTS,
  TASK_GRANT_HOURS,
  type TaskGrantPanel,
  type TaskGrantRunRefusal,
  type TaskGrantStanding,
  type TaskGrantWithdrawResult,
  type TaskGrantWriteRefusal,
  type TaskGrantWriteResult,
} from "@/features/agent-task-grant/contracts";
import { utcInstant } from "@/lib/format";
import { formatEstimatedUsd } from "@/features/heby-provider-ops/usage-cost";

/*
 * AGENT-TASK-GRANT-1 — a person lets ONE agent have NAMED records sent to the model for ONE work item, and
 * sees what that permission allows, what it has used, and how to end it. Nothing is selected for the person,
 * and nothing here decides: the server resolves the person's authority and checks every record again.
 */

export const TASK_GRANT_RUN_WORDING: Readonly<Record<TaskGrantRunRefusal, string>> = {
  "task-grant-unavailable": "This task's data permission could not be read, so the agent was not asked. Try again.",
  "task-grant-not-started": "This task's data permission has not started yet, so the agent was not asked.",
  "task-grant-expired": "This task's data permission expired, so the agent was not asked. Give it again to continue.",
  "task-grant-withdrawn": "This task's data permission was withdrawn, so the agent was not asked. Give it again to continue.",
  "task-grant-limit-reached": "This task's data permission has no call or cost left, so the agent was not asked.",
  "task-grant-role-changed": "The agent's role text changed after the permission was given, so the agent was not asked. Give the permission again to send the new text.",
  "task-grant-draft-not-own": "This draft was written by someone else, and this task's data permission only lets the agent revise its own, so the agent was not asked.",
  "task-grant-draft-origin":
    "This draft was not written under a data permission for this work that covers the same records, so what it was written from is not verified. The agent was not asked and the draft was not changed. Retire it first, then ask for a new draft.",
  "task-grant-input-not-sendable":
    "A record named in this task's data permission may no longer be sent: it was revised, retired, no longer accepted or cleared, holds contact details or a credential, or is a draft whose origin is not verified. The agent was not asked.",
};

export const TASK_GRANT_WRITE_WORDING: Readonly<Record<TaskGrantWriteRefusal, string>> = {
  unauthenticated: "You are not signed in to an organization. Nothing was changed.",
  "not-the-governance-authority": "Only your organization's Governance authority can give or withdraw this permission.",
  "justification-required": "Give a reason of at least 24 characters. It is recorded with the Governance decision.",
  "invalid-grant": "The permission is incomplete or outside the allowed limits. Nothing was changed.",
  "input-not-sendable": "One of the chosen records may not be sent now. Reload the list and choose again. Nothing was changed.",
  "role-changed": "The agent's role changed since you opened this, or may not be sent. Read it again first. Nothing was changed.",
  "stale-grant-revision": "The permission changed since you opened this. Read it again first. Nothing was changed.",
  "concurrent-grant-change": "Someone else changed the permission at the same moment. Read it again first.",
  "no-active-grant": "There is no active permission to withdraw.",
  "persistence-unavailable": "Hebun could not record this right now. Nothing was changed.",
};

const STANDING_WORDING: Readonly<Record<TaskGrantStanding, string>> = {
  "in-force": "in force",
  "not-started": "not started yet",
  expired: "expired",
  withdrawn: "withdrawn",
};

const usd = (microUsd: number): string => `$${(microUsd / 1_000_000).toFixed(2)}`;
const field = "rounded-md border border-border bg-surface p-1.5 text-xs text-fg-primary";
const COSTS_MICRO_USD = [50_000, 100_000, 250_000, 500_000, 1_000_000] as const;

/** Between the click and the answer nothing else is waited for; after this long the person is told it is unknown. */
const WITHDRAW_TIMEOUT_MS = 15_000;

/** A plain request, never a server action: those wait in line behind a running model call or a slow list. */
export async function requestTaskGrantWithdrawal(
  input: { readonly workItemId: string; readonly agentId: string | null; readonly justification: string },
  send: typeof fetch = fetch,
): Promise<string> {
  try {
    const response = await send("/api/agent-task-grant/withdraw", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(WITHDRAW_TIMEOUT_MS),
    });
    const result = (await response.json()) as TaskGrantWithdrawResult;
    if (result.status === "withdrawn") {
      const { length } = result.grants;
      return `You withdrew ${length === 1 ? "the permission" : `${length} permissions`}. No new model call starts under ${
        length === 1 ? "it" : "them"
      }. A call that had already started cannot be called back; its draft, if one comes, waits for review.`;
    }
    const sentence = TASK_GRANT_WRITE_WORDING[result.reason];
    if (!sentence) throw new Error("Not an answer from Hebun.");
    return result.withdrawn > 0 ? `${result.withdrawn} withdrawn, but at least one other could not be. Withdraw again.` : sentence;
  } catch {
    return "The request did not complete, so Hebun cannot say whether the permission ended. Withdraw it again; that is always safe.";
  }
}

/** Shown without reading anything first, so no list, model call or failed read can hide it. */
export function TaskGrantWithdraw({
  workItemId,
  agentId,
  label,
  onSettled,
}: {
  readonly workItemId: string;
  readonly agentId: string | null;
  readonly label: string;
  /** Told what the person was told, for a caller that may remove this control when it reads again. */
  readonly onSettled?: (message: string) => void;
}) {
  const [justification, setJustification] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  return (
    <div data-task-grant-withdraw={agentId ? "agent" : "work"} className="space-y-1.5">
      <textarea
        value={justification}
        onChange={(event) => setJustification(event.target.value)}
        placeholder="Reason (at least 24 characters)"
        aria-label={`Reason: ${label}`}
        rows={2}
        disabled={asking}
        className={`w-full ${field}`}
      />
      <Button
        type="button"
        size="sm"
        disabled={asking || justification.trim().length < 24}
        onClick={async () => {
          setAsking(true);
          setMessage(null);
          const told = await requestTaskGrantWithdrawal({ workItemId, agentId, justification });
          setMessage(told);
          setAsking(false);
          onSettled?.(told);
        }}
      >
        {label}
      </Button>
      {message ? (
        <p role="status" className="text-fg">
          {message}
        </p>
      ) : null}
    </div>
  );
}

/** Mount with a key of the work item and agent, so one agent's choices never carry over to another. */
export function AgentTaskGrantPanel({
  workItemId,
  agentId,
  agentName,
  refresh,
  onWithdrawn,
}: {
  readonly workItemId: string;
  readonly agentId: string;
  readonly agentName: string;
  /** Changes when a permission of this work was withdrawn elsewhere on the page; the panel then reads again. */
  readonly refresh: number;
  /** Raises `refresh`, so every panel of this work reads again. */
  readonly onWithdrawn: () => void;
}) {
  const [panel, setPanel] = useState<TaskGrantPanel | null>(null);
  const [includeRole, setIncludeRole] = useState(false);
  const [refs, setRefs] = useState<readonly string[]>([]);
  const [hours, setHours] = useState<number>(TASK_GRANT_HOURS[0]);
  const [maxCalls, setMaxCalls] = useState(1);
  const [maxCostMicroUsd, setMaxCost] = useState<number>(COSTS_MICRO_USD[0]);
  const [justification, setJustification] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    let live = true;
    readAgentTaskGrantPanelAction({ workItemId, agentId })
      .then((read) => live && setPanel(read))
      .catch(() => live && setPanel({ status: "unavailable" }));
    return () => {
      live = false;
    };
  }, [workItemId, agentId, refresh]);

  if (panel === null) return <p className="text-fg-muted">Reading this task’s data permission…</p>;
  if (panel.status === "refused") return null;
  if (panel.status === "unavailable") {
    return (
      <p className="text-fg-secondary">
        This task’s data permission could not be read right now. This is unknown, not absent. You can still withdraw it above.
      </p>
    );
  }

  const { grant, standing, usage, lastCall, role, candidates, knowledgeRead, withheldDrafts } = panel;
  const titleOf = (ref: string) => candidates.find((candidate) => candidate.ref === ref)?.title ?? `${ref} (may no longer be sent)`;
  const observedGrantRevision = grant?.grantRevision ?? null;
  const reasonOk = justification.trim().length >= 24;

  const write = (run: () => Promise<TaskGrantWriteResult>, done: string) =>
    start(async () => {
      setMessage(null);
      try {
        const result = await run();
        setMessage(result.status === "recorded" ? done : TASK_GRANT_WRITE_WORDING[result.reason]);
        if (result.status === "recorded") setJustification("");
      } catch {
        setMessage("The request did not complete, so Hebun cannot say whether the permission changed. Read it again below.");
      }
      setPanel(await readAgentTaskGrantPanelAction({ workItemId, agentId }).catch(() => ({ status: "unavailable" }) as const));
    });

  const reason = (
    <textarea
      value={justification}
      onChange={(event) => setJustification(event.target.value)}
      placeholder="Reason (at least 24 characters)"
      aria-label="Reason for this data permission decision"
      rows={2}
      disabled={pending}
      className={`w-full ${field}`}
    />
  );

  return (
    <details data-agent-task-grant={standing ?? "none"} className="rounded-md border border-border bg-surface">
      <summary className="cursor-pointer px-2 py-1.5 text-fg-secondary">
        Data permission for this task: {standing ? STANDING_WORDING[standing] : "none"}
      </summary>
      <div className="space-y-2 border-t border-border p-2">
        {grant && standing ? (
          <div className="space-y-1">
            <p className="text-fg">
              {standing === "in-force" ? `Until ${utcInstant(grant.notAfter)}` : `This permission is ${STANDING_WORDING[standing]}`}.{" "}
              {usage?.calls ?? 0} of {grant.maxCalls} calls used; {usd(usage?.reservedMicroUsd ?? 0)} of {usd(grant.maxCostMicroUsd)} set aside.
            </p>
            <p className="text-fg-secondary">
              {grant.includeRole ? `${agentName}'s role` : "No role"}
              {grant.inputRefs.length > 0 ? `; ${grant.inputRefs.map(titleOf).join("; ")}` : "; no records"}.
            </p>
            {lastCall ? (
              <p className="text-fg-muted">
                Last call: {lastCall.inputTokens ?? "unknown"} input and {lastCall.outputTokens ?? "unknown"} output tokens. Estimated
                cost at list prices: {formatEstimatedUsd(lastCall.estimatedCostUsd)}.
              </p>
            ) : null}
            {standing === "in-force" ? null : (
              <p className="text-fg-secondary">{agentName} is not asked to draft or revise this work here until the permission is given again.</p>
            )}
          </div>
        ) : (
          <p className="text-fg-muted">
            No permission was given, so {agentName} works with what your organization already allows. Once one is given, {agentName} drafts
            and revises this work here only under it. Other features, such as Operations, research and scheduled tasks, do not use this permission; they follow your
            organization’s own.
          </p>
        )}

        {grant?.state === "active" ? (
          <TaskGrantWithdraw
            workItemId={workItemId}
            agentId={agentId}
            label={`Withdraw ${agentName}’s permission`}
            onSettled={(told) => {
              setMessage(told);
              onWithdrawn();
            }}
          />
        ) : null}

        {standing === "in-force" ? null : (
          <fieldset className="space-y-2" disabled={pending}>
            <legend className="text-fg">Choose what may be sent to the model</legend>
            {role ? (
              <label className="flex items-start gap-2">
                <input type="checkbox" checked={includeRole} onChange={(event) => setIncludeRole(event.target.checked)} />
                <span>
                  <span className="text-fg">{agentName}’s role</span>
                  <span className="block whitespace-pre-wrap text-fg-muted">{role.text}</span>
                </span>
              </label>
            ) : (
              <p className="text-fg-muted">{agentName} has no role text that may be sent.</p>
            )}
            {knowledgeRead ? null : (
              <p className="text-fg-secondary">Public Knowledge could not be read right now, so none is listed. This is unknown, not absent.</p>
            )}
            {candidates.length === 0 && !knowledgeRead ? null : candidates.length === 0 ? (
              <p className="text-fg-muted">No public Knowledge or accepted draft can be sent.</p>
            ) : (
              <div className="max-h-48 space-y-1 overflow-y-auto">
                {candidates.map(({ ref, kind, title }) => (
                  <label key={ref} className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={refs.includes(ref)}
                      disabled={!refs.includes(ref) && refs.length >= MAX_TASK_GRANT_INPUTS}
                      onChange={(event) => setRefs(event.target.checked ? [...refs, ref] : refs.filter((chosen) => chosen !== ref))}
                    />
                    <span className="text-fg-secondary">
                      {title} · {kind === "knowledge" ? "public Knowledge" : "accepted draft"}
                    </span>
                  </label>
                ))}
              </div>
            )}
            {withheldDrafts > 0 ? (
              <p className="text-fg-muted">
                {withheldDrafts === 1 ? "1 accepted draft is" : `${withheldDrafts} accepted drafts are`} not offered: too long, holding contact
                details or a credential, or not on record as written by a person or under a data permission. A revision of such a draft is not offered either; a person can write a new one.
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <select value={hours} onChange={(event) => setHours(Number(event.target.value))} aria-label="How long" className={field}>
                {TASK_GRANT_HOURS.map((value) => (
                  <option key={value} value={value}>
                    {value === 1 ? "1 hour" : `${value} hours`}
                  </option>
                ))}
              </select>
              <select value={maxCalls} onChange={(event) => setMaxCalls(Number(event.target.value))} aria-label="Most model calls" className={field}>
                {Array.from({ length: MAX_TASK_GRANT_CALLS }, (_, index) => index + 1).map((value) => (
                  <option key={value} value={value}>
                    {value === 1 ? "1 call" : `${value} calls`}
                  </option>
                ))}
              </select>
              <select value={maxCostMicroUsd} onChange={(event) => setMaxCost(Number(event.target.value))} aria-label="Most cost" className={field}>
                {COSTS_MICRO_USD.map((value) => (
                  <option key={value} value={value}>
                    up to {usd(value)}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-fg-muted">
              The model receives: your instruction, {agentName}’s own draft if it is being revised
              {includeRole ? `, ${agentName}'s role` : ""}
              {refs.length > 0 ? `, ${refs.map(titleOf).join(", ")}` : ""}. Nothing else from your workspace. Each call sets aside its
              highest possible cost, estimated from list prices, before it is sent.
            </p>
            {reason}
            <Button
              type="button"
              size="sm"
              disabled={pending || !reasonOk}
              onClick={() =>
                write(
                  () =>
                    grantAgentTaskDataAction({
                      workItemId,
                      agentId,
                      roleMandateId: includeRole && role ? role.mandateId : null,
                      inputRefs: refs,
                      hours,
                      maxCalls,
                      maxCostMicroUsd,
                      justification,
                      observedGrantRevision,
                    }),
                  `You gave ${agentName} this permission for this work only. You can withdraw it at any time.`,
                )
              }
            >
              Give permission
            </Button>
          </fieldset>
        )}
        {message ? (
          <p role="status" className="text-fg">
            {message}
          </p>
        ) : null}
      </div>
    </details>
  );
}
