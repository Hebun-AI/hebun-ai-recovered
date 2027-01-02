/*
 * agent-task-grant/agent-task-grant.server.ts — AGENT-TASK-GRANT-1. The ONE writer of task data grants, and
 * the ONE place a grant is turned into the records a granted task may carry.
 *
 * Granting and withdrawing are each a Governance decision by a person holding Governance authority, written in
 * one transaction with the revision and the decision's audit row, exactly as a standing agent task is. No
 * agent, schedule or model path reaches this writer: its only caller is the person's own server action.
 *
 * A record is sendable only while ALL of its own authorities still say so, asked when the person grants and
 * again on every run:
 *   work artifact   this organization's, current revision, not retired, that exact revision ACCEPTED
 *   Knowledge       this organization's, the exact version ratified AND cleared for public use, in force
 *   either          no contact details or credentials, and short enough to be sent whole
 * One unsendable record refuses the whole run; nothing is dropped quietly and nothing stands in for it.
 *
 * Server-only.
 */
import { randomUUID } from "node:crypto";
import { getControlPlaneDb, type ControlPlaneDatabase } from "@/db/client.server";
import { agentTaskDataGrants } from "@/db/schema/agent-task-data-grant";
import { readEffectiveAgentMandate } from "@/features/agent-mandate/read-agent-mandate.server";
import { readDurableAgentLivenessForShareWithin } from "@/features/agent-identity/read-durable-agent-identity.server";
import type { TenantContext } from "@/features/auth/tenant/tenant-context";
import { recordGovernanceEventWithin } from "@/features/governance-audit/governance-decision-audit.server";
import { readDraftsWrittenUnderGrants, readTaskGrantCharges, readTaskGrantLastUsage, type GrantedDraft } from "@/features/governance-audit/task-grant-charges.server";
import { readGovernanceAuthority, resolveGovernanceAuthority, type GovernanceAuthorityResolution } from "@/features/governance-decision/authority-read.server";
import { writeGovernanceDecisionWithin } from "@/features/governance-decision/decision-authority.server";
import { validateJustification } from "@/features/governance-decision/persistence.server";
import {
  selectedKnowledgeEvidence,
  readPublicKnowledgeUniverse,
  type PublicKnowledgeDeps,
} from "@/features/heby-answer/knowledge-evidence.server";
import { estimateModelCostUsd, type ModelUsageCounts } from "@/features/heby-provider-ops/model-cost";
import type { SourceResolution } from "@/features/heby-runtime";
import type { RetrievalEvidenceSet } from "@/features/knowledge-retrieval";
import { readCurrentRevisionReviewStates } from "@/features/work-artifact-review/review-revision.server";
import { formatWorkArtifactRef, isWorkArtifactRef } from "@/features/work-artifacts/artifact-ref";
import { listWorkArtifacts, resolveWorkArtifactReference } from "@/features/work-artifacts/read-work-artifacts.server";
import { holdsSensitiveText } from "@/features/work-artifacts/sensitive-text";
import { WORK_ARTIFACT_PROVENANCE } from "@/features/work-artifacts/work-artifact-evidence.server";
import {
  AGENT_TASK_GRANT_AUTHORIZE_DECISION_TYPE,
  AGENT_TASK_GRANT_SUBJECT_TYPE,
  AGENT_TASK_GRANT_WITHDRAW_DECISION_TYPE,
  MAX_TASK_GRANT_CALLS,
  MAX_TASK_GRANT_COST_MICRO_USD,
  MAX_TASK_GRANT_INPUTS,
  MAX_TASK_GRANT_INPUT_CHARACTERS,
  TASK_GRANT_HOURS,
  formatKnowledgeVersionRef,
  parseKnowledgeVersionRef,
  taskGrantStanding,
  type TaskGrantCandidate,
  type TaskGrantPanel,
  type TaskGrantRecord,
  type TaskGrantRef,
  type TaskGrantRunKey,
  type TaskGrantRunRefusal,
  type TaskGrantState,
  type TaskGrantWriteRefusal,
  type TaskGrantWithdrawResult,
  type TaskGrantWriteResult,
} from "./contracts";
import { eraseDraftsOfPermissionWithin, paidDraftWaits } from "@/features/agent-draft-check/held-draft.server";
import { readDraftOrigin } from "./draft-origin.server";
import { readLatestTaskGrant, readLatestTaskGrantsOfWork } from "./read-task-grant.server";

