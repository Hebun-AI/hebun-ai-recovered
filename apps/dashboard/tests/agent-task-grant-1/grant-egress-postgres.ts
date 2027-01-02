/*
 * AGENT-TASK-GRANT-1 — a person's data permission for ONE agent on ONE work item, proven at the network seam.
 * Real disposable PostgreSQL, the released writers, the real assignment and preparation seams, the REAL live
 * Anthropic transport with a captured fetch, the REAL three-authority gate and the REAL dispatch admission.
 * No network, no credential, synthetic records only.
 *
 *   1  closed by default: no grant ⇒ the role is not covered and nothing is sent
 *   2  who may grant: only a person holding Governance authority; the table refuses a non-human and any change
 *   3  what may be named: bounds, exact accepted revisions, public Knowledge; everything else is refused
 *   4  what is sent under a grant: the role, the named records, the instruction — and nothing else
 *   5  what is recorded: ids and numbers, never text
 *   6  other agent, other work, other tenant: the grant does not reach them
 *   7  limits: calls and worst-case cost hold for concurrent requests
 *   8  withdrawn, expired, superseded, role revised, record revised, Knowledge no longer cleared: nothing is sent
 *   9  the organization's withdrawal and the operator switch still win over a grant
 *  10  content drafts: only the granted Knowledge travels, never the whole public universe
 *  11  a failed read is recorded as a failed read
 *  12  a draft's own origin: one written outside a grant, or under a wider one, or of unproven origin, never leaves
 *  13  withdrawing: needs no list, no loaded panel and no model; holds against running calls, load and races
 *  14  an agent taken out of service: no call goes out, no late reply is filed, and coming back restores nothing
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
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
import { hebunInstruction } from "../../src/features/heby-runtime/instruction-channel";
import type { ModelGenerationRequest } from "../../src/features/heby-runtime/contracts";
import { createDurableConversationRepository } from "../../src/features/heby-conversation/durable-conversation-repository.server";
import { resolveWorkArtifactSource } from "../../src/features/work-artifacts/work-artifact-evidence.server";
import { createWorkArtifact, retireWorkArtifact, reviseWorkArtifact } from "../../src/features/work-artifacts/write-work-artifacts.server";
import { readWorkArtifactHistory } from "../../src/features/work-artifacts/read-work-artifacts.server";
import { formatWorkArtifactRef } from "../../src/features/work-artifacts/artifact-ref";
import { acceptArtifactRevision, requestArtifactRevisionChanges } from "../../src/features/work-artifact-review/review-revision.server";
import { createDurableAgentIdentity } from "../../src/features/agent-identity/create-durable-agent-identity.server";
import { reactivateDurableAgentIdentity, suspendDurableAgentIdentity } from "../../src/features/agent-identity/suspend-durable-agent-identity.server";
import { retireDurableAgentIdentity } from "../../src/features/agent-identity/retire-durable-agent-identity.server";
import { establishAgentMandateWithResponsibility } from "../../src/features/agent-mandate/establish-agent-mandate.server";
import { recordWorkDomain } from "../../src/features/work-domain/write-work-domain.server";
import { proposeRecordWorkAction } from "../../src/features/heby-action-inlet/record-work-proposal.server";
import { approveActionRequest } from "../../src/features/action-authorization/decide-action-request.server";
import { executeRecordWork } from "../../src/features/governed-internal-action/execute-record-work.server";
import { declareWorkEvidenceReference } from "../../src/features/organizational-work/write-work.server";
import { assignWorkDraft, reviseWorkDraft, type AssignWorkDraftDeps } from "../../src/features/agent-work/assign-work-draft.server";
import { admitAiDispatch } from "../../src/features/ai-dispatch-cap/ai-dispatch-safety-cap.server";
import { checkTenantIdentityAddresses } from "../../src/features/auth-runtime/identity-address-guard.server";
import { recordExternalAiDisclosureDecision } from "../../src/features/governance-audit/external-ai-disclosure-audit.server";
import { recordModelCallUsage } from "../../src/features/governance-audit/model-call-usage-audit.server";
import {
  authorizeTenantExternalAiDataUse,
  withdrawTenantExternalAiDataUse,
} from "../../src/features/external-ai-data-use/authorize-tenant-external-ai-data-use.server";
import { authorizeExternalAiDisclosure } from "../../src/features/external-ai-data-use/authorize-external-ai-disclosure.server";
import { resolvePublicKnowledgeEvidence, type PublicKnowledgeDeps } from "../../src/features/heby-answer/knowledge-evidence.server";
import type { KnowledgeSourceRecord } from "../../src/features/knowledge/contracts";
import type { DurableKnowledgeRepository } from "../../src/features/knowledge/durable-knowledge-repository.server";
import { eq, getTableName } from "drizzle-orm";
import { readDraftOrigin } from "../../src/features/agent-task-grant/draft-origin.server";
import { messages } from "../../src/db/schema/conversation";
import { decisionRecords } from "../../src/db/schema/governance";
import { workArtifacts, workArtifactRevisions } from "../../src/db/schema/work-artifact";
import { agentTaskDataGrants } from "../../src/db/schema/agent-task-data-grant";
import { grantTaskData, readTaskGrantPanel, resolveGrantedTask, withdrawTaskData, type GrantTaskDataInput } from "../../src/features/agent-task-grant/agent-task-grant.server";
import { worstCaseCostMicroUsd } from "../../src/features/agent-task-grant/task-grant-gate.server";
import { formatKnowledgeVersionRef, taskGrantStanding, type TaskGrantRecord } from "../../src/features/agent-task-grant/contracts";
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
const WHY = "This task needs exactly these records and nothing else.";
const ENGINEER_ROLE = "CANARY-ROLE-ENGINEER list product features from records and flag what is unknown.";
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
    mfaVerified: false, requestId: "atg1-request", authenticatedAt: new Date().toISOString(),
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
    console.error("agent-task-grant-1/grant-egress-postgres: exited before completing");
    process.exitCode = 1;
  }
});

async function main(): Promise<void> {
  const parsed = parseAttestationRecord(readFileSync(path.resolve(__dirname, "../../../..", RECORD_PATH), "utf8"));
  if (parsed.status !== "parsed") throw new Error(`the reviewed record did not parse: ${parsed.reason}`);
  const harness = createDisposablePostgresHarness("hebun_agent_task_grant_1");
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
    const acmeSeed = (await seedLocalIdentity(setup, { companyName: "Acme", companySlug: "acme-atg1", email: "director@acme.test" })) as Seeded;
    const globexSeed = (await seedLocalIdentity(setup, { companyName: "Globex", companySlug: "globex-atg1", email: "director@globex.test" })) as Seeded;
    const acme = contextFor(acmeSeed, await sessionRow(setup, acmeSeed, "atg1-acme"));
    const globex = contextFor(globexSeed, await sessionRow(setup, globexSeed, "atg1-globex"));
    await seedGovernanceAuthority(setup, acmeSeed, deps, { ctx: acme, sessionContextId: acme.sessionContextId });
    await seedGovernanceAuthority(setup, globexSeed, deps, { ctx: globex, sessionContextId: globex.sessionContextId });
    const memberSeed = await addMember(setup, acmeSeed.tenantId, "member@acme.test");
    const member = contextFor(memberSeed, await sessionRow(setup, memberSeed, "atg1-member"));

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
      const r = await createDurableAgentIdentity(ctx, { name, justification: `Register ${name} for the task grant proof.` }, deps);
      assert.equal(r.status, "established", JSON.stringify(r));
      return r.status === "established" ? r.identity.agentId : "";
    };
    const mandateRevision = new Map<string, number>();
    const mandate = async (ctx: TenantContext, agentId: string, purpose: string, responsibility: unknown[], proposalScope: string[] = ["record-work"]) => {
      const r = await establishAgentMandateWithResponsibility(
        ctx,
        { agentId, purpose, proposalScope, justification: "Bounding what this agent may do for the task grant proof.", observedMandateRevision: mandateRevision.get(agentId) ?? null, responsibility },
        deps,
      );
      assert.equal(r.status, "established", JSON.stringify(r));
      mandateRevision.set(agentId, (mandateRevision.get(agentId) ?? 0) + 1);
    };
    const domain = ((await recordWorkDomain(acme, { slug: "product", name: "Product" }, deps)) as { workDomain: { workDomainId: string } }).workDomain.workDomainId;
    const product = [{ kind: "domain", workDomainId: domain }];
    const engineer = await agent(acme, "Engineering Agent");
    await mandate(acme, engineer, ENGINEER_ROLE, product);
    const writer = await agent(acme, "Content Agent");
    await mandate(acme, writer, WRITER_ROLE, product);

    let titles = 0;
    const work = async (): Promise<string> => {
      const p = await proposeRecordWorkAction(acme, { title: `CANARY-WORK-TITLE ${++titles}`, department: { kind: "organization-level" }, workScope: { kind: "domain", workDomainId: domain } } as never, deps);
      const a = await approveActionRequest(acme, { requestId: p.status === "proposed" ? p.receipt.requestId : "", justification: "I have read this proposal and authorize it for this proof." }, deps);
      const e = await executeRecordWork(acme, { permitId: a.status === "authorized" ? a.permitId : "" }, deps);
      assert.ok(e.status === "executed" && e.outcome.status === "recorded", JSON.stringify(e));
      return e.outcome.workItem.workItemId;
    };
    const draft = async (ctx: TenantContext, title: string, content: string, accept: boolean) => {
      const made = await createWorkArtifact(ctx, { artifactType: "operational-plan", title, content }, "operations", deps);
      assert.equal(made.status, "created");
      const id = (made as { artifactId: string }).artifactId;
      if (accept) await acceptCurrent(ctx, id);
      return { id, ref: formatWorkArtifactRef(id, 1) };
    };
    async function acceptCurrent(ctx: TenantContext, artifactId: string) {
      const revision = (await readWorkArtifactHistory(ctx, artifactId, deps)).find((r) => r.current)!;
      const r = await acceptArtifactRevision(ctx, { artifactId, revisionId: revision.id, justification: "Accepted for the next step of this proof." }, deps);
      assert.equal(r.status, "reviewed", JSON.stringify(r));
    }

    /* ═══ THE NETWORK SEAM ═══════════════════════════════════════════════════════════════════════ */
    const sent: string[] = [];
    let reply = "Feature list: audit trail; human review.";
    /* A provider that has the request and has not answered yet. */
    let provider: Promise<void> = Promise.resolve();
    const fetchImpl: FetchLike = async (_url, init) => {
      /* TASK-OUTPUT-1 — a draft is checked by a second call; `sent` holds the calls that write one. */
      if (isDraftCheck(init.body)) return draftCheckAnswer();
      sent.push(init.body);
      await provider;
      return { ok: true, status: 200, json: async () => ({ id: `msg_${sent.length}`, model: MODEL, content: [{ type: "text", text: reply }], stop_reason: "end_turn", usage: { input_tokens: 900, output_tokens: 40, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } }) };
    };
    const live = () => createLiveClaudeTransport({ apiKey: "sk-fake-grant", spendBudget: createLiveSpendBudget(999), fetchImpl });
    let operatorOn = true;
    const gate = {
      env: ENV,
      resolveOperatorEnabled: async () => operatorOn,
      authorizeDisclosure: ((d, o, m, a, reader) => authorizeExternalAiDisclosure(d, o, m, reader ?? db, a)) as NonNullable<Parameters<typeof generateHebyModelAnswer>[1]>["authorizeDisclosure"],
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
    const assign = (workItemId: string, agentId: string, ctx = acme, extra: Record<string, unknown> = {}) =>
      assignWorkDraft({ workItemId, agentId, prompt: "List the product features in two lines.", title: `Draft ${randomUUID().slice(0, 6)}`, artifactType: "operational-plan", ...extra }, depsFor(ctx));
    const runs = async (label: string, run: () => ReturnType<typeof assign>): Promise<string> => {
      const before = sent.length;
      const r = await run();
      assert.equal(r.status, "prepared", `${label}: ${JSON.stringify(r)}`);
      assert.equal(sent.length, before + 1, `${label}: exactly one request`);
      return sent.at(-1)!;
    };
    const stays = async (label: string, run: () => ReturnType<typeof assign>, expected: string) => {
      const before = [sent.length, await n("select count(*)::int n from work_artifact_revisions")];
      const r = await run();
      const got = r.status === "refused" ? r.reason : r.status === "not-prepared" ? `not-prepared:${r.modelFallback?.kind === "unavailable" ? r.modelFallback.state : r.reason}` : r.status;
      assert.equal(got, expected, `${label}: ${JSON.stringify(r)}`);
      assert.deepEqual([sent.length, await n("select count(*)::int n from work_artifact_revisions")], before, `${label}: nothing sent, nothing written`);
    };

    /* ═══ THE PERSON'S ACT ═══════════════════════════════════════════════════════════════════════ */
    const grantDeps = { ...db, knowledge };
    const roleOf = async (agentId: string) =>
      (await rows<{ id: string }>(`select id from agent_mandates where agent_id = $1 order by mandate_revision desc limit 1`, [agentId]))[0]!.id;
    const latest = async (workItemId: string, agentId: string): Promise<number | null> =>
      (await rows<{ r: number }>(`select max(grant_revision) r from agent_task_data_grants where work_item_id = $1 and agent_id = $2`, [workItemId, agentId]))[0]!.r;
    const input = async (workItemId: string, agentId: string, over: Partial<GrantTaskDataInput> = {}): Promise<GrantTaskDataInput> => ({
      workItemId, agentId, roleMandateId: await roleOf(agentId), inputRefs: [], hours: 1, maxCalls: 10, maxCostMicroUsd: 1_000_000,
      justification: WHY, observedGrantRevision: await latest(workItemId, agentId), ...over,
    });
    const give = async (workItemId: string, agentId: string, over: Partial<GrantTaskDataInput> = {}, now?: Date): Promise<TaskGrantRecord> => {
      const r = await grantTaskData(acme, await input(workItemId, agentId, over), { ...grantDeps, ...(now ? { now: () => now } : {}) });
      assert.equal(r.status, "recorded", JSON.stringify(r));
      return (r as { grant: TaskGrantRecord }).grant;
    };
    const notGiven = async (label: string, ctx: TenantContext | null, value: GrantTaskDataInput, reason: string, extra: object = {}) => {
      const before = [await n("select count(*)::int n from agent_task_data_grants"), await n("select count(*)::int n from decision_records")];
      const r = await grantTaskData(ctx, value, { ...grantDeps, ...extra });
      assert.equal(r.status === "refused" ? r.reason : r.status, reason, label);
      assert.deepEqual([await n("select count(*)::int n from agent_task_data_grants"), await n("select count(*)::int n from decision_records")], before, `${label}: nothing recorded`);
    };

    /* One request at the gate alone, naming whatever grant the caller chooses. */
    const atGate = async (taskGrant: { grantId: string; workItemId: string; agentId: string } | undefined, ctx = acme, prompt = "ping", transport = live()) => {
      const before = sent.length;
      const outcome = await generateHebyModelAnswer(
        { correlationId: randomUUID(), tenantId: ctx.tenantId, systemInstructions: hebunInstruction("sys"), userPrompt: prompt, evidence: [], modelId: "", maxOutputTokens: 0 },
        { ...gate, transport, disclosure: { tenantId: ctx.tenantId, actorUserId: ctx.userId, purpose: "assistance", dataClasses: ["conversation", "agent-mandate"], ...(taskGrant ? { taskGrant } : {}) } },
      );
      return { state: outcome.status === "generated" ? "generated" : outcome.state, sent: sent.length - before };
    };
    const refOf = (g: TaskGrantRecord) => ({ grantId: g.grantId, workItemId: g.workItemId, agentId: g.agentId });
    const REFUSED = { state: "DATA_USE_NOT_AUTHORIZED", sent: 0 };

    const features = await draft(acme, "Feature list", "CANARY-ACCEPTED audit trail, human review.", true);
    const unaccepted = await draft(acme, "Second list", "CANARY-UNACCEPTED rumours.", false);

    /* ═══ 1 · CLOSED BY DEFAULT ══════════════════════════════════════════════════════════════════ */
    const w1 = await work();
    await stays("1 no grant", () => assign(w1, engineer), "not-prepared:DATA_USE_NOT_AUTHORIZED");
    assert.deepEqual(await atGate(undefined), REFUSED, "1: the role is not covered without a grant");
    assert.equal(await n(`select count(*)::int n from audit_log where metadata ? 'taskGrant'`), 0, "1: an ungranted run records no grant field");

    /* ═══ 2 · WHO MAY GRANT ══════════════════════════════════════════════════════════════════════ */
    await notGiven("2 nobody", null, await input(w1, engineer), "unauthenticated");
    await notGiven("2 a member without authority", member, await input(w1, engineer), "not-the-governance-authority");
    await notGiven("2 another organization's authority", globex, await input(w1, engineer), "role-changed");
    await notGiven("2 another organization, no role", globex, await input(w1, engineer, { roleMandateId: null, emptyScopeConfirmed: true }), "persistence-unavailable");
    /* AGENT-WORK-PACKAGE-1: a permission that names neither a role nor a record needs the person's own word. */
    await notGiven("2 an empty permission nobody confirmed", acme, await input(w1, engineer, { roleMandateId: null }), "empty-scope-unconfirmed");
    const g1 = await give(w1, engineer, { inputRefs: [features.ref, formatKnowledgeVersionRef(NODE.public)] });
    const decision = (await rows(
      `select s.governance_domain, d.outcome, d.actor_type from decision_records d join governance_sessions s on s.id = d.session_id where d.subject_id = $1`, [g1.grantId],
    ))[0];
    assert.deepEqual(decision, { governance_domain: "agent-task-data-grant", outcome: "agent-task-data-grant-authorized", actor_type: "human" }, "2: it is a Governance decision of its own kind, by a person");
    for (const [label, sql] of [
      ["update", `update agent_task_data_grants set max_calls = 9`],
      ["delete", `delete from agent_task_data_grants`],
      ["truncate", `truncate agent_task_data_grants`],
    ] as const) {
      await assert.rejects(setup.query(sql), /insert-only/, `2: the table refuses ${label}`);
    }
    const insert = (over: Record<string, string>) => {
      const cols: Record<string, string> = {
        tenant_id: "tenant_id", work_item_id: "work_item_id", agent_id: "agent_id", grant_revision: "2", state: "'active'", include_role: "include_role", role_mandate_id: "role_mandate_id",
        input_refs: "input_refs", not_before: "not_before", not_after: "not_after", max_calls: "max_calls", max_cost_micro_usd: "max_cost_micro_usd",
        governance_decision_id: "(select id from decision_records where id not in (select governance_decision_id from agent_task_data_grants) limit 1)", governance_session_id: "governance_session_id",
        authorized_by_actor_type: "authorized_by_actor_type", authorized_by_actor_id: "authorized_by_actor_id", authorized_at: "authorized_at", supersedes_grant_id: "id", ...over,
      };
      return setup.query(`insert into agent_task_data_grants (${Object.keys(cols).join(", ")}) select ${Object.values(cols).join(", ")} from agent_task_data_grants where id = '${g1.grantId}'`);
    };
    for (const [constraint, over] of [
      ["human_authorizer_chk", { authorized_by_actor_type: "'agent'" }],
      ["window_chk", { not_after: "not_before + interval '25 hours'" }],
      ["limits_chk", { max_calls: "11" }],
      ["limits_chk", { max_cost_micro_usd: "1000001" }],
      ["inputs_chk", { input_refs: "array['a','b','c','d','e','f']" }],
      ["role_chk", { include_role: "false" }],
      ["tenant_agent_fk", { agent_id: `'${randomUUID()}'` }],
      ["tenant_work_item_fk", { work_item_id: `'${randomUUID()}'` }],
      ["lineage_chk", { supersedes_grant_id: "null" }],
    ] as const) {
      await assert.rejects(insert(over as Record<string, string>), new RegExp(constraint), `2: the table itself refuses ${JSON.stringify(over)}`);
    }

    /* ═══ 3 · WHAT MAY BE NAMED ══════════════════════════════════════════════════════════════════ */
    const w3 = await work();
    const foreign = await draft(globex, "Foreign", "CANARY-FOREIGN", true);
    const retired = await draft(acme, "Retired", "CANARY-RETIRED", true);
    assert.equal((await retireWorkArtifact(acme, { artifactId: retired.id }, deps)).status, "retired");
    const contact = await draft(acme, "Contact", `Write to ${["buyer", "outside-firm.com"].join("@")}.`, true);
    const long = await draft(acme, "Long", "x".repeat(12_001), true);
    for (const [label, over, reason] of [
      ["eleven calls", { maxCalls: 11 }, "invalid-grant"],
      ["no calls", { maxCalls: 0 }, "invalid-grant"],
      ["calls as text", { maxCalls: "3" }, "invalid-grant"],
      ["over a dollar", { maxCostMicroUsd: 1_000_001 }, "invalid-grant"],
      ["two days", { hours: 48 }, "invalid-grant"],
      ["six records", { inputRefs: [1, 2, 3, 4, 5, 6].map((r) => formatWorkArtifactRef(features.id, r)) }, "invalid-grant"],
      ["the same record twice", { inputRefs: [features.ref, features.ref] }, "invalid-grant"],
      ["an invented record kind", { inputRefs: ["governance/all"] }, "invalid-grant"],
      ["an unversioned draft", { inputRefs: [features.id] }, "invalid-grant"],
      ["no reason", { justification: "short" }, "justification-required"],
      ["a role nobody read", { roleMandateId: randomUUID() }, "role-changed"],
      ["another agent's role", { roleMandateId: await roleOf(writer) }, "role-changed"],
      ["a revision nobody saw", { observedGrantRevision: 4 }, "stale-grant-revision"],
      ["an unaccepted draft", { inputRefs: [unaccepted.ref] }, "input-not-sendable"],
      ["a revision that does not exist", { inputRefs: [formatWorkArtifactRef(features.id, 7)] }, "input-not-sendable"],
      ["another organization's draft", { inputRefs: [foreign.ref] }, "input-not-sendable"],
      ["a retired draft", { inputRefs: [retired.ref] }, "input-not-sendable"],
      ["a draft with contact details", { inputRefs: [contact.ref] }, "input-not-sendable"],
      ["a draft too long to send whole", { inputRefs: [long.ref] }, "input-not-sendable"],
      ...(["private", "unknown", "unratified", "contact", "rejected"] as const).map((k) => [`${k} Knowledge`, { inputRefs: [formatKnowledgeVersionRef(NODE[k])] }, "input-not-sendable"] as const),
      ["one good and one private", { inputRefs: [features.ref, formatKnowledgeVersionRef(NODE.private)] }, "input-not-sendable"],
    ] as const) {
      await notGiven(`3 ${label}`, acme, await input(w3, engineer, over as Partial<GrantTaskDataInput>), reason);
    }
    const panel = await readTaskGrantPanel(acme, { workItemId: w1, agentId: engineer }, grantDeps);
    assert.ok(panel.status === "read" && panel.standing === "in-force" && panel.role?.text === ENGINEER_ROLE, JSON.stringify(panel));
    const offered = panel.candidates.map((c) => c.ref);
    assert.deepEqual(offered.filter((r) => r.startsWith("knowledge/")).sort(), [NODE.public, NODE.other].map(formatKnowledgeVersionRef).sort(), "3: only public Knowledge is offered");
    assert.ok(offered.includes(features.ref) && ![unaccepted, foreign, retired].some((d) => offered.includes(d.ref)), "3: only accepted drafts are offered");
    assert.deepEqual(await readTaskGrantPanel(member, { workItemId: w1, agentId: engineer }, grantDeps), { status: "refused", reason: "not-the-governance-authority" });

    /* ═══ 4 · WHAT IS SENT ═══════════════════════════════════════════════════════════════════════ */
    const body = await runs("4 granted", () => assign(w1, engineer));
    for (const text of ["CANARY-ROLE-ENGINEER", "CANARY-ACCEPTED", "CANARY-KNOWLEDGE-PUBLIC", "List the product features"]) assert.ok(body.includes(text), `4: ${text} is sent`);
    const allowedCanaries = new Set(["CANARY-ROLE-ENGINEER", "CANARY-ACCEPTED", "CANARY-KNOWLEDGE-PUBLIC"]);
    assert.deepEqual((body.match(/CANARY-[A-Z-]*[A-Z]/g) ?? []).filter((c) => !allowedCanaries.has(c)), [], "4: no other record, role, title or work name is sent");
    for (const id of [g1.grantId, engineer, w1, acme.tenantId, acme.userId, NODE.public]) assert.ok(!body.includes(id), "4: no internal id is sent");

    /* ═══ 5 · WHAT IS RECORDED ═══════════════════════════════════════════════════════════════════ */
    const audited = await rows<{ action: string; metadata: { taskGrant: Record<string, unknown> } }>(`select action, metadata from audit_log where metadata->'taskGrant'->>'grantId' = $1 order by occurred_at`, [g1.grantId]);
    /* TASK-OUTPUT-1 — the draft and its check are two calls of the same permission, each charged and measured; then what the check said. */
    assert.deepEqual(audited.map((r) => r.action).sort(), ["agent-draft.checked", ...Array(2).fill("external-ai.disclosure.authorized"), ...Array(2).fill("external-ai.model-call.usage-recorded")], "5: two charges, two measured usages, one check record");
    for (const { metadata } of audited.filter((r) => r.metadata.taskGrant.reservedCostMicroUsd !== undefined)) assert.deepEqual([metadata.taskGrant.agentId, metadata.taskGrant.workItemId], [engineer, w1]);
    const charge = audited.find((r) => r.metadata.taskGrant.reservedCostMicroUsd !== undefined)!.metadata.taskGrant;
    assert.deepEqual(Object.keys(charge).sort(), ["agentId", "grantId", "reservedCostMicroUsd", "workItemId"]);
    assert.deepEqual([charge.agentId, charge.workItemId], [engineer, w1]);
    assert.equal(await n(`select count(*)::int n from audit_log where metadata::text like '%CANARY%'`), 0, "5: no audit row holds content");
    assert.equal(await n(`select count(*)::int n from decision_records where evidence::text like '%CANARY%' and subject_id = $1`, [g1.grantId]), 0, "5: nor the decision");
    const used = await readTaskGrantPanel(acme, { workItemId: w1, agentId: engineer }, grantDeps);
    assert.ok(used.status === "read" && used.usage?.calls === 2 && used.lastCall?.inputTokens === 700 && used.lastCall.outputTokens === 20, JSON.stringify(used));
    assert.ok(used.usage!.reservedMicroUsd > (used.lastCall!.estimatedCostUsd ?? Infinity) * 1_000_000, "5: the reserve is above what the call cost");

    /* ═══ 6 · ONE AGENT, ONE WORK ITEM, ONE ORGANIZATION ═════════════════════════════════════════ */
    await stays("6 the other agent", () => assign(w1, writer), "not-prepared:DATA_USE_NOT_AUTHORIZED");
    await stays("6 other work", () => assign(w3, engineer), "not-prepared:DATA_USE_NOT_AUTHORIZED");
    assert.deepEqual(await atGate({ ...refOf(g1), agentId: writer }), REFUSED, "6: the grant named for another agent");
    assert.deepEqual(await atGate({ ...refOf(g1), workItemId: w3 }), REFUSED, "6: for other work");
    assert.deepEqual(await atGate(refOf(g1), globex), REFUSED, "6: from another organization");
    assert.deepEqual(await atGate({ ...refOf(g1), grantId: randomUUID() }), REFUSED, "6: an invented grant");
    const bare = await give(w3, writer, { roleMandateId: null, inputRefs: [features.ref] });
    const noRole = await runs("6 a grant without the role", () => assign(w3, writer));
    assert.ok(noRole.includes("CANARY-ACCEPTED") && !noRole.includes("CANARY-ROLE"), "6: no role unless it was granted");
    assert.deepEqual(await atGate(refOf(bare)), REFUSED, "6: a grant without the role does not cover the role");

    /* ═══ 7 · THE LIMITS HOLD FOR CONCURRENT REQUESTS ════════════════════════════════════════════ */
    const w7 = await work();
    const three = await give(w7, engineer, { maxCalls: 3 });
    const rush = await Promise.all(Array.from({ length: 12 }, () => atGate(refOf(three)).then((r) => r.state)));
    assert.deepEqual([rush.filter((s) => s === "generated").length, rush.filter((s) => s === "TASK_GRANT_EXHAUSTED").length], [3, 9], "7: twelve at once, three allowed");
    assert.equal(await n(`select count(*)::int n from audit_log where action = 'external-ai.disclosure.authorized' and metadata->'taskGrant'->>'grantId' = $1`, [three.grantId]), 3);
    await stays("7 no call left", () => assign(w7, engineer), "task-grant-limit-reached");
    const one = Number((await rows<{ c: string }>(`select metadata->'taskGrant'->>'reservedCostMicroUsd' c from audit_log where action = 'external-ai.disclosure.authorized' and metadata->'taskGrant'->>'grantId' = $1 limit 1`, [three.grantId]))[0]!.c);
    const w7b = await work();
    const two = await give(w7b, engineer, { maxCostMicroUsd: one * 2 + 1 });
    const costRush = await Promise.all(Array.from({ length: 6 }, () => atGate(refOf(two)).then((r) => r.state)));
    assert.equal(costRush.filter((s) => s === "generated").length, 2, "7: the cost limit holds for concurrent requests too");
    const w7c = await work();
    const cheap = await give(w7c, engineer, { maxCostMicroUsd: one - 1 });
    assert.deepEqual(await atGate(refOf(cheap)), { state: "TASK_GRANT_EXHAUSTED", sent: 0 }, "7: a call that could cost more than the limit is never sent");
    /* The process budget is shared by every tenant: calls a grant refuses take none of it. */
    const oneUnit = createLiveClaudeTransport({ apiKey: "sk-fake-grant", spendBudget: createLiveSpendBudget(1), fetchImpl });
    for (let i = 0; i < 3; i++) assert.equal((await atGate(refOf(cheap), acme, "ping", oneUnit)).state, "TASK_GRANT_EXHAUSTED");
    const w7d = refOf(await give(await work(), engineer));
    assert.deepEqual(await atGate(w7d, acme, "ping", oneUnit), { state: "generated", sent: 1 }, "7: refused calls left the shared budget whole");
    await assert.rejects(atGate(w7d, acme, "ping", oneUnit), "7: and a granted call still pays for its unit");
    assert.equal(await n(`select count(*)::int n from audit_log where action = 'external-ai.disclosure.authorized' and metadata->'taskGrant'->>'grantId' = $1`, [w7d.grantId]), 1, "7: a call the budget refused is not charged to the grant");
    const request = { correlationId: "c", systemInstructions: hebunInstruction("sys"), userPrompt: "ğ".repeat(1000), evidence: [], modelId: "", maxOutputTokens: 0 } as ModelGenerationRequest;
    assert.equal(worstCaseCostMicroUsd(request, "a-model-with-no-price", 100), null, "7: no price, no call");
    assert.equal(worstCaseCostMicroUsd({ ...request, webSearch: { maxUses: 1 } }, MODEL, 100), null, "7: no web search under a grant");
    assert.ok(worstCaseCostMicroUsd(request, MODEL, 100)! > worstCaseCostMicroUsd({ ...request, userPrompt: "g".repeat(1000) }, MODEL, 100)!, "7: bytes are counted, not characters");

    /* ═══ 8 · WHEN IT ENDS ═══════════════════════════════════════════════════════════════════════ */
    const w8 = await work();
    const ended = await give(w8, engineer);
    await runs("8 in force", () => assign(w8, engineer));
    const withdraw = async (workItemId: string, agentId: string, ctx = acme) =>
      withdrawTaskData(ctx, { workItemId, agentId, justification: WHY }, grantDeps);
    assert.deepEqual(await withdraw(w8, engineer, member), { status: "refused", reason: "not-the-governance-authority", withdrawn: 0 });
    const withdrawn = await withdraw(w8, engineer);
    assert.ok(withdrawn.status === "withdrawn" && withdrawn.grants[0]!.state === "withdrawn" && withdrawn.grants[0]!.notAfter === ended.notAfter, "8: a withdrawal carries the scope forward");
    await stays("8 withdrawn", () => assign(w8, engineer), "task-grant-withdrawn");
    assert.deepEqual(await atGate(refOf(ended)), REFUSED, "8: the grant that was withdrawn");
    /* Asked alone, before any limit is counted: a class the organization itself allows is refused too. */
    const alone = await authorizeExternalAiDisclosure({ tenantId: acme.tenantId, actorUserId: acme.userId, purpose: "assistance", dataClasses: ["conversation"], taskGrant: refOf(ended) }, true, MODEL, db);
    assert.notEqual(alone.disposition, "authorized", "8: authorization itself refuses a withdrawn grant");
    assert.deepEqual(await atGate(refOf((withdrawn as { grants: readonly TaskGrantRecord[] }).grants[0]!)), REFUSED, "8: nor its withdrawal row");
    assert.deepEqual(await withdraw(w8, engineer), { status: "refused", reason: "no-active-grant", withdrawn: 0 });

    /* Revising after a change request is the same permission: the agent's own draft, and nothing wider. */
    const wr = await work();
    await give(wr, engineer);
    const made = await assign(wr, engineer);
    assert.ok(made.status === "prepared");
    assert.equal((await declareWorkEvidenceReference(acme, { workItemId: wr, referent: { kind: "work-artifact", referentId: made.artifactId } }, deps)).status, "recorded");
    const asked = await requestArtifactRevisionChanges(acme, { artifactId: made.artifactId, revisionId: (await readWorkArtifactHistory(acme, made.artifactId, deps))[0]!.id, justification: "CANARY-REASON please shorten the list." }, deps);
    assert.ok(asked.status === "reviewed", JSON.stringify(asked));
    const revise = () =>
      reviseWorkDraft({ workItemId: wr, artifactId: made.artifactId, agentId: engineer, prompt: "Shorten it.", expectedRevisionNo: 1, reviewBasisDecisionId: asked.decisionId }, depsFor(acme)) as ReturnType<typeof assign>;
    await withdraw(wr, engineer);
    await stays("8 revising after the withdrawal", revise, "task-grant-withdrawn");
    await give(wr, engineer);
    const revised = await runs("8 revising under a grant", revise);
    assert.ok(revised.includes("Feature list: audit trail; human review.") && revised.includes("CANARY-ROLE-ENGINEER"), "8: its own draft and role");
    assert.deepEqual((revised.match(/CANARY-[A-Z-]*[A-Z]/g) ?? []).filter((c) => c !== "CANARY-ROLE-ENGINEER"), [], "8: nothing else");

    /* Another agent's grant never carries this agent's draft: it is not an accepted record, and nobody named it. */
    const askedAgain = await requestArtifactRevisionChanges(acme, { artifactId: made.artifactId, revisionId: (await readWorkArtifactHistory(acme, made.artifactId, deps)).find((r) => r.current)!.id, justification: "Please shorten the list once more." }, deps);
    assert.ok(askedAgain.status === "reviewed", JSON.stringify(askedAgain));
    await give(wr, writer);
    await stays(
      "8 revising another author's draft",
      () => reviseWorkDraft({ workItemId: wr, artifactId: made.artifactId, agentId: writer, prompt: "Shorten it.", expectedRevisionNo: 2, reviewBasisDecisionId: askedAgain.decisionId }, depsFor(acme)) as ReturnType<typeof assign>,
      "not-prepared:task-grant-draft-not-own",
    );

    const w8b = await work();
    const old = await give(w8b, engineer, {}, new Date(Date.now() - 2 * 3_600_000));
    await stays("8 expired", () => assign(w8b, engineer), "task-grant-expired");
    assert.deepEqual(await atGate(refOf(old)), REFUSED, "8: an expired grant at the gate");
    const again = await give(w8b, engineer, { maxCalls: 1 });
    assert.deepEqual(await atGate(refOf(old)), REFUSED, "8: the earlier revision stays closed after a new one");
    assert.equal((await atGate(refOf(again))).state, "generated");
    const [from, until] = [Date.parse(again.notBefore), Date.parse(again.notAfter)];
    assert.deepEqual([from - 1, from, until - 1, until].map((t) => taskGrantStanding(again, new Date(t))), ["not-started", "in-force", "in-force", "expired"], "8: the boundaries");
    assert.notEqual(taskGrantStanding({ ...again, notAfter: "nonsense" }, new Date()), "in-force", "8: an unreadable time is not in force");

    const w8c = await work();
    const first = await input(w8c, engineer);
    const both = await Promise.all([1, 2, 3].map(() => grantTaskData(acme, first, grantDeps)));
    assert.equal(both.filter((r) => r.status === "recorded").length, 1, "8: three people at once, one grant");

    const w8d = await work();
    await give(w8d, engineer, { inputRefs: [features.ref] });
    assert.equal((await reviseWorkArtifact(acme, { artifactId: features.id, content: "CANARY-REVISED text." }, deps)).status, "revised");
    await stays("8 the record was revised", () => assign(w8d, engineer), "task-grant-input-not-sendable");
    await acceptCurrent(acme, features.id);
    await stays("8 even when the new revision is accepted", () => assign(w8d, engineer), "task-grant-input-not-sendable");

    const w8e = await work();
    await give(w8e, engineer, { inputRefs: [formatKnowledgeVersionRef(NODE.other)] });
    cleared.set(NODE.other, "denied");
    await stays("8 Knowledge no longer public", () => assign(w8e, engineer), "task-grant-input-not-sendable");
    cleared.set(NODE.other, "allowed");
    knowledgeReadable = false;
    await stays("8 Knowledge unreadable", () => assign(w8e, engineer), "task-grant-unavailable");
    knowledgeReadable = true;
    await runs("8 readable again", () => assign(w8e, engineer));

    await mandate(acme, engineer, "CANARY-ROLE-REVISED does something else entirely now.", product);
    await stays("8 the role was revised", () => assign(w8e, engineer), "task-grant-role-changed");

    /* ═══ 10 · A CONTENT DRAFT ═══════════════════════════════════════════════════════════════════ */
    const w10 = await work();
    await give(w10, writer, { inputRefs: [formatKnowledgeVersionRef(NODE.public)] });
    const content = await runs("10 content", () => assign(w10, writer, acme, { artifactType: "content-draft", intendedDestination: "instagram" }));
    assert.ok(content.includes("CANARY-KNOWLEDGE-PUBLIC") && content.includes("CANARY-ROLE-WRITER") && !content.includes("CANARY-KNOWLEDGE-OTHER"), "10: the named fact only");

    const [shown] = await rows<{ status: string; items: number }>(
      `select r.status, (select count(*)::int from heby_answer_evidence_item i where i.evidence_set_id = r.id) items from heby_answer_evidence_set r order by r.recorded_at desc limit 1`,
    );
    assert.deepEqual(shown, { status: "person-selected", items: 1 }, "10: the reviewer is shown the granted Knowledge, as a person's selection");
    assert.ok(!content.includes("complete set of Knowledge") && content.includes("a person selected"), "10: the model is told the same");

    /* ═══ 11 · A FAILED READ IS NOT AN ABSENCE ═══════════════════════════════════════════════════ */
    const without = (table: unknown, db: typeof handle.db = handle.db): typeof handle.db => new Proxy(db, {
      get(target, key) {
        const value = Reflect.get(target, key) as unknown;
        if (key === "transaction") return (run: (tx: typeof handle.db) => unknown) => target.transaction((tx) => run(without(table, tx as unknown as typeof handle.db)) as Promise<unknown>);
        if (key !== "select") return typeof value === "function" ? value.bind(target) : value;
        return (...args: unknown[]) => {
          const query = (value as (...a: unknown[]) => { from: (t: unknown) => unknown }).apply(target, args);
          return { from: (t: unknown) => { if (t === table) throw new Error("read failed"); return query.from(t); } };
        };
      },
    }) as typeof handle.db;
    const w11 = await work();
    const accepted11 = await draft(acme, "Eleventh", "An accepted text.", true);
    const g11 = await give(w11, engineer, { inputRefs: [accepted11.ref] });
    const resolved = async (over: object = {}) => {
      const r = await resolveGrantedTask(acme, w11, engineer, { ...grantDeps, ...over });
      return r.status === "refused" ? r.reason : r.status;
    };
    assert.equal(await resolved(), "granted");
    for (const [label, table] of [["drafts", workArtifacts], ["revisions", workArtifactRevisions], ["reviews", decisionRecords], ["grants", agentTaskDataGrants]] as const) {
      assert.equal(await resolved({ getDb: () => without(table) }), "task-grant-unavailable", `11: unreadable ${label} are not a changed record`);
    }
    const request11 = { tenantId: acme.tenantId, actorUserId: acme.userId, purpose: "assistance", dataClasses: ["conversation"], taskGrant: refOf(g11) } as const;
    const tenantRead = async (getDb: () => typeof handle.db, taskGrant = request11.taskGrant) => {
      const d = await authorizeExternalAiDisclosure({ ...request11, taskGrant }, true, MODEL, { getDb }, parsed.record.accountRef);
      return [d.disposition === "authorized", d.components.tenant];
    };
    assert.deepEqual(await tenantRead(() => handle.db), [true, "active"]);
    assert.deepEqual(await tenantRead(() => without(agentTaskDataGrants)), [false, "unavailable"], "11: an unreadable grant is recorded as unreadable");
    assert.deepEqual(await tenantRead(() => handle.db, { ...request11.taskGrant, grantId: randomUUID() }), [false, "absent"], "11: a grant that is not there");
    const nobody = randomUUID();
    assert.deepEqual(await atGate({ ...refOf(g11), grantId: nobody }), REFUSED);
    const [refusedRow] = await rows<{ action: string; grant: unknown }>(`select action, metadata->'taskGrant' "grant" from audit_log where metadata->'taskGrant'->>'grantId' = $1`, [nobody]);
    assert.ok(refusedRow && refusedRow.action !== "external-ai.disclosure.authorized", "11: a refusal names the grant it was asked under");
    assert.deepEqual(refusedRow!.grant, { ...refOf(g11), grantId: nobody, reservedCostMicroUsd: 0 }, "11: and is charged nothing");

    /* ═══ 12 · WHERE A DRAFT CAME FROM ═══════════════════════════════════════════════════════════ */
    /* A draft on a work item, with the change request a revision needs. */
    const underReview = async (workItemId: string, artifactId: string) => {
      const linked = await declareWorkEvidenceReference(acme, { workItemId, referent: { kind: "work-artifact", referentId: artifactId } }, deps);
      assert.equal(linked.status, "recorded", JSON.stringify(linked));
      const current = (await readWorkArtifactHistory(acme, artifactId, deps)).find((rev) => rev.current)!;
      const asked = await requestArtifactRevisionChanges(acme, { artifactId, revisionId: current.id, justification: "Please shorten the list for this proof." }, deps);
      assert.ok(asked.status === "reviewed", JSON.stringify(asked));
      return (over: Partial<AssignWorkDraftDeps["preparation"]> = {}) => {
        const d = depsFor(acme);
        return reviseWorkDraft(
          { workItemId, artifactId, agentId: engineer, prompt: "Shorten it.", expectedRevisionNo: current.revisionNo, reviewBasisDecisionId: asked.decisionId },
          { ...d, preparation: { ...d.preparation, ...over } } as AssignWorkDraftDeps,
        ) as ReturnType<typeof assign>;
      };
    };
    const written = async (label: string, workItemId: string, text: string): Promise<string> => {
      reply = text;
      await runs(label, () => assign(workItemId, engineer));
      reply = "Feature list: audit trail; human review.";
      return (await rows<{ id: string }>(`select artifact_id id from work_artifact_revisions where content = $1`, [text]))[0]!.id;
    };
    const ORIGIN = "not-prepared:task-grant-draft-origin";

    /* The organization once allowed the roles: the agent writes two drafts from the ordinary, wide context. */
    const [wOld, wOld2] = [await work(), await work()];
    assert.equal((await allow(acme, 1, ["conversation", "knowledge", "work-artifact", "agent-mandate"])).status, "written");
    const wide = await written("12 before grants", wOld, "CANARY-WIDE text from the ordinary context.");
    const wideAccepted = await written("12 before grants, accepted", wOld2, "CANARY-WIDE-ACCEPTED text from the ordinary context.");
    assert.equal((await allow(acme, 2)).status, "written");
    await acceptCurrent(acme, wideAccepted);
    /* From here every request runs under a grant. */
    const sentBefore = sent.length;
    const untouched = await rows(`select id, content, content_digest from work_artifact_revisions where artifact_id in ($1, $2) order by id`, [wide, wideAccepted]);

    const reviseWide = await underReview(wOld, wide);
    await give(wOld, engineer);
    await stays("12 a draft written outside a grant", reviseWide, ORIGIN);
    const wideRef = formatWorkArtifactRef(wideAccepted, 1);
    await notGiven("12 even accepted and named", acme, await input(wOld2, engineer, { inputRefs: [wideRef] }), "input-not-sendable");
    const seen = await readTaskGrantPanel(acme, { workItemId: wOld2, agentId: engineer }, grantDeps);
    assert.ok(seen.status === "read" && !seen.candidates.some((c) => c.ref === wideRef) && seen.withheldDrafts >= 1, "12: not offered, and the person is told some are not");
    assert.deepEqual(await rows(`select id, content, content_digest from work_artifact_revisions where artifact_id in ($1, $2) order by id`, [wide, wideAccepted]), untouched, "12: the blocked drafts are not changed");

    /* The advice given: an open draft blocks a new one until it is retired. */
    const looped = await assign(wOld, engineer);
    assert.ok(looped.status === "refused" && looped.reason === "draft-open", JSON.stringify(looped));

    /* Filing blocked text again does not make it a person's: not as a revision, edited or not, nor as a new draft. */
    const byHand = async (label: string, artifactId: string, revisionNo: number) => {
      await acceptCurrent(acme, artifactId);
      await notGiven(label, acme, await input(wOld2, engineer, { inputRefs: [formatWorkArtifactRef(artifactId, revisionNo)] }), "input-not-sendable");
    };
    const WIDE_TEXT = "CANARY-WIDE-ACCEPTED text from the ordinary context.";
    assert.equal((await reviseWorkArtifact(acme, { artifactId: wideAccepted, content: "CANARY-WIDE-EDITED by a person." }, deps)).status, "revised");
    await byHand("12 a person's edit of a blocked draft", wideAccepted, 2);
    const [wideMessage] = await rows<{ id: string }>(`select source_message_id id from work_artifact_revisions where artifact_id = $1 and revision_no = 1`, [wideAccepted]);
    for (const [label, content, over] of [
      ["the same text in a new draft", WIDE_TEXT, {}],
      ["the same text, spaced differently", WIDE_TEXT.replaceAll(" ", "\n "), {}],
      ["a person's draft that names the ungranted call", "CANARY-WIDE reworded.", { sourceMessageId: wideMessage!.id }],
      ["a copy of that draft, naming no call", "CANARY-WIDE reworded.", {}],
      ["a copy of the blocked draft's edit", "CANARY-WIDE-EDITED by a person.", {}],
      ["a copy of that copy, spaced differently", "CANARY-WIDE-EDITED  by a person.", {}],
    ] as const) {
      const copy = await createWorkArtifact(acme, { artifactType: "operational-plan", title: "Copied", content, ...over }, "operations", deps);
      assert.ok(copy.status === "created", JSON.stringify(copy));
      await byHand(`12 ${label}`, copy.artifactId, 1);
    }
    /* A model's answer nobody filed is a model's text too. */
    await setup.query(`insert into messages (tenant_id, conversation_id, role, content, origin) select tenant_id, conversation_id, 'assistant', 'CANARY-WIDE chat answer.', 'model' from messages where id = $1`, [wideMessage!.id]);
    const chat = await createWorkArtifact(acme, { artifactType: "operational-plan", title: "From chat", content: "CANARY-WIDE chat answer.  " }, "operations", deps);
    assert.ok(chat.status === "created", JSON.stringify(chat));
    await byHand("12 a chat answer filed by hand", chat.artifactId, 1);

    const unreadCopy = await readTaskGrantPanel(acme, { workItemId: wOld2, agentId: engineer }, { ...grantDeps, getDb: () => without(messages) });
    assert.equal(unreadCopy.status, "unavailable", "12: texts that cannot be compared are not called unrepeated");

    /* Another organization's records neither vouch for a draft nor block one. */
    const [theirs] = await rows<{ id: string }>(`insert into conversations (tenant_id) values ($1) returning id`, [globex.tenantId]);
    await setup.query(`insert into messages (tenant_id, conversation_id, role, content, origin) values ($1, $2, 'assistant', 'A person wrote this instead.', 'model')`, [globex.tenantId, theirs!.id]);

    /* A person's own new draft, and their own revision of it, travel once accepted. */
    const typed = await createWorkArtifact(acme, { artifactType: "operational-plan", title: "Typed", content: "First version." }, "operations", deps);
    assert.ok(typed.status === "created", JSON.stringify(typed));
    assert.equal((await reviseWorkArtifact(acme, { artifactId: typed.artifactId, content: "A person wrote this instead." }, deps)).status, "revised");
    await acceptCurrent(acme, typed.artifactId);
    await give(wOld2, engineer, { inputRefs: [formatWorkArtifactRef(typed.artifactId, 2)] });
    assert.ok((await runs("12 a person's own text", () => assign(wOld2, engineer))).includes("A person wrote this instead."));

    /* Written under a grant: it may come back only under one that covers what it was written from. */
    const w12 = await work();
    const roleless = { roleMandateId: null } as const;
    await give(w12, engineer, { inputRefs: [accepted11.ref] });
    const own = await written("12 under a grant", w12, "Own draft from the eleventh text.");
    const reviseOwn = await underReview(w12, own);
    for (const [label, over] of [
      ["without the record it was written from", {}],
      ["naming another record instead", { inputRefs: [formatKnowledgeVersionRef(NODE.public)] }],
      ["without the role it was written with", { ...roleless, inputRefs: [accepted11.ref] }],
    ] as const) {
      await give(w12, engineer, over);
      await stays(`12 a narrower grant, ${label}`, reviseOwn, ORIGIN);
    }
    await give(w12, engineer, { inputRefs: [accepted11.ref, formatKnowledgeVersionRef(NODE.public)] });
    /* The record must show one call, under a grant, that returned exactly this text. */
    const [call] = await rows<{ id: string; correlation_id: string; content: string }>(
      `select m.id, m.correlation_id, m.content from messages m join work_artifact_revisions v on v.source_message_id = m.id where v.artifact_id = $1`, [own],
    );
    await setup.query(`update messages set correlation_id = null where id = $1`, [call!.id]);
    await stays("12 no call on record", reviseOwn, ORIGIN);
    await setup.query(`update messages set correlation_id = $2, content = 'other text' where id = $1`, [call!.id, call!.correlation_id]);
    await stays("12 the call returned another text", reviseOwn, ORIGIN);
    await setup.query(`update messages set content = $2, origin = 'deterministic' where id = $1`, [call!.id, call!.content]);
    await stays("12 not a model's text", reviseOwn, ORIGIN);
    await setup.query(`update messages set origin = 'model' where id = $1`, [call!.id]);
    await stays("12 its origin cannot be read", () => reviseOwn({ read: { getDb: () => without(messages) } }), "not-prepared:task-grant-unavailable");
    assert.ok((await runs("12 a grant that covers it", reviseOwn)).includes("Own draft from the eleventh text."), "12: its own draft comes back");

    /* The same agent's draft for other work is not this work's. */
    const w12b = await work();
    const elsewhere = await underReview(w12b, await (async () => {
      const w12c = await work();
      await give(w12c, engineer);
      return written("12 other work", w12c, "Own draft for other work.");
    })());
    await give(w12b, engineer);
    await stays("12 written for other work", elsewhere, ORIGIN);

    /* Two calls under one correlation prove nothing about which one wrote the text. */
    const w12d = await work();
    await give(w12d, engineer);
    const doubled = await written("12 doubled", w12d, "Own draft with two calls on record.");
    const reviseDoubled = await underReview(w12d, doubled);
    await setup.query(
      `insert into audit_log (tenant_id, actor_type, actor_id, action, entity_type, entity_id, correlation_id, occurred_at, result, metadata)
       select a.tenant_id, a.actor_type, a.actor_id, a.action, a.entity_type, gen_random_uuid(), a.correlation_id, a.occurred_at, a.result, a.metadata - 'taskGrant'
       from audit_log a join messages m on m.correlation_id = a.correlation_id join work_artifact_revisions v on v.source_message_id = m.id
       where v.artifact_id = $1 and a.action = 'external-ai.disclosure.authorized'`, [doubled],
    );
    await stays("12 two calls on record", reviseDoubled, ORIGIN);

    /* The chain this exists for: written under a grant, accepted, named, and handed to the next agent. */
    const w12e = await work();
    await give(w12e, engineer);
    const handed = await written("12 the first agent", w12e, "Feature list for the next agent.");
    await acceptCurrent(acme, handed);
    const handedRef = { inputRefs: [formatWorkArtifactRef(handed, 1)] };
    const [stored] = await rows<{ source_message_id: string }>(`select source_message_id from work_artifact_revisions where artifact_id = $1`, [handed]);
    await setup.query(`update work_artifact_revisions set source_message_id = null where artifact_id = $1`, [handed]);
    await notGiven("12 an agent's text with no call behind it", acme, await input(w12e, writer, handedRef), "input-not-sendable");
    await setup.query(`update work_artifact_revisions set source_message_id = $2, authored_by_actor_id = $3 where artifact_id = $1`, [handed, stored!.source_message_id, writer]);
    await notGiven("12 a call made for another agent", acme, await input(w12e, writer, handedRef), "input-not-sendable");
    await setup.query(`update work_artifact_revisions set authored_by_actor_id = $2 where artifact_id = $1`, [handed, engineer]);
    const next = await work();
    await give(next, writer, { inputRefs: [formatWorkArtifactRef(handed, 1)] });
    assert.ok((await runs("12 the next agent", () => assign(next, writer))).includes("Feature list for the next agent."));
    const unread = await resolveGrantedTask(acme, next, writer, { ...grantDeps, getDb: () => without(messages) });
    assert.ok(unread.status === "refused" && unread.reason === "task-grant-unavailable", "12: an unreadable origin is not an unverified one");
    assert.ok(!sent.slice(sentBefore).some((body) => /CANARY-WIDE/.test(body)), "12: no text of a draft written outside a grant ever left under one");

    /* ═══ 13 · WITHDRAWING ═══════════════════════════════════════════════════════════════════════ */
    const end = (workItemId: string, agentId: string | null, ctx: TenantContext | null = acme, over: object = {}) =>
      withdrawTaskData(ctx, { workItemId, agentId, justification: WHY }, { ...grantDeps, ...over });
    const states = async (workItemId: string) =>
      (await rows<{ agent_id: string; state: string }>(`select distinct on (agent_id) agent_id, state from agent_task_data_grants where work_item_id = $1 order by agent_id, grant_revision desc`, [workItemId]))
        .map((row) => `${row.agent_id === engineer ? "engineer" : "writer"}:${row.state}`).sort();

    /* Nothing but the grant and the person's authority is read: every other record may be unreadable. */
    const w13 = await work();
    const accepted13 = await draft(acme, "Thirteenth", "An accepted text for thirteen.", true);
    await give(w13, engineer, { inputRefs: [accepted13.ref] });
    const readTables = new Set<string>();
    const broken = (target: typeof handle.db): typeof handle.db => new Proxy(target, {
      get(db0, key) {
        const value = Reflect.get(db0, key) as unknown;
        if (key === "transaction") return (run: (tx: typeof handle.db) => unknown) => db0.transaction((tx) => run(broken(tx as unknown as typeof handle.db)) as Promise<unknown>);
        if (key !== "select") return typeof value === "function" ? value.bind(db0) : value;
        return (...args: unknown[]) => {
          const query = (value as (...a: unknown[]) => { from: (t: unknown) => unknown }).apply(db0, args);
          return { from: (t: unknown) => {
            const name = getTableName(t as Parameters<typeof getTableName>[0]);
            if (/artifact|message|conversation|knowledge|mandate|^agents$|audit/.test(name)) throw new Error(`${name} read failed`);
            readTables.add(name);
            return query.from(t);
          } };
        };
      },
    }) as typeof handle.db;
    const allBroken = { getDb: () => broken(handle.db), knowledge: new Proxy({}, { get() { throw new Error("Knowledge read failed"); } }) };
    assert.equal((await readTaskGrantPanel(acme, { workItemId: w13, agentId: engineer }, { ...grantDeps, ...allBroken })).status, "unavailable", "13: the panel and its lists cannot be read");
    const blind = await end(w13, null, acme, allBroken);
    assert.ok(blind.status === "withdrawn" && blind.grants.length === 1, `13: and the permission still ends: ${JSON.stringify(blind)}`);
    assert.ok(readTables.has("agent_task_data_grants"), "13: the probe saw the reads");
    await stays("13 after it", () => assign(w13, engineer), "task-grant-withdrawn");

    /* Who, where and how many. */
    const [w13b, w13c, w13d0] = [await work(), await work(), await work()];
    for (const [w, a] of [[w13b, engineer], [w13b, writer], [w13c, engineer]] as const) await give(w, a);
    const refusedAs = (reason: string) => ({ status: "refused", reason, withdrawn: 0 });
    assert.deepEqual(await end(w13b, null, null), refusedAs("unauthenticated"));
    assert.deepEqual(await end(w13b, null, member), refusedAs("not-the-governance-authority"));
    assert.deepEqual(await end(w13d0, null, member), refusedAs("not-the-governance-authority"), "13: and is not told whether there was one");
    assert.deepEqual(await end(w13b, null, globex), refusedAs("no-active-grant"), "13: another organization's authority finds nothing");
    assert.deepEqual(await end(w13b, engineer, globex), refusedAs("no-active-grant"));
    assert.deepEqual(await withdrawTaskData(acme, { workItemId: w13b, agentId: undefined, justification: WHY }, grantDeps), refusedAs("invalid-grant"), "13: a missing agent is not every agent");
    assert.deepEqual(await withdrawTaskData(acme, { workItemId: w13b, agentId: null, justification: "short" }, grantDeps), refusedAs("justification-required"));
    assert.deepEqual(await states(w13b), ["engineer:active", "writer:active"], "13: no refusal changed anything");
    /* The same agent's longer history on other work, already ended, does not hide the permission of this one. */
    const elsewhere13 = await work();
    for (let i = 0; i < 15; i += 1) await give(elsewhere13, engineer);
    assert.equal((await end(elsewhere13, null)).status, "withdrawn");
    const all = await end(w13b, null);
    assert.ok(all.status === "withdrawn" && all.grants.length === 2);
    assert.deepEqual([await states(w13b), await states(w13c)], [["engineer:withdrawn", "writer:withdrawn"], ["engineer:active"]], "13: every agent of this work, and no other work");
    assert.deepEqual(await end(w13b, null), refusedAs("no-active-grant"), "13: repeating it is safe");

    /* An authority that could not be read is not an absent one: the person is told to try again, not that they may not. */
    await give(w13b, engineer);
    for (const agentId of [null, engineer]) {
      assert.deepEqual(await end(w13b, agentId, acme, { getDb: () => without(decisionRecords) }), refusedAs("persistence-unavailable"), "13: an unreadable authority");
    }
    assert.equal((await readTaskGrantPanel(acme, { workItemId: w13b, agentId: engineer }, { ...grantDeps, getDb: () => without(decisionRecords) })).status, "unavailable");

    /* A failure on one agent is reported and does not keep the other's permission alive. */
    await give(w13b, writer);
    let transactions = 0;
    const once = new Proxy(handle.db, { get(target, key) {
      const value = Reflect.get(target, key) as unknown;
      if (key === "transaction" && (transactions += 1) === 1) return async () => { throw new Error("connection lost"); };
      return typeof value === "function" ? value.bind(target) : value;
    } }) as typeof handle.db;
    assert.deepEqual(await end(w13b, null, acme, { getDb: () => once }), { status: "refused", reason: "persistence-unavailable", withdrawn: 1 });
    assert.equal((await states(w13b)).filter((state) => state.endsWith("withdrawn")).length, 1);
    assert.equal((await end(w13b, null)).status, "withdrawn");

    /* A CALL THAT IS RUNNING. The request is with the provider; three at once, as many as one process can hold. */
    const running = [await work(), await work(), await work()];
    for (const w of running) await give(w, engineer);
    let answer = () => {};
    provider = new Promise<void>((resolve) => { answer = resolve; });
    const reached = async (label: string, done: () => boolean | Promise<boolean>) => {
      for (let i = 0; i < 400; i += 1) { if (await done()) return; await new Promise((wake) => setTimeout(wake, 25)); }
      assert.fail(`${label}: not reached`);
    };
    const beforeRunning = sent.length;
    let answered = 0;
    const calls = running.map((w) => assign(w, engineer).finally(() => { answered += 1; }));
    await reached("13 three calls at the provider", () => sent.length === beforeRunning + 3);
    for (const w of running) assert.equal((await end(w, null)).status, "withdrawn", "13: a running call does not delay the withdrawal");
    assert.equal(answered, 0, "13: the calls were still running when the permission had ended");
    const second = await atGate(refOf((await rows<TaskGrantRecord>(`select id as "grantId", work_item_id as "workItemId", agent_id as "agentId" from agent_task_data_grants where work_item_id = $1 and state = 'active'`, [running[0]]))[0]!));
    assert.deepEqual(second, REFUSED, "13: no second call starts beside the running one");
    answer();
    provider = Promise.resolve();
    /* AGENT-REVOCATION-1 — was "its draft is filed": an answer written under a withdrawn permission is not a normal draft. */
    for (const result of await Promise.all(calls)) {
      assert.deepEqual([result.status, "reason" in result && result.reason], ["not-prepared", "task-grant-changed-while-preparing"], "13: what was already sent is answered, and files nothing");
    }
    assert.equal(sent.length, beforeRunning + 3, "13: a running call sends nothing more");
    for (const w of running) {
      assert.equal(await n(`select count(*)::int n from audit_log where action = 'external-ai.disclosure.authorized' and metadata->'taskGrant'->>'workItemId' = $1`, [w]), 1, "13: one charge for one call");
      await stays("13 after the running call", () => assign(w, engineer), "task-grant-withdrawn");
    }

    /* BETWEEN the seam's read of the grant and the gate: resolved as in force, then withdrawn, then asked. */
    const w13d = await work();
    await give(w13d, engineer);
    const late = depsFor(acme);
    const lateRun = () => assignWorkDraft(
      { workItemId: w13d, agentId: engineer, prompt: "List them.", title: "Late", artifactType: "operational-plan" },
      { ...late, preparation: { ...late.preparation, generate: async (request: ModelGenerationRequest, d: Parameters<typeof generateHebyModelAnswer>[1]) => {
        assert.equal((await end(w13d, engineer)).status, "withdrawn");
        return generateHebyModelAnswer(request, { ...d, ...gate });
      } } } as unknown as AssignWorkDraftDeps,
    ) as ReturnType<typeof assign>;
    await stays("13 withdrawn just before the gate", lateRun, "not-prepared:DATA_USE_NOT_AUTHORIZED");

    /* INSIDE the admission: whichever holds the grant's row first is first. A half-admitted call delays the withdrawal. */
    const w13e = await work();
    const g13e = await give(w13e, engineer);
    let admit = () => {};
    const paused = new Promise<void>((resolve) => { admit = resolve; });
    let admitting = false;
    const order: string[] = [];
    const slowGate = generateHebyModelAnswer(
      { correlationId: randomUUID(), tenantId: acme.tenantId, systemInstructions: hebunInstruction("sys"), userPrompt: "ping", evidence: [], modelId: "", maxOutputTokens: 0 },
      { ...gate, recordDisclosure: async (e, d) => { admitting = true; await paused; order.push("admitted"); return gate.recordDisclosure!(e, d); }, transport: live(), disclosure: { tenantId: acme.tenantId, actorUserId: acme.userId, purpose: "assistance", dataClasses: ["conversation"], taskGrant: refOf(g13e) } },
    );
    await reached("13 an admission halfway", () => admitting);
    const waiting = end(w13e, engineer).then((result) => { order.push("withdrawn"); return result; });
    await reached("13 the withdrawal waits for the row", async () => (await n(`select count(*)::int n from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`)) > 0).catch((error) => { admit(); throw error; });
    admit();
    assert.equal((await slowGate).status, "generated");
    assert.equal((await waiting).status, "withdrawn");
    assert.deepEqual(order, ["admitted", "withdrawn"], "13: no call is admitted after a withdrawal was recorded");
    assert.deepEqual(await atGate(refOf(g13e)), REFUSED);

    /* AT THE SAME MOMENT: twelve calls, four withdrawals. The calls admitted first are the only ones ever sent. */
    const w13f = await work();
    const g13f = await give(w13f, engineer, { maxCalls: 10 });
    const beforeRace = sent.length;
    const racing = Array.from({ length: 12 }, () => atGate(refOf(g13f)));
    await reached("13 the first of twelve is sent", () => sent.length > beforeRace);
    const ending = await Promise.all(Array.from({ length: 4 }, () => end(w13f, engineer).then((r) => (r.status === "refused" ? r.reason : r.status))));
    const sentAtEnd = await n(`select count(*)::int n from audit_log where action = 'external-ai.disclosure.authorized' and metadata->'taskGrant'->>'grantId' = $1`, [g13f.grantId]);
    const raced = await Promise.all(racing);
    assert.deepEqual(ending.sort(), ["no-active-grant", "no-active-grant", "no-active-grant", "withdrawn"], "13: one withdrawal is recorded, however many ask");
    const charges = await n(`select count(*)::int n from audit_log where action = 'external-ai.disclosure.authorized' and metadata->'taskGrant'->>'grantId' = $1`, [g13f.grantId]);
    assert.equal(sent.length - beforeRace, charges, "13: every request sent was admitted and charged");
    assert.equal(charges, sentAtEnd, "13: and none was admitted after the withdrawal was recorded");
    assert.ok(charges >= 1 && raced.filter((r) => r.state === "generated").length === charges, "13: the calls that were first are answered");
    assert.deepEqual(await Promise.all(Array.from({ length: 8 }, () => atGate(refOf(g13f)))), Array(8).fill(REFUSED), "13: eight more at once, none starts");

    /* Giving and withdrawing at once: the withdrawal asks again and never answers that it lost a race. */
    const w13g = await work();
    await give(w13g, engineer);
    const again13 = await input(w13g, engineer);
    const [, ...ends] = await Promise.all([grantTaskData(acme, again13, grantDeps), end(w13g, engineer), end(w13g, engineer), end(w13g, engineer)]);
    assert.ok(ends.every((r) => r.status === "withdrawn" || r.reason === "no-active-grant"), JSON.stringify(ends));

    /* MUCH DATA: the comparison the panel makes is slow, and the withdrawal does not wait for it. */
    const w13h = await work();
    const g13h = await give(w13h, engineer);
    const typed13 = await draft(acme, "Typed by a person", "A text nobody else wrote, thirteen.", true);
    const [bulkConversation] = await rows<{ id: string }>(`insert into conversations (tenant_id) values ($1) returning id`, [acme.tenantId]);
    await setup.query(
      `insert into messages (tenant_id, conversation_id, role, content, origin) select $1, $2, 'assistant', (select string_agg(md5(g::text || i::text), ' ') from generate_series(1, 120) i), 'model' from generate_series(1, 2000) g`,
      [acme.tenantId, bulkConversation!.id],
    );
    let listed = false;
    /* Five panels at once, more than the process has connections. */
    const panels = Array.from({ length: 5 }, () => readTaskGrantPanel(acme, { workItemId: w13h, agentId: engineer }, grantDeps));
    const slowPanel = Promise.race(panels).then((panel13) => { listed = true; return panel13; });
    await new Promise((wake) => setTimeout(wake, 100));
    let comparing = 0;
    await reached("13 a comparison is running", async () => (comparing = await n(`select count(*)::int n from pg_stat_activity where datname = current_database() and state = 'active' and pid <> pg_backend_pid() and query like '%regexp_replace%'`)) > 0);
    assert.equal(comparing, 1, "13: one comparison at a time");
    const startedAt = Date.now();
    assert.equal((await end(w13h, null)).status, "withdrawn");
    const took = Date.now() - startedAt;
    assert.equal(listed, false, "13: the list was still being compared when the permission had ended");
    assert.ok(took < 2_000, `13: withdrawing beside 2,000 long messages took ${took} ms`);
    assert.deepEqual(await atGate(refOf(g13h)), REFUSED);
    const slow = await slowPanel;
    assert.ok(slow.status === "read" && slow.candidates.some((c) => c.ref === typed13.ref), "13: and the list is still right");
    await setup.query(`delete from messages where conversation_id = $1`, [bulkConversation!.id]);
    assert.ok((await Promise.all(panels)).every((p) => p.status === "read"), "13: every panel is answered");

    /* A STUCK COMPARISON ends by itself, is an error and never an origin, and the next one runs. */
    const [byHand13] = await handle.db.select().from(workArtifactRevisions).where(eq(workArtifactRevisions.content, "A text nobody else wrote, thirteen."));
    const origin13 = (db: Pick<typeof handle.db, "transaction">, limitMs?: number) => readDraftOrigin(db, acme.tenantId, byHand13!, limitMs);
    await setup.query("begin; lock table messages in access exclusive mode");
    const stuck = origin13(handle.db, 1_000).then(() => "read", () => "failed");
    assert.equal(await Promise.race([stuck, new Promise((wake) => setTimeout(() => wake("still waiting"), 2_200))]), "failed", "13: the database ends a blocked comparison, before the timer would");
    await setup.query("rollback");
    const silent = origin13({ transaction: () => new Promise<never>(() => {}) }, 100).then(() => "read", () => "failed");
    const after = origin13(handle.db);
    assert.equal(await Promise.race([silent, new Promise((wake) => setTimeout(() => wake("still waiting"), 5_000))]), "failed", "13: a connection that never answers ends");
    assert.equal(await after, "person", "13: and the comparison behind it still runs");

    /* MANY SHORT READS: no single one is slow, so only the deadline between them ends the comparison, in either loop. */
    for (const many of ["repeated messages", "filed texts"]) {
      let reads = 0;
      const answer = async (table: unknown, joined: boolean) => {
        reads += 1;
        await new Promise((wake) => setTimeout(wake, 20));
        if (joined) return [{ grantId: g13h.grantId, content: "x" }];
        if (table === workArtifactRevisions) return many === "filed texts" && reads === 1 ? Array.from({ length: 500 }, (_, i) => ({ ...byHand13!, revisionNo: 1_000 + i })) : [];
        return many === "repeated messages" ? Array.from({ length: 500 }, () => ({ id: randomUUID() })) : [];
      };
      const short = { execute: async () => {}, select: () => ({ from: (table: unknown) => ({
        where: () => answer(table, false),
        innerJoin: () => ({ where: () => ({ limit: () => answer(table, true) }) }),
      }) }) };
      const began = Date.now();
      const ended = await origin13({ transaction: (run: (tx: never) => unknown) => run(short as never) } as never, 300).then(() => "read", (error: Error) => error.message);
      assert.equal(ended, "The draft comparison took too long.", `13: ${many}: the deadline ends it, not the timer, and it is never an origin`);
      assert.ok(Date.now() - began < 1_500, `13: ${many}: near the limit`);
      const readsAtEnd = reads;
      await new Promise((wake) => setTimeout(wake, 150));
      assert.ok(reads === readsAtEnd && reads > 2, `13: ${many}: nothing keeps reading after it ended`);
    }

    /* ═══ 14 · AN AGENT OUT OF SERVICE (AGENT-REVOCATION-1) ══════════════════════════════════════ */
    const suspend = async (agentId: string) => {
      const r = await suspendDurableAgentIdentity(acme, { agentId, justification: "Stopping this agent for the revocation proof." }, deps);
      assert.equal(r.status, "suspended", JSON.stringify(r));
    };
    const reactivate = async (agentId: string) => {
      const r = await reactivateDurableAgentIdentity(acme, { agentId, justification: "Bringing this agent back for the revocation proof." }, deps);
      return r.status === "refused" ? r.reason : r.status;
    };
    const drafts14 = () => n("select count(*)::int n from work_artifact_revisions");
    const NOT_IN_SERVICE = { state: "AGENT_NOT_IN_SERVICE", sent: 0 };
    /* Runs one assignment whose reply arrives only after `meanwhile` has happened. */
    const lateReply = async (label: string, run: () => ReturnType<typeof assign>, meanwhile: () => Promise<unknown>, expected: string) => {
      let release = () => {};
      provider = new Promise<void>((resolve) => { release = resolve; });
      const [sentBefore, draftsBefore] = [sent.length, await drafts14()];
      const running14 = run();
      await reached(`${label}: at the provider`, () => sent.length === sentBefore + 1);
      try { await meanwhile(); } finally { release(); provider = Promise.resolve(); }
      const r = await running14;
      assert.equal(r.status === "not-prepared" ? r.reason : r.status, expected, `${label}: ${JSON.stringify(r)}`);
      assert.equal(await drafts14(), draftsBefore, `${label}: nothing is filed`);
    };

    /* The permission was given, then the agent was suspended: the permission is still in force, the agent is not. */
    /* The sections above left permissions behind; a person ends them, so each case below stands alone. */
    const left14 = await rows<{ w: string; a: string }>(
      `select w, a from (select distinct on (work_item_id, agent_id) work_item_id as w, agent_id as a, state, not_after from agent_task_data_grants where tenant_id = $1 order by work_item_id, agent_id, grant_revision desc) latest where state = 'active' and not_after > now()`,
      [acme.tenantId],
    );
    assert.ok(left14.length > 0);
    for (const open of left14) assert.equal((await end(open.w, open.a)).status, "withdrawn");
    const w14 = await work();
    const g14 = await give(w14, engineer);
    await suspend(engineer);
    assert.deepEqual(await atGate(refOf(g14)), NOT_IN_SERVICE, "14: a suspended agent's permission sends nothing");
    await notGiven("14 a permission for a suspended agent", acme, await input(await work(), engineer), "agent-not-in-service");
    assert.equal(await reactivate(engineer), "agent-has-task-permissions", "14: an agent does not come back to a permission given before");
    assert.deepEqual(await atGate(refOf(g14)), NOT_IN_SERVICE, "14: and the refused reactivation changed nothing");
    /* A permission that has not started yet would start by itself. */
    await setup.query(`alter table agent_task_data_grants disable trigger user`);
    await setup.query(`update agent_task_data_grants set not_before = now() + interval '1 hour', not_after = now() + interval '2 hours' where id = $1`, [g14.grantId]);
    assert.equal(await reactivate(engineer), "agent-has-task-permissions", "14: nor to one that has not started");
    await setup.query(`update agent_task_data_grants set not_before = now() - interval '2 hours', not_after = now() - interval '1 hour' where id = $1`, [g14.grantId]);
    await setup.query(`alter table agent_task_data_grants enable trigger user`);
    assert.equal(await reactivate(engineer), "reactivated", "14: an expired permission does not stand in the way");
    assert.deepEqual(await atGate(refOf(g14)), REFUSED, "14: and stays expired");

    /* Suspended while the reply is on its way. */
    const w14b = await work();
    await give(w14b, engineer);
    await lateReply("14 suspended meanwhile", () => assign(w14b, engineer), () => suspend(engineer), "agent-not-in-service");
    assert.equal((await end(w14b, engineer)).status, "withdrawn", "14: a suspended agent's permission can be withdrawn");
    assert.equal(await reactivate(engineer), "reactivated", "14: withdrawn, it no longer stands in the way");
    await stays("14 the withdrawn permission stays withdrawn", () => assign(w14b, engineer), "task-grant-withdrawn");

    /* Suspended AND brought back while the reply is on its way: the reply belongs to the service that ended. */
    const w14c = await work();
    await give(w14c, engineer);
    await lateReply("14 suspended and back meanwhile", () => assign(w14c, engineer), async () => {
      await suspend(engineer);
      assert.equal((await end(w14c, engineer)).status, "withdrawn");
      assert.equal(await reactivate(engineer), "reactivated");
    }, "agent-not-in-service");

    /* The permission alone ended, or was replaced, while the reply is on its way. */
    const w14d = await work();
    await give(w14d, engineer);
    await lateReply("14 withdrawn meanwhile", () => assign(w14d, engineer), () => end(w14d, engineer), "task-grant-changed-while-preparing");
    const w14e = await work();
    await give(w14e, engineer);
    await lateReply("14 replaced meanwhile", () => assign(w14e, engineer), () => give(w14e, engineer), "task-grant-changed-while-preparing");
    assert.equal((await end(w14e, engineer)).status, "withdrawn");

    /* The agent's mandate ended while the reply is on its way. */
    const w14m = await work();
    await give(w14m, engineer);
    const sent14m = sent.length;
    await lateReply("14 mandate withdrawn meanwhile", () => assign(w14m, engineer), () => mandate(acme, engineer, ENGINEER_ROLE, [], []), "agent-mandate-changed-while-preparing");
    assert.equal(sent.length, sent14m + 1, "14: the draft's own check is a second call, and is not sent under an ended mandate");
    await mandate(acme, engineer, ENGINEER_ROLE, product);
    assert.equal((await end(w14m, engineer)).status, "withdrawn");
    /* Ended and given again, word for word: the reply was written under the one that ended. */
    const w14n = await work();
    await give(w14n, engineer);
    await lateReply("14 mandate given again meanwhile", () => assign(w14n, engineer), async () => {
      await mandate(acme, engineer, ENGINEER_ROLE, [], []);
      await mandate(acme, engineer, ENGINEER_ROLE, product);
    }, "agent-mandate-changed-while-preparing");
    assert.equal((await end(w14n, engineer)).status, "withdrawn");

    /* A person ends the mandate of a suspended agent, and gives it none. */
    await suspend(engineer);
    const toSuspended = await establishAgentMandateWithResponsibility(
      acme,
      { agentId: engineer, purpose: ENGINEER_ROLE, proposalScope: ["record-work"], justification: "Trying to bound a suspended agent for the revocation proof.", observedMandateRevision: mandateRevision.get(engineer)!, responsibility: product },
      deps,
    );
    assert.deepEqual(toSuspended, { status: "refused", reason: "agent-retired" }, "14: a suspended agent is given no mandate");
    await mandate(acme, engineer, ENGINEER_ROLE, [], []);
    assert.equal(await reactivate(engineer), "reactivated", "14: it returns without the mandate a person ended");
    await mandate(acme, engineer, ENGINEER_ROLE, product);

    /* Work an agent does names the agent: its role, or its own proposal, never leaves for nobody. */
    for (const [purpose, dataClasses] of [["assistance", ["conversation", "agent-mandate"]], ["agent-origination", ["conversation"]], ["research", ["conversation"]]] as const) {
      const before = sent.length;
      const nobody = await generateHebyModelAnswer(
        { correlationId: randomUUID(), tenantId: acme.tenantId, systemInstructions: hebunInstruction("sys"), userPrompt: "ping", evidence: [], modelId: "", maxOutputTokens: 0 },
        { ...gate, authorizeDisclosure: async () => ({ disposition: "authorized", authorizedDataClasses: dataClasses }) as never, transport: live(), disclosure: { tenantId: acme.tenantId, actorUserId: acme.userId, purpose, dataClasses } },
      );
      assert.deepEqual([nobody.status === "unavailable" ? nobody.state : nobody.status, sent.length - before], ["AGENT_NOT_IN_SERVICE", 0], `14: ${purpose} for no named agent sends nothing`);
    }

    /* A permission that ran out while the reply was on its way was in force when the call went out: the draft is filed. */
    const w14f = await work();
    const g14f = await give(w14f, engineer);
    let expire = () => {};
    provider = new Promise<void>((resolve) => { expire = resolve; });
    const sent14 = sent.length;
    const expiring = assign(w14f, engineer);
    await reached("14 expiring: at the provider", () => sent.length === sent14 + 1);
    await setup.query(`alter table agent_task_data_grants disable trigger user`);
    await setup.query(`update agent_task_data_grants set not_before = now() - interval '2 hours', not_after = now() - interval '1 second' where id = $1`, [g14f.grantId]);
    await setup.query(`alter table agent_task_data_grants enable trigger user`);
    expire();
    provider = Promise.resolve();
    /* Its check is a second call, which an expired permission no longer admits; the draft itself is kept. */
    assert.equal((await expiring).status, "prepared", "14: natural expiry does not lose the work");

    /* Three at once, one suspension: none is filed. */
    const many14 = [await work(), await work(), await work()];
    for (const w of many14) await give(w, engineer);
    let answer14 = () => {};
    provider = new Promise<void>((resolve) => { answer14 = resolve; });
    const [sentMany, draftsMany] = [sent.length, await drafts14()];
    const running14 = many14.map((w) => assign(w, engineer));
    await reached("14 three at the provider", () => sent.length === sentMany + 3);
    await suspend(engineer);
    answer14();
    provider = Promise.resolve();
    for (const r of await Promise.all(running14)) assert.equal(r.status === "not-prepared" ? r.reason : r.status, "agent-not-in-service", JSON.stringify(r));
    assert.equal(await drafts14(), draftsMany, "14: three late replies, nothing filed");
    for (const w of many14) assert.equal((await end(w, null)).status, "withdrawn");
    assert.equal(await reactivate(engineer), "reactivated");

    /* A suspension beside a half-admitted call waits for it; a call after the suspension is refused. */
    const w14g = await work();
    const g14g = await give(w14g, engineer);
    let admit14 = () => {};
    const paused14 = new Promise<void>((resolve) => { admit14 = resolve; });
    let admitting14 = false;
    const order14: string[] = [];
    const slow14 = generateHebyModelAnswer(
      { correlationId: randomUUID(), tenantId: acme.tenantId, systemInstructions: hebunInstruction("sys"), userPrompt: "ping", evidence: [], modelId: "", maxOutputTokens: 0 },
      { ...gate, recordDisclosure: async (e, d) => { admitting14 = true; await paused14; order14.push("admitted"); return gate.recordDisclosure!(e, d); }, transport: live(), disclosure: { tenantId: acme.tenantId, actorUserId: acme.userId, purpose: "assistance", dataClasses: ["conversation", "agent-mandate"], taskGrant: refOf(g14g) } },
    );
    await reached("14 an admission halfway", () => admitting14);
    const suspending = suspend(engineer).then(() => { order14.push("suspended"); });
    await new Promise((wake) => setTimeout(wake, 300));
    admit14();
    await Promise.all([slow14, suspending]);
    assert.deepEqual(order14, ["admitted", "suspended"], "14: no call is admitted after a suspension was recorded");
    assert.deepEqual(await atGate(refOf(g14g)), NOT_IN_SERVICE);
    assert.equal((await end(w14g, engineer)).status, "withdrawn");
    assert.equal(await reactivate(engineer), "reactivated");

    /* A permission given and a suspension at the same moment: whichever is first, the agent never comes back to it. */
    for (let i = 0; i < 4; i += 1) {
      const w14h = await work();
      const asked = await input(w14h, engineer);
      const [given] = await Promise.all([grantTaskData(acme, asked, grantDeps), suspend(engineer)]);
      if (given.status === "recorded") {
        assert.equal(await reactivate(engineer), "agent-has-task-permissions", "14: the permission that was first blocks the return");
        assert.equal((await end(w14h, engineer)).status, "withdrawn");
      } else assert.equal(given.reason, "agent-not-in-service");
      assert.equal(await reactivate(engineer), "reactivated");
    }

    /* Retired while the reply is on its way. */
    const leaving = await agent(acme, "Leaving Agent");
    await mandate(acme, leaving, WRITER_ROLE, product);
    const w14i = await work();
    const g14i = await give(w14i, leaving);
    await lateReply("14 retired meanwhile", () => assign(w14i, leaving), async () => {
      assert.equal((await retireDurableAgentIdentity(acme, { agentId: leaving, justification: "Retiring this agent for the revocation proof." }, deps)).status, "retired");
    }, "agent-not-in-service");
    assert.deepEqual(await atGate(refOf(g14i)), NOT_IN_SERVICE);

    /* ═══ 9 · THE OTHER AUTHORITIES STILL WIN ════════════════════════════════════════════════════ */
    const w9 = await work();
    const live9 = await give(w9, writer);
    operatorOn = false;
    assert.deepEqual(await atGate(refOf(live9)), REFUSED, "9: the operator switch");
    operatorOn = true;
    assert.equal((await atGate(refOf(live9))).state, "generated");
    const out = await withdrawTenantExternalAiDataUse(acme, { serviceScope: "anthropic/messages", accountRef: parsed.record.accountRef, justification: "The organization stops all external processing for this proof.", observedRevision: 3 }, db);
    assert.equal(out.status, "written", JSON.stringify(out));
    assert.deepEqual(await atGate(refOf(live9)), REFUSED, "9: the organization's withdrawal");
    await stays("9 withdrawn organization", () => assign(w9, writer), "not-prepared:DATA_USE_NOT_AUTHORIZED");

    /* ═══ THE WRITER HAS ONE CALLER ══════════════════════════════════════════════════════════════ */
    const root = path.resolve(__dirname, "../../src");
    const callers = (readdirSync(root, { recursive: true }) as string[])
      .filter((f) => /\.tsx?$/.test(f) && /\b(grantTaskData|withdrawTaskData)\b/.test(readFileSync(path.join(root, f), "utf8")))
      .sort();
    assert.deepEqual(callers, ["app/(dashboard)/heby/work-state-origination-actions.ts", "app/api/agent-task-grant/withdraw/route.ts", "features/agent-task-grant/agent-task-grant.server.ts",
      /* AGENT-WORK-PACKAGE-1: reached by a person's click only; its own callers are pinned in agent-work-package-1/surface-contract. */
      "features/agent-work-package/work-package.server.ts"], "no agent, schedule or model path reaches the writer");

    assert.equal(networkCalls, 0, "no real network");
    finished = true;
    console.log(`agent-task-grant-1/grant-egress-postgres: OK (${sent.length} captured requests)`);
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
