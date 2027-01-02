/*
 * agent-work-package/work-package.server.ts — AGENT-WORK-PACKAGE-1. Prepares one work package from what is already on
 * record, starts it on a person's approval, and finds where an interrupted one stands.
 *
 * THIS MODULE OWNS NOTHING. No table, no state, no authority, no model call of its own. A package is put together from
 * the Work, Agent, Mandate, Knowledge, Governance and task-grant reads; approving one calls the released grant writer
 * and then the released assignment, each of which checks the person and everything else again. Where a package stands is
 * read back from the records those two leave.
 *
 * ONE CLICK, AT MOST ONE CALL. The grant writer compares the revision the person saw, so the same start recorded twice is
 * refused the second time. The run then names the permission and how many calls it had let out; the assignment checks both
 * under its own lock before the model. A click repeated after a lost answer therefore finds the first one's work.
 *
 * Linking, accepting and withdrawing are not here: each is the person's own act through its own door.
 *
 * HEBY-COORDINATOR-1. When a plan opened the work, the plan decides what comes next, which earlier drafts go in and what the
 * agent is told. All three are read from the plan here; the client can add words, never replace the approved ones.
 *
 * Server-only.
 */
import { randomUUID } from "node:crypto";
import { getControlPlaneDb, type ControlPlaneDatabase } from "@/db/client.server";
import {
  authorityOf,
  grantTaskData,
  mayTravelOnceAccepted,
  readGrantedDrafts,
  readTaskGrantPanel,
  type GrantTaskDataInput,
  type TaskGrantDeps,
} from "@/features/agent-task-grant/agent-task-grant.server";
import { paidDraftWaits } from "@/features/agent-draft-check/held-draft.server";
import { MAX_TASK_GRANT_INPUTS, taskGrantStanding, type TaskGrantRecord } from "@/features/agent-task-grant/contracts";
import { readLatestTaskGrantsOfWork } from "@/features/agent-task-grant/read-task-grant.server";
import {
  assignWorkDraft,
  eligibleAgents,
  openDraftBy,
  readTarget,
  readWorkDrafts,
  type AssignWorkDraftDeps,
  type AssignWorkDraftInput,
  type AssignWorkDraftResult,
  type EligibleAgent,
  type TargetRead,
  type WorkDraftView,
} from "@/features/agent-work/assign-work-draft.server";
import { readDraftDelivery } from "@/features/governance-audit/draft-check-audit.server";
import { isInsufficient } from "@/features/agent-draft-check/contracts";
import type { TenantContext } from "@/features/auth/tenant/tenant-context";
import type { GovernanceAuthorityResolution } from "@/features/governance-decision/authority-read.server";
import { readPlannedWorkIds, readPlanOfWork, type RecordedPlanStep } from "@/features/heby-coordination/read-plan.server";
import { isOpenFollowUp, readWorkFollowUpLinks, type WorkFollowUpLink } from "@/features/organizational-work/follow-up-source-work.server";
import { readWorkEvidenceReferences } from "@/features/organizational-work/read-work-evidence.server";
import { readWorkRegister } from "@/features/organizational-work/read-work.server";
import { formatWorkArtifactRef } from "@/features/work-artifacts/artifact-ref";
import { readWorkArtifactHistory } from "@/features/work-artifacts/read-work-artifacts.server";
import { validateWorkArtifactInput } from "@/features/work-artifacts/validation";
import { utcInstant } from "@/lib/format";
import {
  MAX_PACKAGE_WORDS,
  choosePackageInputs,
  packageInstruction,
  plannedTaskText,
  type PackageTask,
  type StartWorkPackageRefusal,
  type StartWorkPackageResult,
  type WorkPackage,
  type WorkPackageNext,
  type WorkPackageRead,
  type WorkStanding,
} from "./contracts";

export interface WorkPackageDeps extends Omit<AssignWorkDraftDeps, "resolveTenant" | "resolveAuthority"> {
  readonly now?: () => Date;
  readonly resolveAuthority?: (tenant: TenantContext) => Promise<GovernanceAuthorityResolution>;
}

