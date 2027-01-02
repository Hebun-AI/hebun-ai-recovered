/*
 * HEBY-COORDINATOR-1 — one goal to a chain of agents. Real disposable PostgreSQL, the released writers, the real
 * assignment, gate and dispatch admission, the REAL Anthropic transport over a captured fetch. No network, no credential.
 *
 *   1  proposing: the model is sent the goal and Hebun's fixed words, and nothing is recorded
 *   2  an answer outside the closed shape is refused whole
 *   3  three agents in a row: one approval, two acceptances; order, instruction, title and drafts come from the plan
 *   4  a repeated or simultaneous approval records one plan and pays for one call
 *   5  interrupted after the approval, and after a failed call: the plan continues at its first unfinished task
 *   6  who may, and what was changed since: refused, with nothing recorded
 *   7  all of a plan or none of it; what was approved cannot be changed afterwards
 *   8  work no plan opened is prepared as before
 */
import assert from "node:assert/strict";
import { readTasks } from "../../src/features/task-list/read-tasks.server";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { Client } from "pg";
import { draftCheckAnswer, isDraftCheck } from "../helpers/draft-check-stub";
import { createDisposablePostgresHarness } from "../helpers/disposable-postgres";
import { seedLocalIdentity } from "../helpers/r1-identity-seed";
import { seedGovernanceAuthority } from "../helpers/agent-mandate-seed";
import { createControlPlaneDb } from "../../src/db/client.server";
import { asHumanTenantContext, type TenantContext } from "../../src/features/auth/tenant/tenant-context";
import { generateHebyModelAnswer } from "../../src/features/heby-model";
import { createLiveClaudeTransport, type FetchLike } from "../../src/features/heby-model-live/claude-http-transport.server";
import { createLiveSpendBudget } from "../../src/features/heby-model-live/live-spend-budget.server";
import type { ModelGenerationRequest } from "../../src/features/heby-runtime/contracts";
import { createDurableConversationRepository } from "../../src/features/heby-conversation/durable-conversation-repository.server";
import { resolveWorkArtifactSource } from "../../src/features/work-artifacts/work-artifact-evidence.server";
import { reviseWorkArtifact } from "../../src/features/work-artifacts/write-work-artifacts.server";
import { acceptArtifactRevision, requestArtifactRevisionChanges } from "../../src/features/work-artifact-review/review-revision.server";
import { createDurableAgentIdentity } from "../../src/features/agent-identity/create-durable-agent-identity.server";
import { establishAgentMandateWithResponsibility } from "../../src/features/agent-mandate/establish-agent-mandate.server";
import { recordWorkDomain } from "../../src/features/work-domain/write-work-domain.server";
import { proposeRecordWorkAction } from "../../src/features/heby-action-inlet/record-work-proposal.server";
import { approveActionRequest } from "../../src/features/action-authorization/decide-action-request.server";
import { executeRecordWork } from "../../src/features/governed-internal-action/execute-record-work.server";
import { declareWorkEvidenceReference } from "../../src/features/organizational-work/write-work.server";
import { reviseWorkDraft, type AssignWorkDraftDeps } from "../../src/features/agent-work/assign-work-draft.server";
import { admitAiDispatch } from "../../src/features/ai-dispatch-cap/ai-dispatch-safety-cap.server";
import { checkTenantIdentityAddresses } from "../../src/features/auth-runtime/identity-address-guard.server";
import { recordExternalAiDisclosureDecision } from "../../src/features/governance-audit/external-ai-disclosure-audit.server";
import { recordModelCallUsage } from "../../src/features/governance-audit/model-call-usage-audit.server";
import {
  authorizeTenantExternalAiDataUse,
} from "../../src/features/external-ai-data-use/authorize-tenant-external-ai-data-use.server";
import { authorizeExternalAiDisclosure } from "../../src/features/external-ai-data-use/authorize-external-ai-disclosure.server";
import { resolvePublicKnowledgeEvidence, type PublicKnowledgeDeps } from "../../src/features/heby-answer/knowledge-evidence.server";
import type { KnowledgeSourceRecord } from "../../src/features/knowledge/contracts";
import type { DurableKnowledgeRepository } from "../../src/features/knowledge/durable-knowledge-repository.server";
import { eq } from "drizzle-orm";
import { withdrawTaskData } from "../../src/features/agent-task-grant/agent-task-grant.server";
import { workItems } from "../../src/db/schema/work-item";
import { continueWorkPackage, readWorkPackage, startWorkPackage, type ReadWorkPackageInput, type StartWorkPackageInput, type WorkPackageDeps } from "../../src/features/agent-work-package/work-package.server";
import { PACKAGE_DEFAULTS, PLANNED_PACKAGE_INSTRUCTION, PACKAGE_REASONS, type StartWorkPackageResult, type WorkPackage, type WorkPackageRead } from "../../src/features/agent-work-package/contracts";
import { approveCoordinationPlan, listCoordinationPlans, proposeCoordinationPlan, readCoordinationPlan, reviewCoordinationPlan, type ApprovePlanInput, type CoordinationDeps } from "../../src/features/heby-coordination/coordination-plan.server";
import type { ApprovePlanResult, PlanReview, PlanReviewResult } from "../../src/features/heby-coordination/contracts";
import { appendProcessorAttestation, parseAttestationRecord } from "../../scripts/lib/processor-attestation";

const RECORD_PATH = "docs/product-vision/runtime/hebun-external-ai-data-use-b1b-anthropic-processor-attestation-record.md";
const MODEL = "claude-haiku-4-5-20251001";
const ENV = {
  HEBUN_MODEL_CONNECTIVITY_ENABLED: "true",
  HEBUN_MODEL_PROVIDER: "claude",
  HEBUN_MODEL_ID: MODEL,
  HEBUN_MODEL_CREDENTIAL: "sk-fake-grant",
  HEBUN_MODEL_MAX_OUTPUT_TOKENS: "200",
  HEBUN_AI_DISPATCH_CAP_MODEL_PER_TENANT_DAY: "500",
};
const ENGINEER_ROLE = "CANARY-ROLE-ENGINEER list product features from records and flag what is unknown.";
const SELLER_ROLE = "CANARY-ROLE-SELLER turn accepted introductions into a first sales note.";
const WRITER_ROLE = "CANARY-ROLE-WRITER write plain introductions from accepted feature lists.";