export interface TaskGrantDeps {
  readonly getDb?: () => ControlPlaneDatabase | null;
  readonly now?: () => Date;
  /** Injected only so a test can resolve authority and Knowledge against its own database. */
  readonly resolveAuthority?: (tenant: TenantContext) => Promise<GovernanceAuthorityResolution>;
  readonly knowledge?: PublicKnowledgeDeps;
}

class Abort extends Error {
  constructor(readonly refusal: TaskGrantWriteRefusal) {
    super(refusal);
  }
}

function resolveDbOrNull(deps: TaskGrantDeps): ControlPlaneDatabase | null {
  if (deps.getDb) return deps.getDb();
  try {
    return getControlPlaneDb();
  } catch {
    return null;
  }
}

function assertServerOnly(): void {
  if (typeof window !== "undefined") throw new Error("Task data grants are server-only.");
}

const isUniqueViolation = (error: unknown): boolean => {
  const code = (v: unknown) => (typeof v === "object" && v !== null ? (v as { code?: unknown }).code : undefined);
  return code(error) === "23505" || code((error as { cause?: unknown } | null)?.cause) === "23505";
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/**
 * The person's authority. The shared resolution answers a failed read as "no authority"; here the two are told
 * apart, because telling the real authority that they have none would keep them from withdrawing again. An
 * organization with an authority on record that the resolution did not see was not read. Throws then.
 */
export async function authorityOf(tenant: TenantContext, deps: TaskGrantDeps): Promise<GovernanceAuthorityResolution> {
  const resolved = await (deps.resolveAuthority ?? ((t: TenantContext) => resolveGovernanceAuthority(t, { getDb: deps.getDb })))(tenant);
  if (resolved.authorized || resolved.bootstrapDecisionId !== null) return resolved;
  const known = await readGovernanceAuthority(tenant, { getDb: deps.getDb });
  if (known.status !== "read" || known.authority.bootstrap) throw new Error("The Governance authority could not be read.");
  return resolved;
}

/* ═══ THE RECORDS — what the named references resolve to now, or nothing at all ═══════════════════ */

const sendable = (...texts: readonly string[]): boolean =>
  texts.every((text) => !holdsSensitiveText(text)) && texts.reduce((n, text) => n + [...text].length, 0) <= MAX_TASK_GRANT_INPUT_CHARACTERS;

/** Every named record, resolved as evidence; null when ANY of them may not be sent now. */
async function resolveInputs(
  db: ControlPlaneDatabase,
  tenant: TenantContext,
  refs: readonly string[],
  deps: TaskGrantDeps,
): Promise<Pick<GrantedTask, "resolutions" | "knowledgeEvidence"> | null> {
  const artifacts: SourceResolution["items"][number][] = [];
  const artifactRefs = refs.filter(isWorkArtifactRef);
  /* The reference read answers a failure as an unknown draft; a listing that answers tells the two apart. */
  const listing = artifactRefs.length > 0 ? await listWorkArtifacts(tenant, { getDb: deps.getDb }) : null;
  if (listing && listing.status !== "read") throw new Error("The drafts could not be read.");
  for (const ref of artifactRefs) {
    const { standing, artifact, revision, ref: exactRef } = await resolveWorkArtifactReference(tenant, ref, { getDb: deps.getDb });
    if (standing === "unknown-artifact" && listing!.artifacts.some((known) => formatWorkArtifactRef(known.id, known.currentRevision) === ref)) {
      throw new Error("A draft could not be read.");
    }
    if (standing !== "current" || !artifact || !revision) return null;
    const reviews = await readCurrentRevisionReviewStates(tenant, [{ artifactId: artifact.id, revisionNo: revision.revisionNo }], { getDb: deps.getDb });
    if (reviews.status !== "read") throw new Error("A review could not be read.");
    if (reviews.states[artifact.id]?.decision !== "accepted") return null;
    if (!sendable(artifact.title, revision.content)) return null;
    if (!(await readDraftOrigin(db, tenant.tenantId, revision))) return null;
    artifacts.push({
      recordRef: exactRef,
      label: artifact.title,
      detail: `type: ${artifact.artifactType} · revision: ${revision.revisionNo} (current) · authored by: ${revision.authoredByActorType} · accepted by a person for this next step, not verified as fact · text: complete`,
      lifecycle: "settled",
      content: revision.content,
    });
  }

  const nodeIds = refs.flatMap((ref) => parseKnowledgeVersionRef(ref) ?? []);
  /* Every reference is one of the two kinds, or the grant is not understood and nothing is sent. */
  if (artifacts.length + nodeIds.length !== refs.length) return null;

  const resolutions: SourceResolution[] = [];
  let knowledgeEvidence: GrantedTask["knowledgeEvidence"];
  if (nodeIds.length > 0) {
    const universe = await readPublicKnowledgeUniverse(tenant, deps.knowledge);
    /* A failed read is not "no longer cleared": the callers answer unavailable. */
    if (!universe) throw new Error("Public Knowledge could not be read.");
    const records = nodeIds.map((id) => universe.find((record) => record.activeKnowledgeNodeId === id));
    if (!records.every((record) => record !== undefined && sendable(record.title, record.statement ?? ""))) return null;
    const selected = selectedKnowledgeEvidence(records as NonNullable<(typeof records)[number]>[]);
    resolutions.push(selected.resolution);
    knowledgeEvidence = selected.evidence;
  }
  if (artifacts.length > 0) {
    resolutions.push({
      sourceClass: "work-artifacts",
      state: "resolved",
      provenance: WORK_ARTIFACT_PROVENANCE,
      authoritative: false,
      items: artifacts,
      unavailableReason: undefined,
    });
  }
  return { resolutions, knowledgeEvidence };
}

/** The agent's in-force role, when it may be sent; null when it has none or its text may not leave. */
async function readSendableRole(
  tenant: TenantContext,
  agentId: string,
  deps: TaskGrantDeps,
): Promise<{ readonly mandateId: string; readonly text: string } | null> {
  const read = await readEffectiveAgentMandate(tenant, agentId, { getDb: deps.getDb });
  /* A failed read is not "no role": the callers answer unavailable. */
  if (read.status !== "known") throw new Error("The agent's mandate could not be read.");
  const mandate = read.mandate;
  return mandate && !holdsSensitiveText(mandate.purpose) ? { mandateId: mandate.mandateId, text: mandate.purpose } : null;
}

/* ═══ THE RUN — what one granted task may carry ═══════════════════════════════════════════════════ */

/** A resolved grant, handed by a server seam to the preparation seam. Never built from a request. */
export interface GrantedTask {
  readonly ref: TaskGrantRef;
  /** The one mandate revision whose purpose may be sent; null when the role is not part of the grant. */
  readonly roleMandateId: string | null;
  /** What the grant names; a draft under revision may rest on nothing else. */
  readonly inputRefs: readonly string[];
  /** As read before this run. The gate counts again, under its lock, before each call. */
  readonly callsLeft: number;
  readonly resolutions: readonly SourceResolution[];
  /** The granted Knowledge as it is recorded with the draft, so its reviewer sees what the agent was given. */
  readonly knowledgeEvidence?: RetrievalEvidenceSet;
}

export async function resolveGrantedTask(
  tenant: TenantContext,
  workItemId: string,
  agentId: string,
  deps: TaskGrantDeps = {},
): Promise<
  /** No grant was ever recorded for this pair: the assignment behaves exactly as it did before grants. */
  | { readonly status: "none" }
  | { readonly status: "granted"; readonly task: GrantedTask }
  | { readonly status: "refused"; readonly reason: TaskGrantRunRefusal }
> {
  assertServerOnly();
  const refuse = (reason: TaskGrantRunRefusal) => ({ status: "refused", reason }) as const;
  const db = resolveDbOrNull(deps);
  if (!db) return refuse("task-grant-unavailable");
  try {
    const grant = await readLatestTaskGrant(db, tenant.tenantId, workItemId, agentId);
    if (!grant) return { status: "none" };
    const standing = taskGrantStanding(grant, (deps.now ?? (() => new Date()))());
    if (standing !== "in-force") return refuse(`task-grant-${standing}`);
    /* A courtesy read: the gate counts again, under its lock, before anything leaves. */
    const used = await readTaskGrantCharges(db, tenant.tenantId, grant.grantId);
    const callsLeft = used.reservedMicroUsd >= grant.maxCostMicroUsd ? 0 : Math.max(0, grant.maxCalls - used.calls);
    /* T2A-RESUME-1 — a draft whose check is paid for too needs no call, only to be filed. Whether it does is known once it is opened. */
    if (callsLeft === 0 && !(await paidDraftWaits(db, tenant.tenantId, workItemId, agentId))) return refuse("task-grant-limit-reached");
    if (grant.includeRole && (await readSendableRole(tenant, agentId, deps))?.mandateId !== grant.roleMandateId) {
      return refuse("task-grant-role-changed");
    }
    const inputs = await resolveInputs(db, tenant, grant.inputRefs, deps);
    if (!inputs) return refuse("task-grant-input-not-sendable");
    return {
      status: "granted",
      task: { ref: { grantId: grant.grantId, workItemId, agentId }, roleMandateId: grant.roleMandateId, inputRefs: grant.inputRefs, callsLeft, ...inputs },
    };
  } catch {
    return refuse("task-grant-unavailable");
  }
}

/**
 * AGENT-WORK-PACKAGE-1. Whether the permission this run was started from is still the one in force, with no call
 * let out since. Throws on a failed read. The caller holds the pair's assignment lock.
 */
export async function isTaskGrantRunCurrent(tenant: TenantContext, workItemId: string, agentId: string, key: TaskGrantRunKey, deps: TaskGrantDeps = {}): Promise<boolean> {
  assertServerOnly();
  const db = resolveDbOrNull(deps);
  if (!db) throw new Error("The task data grant could not be read.");
  const grant = await readLatestTaskGrant(db, tenant.tenantId, workItemId, agentId);
  return grant?.grantId === key.grantId && (await readTaskGrantCharges(db, tenant.tenantId, grant.grantId)).calls === key.calls;
}

/** Every draft written under a permission of this work, linked to it or not. Throws on a failed read. */
export async function readGrantedDrafts(tenant: TenantContext, workItemId: string, deps: TaskGrantDeps = {}): Promise<readonly GrantedDraft[]> {
  assertServerOnly();
  const db = resolveDbOrNull(deps);
  if (!db) throw new Error("The drafts written under a task data grant could not be read.");
  return readDraftsWrittenUnderGrants(db, tenant.tenantId, { workItemId });
}

/** Whether any revision of this draft was written under a task permission. Throws on a failed read. */
export async function wasWrittenUnderGrant(tenant: TenantContext, artifactId: string, deps: TaskGrantDeps = {}): Promise<boolean> {
  assertServerOnly();
  const db = resolveDbOrNull(deps);
  if (!db) throw new Error("The origin of the draft could not be read.");
  return (await readDraftsWrittenUnderGrants(db, tenant.tenantId, { artifactId })).length > 0;
}

/** Whether a current draft could travel to the next agent once a person accepts it. Throws on a failed read. */
export async function mayTravelOnceAccepted(tenant: TenantContext, ref: string, deps: TaskGrantDeps = {}): Promise<boolean> {
  assertServerOnly();
  const db = resolveDbOrNull(deps);
  if (!db) throw new Error("The draft could not be read.");
  const { standing, artifact, revision } = await resolveWorkArtifactReference(tenant, ref, { getDb: deps.getDb });
  if (standing !== "current" || !artifact || !revision) return false;
  return sendable(artifact.title, revision.content) && (await readDraftOrigin(db, tenant.tenantId, revision)) !== null;
}

/* ═══ THE PERSON'S VIEW — the grant, what it used, and what may be chosen ═════════════════════════ */

export async function readTaskGrantPanel(
  tenant: TenantContext | null,
  input: { readonly workItemId: unknown; readonly agentId: unknown },
  deps: TaskGrantDeps = {},
): Promise<TaskGrantPanel> {
  assertServerOnly();
  if (!tenant?.tenantId || !tenant.userId) return { status: "refused", reason: "unauthenticated" };
  const { workItemId, agentId } = input;
  const db = resolveDbOrNull(deps);
  if (!db || !isUuid(workItemId) || !isUuid(agentId)) return { status: "unavailable" };
  try {
    if (!(await authorityOf(tenant, deps)).authorized) return { status: "refused", reason: "not-the-governance-authority" };
    const [grant, role, universe, listing] = await Promise.all([
      readLatestTaskGrant(db, tenant.tenantId, workItemId, agentId),
      readSendableRole(tenant, agentId, deps),
      readPublicKnowledgeUniverse(tenant, deps.knowledge),
      listWorkArtifacts(tenant, { getDb: deps.getDb }),
    ]);
    if (listing.status !== "read") return { status: "unavailable" };
    const inService = listing.artifacts.filter((artifact) => artifact.lifecycleStatus !== "retired");
    const reviews = await readCurrentRevisionReviewStates(
      tenant,
      inService.map((artifact) => ({ artifactId: artifact.id, revisionNo: artifact.currentRevision })),
      { getDb: deps.getDb },
    );
    if (reviews.status !== "read") return { status: "unavailable" };
    const accepted = inService.filter((artifact) => reviews.states[artifact.id]?.decision === "accepted");
    /* One at a time: the comparison can be slow, and it must not hold every connection a withdrawal needs. */
    const offered: boolean[] = [];
    for (const { id, currentRevision } of accepted) {
      const { artifact, revision } = await resolveWorkArtifactReference(tenant, formatWorkArtifactRef(id, currentRevision), { getDb: deps.getDb });
      if (!artifact || !revision) throw new Error("An accepted draft could not be read for the panel.");
      offered.push(sendable(artifact.title, revision.content) && (await readDraftOrigin(db, tenant.tenantId, revision)) !== null);
    }
    const candidates: TaskGrantCandidate[] = [
      ...(universe ?? [])
        .filter((record) => sendable(record.title, record.statement ?? ""))
        .map((record) => ({ ref: formatKnowledgeVersionRef(record.activeKnowledgeNodeId!), kind: "knowledge" as const, title: record.title })),
      ...accepted
        .filter((_, index) => offered[index])
        .map((artifact) => ({
          ref: formatWorkArtifactRef(artifact.id, artifact.currentRevision),
          kind: "work-artifact" as const,
          title: `${artifact.title} (revision ${artifact.currentRevision})`,
        })),
    ];
    const [usage, last] = grant
      ? await Promise.all([
          readTaskGrantCharges(db, tenant.tenantId, grant.grantId),
          readTaskGrantLastUsage(db, tenant.tenantId, grant.grantId),
        ])
      : [null, null];
    const measured = (key: string) => (typeof last?.[key] === "number" ? (last[key] as number) : null);
    return {
      status: "read",
      grant,
      standing: grant ? taskGrantStanding(grant, (deps.now ?? (() => new Date()))()) : null,
      usage,
      lastCall: last && {
        inputTokens: measured("inputTokens"),
        outputTokens: measured("outputTokens"),
        /* A granted call never searches the web, so the count the provider leaves out is known to be zero. */
        estimatedCostUsd: estimateModelCostUsd(String(last.modelId), { ...(last as unknown as ModelUsageCounts), webSearches: 0 }),
      },
      role,
      candidates,
      knowledgeRead: universe !== null,
      withheldDrafts: offered.filter((offer) => !offer).length,
    };
  } catch {
    return { status: "unavailable" };
  }
}

/* ═══ THE WRITER ══════════════════════════════════════════════════════════════════════════════════ */

export interface GrantTaskDataInput {
  readonly workItemId: unknown;
  readonly agentId: unknown;
  /** The mandate revision whose text the person read, when the role may be sent; null when it may not. */
  readonly roleMandateId: unknown;
  readonly inputRefs: unknown;
  readonly hours: unknown;
  readonly maxCalls: unknown;
  readonly maxCostMicroUsd: unknown;
  readonly justification: unknown;
  /** The revision the person was looking at; null when none existed. */
  readonly observedGrantRevision: unknown;
  /** Exactly true when the person said the permission is meant to name neither the role nor any record. */
  readonly emptyScopeConfirmed?: unknown;
}

export interface WithdrawTaskDataInput {
  readonly workItemId: unknown;
  /** One agent, or null for every agent that has a permission on this work item. */
  readonly agentId: unknown;
  readonly justification: unknown;
}

type Scope = Pick<TaskGrantRecord, "includeRole" | "roleMandateId" | "inputRefs" | "notBefore" | "notAfter" | "maxCalls" | "maxCostMicroUsd">;

const wholeWithin = (value: unknown, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 1 && value <= max;

function parseScope(input: GrantTaskDataInput, now: Date): Scope | null {
  const { roleMandateId, inputRefs, hours, maxCalls, maxCostMicroUsd } = input;
  if (roleMandateId !== null && !isUuid(roleMandateId)) return null;
  if (!Array.isArray(inputRefs) || inputRefs.length > MAX_TASK_GRANT_INPUTS || new Set(inputRefs).size !== inputRefs.length) return null;
  if (!inputRefs.every((ref) => isWorkArtifactRef(ref) || parseKnowledgeVersionRef(ref) !== null)) return null;
  if (!(TASK_GRANT_HOURS as readonly unknown[]).includes(hours)) return null;
  if (!wholeWithin(maxCalls, MAX_TASK_GRANT_CALLS) || !wholeWithin(maxCostMicroUsd, MAX_TASK_GRANT_COST_MICRO_USD)) return null;
  return {
    includeRole: roleMandateId !== null,
    roleMandateId,
    inputRefs: inputRefs as string[],
    notBefore: now.toISOString(),
    notAfter: new Date(now.getTime() + (hours as number) * 3_600_000).toISOString(),
    maxCalls,
    maxCostMicroUsd,
  };
}

export function grantTaskData(tenant: TenantContext | null, input: GrantTaskDataInput, deps: TaskGrantDeps = {}): Promise<TaskGrantWriteResult> {
  return writeRevision(tenant, "active", input, (now) => parseScope(input, now), deps, input.emptyScopeConfirmed === true);
}

/**
 * Ends a permission. It reads the grant table and the person's authority, nothing else: no draft, no Knowledge,
 * no agent, no model, and nothing the person must have loaded first. It needs no observed revision, because
 * ending whatever is in force can only narrow; when somebody writes at the same moment it asks again.
 */
export async function withdrawTaskData(
  tenant: TenantContext | null,
  input: WithdrawTaskDataInput,
  deps: TaskGrantDeps = {},
): Promise<TaskGrantWithdrawResult> {
  assertServerOnly();
  const { workItemId, justification } = input;
  const withdrawOne = async (agentId: unknown): Promise<TaskGrantWriteResult> => {
    let result: TaskGrantWriteResult = { status: "refused", reason: "concurrent-grant-change" };
    for (let attempt = 0; attempt < 5 && result.status === "refused" && result.reason === "concurrent-grant-change"; attempt += 1) {
      result = await writeRevision(tenant, "withdrawn", { workItemId, agentId, justification }, () => null, deps);
    }
    return result;
  };

  let agentIds: readonly unknown[] = [input.agentId];
  if (input.agentId === null) {
    const db = resolveDbOrNull(deps);
    if (!tenant?.tenantId || !tenant.userId) return { status: "refused", reason: "unauthenticated", withdrawn: 0 };
    if (!isUuid(workItemId)) return { status: "refused", reason: "invalid-grant", withdrawn: 0 };
    if (!db) return { status: "refused", reason: "persistence-unavailable", withdrawn: 0 };
    try {
      /* Asked before the list, so the answer tells a person without authority nothing about it. */
      if (!(await authorityOf(tenant, deps)).authorized) return { status: "refused", reason: "not-the-governance-authority", withdrawn: 0 };
      const now = (deps.now ?? (() => new Date()))();
      agentIds = (await readLatestTaskGrantsOfWork(db, tenant.tenantId, workItemId))
        .filter((grant) => ["in-force", "not-started"].includes(taskGrantStanding(grant, now)))
        .map((grant) => grant.agentId);
    } catch {
      return { status: "refused", reason: "persistence-unavailable", withdrawn: 0 };
    }
  }

  const grants: TaskGrantRecord[] = [];
  let failure: TaskGrantWriteRefusal | null = null;
  /* Every one is tried: a failure on one agent never keeps another's permission in force. */
  for (const agentId of agentIds) {
    const result = await withdrawOne(agentId);
    if (result.status === "recorded") grants.push(result.grant);
    else if (result.reason !== "no-active-grant") failure = result.reason;
  }
  if (failure) return { status: "refused", reason: failure, withdrawn: grants.length };
  return grants.length > 0 ? { status: "withdrawn", grants } : { status: "refused", reason: "no-active-grant", withdrawn: 0 };
}

async function writeRevision(
  tenant: TenantContext | null,
  nextState: TaskGrantState,
  input: WithdrawTaskDataInput & Partial<Pick<GrantTaskDataInput, "observedGrantRevision">>,
  scopeAt: (now: Date) => Scope | null,
  deps: TaskGrantDeps,
  emptyScopeConfirmed = false,
): Promise<TaskGrantWriteResult> {
  assertServerOnly();
  const refuse = (reason: TaskGrantWriteRefusal): TaskGrantWriteResult => ({ status: "refused", reason });
  if (!tenant?.tenantId || !tenant.userId) return refuse("unauthenticated");
  const person = tenant;
  const { workItemId, agentId, observedGrantRevision } = input;
  if (!isUuid(workItemId) || !isUuid(agentId)) return refuse("invalid-grant");
  const justification = validateJustification(input.justification);
  if (!justification) return refuse("justification-required");
  const now = (deps.now ?? (() => new Date()))();
  const scope = scopeAt(now);
  if (nextState === "active" && !scope) return refuse("invalid-grant");
  if (scope && !scope.includeRole && scope.inputRefs.length === 0 && !emptyScopeConfirmed) return refuse("empty-scope-unconfirmed");

  const db = resolveDbOrNull(deps);
  if (!db) return refuse("persistence-unavailable");
  let authority: GovernanceAuthorityResolution;
  try {
    authority = await authorityOf(person, deps);
    if (!authority.authorized) return refuse("not-the-governance-authority");
    if (scope?.includeRole && (await readSendableRole(person, agentId, deps))?.mandateId !== scope.roleMandateId) return refuse("role-changed");
    if (scope && !(await resolveInputs(db, person, scope.inputRefs, deps))) return refuse("input-not-sendable");
  } catch {
    return refuse("persistence-unavailable");
  }

  try {
    return await db.transaction(async (rawTx) => {
      const tx = rawTx as unknown as ControlPlaneDatabase;
      /* AGENT-REVOCATION-1 — nothing is given to an agent out of service; withdrawing from one always works.
         An agent this organization does not have is still refused by the row's own foreign key. */
      if (nextState === "active" && (await readDurableAgentLivenessForShareWithin(tx, person.tenantId, agentId)) === "not-in-service") {
        throw new Abort("agent-not-in-service");
      }
      const latest = await readLatestTaskGrant(tx, person.tenantId, workItemId, agentId);
      if (nextState === "active" && observedGrantRevision !== (latest?.grantRevision ?? null)) throw new Abort("stale-grant-revision");
      if (nextState === "withdrawn" && latest?.state !== "active") throw new Abort("no-active-grant");
      /* A withdrawal CARRIES FORWARD what it ends; it can never name another record or a later time. */
      const body = scope ?? latest!;
      const grant: TaskGrantRecord = {
        grantId: randomUUID(),
        grantRevision: (latest?.grantRevision ?? 0) + 1,
        state: nextState,
        workItemId,
        agentId,
        includeRole: body.includeRole,
        roleMandateId: body.roleMandateId,
        inputRefs: body.inputRefs,
        notBefore: body.notBefore,
        notAfter: body.notAfter,
        maxCalls: body.maxCalls,
        maxCostMicroUsd: body.maxCostMicroUsd,
      };
      const supersedesGrantId = latest?.grantId ?? null;
      const decisionType = nextState === "withdrawn" ? AGENT_TASK_GRANT_WITHDRAW_DECISION_TYPE : AGENT_TASK_GRANT_AUTHORIZE_DECISION_TYPE;

      const decision = await writeGovernanceDecisionWithin(
        tx,
        person,
        authority,
        {
          decisionType,
          subjectType: AGENT_TASK_GRANT_SUBJECT_TYPE,
          subjectId: grant.grantId,
          evidence: {
            authorityVia: authority.via,
            authorityDelegationDecisionId: authority.delegationDecisionId,
            ...grant,
            supersedesGrantId,
          },
          justification,
        },
        now,
      );

      const { grantId, inputRefs, notBefore, notAfter, ...columns } = grant;
      await tx.insert(agentTaskDataGrants).values({
        id: grantId,
        tenantId: person.tenantId,
        ...columns,
        inputRefs: [...inputRefs],
        notBefore: new Date(notBefore),
        notAfter: new Date(notAfter),
        governanceDecisionId: decision.decisionId,
        governanceSessionId: decision.sessionId,
        authorizedByActorType: "human",
        authorizedByActorId: person.userId,
        authorizedAt: now,
        supersedesGrantId,
        createdAt: now,
        createdBy: person.userId,
        createdByType: "human",
        updatedAt: now,
        updatedBy: person.userId,
        updatedByType: "human",
      });
      /* T2A-RESUME-1 — a draft kept for its check was written under the permission that just ended. */
      await eraseDraftsOfPermissionWithin(tx, person.tenantId, workItemId, agentId);

      await recordGovernanceEventWithin(
        tx,
        { tenantId: person.tenantId, userId: person.userId, requestId: person.requestId, sessionContextId: person.sessionContextId },
        {
          action: "governance.decision.recorded",
          outcome: "committed",
          entityId: decision.decisionId,
          metadata: {
            governanceSessionId: decision.sessionId,
            decisionType,
            subjectType: AGENT_TASK_GRANT_SUBJECT_TYPE,
            subjectId: grantId,
            bootstrap: false,
          },
        },
        now,
      );
      return { status: "recorded", grant } as const;
    });
  } catch (error) {
    if (error instanceof Abort) return refuse(error.refusal);
    return refuse(isUniqueViolation(error) ? "concurrent-grant-change" : "persistence-unavailable");
  }
}