type Target = Extract<TargetRead, { status: "resolved" }>["target"];

/** How many other work items are looked at for a next step before the person is asked to choose one. */
const NEXT_WORK_LOOKUPS = 8;

function assertServerOnly(): void {
  if (typeof window !== "undefined") throw new Error("Work packages are server-only.");
}

const grantDeps = (deps: WorkPackageDeps): TaskGrantDeps => ({ getDb: deps.getDb, now: deps.now, resolveAuthority: deps.resolveAuthority, knowledge: deps.grantKnowledge });

function dbOf(deps: WorkPackageDeps): ControlPlaneDatabase {
  const db = (deps.getDb ?? getControlPlaneDb)();
  if (!db) throw new Error("The control plane could not be read.");
  return db;
}

/** Throws when it is not known: a failed read is never "you may not". */
const mayDecide = async (tenant: TenantContext, deps: WorkPackageDeps): Promise<boolean> => (await authorityOf(tenant, grantDeps(deps))).authorized;

const now = (deps: WorkPackageDeps): Date => (deps.now ?? (() => new Date()))();

/** Says what kind of draft and when. The work's own title stays out: a draft's title travels with it to the next agent. */
const draftTitleAt = (at: Date): string => `Draft of ${utcInstant(at.toISOString())}`;

/* ═══ WHERE ONE WORK ITEM STANDS ═════════════════════════════════════════════════════════════════ */

interface Standing {
  /** Not retired, written by an agent; linked to the work or written under one of its permissions. */
  readonly drafts: readonly WorkDraftView[];
  readonly inForce: readonly TaskGrantRecord[];
  /** In force, with no draft of the agent left to decide on: none came, or it was retired or rewritten by a person. */
  readonly running: readonly TaskGrantRecord[];
  /** Not retired, and last written by a person: usually an agent's draft that a person corrected in Operations. */
  readonly byPeople: readonly WorkDraftView[];
  /** Permissions in force whose draft a person has since rewritten. */
  readonly rewritten: readonly TaskGrantRecord[];
}

/** Throws on a failed read: an unknown standing is never "nothing is open". */
async function standingOf(tenant: TenantContext, workItemId: string, deps: WorkPackageDeps): Promise<Standing> {
  const granted = await readGrantedDrafts(tenant, workItemId, grantDeps(deps));
  const [read, grants] = await Promise.all([
    readWorkDrafts(tenant, workItemId, { getDb: deps.getDb }, granted.map((draft) => draft.artifactId)),
    readLatestTaskGrantsOfWork(dbOf(deps), tenant.tenantId, workItemId),
  ]);
  if (read.status !== "read") throw new Error("The drafts of this work could not be read.");
  const at = now(deps);
  const drafts = read.drafts.filter((draft) => !draft.retired && draft.author.kind === "agent");
  const byPeople = read.drafts.filter((draft) => !draft.retired && draft.author.kind === "human");
  const inForce = grants.filter((grant) => taskGrantStanding(grant, at) === "in-force");
  const wroteOne = (grant: TaskGrantRecord, among: readonly WorkDraftView[]) => granted.some((made) => made.grantId === grant.grantId && among.some((draft) => draft.artifactId === made.artifactId));
  return {
    drafts,
    inForce,
    running: inForce.filter((grant) => !wroteOne(grant, drafts)),
    byPeople,
    rewritten: inForce.filter((grant) => wroteOne(grant, byPeople)),
  };
}

/** Where one work item of a plan stands. Throws on a failed read. */
export async function workStandingOf(tenant: TenantContext, workItemId: string, deps: WorkPackageDeps): Promise<WorkStanding> {
  assertServerOnly();
  const read = await readTarget(tenant, workItemId, { getDb: deps.getDb });
  if (read.status === "refused") {
    if (read.reason === "persistence-unavailable") throw new Error("The work item could not be read.");
    return "closed";
  }
  if (read.target.declaredState === "complete") return "closed";
  const { drafts, running, byPeople, rewritten } = await standingOf(tenant, workItemId, deps);
  /* A draft a person corrected and accepted finishes a task as well as one accepted as the agent wrote it. */
  const all = [...drafts, ...byPeople];
  if (all.some((draft) => draft.review !== "accepted")) return "draft";
  if (running.some((grant) => !rewritten.includes(grant))) return "started";
  return all.length > 0 ? "done" : "not-started";
}