let networkCalls = 0;
globalThis.fetch = (() => {
  networkCalls++;
  throw new Error("REAL NETWORK REACHED");
}) as typeof fetch;

interface Seeded {
  readonly tenantId: string;
  readonly userId: string;
  readonly authIdentityId: string;
  readonly membershipId: string;
  readonly roleId: string;
}

async function sessionRow(client: Client, s: Seeded, tag: string): Promise<string> {
  const row = await client.query<{ id: string }>(
    `insert into user_session_contexts
       (auth_identity_id, provider_session_reference_hash, provider_session_reference_digest_version,
        user_id, active_tenant_id, active_membership_id, membership_version, assurance_level,
        mfa_verified, authenticated_at, issued_at, last_activity_at, absolute_expires_at, inactivity_expires_at)
     values ($1, $2, 1, $3, $4, $5, 1, 'aal1', false, now(), now(), now(), now() + interval '1 day', now() + interval '1 hour')
     returning id`,
    [s.authIdentityId, createHash("sha256").update(tag).digest("hex"), s.userId, s.tenantId, s.membershipId],
  );
  return row.rows[0]!.id;
}

const contextFor = (s: Seeded, sessionContextId: string): TenantContext =>
  asHumanTenantContext({
    tenantId: s.tenantId, userId: s.userId, authIdentityId: s.authIdentityId, membershipId: s.membershipId,
    membershipVersion: 1, roleId: s.roleId, sessionContextId, provider: "local", assuranceLevel: "aal1",
    mfaVerified: false, requestId: "hc1-request", authenticatedAt: new Date().toISOString(),
  });

/* A second person in the same organization, holding no Governance authority. */
async function addMember(client: Client, tenantId: string, email: string): Promise<Seeded> {
  const one = async (sql: string, params: unknown[]) => (await client.query<{ id: string }>(sql, params)).rows[0]!.id;
  const userId = await one(`insert into users (email, name) values ($1, $1) returning id`, [email]);
  const authIdentityId = await one(
    `insert into auth_identities (user_id, provider, issuer, subject, status, is_primary, verified_at)
     values ($1, 'local', 'hebun-local', $2, 'active', true, now()) returning id`,
    [userId, `local:${email}`],
  );
  const roleId = await one(`insert into roles (tenant_id, name, type) values ($1, $2, 'owner') returning id`, [tenantId, `Role ${email}`]);
  const membershipId = await one(`insert into memberships (tenant_id, user_id, role_id, status) values ($1, $2, $3, 'active') returning id`, [tenantId, userId, roleId]);
  return { tenantId, userId, authIdentityId, membershipId, roleId };
}

/* ── Knowledge: one public, one second public, one private, one whose clearance is unknown ── */
const NODE = { public: "bb000000-0000-4000-8000-000000000001", other: "bb000000-0000-4000-8000-000000000002", private: "bb000000-0000-4000-8000-000000000003", unknown: "bb000000-0000-4000-8000-000000000004", unratified: "bb000000-0000-4000-8000-000000000005", contact: "bb000000-0000-4000-8000-000000000006", rejected: "bb000000-0000-4000-8000-000000000007" } as const;
const fact = (key: keyof typeof NODE, statement: string): KnowledgeSourceRecord =>
  ({
    factId: NODE[key].replace("bb", "aa"), factKey: key, domainKey: "company", scope: "organization", title: `Fact ${key}`, statement,
    lifecycleStatus: key === "unratified" ? "draft" : "ratified", authorityClass: null, health: null, ratified: key !== "unratified", ratifiedAt: null,
    ratificationDecisionId: "d", governanceSessionId: null, ratifiedByActorId: null, activeKnowledgeNodeId: NODE[key], effectiveFrom: null,
    effectiveUntil: null, nextReviewAt: null, knowledgeVersion: 1, factVersion: 1, freshness: "unknown",
  }) as unknown as KnowledgeSourceRecord;
const FACTS = [
  fact("public", "CANARY-KNOWLEDGE-PUBLIC the product keeps an audit trail."),
  fact("other", "CANARY-KNOWLEDGE-OTHER also public, never named."),
  fact("private", "CANARY-KNOWLEDGE-PRIVATE margins."),
  fact("unknown", "CANARY-KNOWLEDGE-UNKNOWN never cleared."),
  fact("unratified", "CANARY-KNOWLEDGE-UNRATIFIED a draft."),
  fact("contact", `Write to ${["buyer", "outside-firm.com"].join("@")}.`),
  fact("rejected", "CANARY-KNOWLEDGE-REJECTED"),
];
const cleared = new Map<string, "allowed" | "denied">([
  [NODE.public, "allowed"], [NODE.other, "allowed"], [NODE.private, "denied"], [NODE.unratified, "allowed"], [NODE.contact, "allowed"], [NODE.rejected, "allowed"],
]);
const knowledge: PublicKnowledgeDeps = {
  getRepo: () =>
    ({
      listFacts: async () => ({ records: FACTS, incomplete: [], truncated: false }),
      searchFacts: async () => ({ rows: [], incomplete: [], truncated: false, trigramAvailable: false }),
      hasTrigram: async () => false,
    }) as unknown as DurableKnowledgeRepository,
  readRejectedKnowledgeVersions: async () => ({ status: "read", rejectedNodeIds: new Set([NODE.rejected]) }),
  readPublicUse: async () => ({ status: "read", states: cleared }),
};

