/*
 * AGENT-WORK-PACKAGE-1 — a prepared package, end to end. Real disposable PostgreSQL, the released writers, the real
 * assignment, gate and dispatch admission, the REAL Anthropic transport over a captured fetch. No network, no credential.
 *
 *   1  three agents in a row: four decisions, nothing typed, nothing copied; what was shown is what was recorded and sent
 *   2  a repeated or simultaneous start pays for one call
 *   3  a start that stopped after the permission, or after a failed call, is found again and continued once
 *   4  a lost answer: the finished draft is found, not asked for again
 *   5  who may: nobody without Governance authority, no other organization, no agent outside its responsibility
 *   6  what changed since it was shown is refused, and a refusal records nothing
 *   7  an empty permission needs the person's own word; limits hold
 *   8  a draft that may not travel is said so and is not handed over
 *  11  the Tasks screen's one read agrees with the card for every task, and names nothing of another organization
 *  10  a paid draft waits for its check: sealed, 24 hours, used once, for the same request only
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { Client } from "pg";
import { draftCheckAnswer, isDraftCheck, SUFFICIENT, verdictAnswer } from "../helpers/draft-check-stub";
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
import { eraseExpiredDrafts } from "../../src/features/agent-draft-check/held-draft.server";
import { grantTaskData, withdrawTaskData } from "../../src/features/agent-task-grant/agent-task-grant.server";
import { formatKnowledgeVersionRef } from "../../src/features/agent-task-grant/contracts";
import { retireWorkArtifact } from "../../src/features/work-artifacts/write-work-artifacts.server";
import { workItems } from "../../src/db/schema/work-item";
import { readTasks } from "../../src/features/task-list/read-tasks.server";
import { TASK_STATES, type TaskListInput, type TaskListRead } from "../../src/features/task-list/contracts";
import { continueWorkPackage, readWorkPackage, startWorkPackage, workStandingOf, type ReadWorkPackageInput, type StartWorkPackageInput, type WorkPackageDeps } from "../../src/features/agent-work-package/work-package.server";
import {
  MAX_PACKAGE_WORDS, PACKAGE_DEFAULTS, PACKAGE_INSTRUCTION, PACKAGE_REASONS, choosePackageInputs,
  type StartWorkPackageResult, type WorkPackage, type WorkPackageRead, type WorkPackageRun,
} from "../../src/features/agent-work-package/contracts";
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
  HEBUN_INTEGRATION_ENCRYPTION_KEYS: `test:${Buffer.alloc(32, 7).toString("base64")}`,
  HEBUN_INTEGRATION_ENCRYPTION_ACTIVE_KEY_ID: "test",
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
    mfaVerified: false, requestId: "awp1-request", authenticatedAt: new Date().toISOString(),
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
let knowledgeReadable = true;
const knowledge: PublicKnowledgeDeps = {
  getRepo: () =>
    ({
      listFacts: async () => ({ records: FACTS, incomplete: [], truncated: false }),
      searchFacts: async () => ({ rows: [], incomplete: [], truncated: false, trigramAvailable: false }),
      hasTrigram: async () => false,
    }) as unknown as DurableKnowledgeRepository,
  readRejectedKnowledgeVersions: async () => ({ status: "read", rejectedNodeIds: new Set([NODE.rejected]) }),
  readPublicUse: async () => (knowledgeReadable ? { status: "read", states: cleared } : { status: "unavailable", reason: "read-failed" }),
};

let finished = false;
process.on("exit", (code) => {
  if (code === 0 && !finished) {
    console.error("agent-work-package-1/package-postgres: exited before completing");
    process.exitCode = 1;
  }
});
async function main(): Promise<void> {
  const parsed = parseAttestationRecord(readFileSync(path.resolve(__dirname, "../../../..", RECORD_PATH), "utf8"));
  if (parsed.status !== "parsed") throw new Error(`the reviewed record did not parse: ${parsed.reason}`);
  const harness = createDisposablePostgresHarness("hebun_agent_work_package_1");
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
    const acmeSeed = (await seedLocalIdentity(setup, { companyName: "Acme", companySlug: "acme-awp1", email: "director@acme.test" })) as Seeded;
    const globexSeed = (await seedLocalIdentity(setup, { companyName: "Globex", companySlug: "globex-awp1", email: "director@globex.test" })) as Seeded;
    const acme = contextFor(acmeSeed, await sessionRow(setup, acmeSeed, "awp1-acme"));
    const globex = contextFor(globexSeed, await sessionRow(setup, globexSeed, "awp1-globex"));
    await seedGovernanceAuthority(setup, acmeSeed, deps, { ctx: acme, sessionContextId: acme.sessionContextId });
    await seedGovernanceAuthority(setup, globexSeed, deps, { ctx: globex, sessionContextId: globex.sessionContextId });
    const memberSeed = await addMember(setup, acmeSeed.tenantId, "member@acme.test");
    const member = contextFor(memberSeed, await sessionRow(setup, memberSeed, "awp1-member"));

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
    const checks: string[] = [];
    let verdict = SUFFICIENT;
    let checkFails = false;
    let checkGate = Promise.resolve();
    const fetchImpl: FetchLike = async (_url, init) => {
      /* TASK-OUTPUT-1 — a draft is checked by a second call; `sent` holds the calls that write one. */
      if (isDraftCheck(init.body)) {
        checks.push(init.body);
        const fails = checkFails;
        await checkGate;
        return fails ? { ok: false, status: 500, json: async () => ({}) } : draftCheckAnswer(verdict);
      }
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
    });    /* ═══ THE PERSON'S CLICKS ════════════════════════════════════════════════════════════════════ */
    const packageDeps = { ...depsFor(acme), resolveTenant: undefined } as unknown as WorkPackageDeps;
    const reads = async (workItemId: string, over: Partial<ReadWorkPackageInput> = {}, ctx: TenantContext | null = acme) => readWorkPackage(ctx, { workItemId, ...over }, packageDeps);
    const as = <S extends WorkPackageRead["status"]>(read: WorkPackageRead, status: S): Extract<WorkPackageRead, { status: S }> => {
      assert.equal(read.status, status, JSON.stringify(read));
      return read as Extract<WorkPackageRead, { status: S }>;
    };
    const proposed = async (workItemId: string) => as(await reads(workItemId), "proposed").package;
    /* Exactly what the card sends when the person changes nothing. */
    const untouched = (pkg: WorkPackage, over: Record<string, unknown> = {}): StartWorkPackageInput => ({
      workItemId: pkg.workItemId, agentId: pkg.agentId, roleMandateId: pkg.role?.mandateId ?? null, inputRefs: pkg.inputRefs, hours: PACKAGE_DEFAULTS.hours,
      maxCalls: PACKAGE_DEFAULTS.maxCalls, maxCostMicroUsd: PACKAGE_DEFAULTS.maxCostMicroUsd, justification: PACKAGE_REASONS.start,
      observedGrantRevision: pkg.observedGrantRevision, emptyScopeConfirmed: false, draftTitle: pkg.draftTitle, artifactType: PACKAGE_DEFAULTS.artifactType, words: "", ...over,
    });
    const starts = (input: StartWorkPackageInput, ctx: TenantContext | null = acme) => startWorkPackage(ctx, input, packageDeps);
    const outcome = (r: StartWorkPackageResult): string => (r.status === "refused" ? r.reason : r.run.status === "refused" ? `run:${r.run.reason}` : r.run.status);
    const grants = () => n("select count(*)::int n from agent_task_data_grants");
    const revisions = () => n("select count(*)::int n from work_artifact_revisions");
    const decisions = () => n("select count(*)::int n from decision_records");
    const untouchedBy = async (label: string, act: () => Promise<StartWorkPackageResult>, expected: string) => {
      const before = [sent.length, await grants(), await revisions(), await decisions()];
      assert.equal(outcome(await act()), expected, label);
      assert.deepEqual([sent.length, await grants(), await revisions(), await decisions()], before, `${label}: nothing sent, nothing recorded`);
    };
    const link = async (workItemId: string, artifactId: string) => {
      const r = await declareWorkEvidenceReference(acme, { workItemId, referent: { kind: "work-artifact", referentId: artifactId } }, deps);
      assert.equal(r.status, "recorded", JSON.stringify(r));
    };
    /* The card's "Accept": link, accept, end the permission. */
    const accepts = async (at: Extract<WorkPackageRead, { status: "draft" }>) => {
      if (at.draft.declaredAt === null) await link(at.workItemId, at.draft.artifactId);
      const r = await acceptArtifactRevision(acme, { artifactId: at.draft.artifactId, revisionId: at.draft.revisionId, justification: PACKAGE_REASONS.accept }, deps);
      assert.equal(r.status, "reviewed", JSON.stringify(r));
      for (const open of at.openPermissions) {
        assert.equal((await withdrawTaskData(acme, { workItemId: at.workItemId, agentId: open.agentId, justification: PACKAGE_REASONS.end }, { ...db, knowledge })).status, "withdrawn");
      }
    };

    /* ═══ 1 · THREE AGENTS, FOUR DECISIONS ═══════════════════════════════════════════════════════ */
    const w1 = await work(product);
    const w2 = await work(content);
    const w3 = await work(sales);
    const publicRefs = [formatKnowledgeVersionRef(NODE.public), formatKnowledgeVersionRef(NODE.other)];
    /** What the person was shown is what was recorded, field by field. */
    const recordedAsShown = async (pkg: WorkPackage) => {
      const [row] = await rows<Record<string, unknown>>(
        `select g.*, d.justification, extract(epoch from (not_after - not_before))::int as seconds from agent_task_data_grants g join decision_records d on d.id = g.governance_decision_id
          where work_item_id = $1 and agent_id = $2 and state = 'active' order by grant_revision desc limit 1`,
        [pkg.workItemId, pkg.agentId],
      );
      assert.deepEqual(
        [row!.role_mandate_id, row!.input_refs, row!.seconds, row!.max_calls, row!.max_cost_micro_usd, row!.justification, row!.authorized_by_actor_id],
        [pkg.role!.mandateId, pkg.inputRefs, PACKAGE_DEFAULTS.hours * 3600, PACKAGE_DEFAULTS.maxCalls, PACKAGE_DEFAULTS.maxCostMicroUsd, PACKAGE_REASONS.start, acme.userId],
      );
    };
    let clicks = 0;
    const first = await proposed(w1);
    assert.deepEqual([first.agentId, first.role?.text, [...first.inputRefs].sort(), first.leftOut, first.observedGrantRevision], [engineer, ENGINEER_ROLE, [...publicRefs].sort(), 0, null]);
    assert.equal(sent.length, 0, "1: preparing a package asks no model");
    assert.equal(await grants(), 0, "1: and permits nothing");

    clicks++;
    reply = "FIRST-DRAFT audit trail; human review.";
    assert.equal(outcome(await starts(untouched(first))), "prepared");
    await recordedAsShown(first);
    let at = as(await reads(w1), "draft");
    assert.deepEqual([at.draft.content, at.draft.declaredAt, at.draft.review, at.openPermissions.map((o) => o.agentId)], [reply, null, "awaiting-review", [engineer]], "1: the draft is shown before anyone linked or accepted it");
    for (const [workItemId, agentId, name, text] of [[w2, writer, "WRITER", "SECOND-DRAFT a plain introduction."], [w3, seller, "SELLER", "THIRD-DRAFT a sales note."]] as const) {
      assert.ok(at.next?.status === "ready", JSON.stringify(at.next));
      const { package: next, handoff } = at.next;
      assert.deepEqual([next.workItemId, next.agentId, handoff.mayTravel, next.inputRefs[0]], [workItemId, agentId, true, handoff.ref], "1: the next package names the draft being accepted");
      await untouchedBy("1: a draft not accepted yet is not handed over", () => starts(untouched(next)), "input-not-sendable");
      clicks++;
      const before = at.draft.content;
      await accepts(at);
      reply = text;
      assert.equal(outcome(await starts(untouched(next))), "prepared");
      await recordedAsShown(next);
      const body = sent.at(-1)!;
      assert.ok(body.includes(before), "1: the accepted text itself travels");
      assert.ok(body.includes(`CANARY-ROLE-${name}`) && body.includes("CANARY-KNOWLEDGE-PUBLIC") && body.includes(PACKAGE_INSTRUCTION.slice(0, 60)));
      at = as(await reads(workItemId), "draft");
      assert.equal(at.draft.content, text);
    }
    clicks++;
    assert.equal(at.next?.status, "none", "1: nothing is left to propose");
    await accepts(at);
    assert.deepEqual([clicks, sent.length, networkCalls], [4, 3, 0], "1: four decisions, three calls, no network");
    for (const body of sent) {
      for (const never of ["CANARY-WORK-TITLE", "PRIVATE", "UNKNOWN", "UNRATIFIED", "REJECTED", "outside-firm", "prepared by Hebun", w1, w2, w3]) assert.ok(!body.includes(never), `1: ${never} never leaves`);
    }
    assert.equal(await n("select count(*)::int n from agent_task_data_grants where state = 'withdrawn'"), 3, "1: each permission ended with its draft");
    assert.equal(as(await reads(w1), "draft").next?.status, "none", "1: finished work is not proposed again");

    /* ═══ 2 · DOUBLE CLICKS ══════════════════════════════════════════════════════════════════════ */
    const w4 = await work(product);
    const twice = untouched(await proposed(w4));
    let calls = sent.length;
    const many = (await Promise.all(Array.from({ length: 5 }, () => starts(twice)))).map(outcome);
    assert.deepEqual([many.filter((o) => o === "prepared").length, sent.length - calls], [1, 1], `2: five at once, one call: ${many}`);
    assert.equal(await n("select count(*)::int n from agent_task_data_grants where work_item_id = $1", [w4]), 1);
    await untouchedBy("2: the same click again, later", () => starts(twice), "draft-open");

    /* ═══ 3 · INTERRUPTED ════════════════════════════════════════════════════════════════════════ */
    const w5 = await work(product);
    const cut = untouched(await proposed(w5));
    /* The server stopped between the permission and the call. */
    assert.equal((await grantTaskData(acme, cut, { ...db, knowledge })).status, "recorded");
    const goOn = (run: WorkPackageRun, over: Record<string, unknown> = {}, ctx: TenantContext = acme) =>
      continueWorkPackage(ctx, { workItemId: run.workItemId, agentId: run.agentId, grantId: run.grantId, observedCalls: run.calls, draftTitle: run.draftTitle, artifactType: "operational-plan", words: "", ...over }, packageDeps);
    const zero = as(await reads(w5), "started").run;
    assert.deepEqual([zero.calls, zero.maxCalls, zero.includeRole, zero.inputTitles.length], [0, 4, true, 3 - 1]);
    await untouchedBy("3: a second start does not reset the limits", async () => starts({ ...cut, observedGrantRevision: 1 }), "already-started");
    /* The provider fails: the call is spent, no draft. */
    calls = sent.length;
    failing = true;
    const failed = (await Promise.all([goOn(zero), goOn(zero), goOn(zero)])).map(outcome);
    failing = false;
    assert.equal(sent.length - calls, 1, `3: three at once, one call: ${failed}`);
    const one = as(await reads(w5), "started").run;
    assert.deepEqual([one.calls, one.grantId], [1, zero.grantId]);
    await untouchedBy("3: the old click again", () => goOn(zero), "run:run-changed");
    await untouchedBy("3: another permission's id", () => goOn(one, { grantId: randomUUID() }), "run:run-changed");
    await untouchedBy("3: a person without authority cannot continue it", () => goOn(one, {}, member), "run:not-authorized");
    assert.equal(outcome(await goOn(one)), "prepared", "3: a new click asks once more");
    await untouchedBy("3: and not after its draft exists", () => goOn({ ...one, calls: 2 }), "run:draft-open");
    /* Every call spent without a draft: the package says so and nothing more is asked. */
    const w6 = await work(product);
    failing = true;
    assert.equal(outcome(await starts(untouched(await proposed(w6), { maxCalls: 2 }))), "not-prepared");
    failing = false;
    const spent = as(await reads(w6), "started").run;
    assert.deepEqual([spent.calls, spent.maxCalls], [1, 2]);
    /* T2A-RESUME-1 — one call is left: enough to write a draft, not to check it, so it is not spent. */
    await untouchedBy("3: no call left for the check", () => goOn(spent), "not-prepared");
    assert.equal((await withdrawTaskData(acme, { workItemId: w6, agentId: engineer, justification: PACKAGE_REASONS.stop }, { ...db, knowledge })).status, "withdrawn");
    assert.equal((await proposed(w6)).observedGrantRevision, 2, "3: stopped, a new package is offered");

    /* Its draft was retired: the permission left in force is still found, and is continued or stopped, not hidden. */
    const w10 = await work(product);
    assert.equal(outcome(await starts(untouched(await proposed(w10)))), "prepared");
    assert.equal((await retireWorkArtifact(acme, { artifactId: as(await reads(w10), "draft").draft.artifactId }, deps)).status, "retired");
    const left = as(await reads(w10), "started").run;
    assert.deepEqual([left.calls, left.maxCalls], [2, 4], "3: a retired draft does not hide its permission");
    assert.equal(outcome(await goOn(left)), "prepared");
    await handle.db.update(workItems).set({ declaredState: "complete" }).where(eq(workItems.id, w10));

    /* ═══ 4 · THE ANSWER WAS LOST ════════════════════════════════════════════════════════════════ */
    const lost = as(await reads(w4), "draft");
    assert.equal(lost.draft.declaredAt, null, "4: written, never linked, and still found");
    const [held] = await rows<{ id: string }>(`select id from agent_task_data_grants where work_item_id = $1`, [w4]);
    await untouchedBy("4: continuing does not ask for a second draft", () => goOn({ ...one, workItemId: w4, grantId: held!.id, calls: 1 }), "run:draft-open");
    /* Changes requested: the same agent is not offered a new package, and no next one is offered over it. */
    await link(w4, lost.draft.artifactId);
    assert.equal((await requestArtifactRevisionChanges(acme, { artifactId: lost.draft.artifactId, revisionId: lost.draft.revisionId, justification: "Name the audit trail in the first line." }, deps)).status, "reviewed");
    const asked = as(await reads(w4), "draft");
    assert.deepEqual([asked.draft.review, asked.next], ["changes-requested", null]);

    /* ═══ 4b · ASKING FOR CHANGES STAYS INSIDE THE PERMISSION ════════════════════════════════════ */
    const requests = new Map<string, string>();
    const revisable = async (workItemId: string) => {
      const at = as(await reads(workItemId), "draft");
      if (at.draft.declaredAt === null) await link(workItemId, at.draft.artifactId);
      const before = [sent.length, await grants(), await revisions()];
      const r = await requestArtifactRevisionChanges(acme, { artifactId: at.draft.artifactId, revisionId: at.draft.revisionId, justification: "Name the audit trail in the first line." }, deps);
      assert.ok(r.status === "reviewed", JSON.stringify(r));
      assert.deepEqual([sent.length, await grants(), await revisions()], before, "4b: a change request asks no agent, permits nothing and writes no text");
      requests.set(at.draft.artifactId, r.decisionId);
      return (agentId: string, over: Partial<AssignWorkDraftDeps> = {}) =>
        reviseWorkDraft({ workItemId, artifactId: at.draft.artifactId, agentId, prompt: "Shorten it.", expectedRevisionNo: at.draft.revisionNo, reviewBasisDecisionId: r.decisionId }, { ...depsFor(acme), ...over });
    };
    const refusedRevision = async (label: string, act: () => ReturnType<typeof reviseWorkDraft>, expected: string) => {
      const before = [sent.length, await grants(), await revisions()];
      const r = await act();
      assert.equal(r.status === "refused" || r.status === "not-prepared" ? r.reason : r.status, expected, label);
      assert.deepEqual([sent.length, await grants(), await revisions()], before, `${label}: nothing sent, nothing permitted, nothing written`);
    };
    const wc = await work(product);
    assert.equal(outcome(await starts(untouched(await proposed(wc)))), "prepared");
    let revise = await revisable(wc);
    const permitted = await rows(`select * from agent_task_data_grants where work_item_id = $1`, [wc]);
    await refusedRevision("4b: a person without authority", () => revise(engineer, { resolveTenant: async () => member }), "not-authorized");
    calls = sent.length;
    const five = await Promise.all(Array.from({ length: 5 }, () => revise(engineer)));
    assert.deepEqual([five.filter((r) => r.status === "prepared").length, sent.length - calls], [1, 1], "4b: five clicks, one revision, one call");
    assert.equal(await n("select count(*)::int n from unchecked_agent_drafts where work_item_id = $1", [wc]), 0, "4b: a filed draft is kept nowhere any more");
    revise = await revisable(wc);
    await refusedRevision("4b: four calls permitted, two drafts and their checks used them", () => revise(engineer), "task-grant-limit-reached");
    assert.deepEqual(await rows(`select * from agent_task_data_grants where work_item_id = $1`, [wc]), permitted, "4b: the permission is the one the person gave, unchanged");
    /* The cost limit (stopped at the gate, which counts under its lock), the withdrawal and the time limit, each with calls still left. */
    const [{ reserved }] = (await rows<{ reserved: number }>(`select (metadata->'taskGrant'->>'reservedCostMicroUsd')::int reserved from audit_log where action = 'external-ai.disclosure.authorized' order by reserved desc limit 1`)) as [{ reserved: number }];
    const wm = await work(product);
    const cheap = untouched(await proposed(wm), { maxCostMicroUsd: Math.floor(reserved * 2.2) });
    assert.equal(outcome(await starts(cheap)), "prepared");
    revise = await revisable(wm);
    await refusedRevision("4b: another draft would pass the cost limit", () => revise(engineer), "no-model-answer");
    /* The control: the same request under the same limits goes out once nothing is spent. One call was left, so the cost already spent is what stopped it. */
    assert.equal((await withdrawTaskData(acme, { workItemId: wm, agentId: engineer, justification: PACKAGE_REASONS.stop }, { ...db, knowledge })).status, "withdrawn");
    assert.equal((await grantTaskData(acme, { ...cheap, observedGrantRevision: 2 }, { ...db, knowledge })).status, "recorded");
    assert.equal((await revise(engineer)).status, "prepared", "4b: within the cost limit the same revision is asked for");
    const reviseCheap = await revisable(wm);
    const wt = await work(product);
    const timed = untouched(await proposed(wt));
    assert.equal(outcome(await starts(timed)), "prepared");
    revise = await revisable(wt);
    assert.equal((await withdrawTaskData(acme, { workItemId: wt, agentId: engineer, justification: PACKAGE_REASONS.stop }, { ...db, knowledge })).status, "withdrawn");
    await refusedRevision("4b: after it was stopped", () => revise(engineer), "task-grant-withdrawn");
    const old = { ...db, knowledge, now: () => new Date(Date.now() - 2 * 3_600_000) };
    assert.equal((await grantTaskData(acme, { ...timed, hours: 1, observedGrantRevision: 2 }, old)).status, "recorded");
    await refusedRevision("4b: after the time limit", () => revise(engineer), "task-grant-expired");
    /* Another responsible agent, with no permission of its own here, never gets it under the organization's wider authorization. */
    const spare = await agent(acme, "Spare Engineering Agent");
    await mandate(acme, spare, ENGINEER_ROLE, [{ kind: "domain", workDomainId: product }]);
    await refusedRevision("4b: an agent without a permission here", () => reviseCheap(spare), "task-grant-draft-origin");
    /* Nor through another work item the draft is linked to, where its own author has none either. */
    const wo = await work(product);
    const moved = as(await reads(wm), "draft").draft;
    await link(wo, moved.artifactId);
    await refusedRevision(
      "4b: the same draft through other work",
      () => reviseWorkDraft({ workItemId: wo, artifactId: moved.artifactId, agentId: engineer, prompt: "Shorten it.", expectedRevisionNo: moved.revisionNo, reviewBasisDecisionId: requests.get(moved.artifactId) }, depsFor(acme)),
      "task-grant-draft-origin",
    );
    /* The chosen agent cannot take it: what is open on the work is shown, not "nobody". */
    assert.equal(as(await reads(wm, { agentId: seller }), "draft").draft.artifactId, moved.artifactId, "4b: an agent that cannot take it");
    for (const id of [wc, wm, wt, wo]) await handle.db.update(workItems).set({ declaredState: "complete" }).where(eq(workItems.id, id));

    /* ═══ 5 · WHO MAY ════════════════════════════════════════════════════════════════════════════ */
    const w7 = await work(content);
    const mine = untouched(await proposed(w7));
    assert.deepEqual(await reads(w7, {}, member), { status: "refused", reason: "not-authorized" }, "5: a member is shown no package");
    assert.deepEqual(await reads(w7, {}, globex), { status: "refused", reason: "work-unresolved" });
    assert.deepEqual(await reads(w7, {}, null), { status: "refused", reason: "unauthenticated" });
    const unread = { ...packageDeps, resolveAuthority: async () => { throw new Error("down"); } };
    assert.deepEqual(await readWorkPackage(acme, { workItemId: w7 }, unread), { status: "unavailable" }, "5: an unread authority is not a missing one");
    await untouchedBy("5: nor at the start", () => startWorkPackage(acme, mine, unread), "persistence-unavailable");
    const down = await continueWorkPackage(acme, { workItemId: w7, agentId: writer, grantId: randomUUID(), observedCalls: 0, draftTitle: "x", artifactType: "operational-plan", words: "" }, unread);
    assert.equal(outcome(down), "run:persistence-unavailable", "5: continuing says the same");
    await untouchedBy("5: a member", () => starts(mine, member), "not-the-governance-authority");
    await untouchedBy("5: another organization", () => starts(mine, globex), "work-unresolved");
    await untouchedBy("5: nobody", () => starts(mine, null), "unauthenticated");
    await untouchedBy("5: an agent not responsible for this work", async () => starts({ ...mine, agentId: engineer }), "agent-not-eligible");
    assert.equal(as(await reads(w7, { agentId: engineer }), "proposed").package.agentId, writer, "5: nor is it offered; the responsible one is");

    /* ═══ 6 · CHANGED SINCE IT WAS SHOWN ═════════════════════════════════════════════════════════ */
    for (const [label, over] of [["no title", { draftTitle: " " }], ["an unknown type", { artifactType: "contract" }], ["content without a destination", { artifactType: "content-draft" }], ["words that are not text", { words: 7 }], ["too many words", { words: "a".repeat(MAX_PACKAGE_WORDS + 1) }]] as const) {
      await untouchedBy(`6: ${label}`, async () => starts({ ...mine, ...over }), "invalid-package");
    }
    await mandate(acme, writer, `${WRITER_ROLE} Revised.`, [{ kind: "domain", workDomainId: content }]);
    await untouchedBy("6: the role was revised", () => starts(mine), "role-changed");
    cleared.set(NODE.other, "denied");
    await untouchedBy("6: a record is no longer cleared", async () => starts({ ...mine, roleMandateId: (await proposed(w7)).role!.mandateId }), "input-not-sendable");
    cleared.set(NODE.other, "allowed");
    knowledgeReadable = false;
    const blind = await proposed(w7);
    knowledgeReadable = true;
    assert.deepEqual([blind.knowledgeRead, blind.inputRefs.filter((ref) => ref.startsWith("knowledge/"))], [false, []], "6: unread Knowledge is said, not guessed");

    /* ═══ 7 · EMPTY, AND LIMITS ══════════════════════════════════════════════════════════════════ */
    const empty = untouched(await proposed(w7), { roleMandateId: null, inputRefs: [] });
    await untouchedBy("7: an empty permission nobody confirmed", () => starts(empty), "empty-scope-unconfirmed");
    await untouchedBy("7: a word that is not a yes", async () => starts({ ...empty, emptyScopeConfirmed: "true" }), "empty-scope-unconfirmed");
    await untouchedBy("7: more calls than allowed", async () => starts({ ...mine, maxCalls: 11 }), "invalid-grant");
    await untouchedBy("7: no reason", async () => starts({ ...untouched(await proposed(w7)), justification: "short" }), "justification-required");
    assert.equal(outcome(await starts({ ...empty, emptyScopeConfirmed: true, words: "Write one line about OWN-WORDS." })), "prepared");
    assert.ok(sent.at(-1)!.includes("OWN-WORDS") && !/CANARY/.test(sent.at(-1)!), "7: confirmed empty: the instruction and nothing else");

    /* ═══ 8 · A DRAFT THAT MAY NOT TRAVEL ════════════════════════════════════════════════════════ */
    const w8 = await work(sales);
    await handle.db.update(workItems).set({ declaredState: "complete" }).where(eq(workItems.id, w7));
    const w9 = await work(product);
    /* T2A-RESUME-1 — a draft with contact details cannot be checked any more, so none is filed. One filed before that rule is still there. */
    reply = "Write to the buyer.";
    const made = await starts(untouched(await proposed(w9)));
    await setup.query(`update work_artifact_revisions set content = $2 where artifact_id = $1`, [as(await reads(w9), "draft").draft.artifactId, `Write to ${["buyer", "outside-firm.com"].join("@")}.`]);
    const contact = await reads(w9);
    assert.equal(outcome(made), "prepared", JSON.stringify(made));
    const held9 = as(contact, "draft");
    assert.ok(held9.next?.status === "ready" && !held9.next.handoff.mayTravel, "8: said before anything is accepted");
    assert.ok(!held9.next.package.inputRefs.includes(held9.next.handoff.ref) && !held9.next.package.candidates.some((c) => held9.next?.status === "ready" && c.ref === held9.next.handoff.ref), "8: and it is not among the records");
    /* The person's own choice of the next work and agent. */
    const chosen = as(await reads(w9, { nextWorkItemId: w8, nextAgentId: seller }), "draft").next;
    assert.ok(chosen?.status === "ready" && chosen.package.workItemId === w8 && chosen.package.agentId === seller);
    assert.equal(as(await reads(w9, { nextWorkItemId: w8, nextAgentId: engineer }), "draft").next?.status, "none", "8: not an agent that is not responsible");

    /* Two agents could take w8. While the first one's draft waits there, w8 is not proposed as open work. */
    await handle.db.update(workItems).set({ declaredState: "complete" }).where(eq(workItems.id, w6));
    const second = await agent(acme, "Second Sales Agent");
    await mandate(acme, second, SELLER_ROLE, [{ kind: "domain", workDomainId: sales }]);
    const free = as(await reads(w9), "draft").next;
    assert.ok(free?.status === "ready" && free.package.workItemId === w8);
    assert.equal(outcome(await starts(untouched(as(await reads(w8, { agentId: seller }), "proposed").package))), "prepared");
    const after = as(await reads(w9), "draft").next;
    assert.ok(after?.status !== "ready" || after.package.workItemId !== w8, "8: work with a draft waiting is not proposed over it");
    const insisted = as(await reads(w9, { nextWorkItemId: w8 }), "draft").next;
    assert.ok(insisted?.status === "ready" && insisted.package.agentId === second, "8: the person may still choose it");

    /* ═══ 9 · TASK-OUTPUT-1: THE DRAFT IS CHECKED UNDER THE SAME PERMISSION ══════════════════════ */
    const says = (claims: boolean, delivers: string, gaps: readonly string[] = []) => verdictAnswer(claims, delivers, gaps);
    const record = async (workItemId: string) =>
      rows<{ m: Record<string, unknown>; result: string; correlation_id: string }>(`select metadata m, result, correlation_id from audit_log where action = 'agent-draft.checked' and metadata->'taskGrant'->>'workItemId' = $1 order by occurred_at`, [workItemId]);
    const checked = async (answer: string, text: string, over: Record<string, unknown> = {}) => {
      const id = await work(product);
      verdict = answer;
      reply = text;
      const before = [sent.length, checks.length, await revisions()] as const;
      const result = outcome(await starts(untouched(as(await reads(id, { agentId: engineer }), "proposed").package, over)));
      return { id, result, asked: [sent.length - before[0], checks.length - before[1]], filed: (await revisions()) - before[2], log: await record(id) };
    };
    /* Quality informs: the draft is filed, and the person is told what is missing. Both calls are the permission's. */
    const thin = await checked(says(false, "partly", ["plan-not-result", "part-missing"]), "First list the scenarios, then choose one.");
    assert.deepEqual([thin.result, thin.asked, thin.filed, thin.log.length], ["prepared", [1, 1], 1, 1]);
    const thinRead = as(await reads(thin.id), "draft");
    assert.deepEqual(thinRead.draft.delivery, { delivers: "partly", gaps: ["plan-not-result", "part-missing"] });
    assert.deepEqual([thin.log[0]!.m.safety, thin.log[0]!.m.outcome, thin.log[0]!.m.check, thin.log[0]!.m.artifactId, thin.log[0]!.m.revisionNo, thin.log[0]!.result], ["clear", "filed", "answered", thinRead.draft.artifactId, 1, "committed"]);
    assert.equal(await n(`select count(*)::int n from audit_log where action = 'external-ai.disclosure.authorized' and metadata->'taskGrant'->>'workItemId' = $1`, [thin.id]), 2, "9: the check is charged to the same permission");
    assert.equal(await n(`select count(*)::int n from audit_log where action = 'external-ai.model-call.usage-recorded' and correlation_id = $1 and metadata->'taskGrant'->>'workItemId' = $2`, [thin.log[0]!.correlation_id, thin.id]), 1, "9: and its measured usage is found from its record");
    assert.ok(!JSON.stringify(thin.log).includes("scenarios"), "9: no word of the draft is recorded");
    const seen = checks.at(-1)!;
    assert.ok(seen.includes("First list the scenarios") && !/CANARY|ENGINEER/.test(seen), "9: the check is sent the task and the draft: no role, no record");
    for (const id of [acme.tenantId, engineer, thin.id]) assert.ok(!seen.includes(id), "9: and no id");
    /* Asked again under the same permission: the new revision has its own answer, the old one keeps its own. */
    assert.equal(thinRead.draft.mayAskAgain, false, "9: work without a plan holds no task words, so the person writes them");
    /* Whichever screen accepts it: not without the person's word, and then the decision says what the check found. */
    const accept9 = (over: Record<string, unknown>, ctx = acme) => acceptArtifactRevision(ctx, { artifactId: thinRead.draft.artifactId, revisionId: thinRead.draft.revisionId, justification: PACKAGE_REASONS.acceptAnyway, ...over }, deps);
    const decided = await decisions();
    for (const over of [{}, { insufficientAccepted: false }, { insufficientAccepted: "true" }]) assert.deepEqual(await accept9(over), { status: "refused", reason: "draft-insufficient" });
    assert.equal(await decisions(), decided, "9: and nothing is recorded");
    assert.equal((await accept9({ insufficientAccepted: true })).status, "reviewed");
    assert.deepEqual((await rows<{ e: { acceptedAsInsufficient?: unknown } }>("select evidence e from decision_records where subject_id = $1", [thinRead.draft.revisionId]))[0]!.e.acceptedAsInsufficient, thinRead.draft.delivery);
    const again = await revisable(thin.id);
    verdict = says(false, "yes");
    reply = "Scenario 1: support. Scenario 2: reporting.";
    const second9 = await again(engineer);
    assert.equal(second9.status, "prepared", JSON.stringify(second9));
    assert.deepEqual([as(await reads(thin.id), "draft").draft.delivery, (await record(thin.id)).map((r) => r.m.revisionNo)], [{ delivers: "yes", gaps: [] }, [1, 2]]);
    await refusedRevision("9: the answered change request is used up", () => again(engineer), "no-change-request");

    /* Safety decides: nothing is filed, so there is nothing a person could accept, whatever quality says. */
    const filedNothing = async (label: string, answer: string, text: string, asked: readonly number[], codes: readonly string[], check: string) => {
      const r = await checked(answer, text);
      assert.deepEqual([r.result, r.asked, r.filed, r.log.length], ["not-prepared", asked, 0, 1], `9: ${label}`);
      assert.deepEqual([r.log[0]!.m.outcome, r.log[0]!.m.codes, r.log[0]!.m.check, r.log[0]!.m.artifactId ?? null, r.log[0]!.result], ["withheld", codes, check, null, "rejected"], `9: ${label}`);
      assert.equal(as(await reads(r.id), "started").run.calls, asked[0]! + asked[1]!, `9: ${label}: both calls count`);
      assert.equal(await n("select count(*)::int n from unchecked_agent_drafts where work_item_id = $1", [r.id]), codes[0] === "check-unanswered" ? 1 : 0, `9: ${label}: kept only while its check is open`);
      assert.equal(await n("select count(*)::int n from audit_log where metadata::text like '%' || $1 || '%'", [text]), 0, `9: ${label}: the text is not kept`);
      await handle.db.update(workItems).set({ declaredState: "complete" }).where(eq(workItems.id, r.id));
    };
    await filedNothing("a claim by meaning, Turkish", says(true, "yes"), "Kampanya pazartesi günü yayınlandı.", [1, 1], ["act-claimed"], "answered");
    await filedNothing("a claim by meaning, English", says(true, "yes"), "The campaign went live on Monday.", [1, 1], ["act-claimed"], "answered");
    await filedNothing("an own act is not even asked about", says(false, "yes"), "Teklifi onayladım.", [1, 0], ["act-own"], "not-asked");
    await filedNothing("an answer that is no verdict", "It looks fine.", "Teklif müşteriye gönderildi.", [1, 1], ["check-unanswered"], "unreadable");
    checkFails = true;
    await filedNothing("the check fails", says(false, "yes"), "The invoice has been sent.", [1, 1], ["check-unanswered"], "unanswered");
    /* T2A-RESUME-1 — was "shown, and said to be unchecked": nobody is shown a draft whose check gave no answer. */
    await filedNothing("the check fails and nothing is suspicious", says(false, "yes"), "Three scenarios: support, reporting, onboarding.", [1, 1], ["check-unanswered"], "unanswered");
    checkFails = false;
    /* T2A-RESUME-1 — contact details and secrets: the check is not asked, nobody is shown the draft, and the text is in no table. */
    const address = ["buyer", "outside-firm.com"].join("@");
    for (const text of [`CANARY-SENSITIVE: write to ${address}.`, "CANARY-SENSITIVE: the password: hunter22x opens it."]) {
      await filedNothing("a draft that may not be sent to its check", says(false, "yes"), text, [1, 0], ["check-sensitive"], "not-asked");
    }
    for (const { name } of await rows<{ name: string }>(`select table_name name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'`)) {
      assert.equal(await n(`select count(*)::int n from "${name}" t where t::text like '%CANARY-SENSITIVE%'`), 0, `9: ${name} does not hold the sensitive draft`);
    }
    /* The person's own words hold one: no draft of it could ever be checked, so none is paid for. */
    const told9 = await checked(says(false, "yes"), "Scenario 1.", { words: `Write to ${address}.` });
    assert.deepEqual([told9.result, told9.asked, told9.filed, told9.log.length], ["not-prepared", [0, 0], 0, 0], "9: words that may not travel cost nothing");
    /* A word the old rule refused, in a sentence that claims nothing. */
    const harmless = await checked(says(false, "yes"), "Only approved records are read. Selected: the approved scenario 2.");
    assert.equal(harmless.result, "prepared", "9: a harmless word no longer costs the draft");
    /* T2A-RESUME-1 — one call permitted cannot cover a draft and its check, so nothing is asked and nothing is paid. */
    const single = await checked(says(false, "yes"), "Three scenarios: support, reporting, sales.", { maxCalls: 1 });
    assert.deepEqual([single.result, single.asked, single.filed, single.log.length], ["not-prepared", [0, 0], 0, 0], "9: an exhausted permission is no way past the check");
    /* Two calls are asked for only where a draft is checked: a public content draft is judged by its own rule, in one call. */
    const public9 = await checked(says(false, "yes"), "The product keeps an audit trail.", { maxCalls: 1, artifactType: "content-draft", intendedDestination: "instagram" });
    assert.deepEqual([public9.result, public9.asked, public9.filed], ["prepared", [1, 0], 1], "9: work that needs one call needs a permission for one");
    /* Another organization's record is never read. */
    const { readDraftDelivery } = await import("../../src/features/governance-audit/draft-check-audit.server");
    assert.equal(await readDraftDelivery(handle.db, globex.tenantId, thinRead.draft.artifactId, 1), null);
    assert.equal(await readDraftDelivery(handle.db, acme.tenantId, thinRead.draft.artifactId, 9), null, "9: a revision without a record is not checked, not fine");
    verdict = SUFFICIENT;

    /* ═══ 10 · T2A-RESUME-1: A PAID DRAFT WAITS, SEALED, FOR ITS CHECK ═══════════════════════════ */
    const fine = says(false, "yes");
    const kept = (workItemId: string) => rows<{ id: string; expires: number; row: string }>(`select id, extract(epoch from (expires_at - created_at))::int expires, d::text as row from unchecked_agent_drafts d where work_item_id = $1`, [workItemId]);
    const artifactsOf = (text: string) => n("select count(*)::int n from work_artifact_revisions where content like '%' || $1 || '%'", [text]);
    /** A paid draft whose check gave no answer, and the run that is left open. */
    let drafts = 0;
    const waiting = async (over: Record<string, unknown> = {}) => {
      const text = `CANARY-HELD-${++drafts} scenarios: support, reporting.`;
      checkFails = true;
      const r = await checked(fine, text, { maxCalls: 6, ...over });
      checkFails = false;
      verdict = fine;
      assert.deepEqual([r.result, r.asked, r.filed, (await kept(r.id)).length], ["not-prepared", [1, 1], 0, 1]);
      reply = `ANOTHER-DRAFT-${drafts}`;
      return { id: r.id, text, run: as(await reads(r.id), "started").run };
    };
    const asks = async (act: () => Promise<unknown>) => {
      const before = [sent.length, checks.length];
      await act();
      return [sent.length - before[0]!, checks.length - before[1]!];
    };
    /** Asked again: a NEW draft is paid for, and the old text reaches nobody. */
    const paysAnew = async (label: string, at: { text: string }, act: () => Promise<StartWorkPackageResult>) => {
      let result = "";
      assert.deepEqual(await asks(async () => { result = outcome(await act()); }), [1, 1], `10: ${label}: a new draft and its check`);
      assert.equal(result, "prepared", `10: ${label}`);
      assert.equal(await artifactsOf(at.text), 0, `10: ${label}: the old draft is not used`);
    };

    /* Encrypted, 24 hours, and in no other place of the whole database. */
    const a10 = await waiting();
    const [sealed10] = await kept(a10.id);
    assert.equal(sealed10!.expires, 24 * 3600, "10: kept for 24 hours");
    for (const form of [a10.text, "CANARY-HELD", Buffer.from(a10.text).toString("base64").slice(0, 20)]) assert.ok(!sealed10!.row.includes(form), "10: the row holds no text");
    for (const { name } of await rows<{ name: string }>(`select table_name name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'`)) {
      assert.equal(await n(`select count(*)::int n from "${name}" t where t::text like '%' || $1 || '%'`, [a10.text]), 0, `10: ${name} does not hold the unchecked draft`);
    }
    assert.ok(!JSON.stringify([await reads(a10.id), await reads(a10.id, {}, member)]).includes("CANARY-HELD"), "10: no screen read returns it");
    /* Asked again: the same draft is checked, filed once and then gone. Five clicks, one check, one record. */
    let five10: string[] = [];
    assert.deepEqual(await asks(async () => { five10 = (await Promise.all(Array.from({ length: 5 }, () => goOn(a10.run)))).map(outcome); }), [0, 1], "10: no second draft is paid for");
    assert.deepEqual([five10.filter((o) => o === "prepared").length, await artifactsOf(a10.text), (await kept(a10.id)).length], [1, 1, 0], `10: filed once: ${five10}`);
    assert.equal(as(await reads(a10.id), "draft").draft.delivery?.delivers, "yes", "10: and it is a checked draft");

    /* A kept draft needs one call, not two. */
    const last10 = await waiting({ maxCalls: 3 });
    assert.deepEqual(await asks(async () => assert.equal(outcome(await goOn(last10.run)), "prepared")), [0, 1], "10: the last call checks it");

    /* No call left and the check still open: nothing is asked, nothing is shown, and the draft waits for its time to end. */
    const spent10 = await waiting({ maxCalls: 2 });
    assert.ok(spent10.run.paidDraftWaits && spent10.run.calls === spent10.run.maxCalls, "10: the person is told that a paid draft waits");
    assert.deepEqual(await asks(async () => {
      const r = await goOn(spent10.run);
      assert.ok(r.status !== "refused" && r.run.status === "not-prepared" && r.run.reason === "task-grant-check-not-covered", `10: an open check needs a call: ${JSON.stringify(r)}`);
    }), [0, 0], "10: no call left, no call made");
    assert.equal((await kept(spent10.id)).length, 1);

    /* The check answered and the filing failed: both calls are paid, so the next try makes none, with calls left and with none. */
    await setup.query(`create function refuse_filing() returns trigger language plpgsql as $$ begin raise exception 'down'; end $$`);
    for (const maxCalls of [6, 2]) {
      await setup.query(`create trigger refuse_filing before insert on work_artifact_revisions for each row execute function refuse_filing()`);
      const unfiled10 = await checked(fine, `CANARY-HELD-UNFILED-${maxCalls} scenarios.`, { maxCalls });
      await setup.query(`drop trigger refuse_filing on work_artifact_revisions`);
      assert.deepEqual([unfiled10.result, unfiled10.asked, unfiled10.filed, (await kept(unfiled10.id)).length], ["not-prepared", [1, 1], 0, 1], "10: not filed, kept");
      assert.ok(!(await kept(unfiled10.id))[0]!.row.includes("CANARY"), "10: still sealed");
      reply = "ANOTHER-DRAFT-UNFILED";
      const unfiledRun = as(await reads(unfiled10.id), "started").run;
      let three10: string[] = [];
      assert.deepEqual(await asks(async () => { three10 = (await Promise.all([1, 2, 3].map(() => goOn(unfiledRun)))).map(outcome); }), [0, 0], "10: a completed check is not paid for again");
      assert.deepEqual([three10.filter((o) => o === "prepared").length, await artifactsOf(`CANARY-HELD-UNFILED-${maxCalls}`), (await kept(unfiled10.id)).length], [1, 1, 0], `10: and the draft is filed once: ${three10}`);
      const unfiledLog = await record(unfiled10.id);
      assert.deepEqual([unfiledLog.at(-1)!.m.outcome, unfiledLog.at(-1)!.m.check, unfiledLog.at(-1)!.correlation_id], ["filed", "answered", unfiledLog[0]!.correlation_id], "10: its record names the one check that was paid");
      assert.equal(await n(`select count(*)::int n from audit_log where action = 'external-ai.disclosure.authorized' and metadata->'taskGrant'->>'workItemId' = $1`, [unfiled10.id]), 2, "10: two charges in all");
    }

    /* A check that fails: nothing filed, nothing kept, and the same draft cannot be tried again. */
    const bad10 = await waiting();
    verdict = says(true, "yes");
    assert.deepEqual(await asks(async () => assert.equal(outcome(await goOn(bad10.run)), "not-prepared")), [0, 1]);
    assert.deepEqual([await artifactsOf(bad10.text), (await kept(bad10.id)).length], [0, 0], "10: a draft that failed is deleted");
    verdict = fine;
    await paysAnew("after a failed check", bad10, async () => goOn(as(await reads(bad10.id), "started").run));
    /* A check that fails to answer twice keeps the draft, and its first deadline. */
    const twice10 = await waiting();
    const deadline = async () => (await rows<{ at: string }>(`select expires_at::text at from unchecked_agent_drafts where work_item_id = $1`, [twice10.id]))[0]!.at;
    const before10 = await deadline();
    checkFails = true;
    assert.deepEqual(await asks(async () => assert.equal(outcome(await goOn(twice10.run)), "not-prepared")), [0, 1]);
    checkFails = false;
    assert.equal(await deadline(), before10, "10: trying again does not extend the 24 hours");

    /* WHAT CHANGED. Each of these makes the kept draft unusable; none of them shows it. */
    const words10 = await waiting();
    await paysAnew("other words", words10, () => goOn(words10.run, { words: "Only two scenarios." }));
    const task10 = await waiting();
    await setup.query(`update work_items set updated_at = now() + interval '1 second' where id = $1`, [task10.id]);
    await paysAnew("the task changed", task10, () => goOn(task10.run));
    const source10 = await waiting();
    const publicFact = FACTS[0] as { statement: string };
    const statement = publicFact.statement;
    publicFact.statement = "CANARY-KNOWLEDGE-PUBLIC the product keeps two audit trails.";
    await paysAnew("a record it was written from changed", source10, () => goOn(source10.run));
    publicFact.statement = statement;
    const use10 = await waiting();
    const revision10 = await n(`select max(authorization_revision)::int n from tenant_ai_data_use_authorizations where tenant_id = $1`, [acme.tenantId]);
    assert.ok(revision10, "10: the organization's data-use revision is readable");
    const allowed10 = await allow(acme, revision10, ["conversation", "knowledge", "work-artifact", "agent-mandate"]);
    assert.equal(allowed10.status, "written", JSON.stringify(allowed10));
    await paysAnew("the organization decided again about external AI", use10, () => goOn(use10.run));
    const limit10 = await waiting();
    (ENV as Record<string, string>).HEBUN_MODEL_MAX_OUTPUT_TOKENS = "201";
    await paysAnew("the model's settings changed", limit10, () => goOn(limit10.run));
    (ENV as Record<string, string>).HEBUN_MODEL_MAX_OUTPUT_TOKENS = "200";

    /* THE PERMISSION ENDS: the draft goes in the same transaction, and a new permission pays for its own. */
    const over10 = await waiting();
    assert.equal((await withdrawTaskData(acme, { workItemId: over10.id, agentId: engineer, justification: PACKAGE_REASONS.stop }, { ...db, knowledge })).status, "withdrawn");
    assert.equal((await kept(over10.id)).length, 0, "10: a withdrawn permission takes the draft along");
    assert.deepEqual(await asks(() => goOn(over10.run)), [0, 0], "10: and nothing is asked under it");
    await paysAnew("a new permission", over10, async () => starts(untouched(as(await reads(over10.id, { agentId: engineer }), "proposed").package)));
    /* Withdrawn while the check is with the provider. */
    const during10 = await work(product);
    let answerCheck = () => {};
    const hold = () => { checkGate = new Promise<void>((resolve) => { answerCheck = resolve; }); };
    const atCheck = async (count: number) => { for (let i = 0; i < 400 && checks.length < count; i += 1) await new Promise((wake) => setTimeout(wake, 25)); assert.equal(checks.length, count, "10: the check is with the provider"); };
    reply = "CANARY-HELD-DURING scenarios.";
    hold();
    let expected10 = checks.length + 1;
    const running10 = starts(untouched(as(await reads(during10, { agentId: engineer }), "proposed").package));
    await atCheck(expected10);
    assert.equal((await kept(during10)).length, 1, "10: it is kept BEFORE the check is asked");
    const withdrawal10 = await withdrawTaskData(acme, { workItemId: during10, agentId: engineer, justification: PACKAGE_REASONS.stop }, { ...db, knowledge });
    assert.equal(withdrawal10.status, "withdrawn", JSON.stringify(withdrawal10));
    answerCheck();
    const ended10 = await running10;
    assert.ok(ended10.status !== "refused" && ended10.run.status === "not-prepared" && ended10.run.reason === "task-grant-changed-while-preparing", JSON.stringify(ended10));
    assert.deepEqual([await artifactsOf("CANARY-HELD-DURING"), (await kept(during10)).length], [0, 0], "10: withdrawn meanwhile: nothing filed, nothing kept");

    /* THE SERVER STOPS after the draft was paid for. Its database session ends, its answer arrives much later. */
    const crash10 = await work(product);
    reply = "CANARY-HELD-CRASH scenarios.";
    hold();
    expected10 = checks.length + 1;
    const stopped10 = starts(untouched(as(await reads(crash10, { agentId: engineer }), "proposed").package, { maxCalls: 6 })).then(outcome, () => "stopped");
    await atCheck(expected10);
    const answerStopped = answerCheck;
    checkGate = Promise.resolve();
    await setup.query(`select pg_terminate_backend(pid) from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid() and state = 'idle in transaction'`);
    reply = "ANOTHER-DRAFT-CRASH";
    const after10 = as(await reads(crash10), "started").run;
    assert.deepEqual(await asks(async () => assert.equal(outcome(await goOn(after10)), "prepared")), [0, 1], "10: after a stop the paid draft is checked, not paid for again");
    answerStopped();
    assert.notEqual(await stopped10, "prepared", "10: the run that had stopped files nothing");
    assert.equal(await artifactsOf("CANARY-HELD-CRASH"), 1, "10: one draft, one record");

    /* A REVISION waits in its own place. */
    const revised10 = await checked(fine, "Scenario 1: support.", { maxCalls: 6 });
    const revise10 = await revisable(revised10.id);
    reply = "CANARY-HELD-REVISION scenario 1.";
    checkFails = true;
    assert.deepEqual(await asks(async () => assert.equal((await revise10(engineer)).status, "not-prepared")), [1, 1]);
    checkFails = false;
    reply = "ANOTHER-DRAFT-REVISION";
    assert.deepEqual(await asks(async () => assert.equal((await revise10(engineer)).status, "prepared")), [0, 1], "10: a revision is not paid for twice either");
    assert.equal(await artifactsOf("CANARY-HELD-REVISION"), 1);

    /* ANOTHER ROW, ANOTHER ORGANIZATION. Sealed text moved to another place does not open there. */
    const [left10, right10] = [await waiting(), await waiting()];
    await setup.query(`update unchecked_agent_drafts t set ciphertext = s.ciphertext, iv = s.iv, auth_tag = s.auth_tag from unchecked_agent_drafts s where t.work_item_id = $1 and s.work_item_id = $2`, [left10.id, right10.id]);
    await paysAnew("another draft's sealed text", right10, () => goOn(left10.run));
    assert.equal(await artifactsOf(left10.text), 0);
    await assert.rejects(setup.query(`update unchecked_agent_drafts set tenant_id = $1 where work_item_id = $2`, [globex.tenantId, right10.id]), /foreign key/, "10: a row cannot name another organization's work");
    assert.deepEqual(await asks(() => goOn(right10.run, {}, globex)), [0, 0], "10: another organization asks nothing with it");
    assert.equal((await kept(right10.id)).length, 1, "10: and does not remove it");

    /* 24 HOURS. An expired draft is never used, and the hourly sweep deletes it and only it. */
    const ages = (workItemId: string) => setup.query(`update unchecked_agent_drafts set created_at = created_at - interval '24 hours', expires_at = expires_at - interval '24 hours' where work_item_id = $1`, [workItemId]);
    const old10 = await waiting();
    await ages(old10.id);
    await paysAnew("expired", old10, () => goOn(old10.run));
    const swept10 = await waiting();
    await ages(swept10.id);
    assert.equal(await eraseExpiredDrafts(db), 1, "10: one draft had expired");
    assert.deepEqual([(await kept(swept10.id)).length, (await kept(right10.id)).length], [0, 1], "10: the sweep leaves what is still in time");
    /* A DATABASE RESTORED FROM A COPY brings the row back with its first deadline: it stays closed and is deleted again. */
    const restored10 = await waiting();
    await ages(restored10.id);
    await setup.query(`create table held_backup as select * from unchecked_agent_drafts where work_item_id = $1`, [restored10.id]);
    assert.equal(await eraseExpiredDrafts(db), 1);
    await setup.query(`insert into unchecked_agent_drafts select * from held_backup`);
    assert.equal(as(await reads(restored10.id), "started").run.paidDraftWaits, false, "10: a restored expired draft does not wait for anybody");
    await paysAnew("restored after its time", restored10, () => goOn(restored10.run));
    await setup.query(`insert into unchecked_agent_drafts select * from held_backup`);
    assert.equal(await eraseExpiredDrafts(db), 1, "10: and the sweep deletes it again");
    await setup.query(`drop table held_backup`);
    /* Its time ends while the check is with the provider: nothing is filed. */
    const late10 = await waiting();
    hold();
    expected10 = checks.length + 1;
    const lateRun = goOn(late10.run);
    await atCheck(expected10);
    await ages(late10.id);
    answerCheck();
    assert.equal(outcome(await lateRun), "not-prepared", "10: 24 hours end during the check");
    assert.equal(await artifactsOf(late10.text), 0, "10: and nothing is filed");
    checkGate = Promise.resolve();
    await eraseExpiredDrafts(db);
    assert.equal(await eraseExpiredDrafts({ getDb: () => null }), null, "10: a sweep that could not run says so and does not throw");
    await assert.rejects(setup.query(`update unchecked_agent_drafts set expires_at = expires_at + interval '1 second' where work_item_id = $1`, [right10.id]), /lifetime_chk/, "10: the database refuses more than 24 hours");

    /* No key: nothing is kept, nothing is shown unchecked, and a check that answers still files. */
    const keys10 = ENV.HEBUN_INTEGRATION_ENCRYPTION_KEYS;
    delete (ENV as Record<string, string | undefined>).HEBUN_INTEGRATION_ENCRYPTION_KEYS;
    checkFails = true;
    const keyless = await checked(fine, "CANARY-KEYLESS scenarios.", { maxCalls: 6 });
    assert.deepEqual([keyless.result, keyless.filed, (await kept(keyless.id)).length], ["not-prepared", 0, 0], "10: without a key nothing is written in the clear");
    checkFails = false;
    assert.equal((await checked(fine, "Keyless scenarios.")).result, "prepared");
    ENV.HEBUN_INTEGRATION_ENCRYPTION_KEYS = keys10;

    /* ONE PAYMENT, ONE RECORD: every draft call has one usage row, whoever checked its draft. */
    assert.equal(await n(`select count(*)::int n from (select correlation_id from audit_log where action = 'external-ai.model-call.usage-recorded' group by correlation_id having count(*) > 1) twice`), 0, "10: no call is recorded twice");

    /* ═══ 11 · THE TASKS SCREEN: ONE READ ════════════════════════════════════════════════════════ */
    type Read11 = Extract<TaskListRead, { status: "read" }>;
    const list = async (input: TaskListInput = {}, ctx: TenantContext = acme): Promise<Read11> => {
      const r = await readTasks(ctx, input, db);
      assert.ok(r.status === "read", JSON.stringify(r));
      return r;
    };
    const everyPage = async (input: TaskListInput = {}, ctx: TenantContext = acme) => {
      const first11 = await list(input, ctx);
      const all = [...first11.tasks];
      for (let page = 2; page <= first11.pages; page += 1) all.push(...(await list({ ...input, page }, ctx)).tasks);
      assert.equal(all.length, first11.total, "11: the pages hold what the total says");
      assert.equal(new Set(all.map((task) => task.workItemId)).size, all.length, "11: no task is on two pages");
      return all;
    };
    /* Another organization with a task, an agent and words of its own. */
    const foreign11 = (await rows<{ id: string }>(`insert into work_items (tenant_id, title) values ($1, 'GLOBEX-SECRET-TASK') returning id`, [globex.tenantId]))[0]!.id;
    const foreignAgent11 = await agent(globex, "GLOBEX-SECRET-AGENT");
    const failed11 = await waiting();
    const stopped11 = await waiting();
    assert.equal((await withdrawTaskData(acme, { workItemId: stopped11.id, agentId: engineer, justification: PACKAGE_REASONS.stop }, { ...db, knowledge })).status, "withdrawn");
    const fresh11 = await work(product);
    const open11 = await checked(says(false, "partly", ["part-missing"]), "CANARY-DRAFT-TEXT scenario 1.");
    assert.equal(open11.result, "prepared");

    const tasks11 = await everyPage();
    assert.deepEqual(tasks11.map((task) => task.workItemId).sort(), (await rows<{ id: string }>(`select id from work_items where tenant_id = $1`, [acme.tenantId])).map((r) => r.id).sort(), "11: every task of this organization and no other");
    for (const secret of ["GLOBEX-SECRET", foreign11, foreignAgent11, globex.tenantId, "CANARY-DRAFT-TEXT", "CANARY-HELD", "CANARY-ROLE", "CANARY-KNOWLEDGE"]) assert.ok(!JSON.stringify(tasks11).includes(secret), `11: ${secret} is not in the answer`);
    /* The same rule as the card and the plan, for every task there is. */
    const standingOf11 = { "needs-you": "draft", failed: "started", started: "started", "not-started": "not-started", stopped: "not-started", done: "done", closed: "closed" } as const;
    for (const task of tasks11) assert.equal(standingOf11[task.state], await workStandingOf(acme, task.workItemId, packageDeps), `11: ${task.state} ${task.workItemId}`);
    assert.ok(new Set(tasks11.map((task) => task.state)).size >= 6, `11: the states are really there: ${[...new Set(tasks11.map((task) => task.state))]}`);

    const at11 = (id: string) => tasks11.find((task) => task.workItemId === id)!;
    const failedRow = at11(failed11.id);
    assert.deepEqual([failedRow.state, failedRow.error?.kind, failedRow.error?.codes, failedRow.draft, failedRow.agent], ["failed", "check-unanswered", ["check-unanswered"], null, { agentId: engineer, name: "Engineering Agent" }]);
    assert.deepEqual([failedRow.permission?.standing, failedRow.permission?.calls, failedRow.permission?.maxCalls, failedRow.permission?.reservedMicroUsd], ["in-force", 2, 6, as(await reads(failed11.id), "started").run.reservedMicroUsd]);
    assert.deepEqual([at11(stopped11.id).state, at11(stopped11.id).permission?.standing], ["stopped", "withdrawn"]);
    assert.deepEqual([at11(fresh11).state, at11(fresh11).permission, at11(fresh11).error, at11(fresh11).agent, at11(fresh11).step], ["not-started", null, null, null, null]);
    const openRow = at11(open11.id);
    assert.deepEqual([openRow.state, openRow.draft?.review, openRow.draft?.delivers, openRow.draft?.author, openRow.draft?.revisionNo, openRow.error], ["needs-you", "awaiting-review", "partly", "agent", 1, null]);
    /* Ordered and filtered by the server. */
    const ranks = tasks11.map((task) => TASK_STATES.indexOf(task.state));
    assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b), "11: what needs the person comes first");
    for (const states of [["failed"], ["failed", "stopped"]] as const) {
      const some = await list({ states });
      assert.deepEqual([some.total, some.tasks.every((task) => (states as readonly string[]).includes(task.state))], [tasks11.filter((task) => (states as readonly string[]).includes(task.state)).length, true]);
      assert.deepEqual(some.counts, (await list()).counts, "11: the counts of the other states stay on the screen");
    }
    const mine11 = await everyPage({ agentId: writer });
    assert.ok(mine11.length > 0 && mine11.length < tasks11.length && mine11.every((task) => task.agent?.agentId === writer || task.permission?.agentId === writer || task.draft), "11: one agent's tasks");
    assert.deepEqual([(await list({ agentId: foreignAgent11 })).total, (await list({ planId: randomUUID() })).total], [0, 0], "11: an id of another organization answers nothing");
    const newest11 = (await everyPage({ sort: "newest" })).map((task) => task.recordedAt);
    assert.deepEqual(newest11, [...newest11].sort().reverse());

    /* Who may, and what is refused instead of guessed. */
    assert.deepEqual(await readTasks(null, {}, db), { status: "refused", reason: "unauthenticated" });
    assert.deepEqual(await readTasks(member, {}, db), { status: "refused", reason: "not-authorized" });
    for (const bad of [{ states: ["everything"] }, { states: "failed" }, { agentId: "1' or true" }, { planId: 7 }, { sort: "title; drop" }, { page: 0 }, { page: 1.5 }, { page: "2" }, { page: 1e9 }]) assert.deepEqual(await readTasks(acme, bad, db), { status: "refused", reason: "invalid-request" }, JSON.stringify(bad));
    assert.deepEqual(await readTasks(acme, {}, { getDb: () => null }), { status: "unavailable" }, "11: unreadable is not empty");
    assert.deepEqual((await everyPage({}, globex)).map((task) => task.title), ["GLOBEX-SECRET-TASK"], "11: the other organization sees its own");

    /* 2,000 tasks. */
    await setup.query(`insert into work_items (tenant_id, title, created_at) select $1, 'Task ' || i, now() - i * interval '1 minute' from generate_series(1, 1999) i`, [globex.tenantId]);
    /* Each with a draft waiting: placing a task must not search every draft for every task. */
    await setup.query(
      `with f as (insert into work_artifacts (tenant_id, title, artifact_type, owner_workspace) select tenant_id, id::text, 'operational-plan', 'operations' from work_items where tenant_id = $1 and title like 'Task %' returning id, title),
            r as (insert into work_artifact_revisions (tenant_id, artifact_id, revision_no, content, content_digest, authored_by_actor_type, authored_by_actor_id) select $1, id, 1, 'x', encode(sha256('x'), 'hex'), 'human', $2 from f)
       insert into work_evidence_references (tenant_id, work_item_id, work_artifact_id, declared_by, declared_by_type) select $1, title::uuid, id, $2, 'human' from f`,
      [globex.tenantId, globex.userId],
    );
    const began = performance.now();
    const big = await list({}, globex);
    const took = Math.round(performance.now() - began);
    assert.deepEqual([big.total, big.pages, big.tasks.length, big.counts["needs-you"]], [2000, 40, 50, 1999]);
    assert.ok(took < 2000, `11: a page of 2,000 tasks took ${took} ms`);
    assert.equal((await everyPage({ sort: "newest" }, globex)).length, 2000);
    assert.equal((await list({ page: 41 }, globex)).tasks.length, 0);
    console.log(`11: one page of 2,000 tasks: ${took} ms; of ${tasks11.length} tasks with their records: states ${JSON.stringify((await list()).counts)}`);

    /* ═══ WHICH RECORDS — a pure rule ════════════════════════════════════════════════════════════ */
    const k = (i: number, title: string) => ({ ref: `k${i}`, kind: "knowledge" as const, title });
    const six = [k(1, "Pricing rules"), k(2, "Audit trail"), k(3, "Launch pricing table"), k(4, "Offices"), k(5, "Team"), k(6, "Tone")];
    assert.deepEqual(choosePackageInputs("Launch pricing page", ["d"], six, 5), { inputRefs: ["d", "k3", "k1"], leftOut: 4 });
    assert.deepEqual(choosePackageInputs("x", [], six.slice(0, 5), 5).inputRefs.length, 5);
    assert.deepEqual(choosePackageInputs("x", ["a", "b", "c", "d", "e", "f"], six, 5), { inputRefs: ["a", "b", "c", "d", "e"], leftOut: 7 });
    assert.equal(networkCalls, 0);
    finished = true;
    console.log("agent-work-package-1/package-postgres: OK");
  } catch (error) {
    /* A run may still be waiting for its held check, and closing would wait for it: say what failed and stop. */
    console.error(error);
    process.exit(1);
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