const authorOf = (draft: WorkDraftView): string | null => (draft.author.kind === "agent" ? draft.author.agentId : null);

async function agentsFor(tenant: TenantContext, target: Target, deps: WorkPackageDeps): Promise<readonly EligibleAgent[]> {
  const eligible = await eligibleAgents(tenant, target.workScope, { getDb: deps.getDb });
  if (eligible.status !== "read") throw new Error("The responsible agents could not be read.");
  return eligible.agents;
}

/* ═══ PREPARING ONE PACKAGE ══════════════════════════════════════════════════════════════════════ */

function chooseAgent(agents: readonly EligibleAgent[], wanted: string | null): { readonly agent: EligibleAgent; readonly reason: string } | null {
  const asked = agents.find((agent) => agent.agentId === wanted);
  if (asked) return { agent: asked, reason: "You chose this agent." };
  if (wanted !== null || agents.length === 0) return null;
  if (agents.length === 1) return { agent: agents[0]!, reason: "The only agent responsible for this work with nothing open on it." };
  const specialists = agents.filter((agent) => agent.role === "specialist");
  return specialists.length === 1
    ? { agent: specialists[0]!, reason: "The only specialist for this kind of work with nothing open on it." }
    : { agent: (specialists[0] ?? agents[0])!, reason: `One of ${(specialists.length || agents.length)} equally responsible agents. Change it if another fits better.` };
}

/** What an approved plan, or one about to be approved, says about the work being prepared. */
interface Planned {
  readonly steps: readonly RecordedPlanStep[];
  readonly step: RecordedPlanStep;
}

const plannedOf = (steps: readonly RecordedPlanStep[], workItemId: string): Planned | null => {
  const step = steps.find((candidate) => candidate.workItemId === workItemId);
  return step ? { steps, step } : null;
};

const taskOf = ({ steps, step }: Planned, missing: readonly string[]): PackageTask => ({
  planId: step.planId,
  stepNo: step.stepNo,
  steps: steps.length,
  text: plannedTaskText(step),
  artifactType: step.artifactType,
  intendedDestination: step.intendedDestination,
  missing,
});