let finished = false;
process.on("exit", (code) => {
  if (code === 0 && !finished) {
    console.error("heby-coordinator-1/coordination-postgres: exited before completing");
    process.exitCode = 1;
  }
});
async function main(): Promise<void> {
  const parsed = parseAttestationRecord(readFileSync(path.resolve(__dirname, "../../../..", RECORD_PATH), "utf8"));
  if (parsed.status !== "parsed") throw new Error(`the reviewed record did not parse: ${parsed.reason}`);
  const harness = createDisposablePostgresHarness("hebun_heby_coordinator_1");
  await harness.createDatabase();
  harness.migrateDatabase();
  const setup = new Client({ connectionString: harness.dbUrl });
  await setup.connect();
  const handle = createControlPlaneDb(harness.dbUrl);
  const db = { getDb: () => handle.db };
  const deps = db as never;
  const rows = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await setup.query(sql, params)).rows as T[];
  const n = async (sql: string, params: unknown[] = []) => Number((await rows<{ n: number }>(sql, params))[0]!.n);

  try {
    /* ═══ FIXTURES ═══════════════════════════════════════════════════════════════════════════════ */
    const acmeSeed = (await seedLocalIdentity(setup, { companyName: "Acme", companySlug: "acme-hc1", email: "director@acme.test" })) as Seeded;
    const globexSeed = (await seedLocalIdentity(setup, { companyName: "Globex", companySlug: "globex-hc1", email: "director@globex.test" })) as Seeded;
    const acme = contextFor(acmeSeed, await sessionRow(setup, acmeSeed, "hc1-acme"));
    const globex = contextFor(globexSeed, await sessionRow(setup, globexSeed, "hc1-globex"));
    await seedGovernanceAuthority(setup, acmeSeed, deps, { ctx: acme, sessionContextId: acme.sessionContextId });
    await seedGovernanceAuthority(setup, globexSeed, deps, { ctx: globex, sessionContextId: globex.sessionContextId });
    const memberSeed = await addMember(setup, acmeSeed.tenantId, "member@acme.test");
    const member = contextFor(memberSeed, await sessionRow(setup, memberSeed, "hc1-member"));

    assert.equal(
      (await appendProcessorAttestation(setup, { verb: "admit", record: parsed.record, reviewedRecordRef: `${RECORD_PATH}@${"1".repeat(40)}`, controlSource: "local-operator-ceremony", expectedHead: null })).status,
      "appended",
    );
    const attestationId = (await rows<{ id: string }>(`select id from processor_attestations`))[0]!.id;
    /* What the organization allows: NOT the agents' roles. */
    type Allowed = "conversation" | "knowledge" | "work-artifact" | "agent-mandate";
    const allow = async (ctx: TenantContext, observedRevision: number | null, classes: readonly Allowed[] = ["conversation", "knowledge", "work-artifact"]) =>
      authorizeTenantExternalAiDataUse(
        ctx,
        { attestationId, scopes: classes.map((dataClass) => ({ purpose: "assistance" as const, dataClass })), justification: "This test organization agrees that these three classes may be processed by the reviewed processor.", observedRevision },
        db,
      );
    assert.equal((await allow(acme, null)).status, "written");
    assert.equal((await allow(globex, null)).status, "written");

    const agent = async (ctx: TenantContext, name: string) => {
      const r = await createDurableAgentIdentity(ctx, { name, justification: `Register ${name} for the work package proof.` }, deps);
      assert.equal(r.status, "established", JSON.stringify(r));
      return r.status === "established" ? r.identity.agentId : "";
    };
    const mandateRevision = new Map<string, number>();
    const mandate = async (ctx: TenantContext, agentId: string, purpose: string, responsibility: unknown[]) => {
      const r = await establishAgentMandateWithResponsibility(
        ctx,
        { agentId, purpose, proposalScope: ["record-work"], justification: "Bounding what this agent may do for the work package proof.", observedMandateRevision: mandateRevision.get(agentId) ?? null, responsibility },
        deps,
      );
      assert.equal(r.status, "established", JSON.stringify(r));
      mandateRevision.set(agentId, (mandateRevision.get(agentId) ?? 0) + 1);
    };
    /* Three agents, each responsible for its own kind of work. */
    const domainOf = async (slug: string) => ((await recordWorkDomain(acme, { slug, name: slug }, deps)) as { workDomain: { workDomainId: string } }).workDomain.workDomainId;
    const [product, content, sales] = [await domainOf("product"), await domainOf("content"), await domainOf("sales")];
    const engineer = await agent(acme, "Engineering Agent");
    await mandate(acme, engineer, ENGINEER_ROLE, [{ kind: "domain", workDomainId: product }]);
    const writer = await agent(acme, "Content Agent");
    await mandate(acme, writer, WRITER_ROLE, [{ kind: "domain", workDomainId: content }]);
    const seller = await agent(acme, "Sales Agent");
    await mandate(acme, seller, SELLER_ROLE, [{ kind: "domain", workDomainId: sales }]);

    let titles = 0;
    const work = async (domain: string): Promise<string> => {
      const p = await proposeRecordWorkAction(acme, { title: `CANARY-WORK-TITLE ${++titles}`, department: { kind: "organization-level" }, workScope: { kind: "domain", workDomainId: domain } } as never, deps);
      const a = await approveActionRequest(acme, { requestId: p.status === "proposed" ? p.receipt.requestId : "", justification: "I have read this proposal and authorize it for this proof." }, deps);
      const e = await executeRecordWork(acme, { permitId: a.status === "authorized" ? a.permitId : "" }, deps);
      assert.ok(e.status === "executed" && e.outcome.status === "recorded", JSON.stringify(e));
      return e.outcome.workItem.workItemId;
    };
    /* ═══ THE NETWORK SEAM ═══════════════════════════════════════════════════════════════════════ */
    const sent: string[] = [];
    let reply = "Feature list: audit trail; human review.";
    let failing = false;
    const fetchImpl: FetchLike = async (_url, init) => {
      /* TASK-OUTPUT-1 — a draft is checked by a second call; `sent` holds the calls that write one. */
      if (isDraftCheck(init.body)) return draftCheckAnswer();
      sent.push(init.body);
      if (failing) return { ok: false, status: 500, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => ({ id: `msg_${sent.length}`, model: MODEL, content: [{ type: "text", text: reply }], stop_reason: "end_turn", usage: { input_tokens: 900, output_tokens: 40, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } }) };
    };
    const live = () => createLiveClaudeTransport({ apiKey: "sk-fake-grant", spendBudget: createLiveSpendBudget(999), fetchImpl });
        const gate = {
      env: ENV,
      resolveOperatorEnabled: async () => true,
      authorizeDisclosure: ((d, o, m, a) => authorizeExternalAiDisclosure(d, o, m, db, a)) as NonNullable<Parameters<typeof generateHebyModelAnswer>[1]>["authorizeDisclosure"],
      recordDisclosure: ((e, d) => recordExternalAiDisclosureDecision(e, d ?? db)) as NonNullable<Parameters<typeof generateHebyModelAnswer>[1]>["recordDisclosure"],
      admitDispatch: ((input) => admitAiDispatch(input, { ...db, env: ENV })) as typeof admitAiDispatch,
      checkIdentityAddresses: (t: string | undefined, text: string) => checkTenantIdentityAddresses(t, text, db),
      recordUsage: (e: Parameters<typeof recordModelCallUsage>[0]) => recordModelCallUsage(e, db),
    };
    const repo = createDurableConversationRepository(handle.db);
    const depsFor = (ctx: TenantContext): AssignWorkDraftDeps => ({
      resolveTenant: async () => ctx,
      getDb: () => handle.db,
      grantKnowledge: knowledge,
      preparation: {
        readOverview: () => undefined,
        env: ENV,
        resolveDirectorEnabled: async () => true,
        selectTransport: () => ({ transport: live(), transportProvenance: "live" as const }),
        generate: (request: ModelGenerationRequest, d: Parameters<typeof generateHebyModelAnswer>[1]) => generateHebyModelAnswer(request, { ...d, ...gate }),
        getConversationRepo: () => repo,
        resolvePublicKnowledge: (t: Parameters<typeof resolvePublicKnowledgeEvidence>[0], q: string) => resolvePublicKnowledgeEvidence(t, q, knowledge),
        resolveWorkArtifacts: (t: TenantContext | null) => resolveWorkArtifactSource(t, deps),
        write: deps,
        read: deps,
        agentIdentity: deps,
      } as unknown as AssignWorkDraftDeps["preparation"],
    });

    const packageDeps = { ...depsFor(acme), resolveTenant: undefined } as unknown as WorkPackageDeps;
    const planDeps: CoordinationDeps = {
      ...packageDeps,
      env: ENV,
      resolveDirectorEnabled: async () => true,
      selectTransport: (() => ({ transport: live(), transportProvenance: "live" as const })) as unknown as CoordinationDeps["selectTransport"],
      generate: (request, d) => generateHebyModelAnswer(request, { ...d, ...gate }),
    };
    const reads = (workItemId: string, over: Partial<ReadWorkPackageInput> = {}) => readWorkPackage(acme, { workItemId, ...over }, packageDeps);
    const as = <S extends WorkPackageRead["status"]>(read: WorkPackageRead, status: S): Extract<WorkPackageRead, { status: S }> => {
      assert.equal(read.status, status, JSON.stringify(read));
      return read as Extract<WorkPackageRead, { status: S }>;
    };
    /* Exactly what the card sends when the person changes nothing. */
    const untouched = (pkg: WorkPackage): StartWorkPackageInput => ({
      workItemId: pkg.workItemId, agentId: pkg.agentId, roleMandateId: pkg.role?.mandateId ?? null, inputRefs: pkg.inputRefs, hours: PACKAGE_DEFAULTS.hours,
      /* One step below fails once and is revised later: three drafts asked for, two checked. */
      maxCalls: PACKAGE_DEFAULTS.maxCalls + 2, maxCostMicroUsd: PACKAGE_DEFAULTS.maxCostMicroUsd, justification: PACKAGE_REASONS.start,
      observedGrantRevision: pkg.observedGrantRevision, emptyScopeConfirmed: false, draftTitle: pkg.draftTitle, artifactType: pkg.task?.artifactType ?? PACKAGE_DEFAULTS.artifactType,
      ...(pkg.task?.intendedDestination ? { intendedDestination: pkg.task.intendedDestination } : {}), words: "",
    });
    const starts = (input: StartWorkPackageInput) => startWorkPackage(acme, input, packageDeps);
    const outcome = (r: StartWorkPackageResult): string => (r.status === "refused" ? r.reason : r.run.status === "refused" ? `run:${r.run.reason}` : r.run.status);
    const accepts = async (at: Extract<WorkPackageRead, { status: "draft" }>) => {
      if (at.draft.declaredAt === null) assert.equal((await declareWorkEvidenceReference(acme, { workItemId: at.workItemId, referent: { kind: "work-artifact", referentId: at.draft.artifactId } }, deps)).status, "recorded");
      assert.equal((await acceptArtifactRevision(acme, { artifactId: at.draft.artifactId, revisionId: at.draft.revisionId, justification: PACKAGE_REASONS.accept }, deps)).status, "reviewed");
      for (const open of at.openPermissions) assert.equal((await withdrawTaskData(acme, { workItemId: at.workItemId, agentId: open.agentId, justification: PACKAGE_REASONS.end }, { ...db, knowledge })).status, "withdrawn");
    };
    const counts = async () => [
      sent.length,
      await n("select count(*)::int n from coordination_plans"),
      await n("select count(*)::int n from coordination_plan_steps"),
      await n("select count(*)::int n from work_items"),
      await n("select count(*)::int n from agent_task_data_grants"),
      await n("select count(*)::int n from work_artifact_revisions"),
    ];
    const GOAL = "GOAL-WORDS: introduce the product to small companies.";
    const step = (over: Record<string, unknown>) => ({ title: "T", work: "product", artifactType: "operational-plan", intendedDestination: null, instruction: "I", uses: [], ...over });
    const THREE = [
      step({ title: "PLAN-TITLE-ONE feature list", work: "engineering", instruction: "PLAN-ORDER-ONE list what the product does." }),
      step({ title: "PLAN-TITLE-TWO introduction", work: "content", artifactType: "content-draft", intendedDestination: "instagram", instruction: "PLAN-ORDER-TWO write one plain post.", uses: [1] }),
      step({ title: "PLAN-TITLE-THREE first note", work: "sales", artifactType: "message-draft", instruction: "PLAN-ORDER-THREE write the first note.", uses: [2] }),
    ];
    const propose = async (steps: unknown, goal = GOAL, ctx: TenantContext | null = acme, over: Partial<CoordinationDeps> = {}) => {
      reply = typeof steps === "string" ? steps : JSON.stringify({ steps });
      return proposeCoordinationPlan(ctx, { goal }, { ...planDeps, ...over });
    };
    const reviewed = (r: PlanReviewResult): PlanReview => {
      assert.ok(r.status === "review", JSON.stringify(r));
      return r.review;
    };
    /* What the screen sends when the person changes nothing: the steps with the agents still in them, and the first package. */
    const approval = (review: PlanReview): ApprovePlanInput => {
      const start = untouched(review.first!);
      return { requestKey: review.requestKey, goal: review.goal, steps: review.steps, start };
    };
    const approve = (input: ApprovePlanInput, ctx: TenantContext | null = acme, over: Partial<CoordinationDeps> = {}) => approveCoordinationPlan(ctx, input, { ...planDeps, ...over });
    const approved = (r: ApprovePlanResult) => {
      assert.ok(r.status === "approved", JSON.stringify(r));
      return r;
    };
    const progress = async (planId: string) => {
      const r = await readCoordinationPlan(acme, planId, planDeps);
      assert.ok(r.status === "read", JSON.stringify(r));
      return r;
    };
    const unchangedBy = async (label: string, act: () => Promise<{ status: string; reason?: string }>, expected: string) => {
      const before = await counts();
      const r = await act();
      assert.equal(r.reason ?? r.status, expected, label);
      assert.deepEqual(await counts(), before, `${label}: nothing sent, nothing recorded`);
    };

    /* ═══ 1 · PROPOSING ══════════════════════════════════════════════════════════════════════════ */
    const before = await counts();
    const review = reviewed(await propose(THREE));
    assert.deepEqual(await counts(), [before[0]! + 1, ...before.slice(1)], "1: one call, nothing recorded");
    const asked = JSON.parse(sent.at(-1)!) as { messages: unknown };
    assert.ok(JSON.stringify(asked.messages).includes(GOAL), "1: the goal is what is asked");
    for (const never of ["CANARY", "Engineering Agent", "Content Agent", "Sales Agent", "Acme", product, content, sales, engineer, writer, seller]) assert.ok(!sent.at(-1)!.includes(never), `1: ${never} is not sent`);
    assert.deepEqual(review.steps.map((s) => [s.workDomainId, s.agentId]), [[product, engineer], [content, writer], [sales, seller]], "1: Hebun finds the kind of work and the agent");
    assert.equal(review.first?.agentReason, "The agent named in the plan.");
    assert.deepEqual([review.first?.agentId, review.first?.role?.text, review.first?.task?.stepNo, review.first?.task?.steps], [engineer, ENGINEER_ROLE, 1, 3], "1: the first permission is shown before approval");

    /* ═══ 2 · THE CLOSED SHAPE ═══════════════════════════════════════════════════════════════════ */
    for (const [label, answer] of [
      ["prose", "Here is a plan."],
      ["an extra key", [step({ agentId: engineer })]],
      ["seven tasks", Array.from({ length: 7 }, () => step({}))],
      ["no task", []],
      ["an unknown kind of work", [step({ work: "hacking" })]],
      ["an unknown kind of work after a known one", [step({ work: ["engineering", "hacking"] })]],
      ["an empty list of kinds", [step({ work: [] })]],
      ["a task that reads itself", [step({ uses: [1] })]],
      ["a task that reads a later one", [step({ uses: [2] }), step({})]],
      ["a destination on a plan", [step({ intendedDestination: "instagram" })]],
      ["a title of two lines", [step({ title: "a\nb" })]],
      ["an instruction that is too long", [step({ instruction: "a".repeat(601) })]],
    ] as const) {
      const [calls, ...recorded] = await counts();
      const r = await propose(answer);
      assert.equal(r.status === "refused" && r.reason, "unusable-answer", `2: ${label}`);
      assert.deepEqual(await counts(), [calls! + 1, ...recorded], `2: ${label}: nothing recorded`);
    }
    assert.equal(reviewed(await propose("```json\n" + JSON.stringify({ steps: [step({})] }) + "\n```")).steps.length, 1, "2: a fenced answer is the same answer");
    const nobody = reviewed(await propose([step({ work: "legal" }), step({ work: "content", artifactType: "content-draft" })]));
    assert.deepEqual([nobody.steps[0]!.workDomainId, nobody.steps[0]!.agentId, nobody.first], [null, null, null], "2: a kind of work the organization does not have is left to the person");
    /* TEST-2 (2026-12-28): a first task named a kind the organization does not have, so it got no agent. */
    const ranked = reviewed(await propose([step({ work: ["legal", "engineering", "content"] }), step({ work: ["legal", "finance", "people"] })]));
    assert.deepEqual([ranked.steps[0]!.agentId, ranked.first?.agentId, ranked.steps[1]!.agentId], [engineer, engineer, null], "2: the best-fitting kind the organization has is used; with none, the person picks");
    failing = true;
    const failedCall = await propose(THREE);
    failing = false;
    assert.equal(failedCall.status === "refused" && failedCall.reason, "model-failed");

    /* ═══ 3 · THREE AGENTS FROM ONE GOAL ═════════════════════════════════════════════════════════ */
    let calls = sent.length;
    reply = "FIRST-DRAFT audit trail; human review.";
    const go = approved(await approve(approval(review)));
    assert.equal(outcome(go.start), "prepared", JSON.stringify(go));
    const plan = await progress(go.planId);
    assert.deepEqual(plan.steps.map((s) => [s.title, s.agentName, s.standing]), [[THREE[0]!.title, "Engineering Agent", "draft"], [THREE[1]!.title, "Content Agent", "not-started"], [THREE[2]!.title, "Sales Agent", "not-started"]]);
    assert.equal(plan.current, plan.steps[0]!.workItemId);
    assert.deepEqual(
      await rows(`select title, declared_state from work_items where id = any($1) order by title`, [plan.steps.map((s) => s.workItemId)]),
      [...THREE].map((s) => ({ title: s.title, declared_state: "planned" })).sort((a, b) => a.title.localeCompare(b.title)),
      "3: the shown tasks are the recorded work",
    );
    const says = (index: number, order: string, name: string) => {
      const body = sent.at(-1)!;
      assert.ok(body.includes(THREE[index]!.title) && body.includes(order), `3: ${name} is told its task`);
      assert.ok(body.includes(`CANARY-ROLE-${name}`) && body.includes(PLANNED_PACKAGE_INSTRUCTION.slice(0, 60)) && (index === 1) !== body.includes("FINISHED RESULT of one task"));
      assert.ok(!body.includes("GOAL-WORDS"), "3: the goal itself does not go to an agent");
    };
    says(0, "PLAN-ORDER-ONE", "ENGINEER");
    let at = as(await reads(plan.steps[0]!.workItemId), "draft");
    assert.equal(at.draft.title, THREE[0]!.title);
    for (const [index, order, name, agentId, text] of [[1, "PLAN-ORDER-TWO", "WRITER", writer, "SECOND-DRAFT a plain introduction."], [2, "PLAN-ORDER-THREE", "SELLER", seller, "THIRD-DRAFT a sales note."]] as const) {
      const waiting = plan.steps[index]!.workItemId;
      assert.ok(at.next?.status === "ready", JSON.stringify(at.next));
      const { package: next, handoff } = at.next;
      assert.deepEqual([next.workItemId, next.agentId, next.inputRefs[0], handoff.meant, handoff.mayTravel, next.task?.missing], [waiting, agentId, handoff.ref, true, true, []], "3: the plan says who is next and what they read");
      const early = await counts();
      assert.equal(outcome(await starts(untouched(next))), "input-not-sendable", "3: a draft not accepted yet is not handed over");
      assert.deepEqual(await counts(), early);
      const handed = at.draft.content;
      await accepts(at);
      reply = text;
      assert.equal(outcome(await starts(untouched(next))), "prepared");
      assert.ok(sent.at(-1)!.includes(handed), "3: the accepted text itself travels");
      says(index, order, name);
      at = as(await reads(waiting), "draft");
    }
    assert.equal(at.next?.status, "plan-finished", "3: the last task says so");
    await accepts(at);
    assert.equal(sent.length - calls, 3, "3: three drafts, three calls");
    assert.deepEqual([(await progress(go.planId)).current, (await progress(go.planId)).steps.map((s) => s.standing)], [null, ["done", "done", "done"]]);
    assert.deepEqual(
      await rows(`select artifact_type, intended_destination from work_artifacts order by created_at desc limit 3`),
      [{ artifact_type: "message-draft", intended_destination: null }, { artifact_type: "content-draft", intended_destination: "instagram" }, { artifact_type: "operational-plan", intended_destination: null }],
    );

    /* ═══ 4 · THE SAME APPROVAL AGAIN ════════════════════════════════════════════════════════════ */
    const twice = reviewed(await propose(THREE));
    reply = "FIRST-DRAFT again.";
    const [c0, p0, s0, w0, g0] = await counts();
    const five = (await Promise.all(Array.from({ length: 5 }, () => approve(approval(twice))))).map(approved);
    assert.equal(new Set(five.map((r) => r.planId)).size, 1, "4: five at once, one plan");
    assert.equal(five.filter((r) => outcome(r.start) === "prepared").length, 1);
    assert.deepEqual((await counts()).slice(0, 5), [c0! + 1, p0! + 1, s0! + 3, w0! + 3, g0! + 1], "4: one set of tasks, one permission, one call");
    const settled = await counts();
    assert.equal(outcome(approved(await approve(approval(twice))).start), "draft-open", "4: and later");
    assert.deepEqual(await counts(), settled);

    /* The same request with other words, tasks or agents is not the same approval: it neither starts nor pretends to be recorded. */
    for (const [label, over] of [
      ["an instruction", { steps: twice.steps.map((s, i) => (i === 0 ? { ...s, instruction: "PLAN-ORDER-CHANGED" } : s)) }],
      ["one task less", { steps: twice.steps.slice(0, 2) }],
      ["the goal", { goal: `${GOAL} Changed.` }],
    ] as const)
      await unchangedBy(`4: ${label} changed after it was recorded`, () => approve({ ...approval(twice), ...over }), "already-recorded-otherwise");

    /* ═══ 4b · A PERSON CORRECTS THE AGENT'S DRAFT ═══════════════════════════════════════════════ */
    const mended = await progress(five[0]!.planId);
    const theirs = as(await reads(mended.steps[0]!.workItemId), "draft").draft;
    const written = await reviseWorkArtifact(acme, { artifactId: theirs.artifactId, content: "CORRECTED-BY-A-PERSON audit trail." }, deps);
    assert.equal(written.status, "revised", JSON.stringify(written));
    assert.equal((await progress(mended.planId)).steps[0]!.standing, "draft", "4b: a corrected draft still waits for a decision; the agent is not asked again");
    const [revision] = await rows(`select id from work_artifact_revisions where artifact_id = $1 order by revision_no desc limit 1`, [theirs.artifactId]);
    assert.equal((await acceptArtifactRevision(acme, { artifactId: theirs.artifactId, revisionId: String(revision!.id), justification: PACKAGE_REASONS.accept }, deps)).status, "reviewed");
    const moved = await progress(mended.planId);
    assert.deepEqual([moved.steps[0]!.standing, moved.current], ["done", mended.steps[1]!.workItemId], "4b: accepted, it finishes the task and the plan goes on");
    const after = as(await reads(moved.current!), "proposed").package;
    assert.deepEqual([after.task?.missing, after.inputRefs[0]?.includes(theirs.artifactId)], [[], true], "4b: and the next task reads it");
    reply = "SECOND-DRAFT from corrected text.";
    assert.equal(outcome(await starts(untouched(after))), "prepared");
    assert.ok(sent.at(-1)!.includes("CORRECTED-BY-A-PERSON"), "4b: the person's text is what travels");

    /* ═══ 5 · INTERRUPTED ════════════════════════════════════════════════════════════════════════ */
    /* The server stopped between the plan and the first permission. */
    const cut = reviewed(await propose(THREE));
    const stopped = approved(await approve({ ...approval(cut), start: { ...approval(cut).start, roleMandateId: randomUUID() } }));
    assert.equal(outcome(stopped.start), "role-changed");
    const resumed = await progress(stopped.planId);
    assert.deepEqual(resumed.steps.map((s) => s.standing), ["not-started", "not-started", "not-started"]);
    const again = as(await reads(resumed.current!), "proposed").package;
    assert.deepEqual([again.agentId, again.draftTitle, again.task?.text], [engineer, THREE[0]!.title, `Your task: ${THREE[0]!.title}\n${THREE[0]!.instruction}`], "5: the same task, the same words");
    /* The provider fails: the call is spent, the task is still the current one, and continuing says the same words. */
    failing = true;
    assert.equal(outcome(await starts(untouched(again))), "not-prepared");
    failing = false;
    assert.deepEqual((await progress(stopped.planId)).steps.map((s) => s.standing), ["started", "not-started", "not-started"]);
    const run = as(await reads(resumed.current!), "started").run;
    assert.equal(run.task?.text, again.task?.text);
    reply = "FIRST-DRAFT after a failure.";
    calls = sent.length;
    const goOn = () => continueWorkPackage(acme, { workItemId: run.workItemId, agentId: run.agentId, grantId: run.grantId, observedCalls: run.calls, draftTitle: run.draftTitle, artifactType: "operational-plan", words: "" }, packageDeps);
    const three = (await Promise.all([goOn(), goOn(), goOn()])).map(outcome);
    assert.deepEqual([three.filter((o) => o === "prepared").length, sent.length - calls], [1, 1], `5: continued once: ${three}`);
    says(0, "PLAN-ORDER-ONE", "ENGINEER");
    /* Two plans are open. Each continues with its own next task. */
    const own = as(await reads(resumed.steps[0]!.workItemId), "draft");
    assert.ok(own.next?.status === "ready" && own.next.package.workItemId === resumed.steps[1]!.workItemId, "5: the next task is this plan's");
    assert.deepEqual(own.next.works.map((w) => w.workItemId), resumed.steps.slice(1).map((s) => s.workItemId), "5: and no other work is offered in it");
    /* TASK-OUTPUT-1 — a revision is still measured by its task: the plan's words go with the person's, and it is asked for the finished result. */
    assert.equal((await declareWorkEvidenceReference(acme, { workItemId: own.workItemId, referent: { kind: "work-artifact", referentId: own.draft.artifactId } }, deps)).status, "recorded");
    const changes = await requestArtifactRevisionChanges(acme, { artifactId: own.draft.artifactId, revisionId: own.draft.revisionId, justification: "GOVERNANCE-REASON name each feature on its own line." }, deps);
    assert.ok(changes.status === "reviewed", JSON.stringify(changes));
    const revised = await reviseWorkDraft({ workItemId: own.workItemId, artifactId: own.draft.artifactId, agentId: engineer, prompt: "OWN-WORDS shorter.", expectedRevisionNo: own.draft.revisionNo, reviewBasisDecisionId: changes.decisionId }, depsFor(acme));
    assert.equal(revised.status, "prepared", JSON.stringify(revised));
    /* T2a — the Tasks screen's one read knows the plan: its words, the place of each step, and who was chosen. */
    const planTasks = await readTasks(acme, { planId: resumed.planId }, { getDb: () => handle.db });
    assert.ok(planTasks.status === "read", JSON.stringify(planTasks));
    assert.deepEqual(
      planTasks.tasks.map((task) => [task.step!.stepNo, task.workItemId, task.step!.steps, task.step!.planId, task.agent!.name]).sort((a, b) => Number(a[0]) - Number(b[0])),
      resumed.steps.map((step) => [step.stepNo, step.workItemId, resumed.steps.length, resumed.planId, step.agentName]),
    );
    const revisedFrom = sent.at(-1)!;
    assert.ok(["PLAN-ORDER-ONE", "OWN-WORDS", "FINISHED RESULT of one task"].every((words) => revisedFrom.includes(words)) && !revisedFrom.includes("GOVERNANCE-REASON"), "5: the task, the person's words, and never the recorded reason");
    /* A later task was started out of order: it is shown as started, not offered a second time. */
    const jump = as(await reads(resumed.steps[2]!.workItemId), "proposed").package;
    assert.deepEqual(jump.task?.missing, [THREE[1]!.title], "5: a draft it should read is not there, and that is said");
    assert.equal(outcome(await starts(untouched(jump))), "prepared");
    const insisted = as(await reads(resumed.steps[0]!.workItemId, { nextWorkItemId: resumed.steps[2]!.workItemId }), "draft").next;
    assert.equal(insisted?.status, "plan-open", "5: a started task is not proposed again");
    /* A task taken out of the register is passed over. */
    await handle.db.update(workItems).set({ declaredState: "complete" }).where(eq(workItems.id, resumed.steps[1]!.workItemId));
    assert.equal((await progress(stopped.planId)).steps[1]!.standing, "closed");
    /* The words could not be read: nothing is permitted without them. */
    const blind = { ...packageDeps, getDb: () => { throw new Error("down"); } } as unknown as WorkPackageDeps;
    await unchangedBy("5: an unread plan", () => startWorkPackage(acme, untouched(again), blind), "persistence-unavailable");

    /* ═══ 6 · WHO MAY, AND WHAT CHANGED ══════════════════════════════════════════════════════════ */
    const fresh = reviewed(await propose(THREE));
    const mine = approval(fresh);
    for (const [label, ctx, reason] of [["a member", member, "not-the-governance-authority"], ["nobody", null, "unauthenticated"]] as const) {
      await unchangedBy(`6: ${label} asks`, () => propose(THREE, GOAL, ctx), reason);
      await unchangedBy(`6: ${label} approves`, () => approve(mine, ctx), reason);
      await unchangedBy(`6: ${label} reviews`, () => reviewCoordinationPlan(ctx, { requestKey: fresh.requestKey, goal: GOAL, steps: fresh.steps }, planDeps), reason);
      await unchangedBy(`6: ${label} reads`, () => readCoordinationPlan(ctx, go.planId, planDeps), reason);
    }
    await unchangedBy("6: another organization reads", () => readCoordinationPlan(globex, go.planId, planDeps), "plan-unresolved");
    await unchangedBy("6: another organization approves with these agents", () => approve(mine, globex), "agent-not-eligible");
    assert.deepEqual(await listCoordinationPlans(globex, planDeps), { status: "read", plans: [] }, "6: nor are they listed");
    assert.deepEqual(await listCoordinationPlans(member, planDeps), { status: "read", plans: [] });
    const listed = await listCoordinationPlans(acme, planDeps);
    assert.ok(listed.status === "read" && listed.plans.length === 3 && listed.plans.at(-1)!.planId === go.planId);
    const unread = { resolveAuthority: async () => { throw new Error("down"); } } as unknown as Partial<CoordinationDeps>;
    await unchangedBy("6: an unread authority is not a yes", () => approve(mine, acme, unread), "persistence-unavailable");
    await unchangedBy("6: nor is the model asked", () => propose(THREE, GOAL, acme, unread), "persistence-unavailable");
    await unchangedBy("6: the model is switched off", () => propose(THREE, GOAL, acme, { resolveDirectorEnabled: async () => false }), "model-unavailable");
    await unchangedBy("6: a goal that is too short", () => propose(THREE, "short"), "invalid-goal");
    await unchangedBy("6: a goal with contact details", () => propose(THREE, `Write to ${["buyer", "outside-firm.com"].join("@")} about the product.`), "sensitive-text");
    const edited = (index: number, over: Record<string, unknown>): ApprovePlanInput => ({ ...mine, steps: fresh.steps.map((s, i) => (i === index ? { ...s, ...over } : s)) });
    await unchangedBy("6: an agent not responsible", () => approve(edited(1, { agentId: seller })), "agent-not-eligible");
    await unchangedBy("6: a task with contact details", () => approve(edited(2, { instruction: `Write to ${["buyer", "outside-firm.com"].join("@")}.` })), "sensitive-text");
    for (const [label, over] of [["no agent", { agentId: null }], ["no kind of work", { workDomainId: null }], ["no title", { title: "" }], ["content without a destination", { intendedDestination: null }], ["reading a later task", { uses: [3] }]] as const) {
      await unchangedBy(`6: ${label}`, () => approve(edited(1, over)), "invalid-plan");
    }
    await unchangedBy("6: no request key", () => approve({ ...mine, requestKey: "again" }), "invalid-plan");
    /* The person's edit is what is recorded and what the agent is told. */
    const changedReview = reviewed(await reviewCoordinationPlan(acme, { requestKey: fresh.requestKey, goal: GOAL, steps: [{ ...fresh.steps[0]!, instruction: "EDITED-ORDER say it in five lines.", workDomainId: content, agentId: engineer }] }, planDeps));
    assert.equal(changedReview.steps[0]!.agentId, writer, "6: another kind of work brings its own agent");
    reply = "EDITED-DRAFT.";
    assert.equal(outcome(approved(await approve(approval(changedReview))).start), "prepared");
    assert.ok(sent.at(-1)!.includes("EDITED-ORDER") && !sent.at(-1)!.includes("PLAN-ORDER-ONE"));

    /* ═══ 7 · ALL OR NONE, AND NEVER CHANGED ═════════════════════════════════════════════════════ */
    const broken = approval(reviewed(await propose(THREE)));
    await setup.query(`create function refuse_third() returns trigger language plpgsql as $$ begin if new.step_no = 3 then raise exception 'stopped'; end if; return new; end $$`);
    await setup.query(`create trigger refuse_third before insert on coordination_plan_steps for each row execute function refuse_third()`);
    await unchangedBy("7: the last task could not be recorded", () => approve(broken), "persistence-unavailable");
    await setup.query(`drop trigger refuse_third on coordination_plan_steps`);
    for (const table of ["coordination_plans", "coordination_plan_steps"]) {
      for (const sql of [`update ${table} set version = 2`, `delete from ${table}`, `truncate ${table} cascade`]) await assert.rejects(setup.query(sql), /insert-only/, `7: ${sql}`);
    }
    await assert.rejects(
      setup.query(`insert into coordination_plans (tenant_id, request_key, goal, approved_by_actor_type, approved_by_actor_id, approved_at) values ($1, gen_random_uuid(), 'g', 'agent', $2, now())`, [acme.tenantId, engineer]),
      /coordination_plans_human_approver_chk/,
    );
    await assert.rejects(
      setup.query(
        `insert into coordination_plan_steps (tenant_id, plan_id, step_no, work_item_id, agent_id, title, instruction, artifact_type, uses_steps)
         select $1, plan_id, 6, work_item_id, agent_id, title, instruction, 'operational-plan', '{}' from coordination_plan_steps limit 1`,
        [globex.tenantId],
      ),
      /violates foreign key/,
      "7: a task cannot point into another organization",
    );

    /* ═══ 8 · WORK NO PLAN OPENED ════════════════════════════════════════════════════════════════ */
    const [loose, looseNext] = [await work(product), await work(sales)];
    const plain = as(await reads(loose), "proposed").package;
    assert.equal(plain.task, null);
    assert.match(plain.draftTitle, /^Draft of /);
    reply = "LOOSE-DRAFT.";
    assert.equal(outcome(await starts(untouched(plain))), "prepared");
    assert.ok(!/CANARY-WORK-TITLE|Your task:/.test(sent.at(-1)!), "8: a register title still does not travel");
    const free = as(await reads(loose), "draft").next;
    assert.ok(free?.status === "ready" && free.package.workItemId === looseNext, "8: the next one is work outside every plan");
    assert.deepEqual(free.works.map((w) => w.workItemId), [looseNext, loose], "8: a plan's tasks are not offered here");
    const planned = (await progress(go.planId)).steps[1]!.workItemId;
    assert.equal(as(await reads(loose, { nextWorkItemId: planned }), "draft").next?.status, "none", "8: nor when asked for by id");
    for (const body of sent) for (const never of ["CANARY-WORK-TITLE", "PRIVATE", "UNKNOWN", "UNRATIFIED", "REJECTED", "outside-firm"]) assert.ok(!body.includes(never), `${never} never leaves`);
    assert.equal(networkCalls, 0);
    finished = true;
    console.log("heby-coordinator-1/coordination-postgres: OK");
  } finally {
    await setup.end().catch(() => {});
    await (handle as { dispose?: () => Promise<void> }).dispose?.().catch?.(() => {});
    await harness.dropDatabase();
  }
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