/** Null when nobody can take it now. `handoffs` go in first; `pending` names one that is not accepted yet. */
async function prepare(
  tenant: TenantContext,
  target: Target,
  wanted: string | null,
  handoffs: readonly string[],
  pending: { readonly ref: string; readonly title: string } | null,
  excluded: string | null,
  links: readonly WorkFollowUpLink[],
  deps: WorkPackageDeps,
  planned: Planned | null,
  /** Only work with nothing open on it: Hebun never proposes work over a draft or a run that waits for the person. */
  untouchedOnly = false,
): Promise<WorkPackage | null> {
  const [standing, responsible] = await Promise.all([standingOf(tenant, target.workItemId, deps), agentsFor(tenant, target, deps)]);
  if (untouchedOnly && (standing.running.length > 0 || standing.drafts.some((draft) => draft.review !== "accepted"))) return null;
  const agents = responsible.filter(
    (agent) => agent.agentId !== excluded && !openDraftBy(standing.drafts, agent.agentId) && !standing.inForce.some((grant) => grant.agentId === agent.agentId),
  );
  const named = wanted === null && planned ? agents.find((agent) => agent.agentId === planned.step.agentId) : undefined;
  const chosen = named ? { agent: named, reason: "The agent named in the plan." } : chooseAgent(agents, wanted);
  if (!chosen) return null;
  const panel = await readTaskGrantPanel(tenant, { workItemId: target.workItemId, agentId: chosen.agent.agentId }, grantDeps(deps));
  if (panel.status !== "read") throw new Error("The records that may be sent could not be read.");

  /* Accepted drafts of this work, of the tasks its plan says it reads, and of the work it is recorded as following up. */
  const own: string[] = [];
  const reads = planned ? planned.steps.filter((step) => planned.step.uses.includes(step.stepNo)) : [];
  const readFrom = new Map<string, readonly string[]>();
  const followed = links.filter((link) => link.workItemId === target.workItemId).map((link) => link.sourceWorkItemId);
  for (const source of new Set([target.workItemId, ...reads.map((step) => step.workItemId), ...followed])) {
    const from = source === target.workItemId ? standing : await standingOf(tenant, source, deps);
    const drafts = reads.some((step) => step.workItemId === source) ? [...from.drafts, ...from.byPeople] : from.drafts;
    const all = drafts.map((draft) => ({ ref: formatWorkArtifactRef(draft.artifactId, draft.revisionNo), accepted: draft.review === "accepted" }));
    readFrom.set(source, all.map((draft) => draft.ref));
    own.push(...all.filter((draft) => draft.accepted).map((draft) => draft.ref));
  }
  const candidates = pending && !panel.candidates.some((c) => c.ref === pending.ref) ? [{ ref: pending.ref, kind: "work-artifact" as const, title: pending.title }, ...panel.candidates] : panel.candidates;
  const first = [...new Set([...handoffs, ...own])].filter((ref) => candidates.some((candidate) => candidate.ref === ref));
  const inputs = choosePackageInputs(target.title, first, candidates, MAX_TASK_GRANT_INPUTS);
  const missing = reads.filter((step) => !readFrom.get(step.workItemId)!.some((ref) => inputs.inputRefs.includes(ref))).map((step) => step.title);
  return {
    workItemId: target.workItemId,
    workTitle: target.title,
    agents,
    agentId: chosen.agent.agentId,
    agentName: chosen.agent.name,
    agentReason: chosen.reason,
    role: panel.role,
    candidates,
    ...inputs,
    knowledgeRead: panel.knowledgeRead,
    withheldDrafts: panel.withheldDrafts,
    /* A plan's own title for the task may travel: it is among the words approved for the agents. */
    draftTitle: planned?.step.title ?? draftTitleAt(now(deps)),
    observedGrantRevision: panel.grant?.grantRevision ?? null,
    task: planned ? taskOf(planned, missing) : null,
  };
}

/**
 * HEBY-COORDINATOR-1. The package of a plan's first task before the plan is on record, so a person sees what the agent
 * would be permitted before approving. It is prepared for a work item id nothing carries yet: nothing is open on it.
 */
export async function previewPlannedPackage(
  tenant: TenantContext,
  step: Omit<RecordedPlanStep, "planId" | "stepNo" | "workItemId" | "uses">,
  workDomainId: string,
  stepCount: number,
  deps: WorkPackageDeps,
): Promise<WorkPackage | null> {
  assertServerOnly();
  const workItemId = randomUUID();
  const first: RecordedPlanStep = { ...step, planId: "", stepNo: 1, workItemId, uses: [] };
  const target: Target = { workItemId, title: step.title, workScope: { kind: "domain", workDomainId }, declaredState: "planned" };
  const prepared = await prepare(tenant, target, null, [], null, null, [], deps, { steps: [first], step: first });
  return prepared && { ...prepared, task: { ...prepared.task!, steps: stepCount } };
}

/** The recorded follow-ups of this work, or an empty list when none is recorded. Throws when that is not known. */
async function followUps(tenant: TenantContext, deps: WorkPackageDeps): Promise<readonly WorkFollowUpLink[]> {
  const read = await readWorkFollowUpLinks(tenant, { getDb: deps.getDb });
  if (read.status !== "read") throw new Error("The recorded follow-ups could not be read.");
  return read.links;
}

/**
 * What comes after this draft: work recorded as following this one up, then other open work nobody drafted for, oldest
 * after this one first, then this work with another responsible agent. A proposal; the person may choose otherwise.
 */
async function prepareNext(
  tenant: TenantContext,
  target: Target,
  draft: WorkDraftView,
  wanted: { readonly workItemId: string | null; readonly agentId: string | null },
  links: readonly WorkFollowUpLink[],
  deps: WorkPackageDeps,
): Promise<WorkPackageNext> {
  try {
    const ref = formatWorkArtifactRef(draft.artifactId, draft.revisionNo);
    const plan = await readPlanOfWork(dbOf(deps), tenant.tenantId, target.workItemId);
    if (plan.length > 0) return await preparePlanned(tenant, target, draft, wanted, links, plan, deps);
    const planned = await readPlannedWorkIds(dbOf(deps), tenant.tenantId);
    /* A plan's task is prepared from its plan, where its words are shown. */
    if (wanted.workItemId !== null && planned.has(wanted.workItemId)) return { status: "none" };
    const [register, evidence, mayTravel] = await Promise.all([
      readWorkRegister(tenant, { getDb: deps.getDb }),
      readWorkEvidenceReferences(tenant, { getDb: deps.getDb }),
      mayTravelOnceAccepted(tenant, ref, grantDeps(deps)),
    ]);
    if (register.status !== "available" || evidence.status !== "available") return { status: "unavailable" };
    const drafted = new Set(evidence.references.filter((r) => r.kind === "work-artifact").map((r) => r.workItemId));
    const current = register.items.find((item) => item.workItemId === target.workItemId);
    const follows = (id: string) => links.some((link) => link.workItemId === id && link.sourceWorkItemId === target.workItemId);
    const before = (recordedAt: string) => current !== undefined && recordedAt < current.recordedAt;
    const open = register.items
      .filter((item) => item.workItemId !== target.workItemId && isOpenFollowUp(item) && !drafted.has(item.workItemId) && !planned.has(item.workItemId))
      .sort((a, b) => Number(follows(b.workItemId)) - Number(follows(a.workItemId)) || Number(before(a.recordedAt)) - Number(before(b.recordedAt)) || a.recordedAt.localeCompare(b.recordedAt));
    const works = [...open.map(({ workItemId, title }) => ({ workItemId, title })), { workItemId: target.workItemId, title: target.title }];

    const handoff = { ref, mayTravel, meant: true };
    const pending = mayTravel ? { ref, title: `${draft.title} (revision ${draft.revisionNo})` } : null;
    const order = wanted.workItemId === null ? [...open.slice(0, NEXT_WORK_LOOKUPS).map((item) => item.workItemId), target.workItemId] : [wanted.workItemId];
    for (const workItemId of order) {
      const read = workItemId === target.workItemId ? ({ status: "resolved", target } as const) : await readTarget(tenant, workItemId, { getDb: deps.getDb });
      if (read.status === "refused") {
        if (read.reason === "persistence-unavailable") return { status: "unavailable" };
        continue;
      }
      const excluded = workItemId === target.workItemId ? authorOf(draft) : null;
      const prepared = await prepare(tenant, read.target, wanted.agentId, mayTravel ? [ref] : [], pending, excluded, links, deps, null, wanted.workItemId === null && workItemId !== target.workItemId);
      if (prepared) return { status: "ready", package: prepared, handoff, works };
    }
    return { status: "none" };
  } catch {
    return { status: "unavailable" };
  }
}

/** The plan's first task that is not finished, whatever else is open in the organization. Throws on a failed read. */
async function preparePlanned(
  tenant: TenantContext,
  target: Target,
  draft: WorkDraftView,
  wanted: { readonly workItemId: string | null; readonly agentId: string | null },
  links: readonly WorkFollowUpLink[],
  plan: readonly RecordedPlanStep[],
  deps: WorkPackageDeps,
): Promise<WorkPackageNext> {
  const left: { readonly step: RecordedPlanStep; readonly standing: WorkStanding }[] = [];
  for (const step of plan) {
    if (step.workItemId === target.workItemId) continue;
    const standing = await workStandingOf(tenant, step.workItemId, deps);
    if (standing !== "done" && standing !== "closed") left.push({ step, standing });
  }
  if (left.length === 0) return { status: "plan-finished" };
  const next = wanted.workItemId === null ? left[0] : left.find(({ step }) => step.workItemId === wanted.workItemId);
  if (!next) return { status: "none" };
  const { step } = next;
  if (next.standing !== "not-started") return { status: "plan-open", workItemId: step.workItemId, title: step.title };
  const read = await readTarget(tenant, step.workItemId, { getDb: deps.getDb });
  if (read.status === "refused") return read.reason === "persistence-unavailable" ? { status: "unavailable" } : { status: "none" };

  const ref = formatWorkArtifactRef(draft.artifactId, draft.revisionNo);
  const from = plan.find((candidate) => candidate.workItemId === target.workItemId)!;
  const meant = step.uses.includes(from.stepNo);
  const mayTravel = await mayTravelOnceAccepted(tenant, ref, grantDeps(deps));
  const handsOver = meant && mayTravel;
  const pending = handsOver ? { ref, title: `${draft.title} (revision ${draft.revisionNo})` } : null;
  const prepared = await prepare(tenant, read.target, wanted.agentId, handsOver ? [ref] : [], pending, null, links, deps, { steps: plan, step });
  return prepared
    ? { status: "ready", package: prepared, handoff: { ref, mayTravel, meant }, works: left.map(({ step: open }) => ({ workItemId: open.workItemId, title: open.title })) }
    : { status: "none" };
}

/* ═══ THE PERSON'S VIEW ══════════════════════════════════════════════════════════════════════════ */

export interface ReadWorkPackageInput {
  readonly workItemId: unknown;
  /** The agent the person chose; then only that agent's own drafts and permission are looked at. */
  readonly agentId?: unknown;
  readonly nextWorkItemId?: unknown;
  readonly nextAgentId?: unknown;
}

const idOrNull = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);

export async function readWorkPackage(tenant: TenantContext | null, input: ReadWorkPackageInput, deps: WorkPackageDeps = {}): Promise<WorkPackageRead> {
  assertServerOnly();
  if (!tenant?.tenantId || !tenant.userId) return { status: "refused", reason: "unauthenticated" };
  try {
    const read = await readTarget(tenant, input?.workItemId, { getDb: deps.getDb });
    if (read.status === "refused") return read.reason === "persistence-unavailable" ? { status: "unavailable" } : read;
    if (!(await mayDecide(tenant, deps))) return { status: "refused", reason: "not-authorized" };
    const { target } = read;
    const wanted = idOrNull(input?.agentId);
    const [standing, agents, links, plan] = await Promise.all([
      standingOf(tenant, target.workItemId, deps),
      agentsFor(tenant, target, deps),
      followUps(tenant, deps),
      readPlanOfWork(dbOf(deps), tenant.tenantId, target.workItemId),
    ]);
    const planned = plannedOf(plan, target.workItemId);
    const nameOf = (agentId: string) => agents.find((agent) => agent.agentId === agentId)?.name ?? "An agent that cannot take this work now";
    const mine = (agentId: string | null) => wanted === null || agentId === wanted;

    const drafts = standing.drafts.filter((draft) => mine(authorOf(draft)));
    const waiting = drafts.find((draft) => draft.review !== "accepted");
    const running = standing.running.find((grant) => mine(grant.agentId));
    if (!waiting && running) {
      const panel = await readTaskGrantPanel(tenant, { workItemId: target.workItemId, agentId: running.agentId }, grantDeps(deps));
      if (panel.status !== "read" || panel.grant?.grantId !== running.grantId || !panel.usage) return { status: "unavailable" };
      return {
        status: "started",
        run: {
          workItemId: target.workItemId,
          workTitle: target.title,
          agentId: running.agentId,
          agentName: nameOf(running.agentId),
          mayAsk: agents.some((agent) => agent.agentId === running.agentId),
          grantId: running.grantId,
          includeRole: running.includeRole,
          inputTitles: running.inputRefs.map((ref) => panel.candidates.find((candidate) => candidate.ref === ref)?.title ?? `${ref} (may no longer be sent)`),
          calls: panel.usage.calls,
          maxCalls: running.maxCalls,
          reservedMicroUsd: panel.usage.reservedMicroUsd,
          maxCostMicroUsd: running.maxCostMicroUsd,
          notAfter: running.notAfter,
          paidDraftWaits: await paidDraftWaits(dbOf(deps), tenant.tenantId, target.workItemId, running.agentId, null),
          draftTitle: planned?.step.title ?? draftTitleAt(now(deps)),
          task: planned ? taskOf(planned, []) : null,
        },
      };
    }

    /* The person chose an agent: a draft of theirs that is already accepted does not stand in the way of a new one. */
    const draft = waiting ?? (wanted === null ? [...drafts].sort((a, b) => (b.declaredAt ?? "").localeCompare(a.declaredAt ?? ""))[0] : undefined);
    if (draft) {
      const revision = (await readWorkArtifactHistory(tenant, draft.artifactId, { getDb: deps.getDb })).find((r) => r.current);
      if (!revision || revision.revisionNo !== draft.revisionNo) return { status: "unavailable" };
      const decidable = draft.review === "awaiting-review" || draft.review === "accepted";
      const delivery = await readDraftDelivery(dbOf(deps), tenant.tenantId, draft.artifactId, revision.revisionNo);
      const held = isInsufficient(delivery) && planned ? standing.inForce.find((grant) => grant.agentId === authorOf(draft)) : undefined;
      const panel = held ? await readTaskGrantPanel(tenant, { workItemId: target.workItemId, agentId: held.agentId }, grantDeps(deps)) : null;
      const callsLeft = held && panel?.status === "read" && panel.grant?.grantId === held.grantId && panel.usage ? held.maxCalls - panel.usage.calls : 0;
      /* A new revision needs a draft and its check. One that is already paid for needs at most its check. */
      const mayAskAgain = callsLeft >= 2 || (held !== undefined && (await paidDraftWaits(dbOf(deps), tenant.tenantId, target.workItemId, held.agentId, draft.artifactId)));
      return {
        status: "draft",
        workItemId: target.workItemId,
        workTitle: target.title,
        draft: { ...draft, revisionId: revision.id, content: revision.content, delivery, mayAskAgain },
        agents,
        openPermissions: standing.inForce.map((grant) => ({ agentId: grant.agentId, name: nameOf(grant.agentId) })),
        next: decidable ? await prepareNext(tenant, target, draft, { workItemId: idOrNull(input?.nextWorkItemId), agentId: idOrNull(input?.nextAgentId) }, links, deps) : null,
      };
    }

    const prepared = await prepare(tenant, target, wanted, [], null, null, links, deps, planned);
    /* The chosen agent cannot take it now. What else is open on this work is shown, never "nobody". */
    if (!prepared && wanted !== null) return readWorkPackage(tenant, { ...input, agentId: undefined }, deps);
    return prepared ? { status: "proposed", package: prepared } : { status: "none", reason: "no-responsible-agent" };
  } catch {
    return { status: "unavailable" };
  }
}

/* ═══ STARTING, AND CONTINUING AFTER AN INTERRUPTION ═════════════════════════════════════════════ */

/** What the one run writes. `words` are the person's own; Hebun's fixed instruction and the plan's are added here, never read from the client. */
interface RunInput {
  readonly draftTitle: unknown;
  readonly artifactType: unknown;
  readonly intendedDestination?: unknown;
  readonly words: unknown;
}
export type StartWorkPackageInput = GrantTaskDataInput & RunInput;
export interface ContinueWorkPackageInput extends RunInput {
  readonly workItemId: unknown;
  readonly agentId: unknown;
  /** The permission and the calls the person saw. A run is made only while both still hold. */
  readonly grantId: unknown;
  readonly observedCalls: unknown;
}

function runFields(input: RunInput, task: string | null): Pick<AssignWorkDraftInput, "prompt" | "title" | "artifactType" | "intendedDestination"> | null {
  const { draftTitle: title, artifactType, intendedDestination, words } = input;
  if (typeof words !== "string" || [...words].length > MAX_PACKAGE_WORDS) return null;
  const run = { title, artifactType, ...(intendedDestination === undefined ? {} : { intendedDestination }) };
  /* The same rules the draft is filed under, asked before anything is permitted. The content is the agent's to write. */
  return validateWorkArtifactInput({ ...run, content: "-" }).length === 0 ? { ...run, prompt: packageInstruction(words, task) } : null;
}

/** The approved words for this task; null when no plan opened the work. Throws on a failed read, before anything is permitted. */
async function plannedTask(tenant: TenantContext, workItemId: unknown, deps: WorkPackageDeps): Promise<string | null> {
  if (typeof workItemId !== "string") return null;
  const planned = plannedOf(await readPlanOfWork(dbOf(deps), tenant.tenantId, workItemId), workItemId);
  return planned && plannedTaskText(planned.step);
}

export async function startWorkPackage(tenant: TenantContext | null, input: StartWorkPackageInput, deps: WorkPackageDeps = {}): Promise<StartWorkPackageResult> {
  assertServerOnly();
  const refuse = (reason: StartWorkPackageRefusal): StartWorkPackageResult => ({ status: "refused", reason });
  if (!tenant?.tenantId || !tenant.userId) return refuse("unauthenticated");
  if (!runFields(input, null)) return refuse("invalid-package");
  let run: ReturnType<typeof runFields>;
  /* Everything that would stop the run is asked before the permission is recorded, so a refusal leaves nothing behind. */
  try {
    const read = await readTarget(tenant, input.workItemId, { getDb: deps.getDb });
    if (read.status === "refused") return refuse(read.reason);
    if (!(await mayDecide(tenant, deps))) return refuse("not-the-governance-authority");
    const [agents, standing] = await Promise.all([agentsFor(tenant, read.target, deps), standingOf(tenant, read.target.workItemId, deps)]);
    const agent = agents.find((candidate) => candidate.agentId === input.agentId);
    if (!agent) return refuse("agent-not-eligible");
    if (openDraftBy(standing.drafts, agent.agentId)) return refuse("draft-open");
    if (standing.inForce.some((grant) => grant.agentId === agent.agentId)) return refuse("already-started");
    run = runFields(input, await plannedTask(tenant, read.target.workItemId, deps));
  } catch {
    return refuse("persistence-unavailable");
  }
  if (!run) return refuse("invalid-package");
  const given = await grantTaskData(tenant, input, grantDeps(deps));
  if (given.status === "refused") return refuse(given.reason);
  return { status: "ran", run: await assign(tenant, { ...run, workItemId: input.workItemId, agentId: input.agentId, runKey: { grantId: given.grant.grantId, calls: 0 } }, deps) };
}

export async function continueWorkPackage(tenant: TenantContext | null, input: ContinueWorkPackageInput, deps: WorkPackageDeps = {}): Promise<StartWorkPackageResult> {
  assertServerOnly();
  if (!tenant?.tenantId || !tenant.userId) return { status: "refused", reason: "unauthenticated" };
  if (!runFields(input, null)) return { status: "refused", reason: "invalid-package" };
  let run: ReturnType<typeof runFields>;
  try {
    run = runFields(input, await plannedTask(tenant, input.workItemId, deps));
  } catch {
    return { status: "refused", reason: "persistence-unavailable" };
  }
  if (!run || typeof input.grantId !== "string" || !Number.isSafeInteger(input.observedCalls)) return { status: "refused", reason: "invalid-package" };
  return {
    status: "ran",
    run: await assign(tenant, { ...run, workItemId: input.workItemId, agentId: input.agentId, runKey: { grantId: input.grantId, calls: input.observedCalls as number } }, deps),
  };
}

async function assign(tenant: TenantContext, input: AssignWorkDraftInput, deps: WorkPackageDeps): Promise<AssignWorkDraftResult> {
  let authorized: boolean;
  try {
    authorized = await mayDecide(tenant, deps);
  } catch {
    return { status: "refused", reason: "persistence-unavailable" };
  }
  return assignWorkDraft(input, { ...deps, resolveTenant: async () => tenant, resolveAuthority: async () => ({ authorized }) });
}
