/*
 * TD-11 — every live model call is measured once, against a REAL PostgreSQL database.
 *
 * THE SUCCESS CONDITION THIS FILE PROVES:
 *
 *   "Whatever a live call was for and however it ended, its tokens are recorded once and counted once:
 *    a rejected answer keeps the tokens it cost, cache and web-search counts survive, a failed call is
 *    a call with unknown tokens and never a zero, a call that never left is not a call, and a call
 *    whose record is missing is counted as not measured."
 *
 * The real generator, the real live transport (injected fetch), the real writers and the real reads.
 * The data-use gate and the cap are stand-ins; they are proven in their own suites. No network.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { createControlPlaneDb } from "../../src/db/client.server";
import type { TenantContext } from "../../src/features/auth/tenant/tenant-context";
import type { DataClass, Purpose } from "../../src/features/external-ai-data-use/contracts";
import { recordExternalAiDisclosureDecision } from "../../src/features/governance-audit/external-ai-disclosure-audit.server";
import { MODEL_CALL_USAGE_RECORDED, recordModelCallUsage } from "../../src/features/governance-audit/model-call-usage-audit.server";
import { generateHebyModelAnswer } from "../../src/features/heby-model";
import { ModelConnectivityError } from "../../src/features/heby-model/model-error";
import { createLiveClaudeTransport, type FetchLike } from "../../src/features/heby-model-live/claude-http-transport.server";
import { createLiveSpendBudget } from "../../src/features/heby-model-live/live-spend-budget.server";
import { readRecordedProviderUsage } from "../../src/features/heby-provider-ops/provider-usage-aggregation.server";
import type { RecordedProviderUsage } from "../../src/features/heby-provider-ops/usage-contracts";
import { hebunInstruction } from "../../src/features/heby-runtime/instruction-channel";
import { servingAgent, admittedDispatch, authorizedDisclosure } from "../helpers/authorized-disclosure";
import { createDisposablePostgresHarness } from "../helpers/disposable-postgres";
import { seedLocalIdentity } from "../helpers/r1-identity-seed";

const MODEL = "claude-haiku-4-5-20251001";
const SYSTEM = hebunInstruction("sys");
const SECRET_PROMPT = "PROMPT-TEXT-THAT-MUST-NOT-BE-STORED";
const SECRET_ANSWER = "ANSWER-TEXT-THAT-MUST-NOT-BE-STORED";
const ENV = {
  HEBUN_MODEL_CONNECTIVITY_ENABLED: "true",
  HEBUN_MODEL_PROVIDER: "claude",
  HEBUN_MODEL_ID: MODEL,
  HEBUN_MODEL_CREDENTIAL: "sk-fake",
  HEBUN_MODEL_MAX_OUTPUT_TOKENS: "100",
};
const answer = (usage: object | undefined, text = SECRET_ANSWER): FetchLike => async () => ({
  ok: true,
  status: 200,
  json: async () => ({ id: "msg", model: MODEL, content: [{ type: "text", text }], stop_reason: "end_turn", usage }),
});

async function main(): Promise<void> {
  const harness = createDisposablePostgresHarness("hebun_td11_usage");
  await harness.createDatabase();
  const controlPlane = createControlPlaneDb(harness.dbUrl);
  const setup = new Client({ connectionString: harness.dbUrl });
  const deps = { getDb: () => controlPlane.db };
  const warned: string[] = [];
  const realWarn = console.warn;

  try {
    harness.migrateDatabase();
    await setup.connect();
    const seed = async (slug: string) => {
      const s = await seedLocalIdentity(setup, { companyName: slug, companySlug: slug, email: `${slug}@td11.test`, roleType: "owner" });
      return { tenantId: s.tenantId, userId: s.userId };
    };
    const acme = await seed("acme");
    const globex = await seed("globex");
    const legacy = await seed("legacy");
    const usageOf = async (tenantId: string): Promise<RecordedProviderUsage> => {
      const read = await readRecordedProviderUsage({ tenantId, userId: randomUUID() } as TenantContext, deps);
      if (read.status !== "read") throw new Error(`usage unavailable: ${read.reason}`);
      return read.usage;
    };

    /** One real call through the single gateway. Returns its correlation id and how it ended. */
    const call = async (
      who: { tenantId: string; userId: string },
      fetchImpl: FetchLike,
      options: { purpose?: Purpose; correlationId?: string; record?: typeof recordModelCallUsage; maxOutputTokens?: number } = {},
    ) => {
      const correlationId = options.correlationId ?? randomUUID();
      console.warn = (line: unknown) => void warned.push(String(line));
      try {
        const outcome = await generateHebyModelAnswer(
          { correlationId, tenantId: who.tenantId, systemInstructions: SYSTEM, userPrompt: SECRET_PROMPT, evidence: ["abc"], modelId: "", maxOutputTokens: options.maxOutputTokens ?? 0 },
          {
            env: ENV,
            transport: createLiveClaudeTransport({ apiKey: "sk-fake", spendBudget: createLiveSpendBudget(9), fetchImpl }),
            disclosure: { tenantId: who.tenantId, actorUserId: who.userId, purpose: options.purpose ?? "assistance", ...(options.purpose === "agent-origination" ? { actingAgent: servingAgent } : {}), dataClasses: ["conversation" as DataClass] },
            authorizeDisclosure: authorizedDisclosure,
            resolveOperatorEnabled: async () => true,
            checkIdentityAddresses: async () => ({ status: "clear" }),
            admitDispatch: admittedDispatch,
            recordDisclosure: (e) => recordExternalAiDisclosureDecision(e, deps),
            recordUsage: options.record ?? ((e) => recordModelCallUsage(e, deps)),
          },
        );
        return { correlationId, ended: outcome.status as string };
      } catch (error) {
        assert.ok(error instanceof ModelConnectivityError, String(error));
        return { correlationId, ended: error.code as string };
      } finally {
        console.warn = realWarn;
      }
    };
    const rows = async (tenantId: string) =>
      (await setup.query<{ metadata: Record<string, unknown>; entity_id: string; correlation_id: string; result: string; actor_id: string }>(
        `select metadata, entity_id, correlation_id, result, actor_id from audit_log where tenant_id = $1 and action = $2 order by occurred_at, id`,
        [tenantId, MODEL_CALL_USAGE_RECORDED],
      )).rows;

    /* ═══ 1. ANSWERED, WITH CACHE AND WEB SEARCH ═══════════════════════════════════════════════ */
    const first = await call(acme, answer({
      input_tokens: 100, output_tokens: 20, cache_creation_input_tokens: 7, cache_read_input_tokens: 3000,
      server_tool_use: { web_search_requests: 2 },
    }));
    assert.equal(first.ended, "generated");
    const [row] = await rows(acme.tenantId);
    assert.deepEqual(row!.metadata, {
      provider: "claude", modelId: MODEL, purpose: "assistance", outcome: "answered", failureCode: null,
      inputTokens: 100, outputTokens: 20, cacheWriteTokens: 7, cacheReadTokens: 3000, webSearches: 2,
      sentChars: { instructions: 3, grounding: 3, material: 0, history: 0, prompt: SECRET_PROMPT.length },
    });
    assert.equal(row!.correlation_id, first.correlationId);
    assert.equal(row!.actor_id, acme.userId);
    const stored = JSON.stringify((await setup.query("select * from audit_log")).rows);
    assert.ok(!stored.includes(SECRET_PROMPT) && !stored.includes(SECRET_ANSWER) && !stored.includes("sk-fake"), "no text and no key is stored");
    console.log("ok 1 answered call: tokens, cache, searches; sizes but no text");

    /* ═══ 2. A PAID ANSWER THAT VALIDATION REJECTS KEEPS ITS TOKENS ════════════════════════════ */
    const rejected = await call(acme, answer({ input_tokens: 500, output_tokens: 40 }, "   "), { purpose: "work-planning" });
    assert.equal(rejected.ended, "malformed-response");
    const second = (await rows(acme.tenantId)).at(-1)!.metadata;
    assert.deepEqual([second.outcome, second.failureCode, second.inputTokens, second.outputTokens], ["rejected", "malformed-response", 500, 40]);
    console.log("ok 2 rejected answer: the tokens it cost are kept");

    /* ═══ 3. NO ANSWER: UNKNOWN, NEVER ZERO ════════════════════════════════════════════════════ */
    const abort = Object.assign(new Error("aborted"), { name: "AbortError" });
    assert.equal((await call(acme, async () => { throw abort; })).ended, "timeout");
    assert.equal((await call(acme, async () => ({ ok: false, status: 529, json: async () => ({}) }))).ended, "provider-unavailable");
    for (const { metadata } of (await rows(acme.tenantId)).slice(-2)) {
      assert.equal(metadata.outcome, "failed");
      assert.deepEqual([metadata.inputTokens, metadata.outputTokens, metadata.cacheReadTokens], [null, null, null]);
    }
    /* An impossible count is not repaired and not stored as reported. */
    assert.equal((await call(acme, answer({ input_tokens: -5, output_tokens: 4 }))).ended, "malformed-response");
    assert.equal((await rows(acme.tenantId)).at(-1)!.metadata.inputTokens, null);
    console.log("ok 3 timeout, provider error and impossible counts: unknown, not zero");

    /* ═══ 4. REFUSED LOCALLY AFTER ADMISSION: RECORDED, BUT NOT A CALL ═════════════════════════ */
    let reached = 0;
    const notSent = await generateNotSent();
    assert.equal(reached, 0, "nothing reached the network");
    assert.equal(notSent.ended, "output-bound-exceeded");
    const refused = (await rows(acme.tenantId)).at(-1)!;
    assert.equal(refused.metadata.outcome, "not-sent");
    assert.equal(refused.result, "rejected");

    /* ═══ 5. THE TOTALS ════════════════════════════════════════════════════════════════════════ */
    let usage = await usageOf(acme.tenantId);
    assert.deepEqual(usage.totals, {
      recordedCalls: 5, fullyMeasuredCalls: 2, unknownTokenRows: 3, failedCalls: 2,
      inputTokens: 600, outputTokens: 60, cacheWriteTokens: 7, cacheReadTokens: 3000, webSearches: 2, totalTokens: 3667,
    });
    assert.deepEqual(usage.byPurpose.map((g) => [g.key, g.recordedCalls, g.totalTokens]), [["assistance", 4, 3127], ["work-planning", 1, 540]]);
    assert.equal(usage.unrecordedCalls, 0, "a call that was not sent is not a missing measurement");
    console.log("ok 5 totals: every purpose and outcome, the unsent call left out");

    /* ═══ 6. COUNTED ONCE, WHICHEVER RECORDS A CALL LEFT ═══════════════════════════════════════ */
    const conversation = (await setup.query<{ id: string }>(`insert into conversations (tenant_id, subject) values ($1, 's') returning id`, [acme.tenantId])).rows[0]!.id;
    const message = (tenantId: string, conv: string, correlationId: string | null, tokens: [number | null, number | null]) =>
      setup.query(
        `insert into messages (tenant_id, conversation_id, role, content, origin, transport, provider, model, input_tokens, output_tokens, correlation_id)
         values ($1, $2, 'assistant', 'x', 'model', 'live', 'claude', $3, $4, $5, $6)`,
        [tenantId, conv, MODEL, tokens[0], tokens[1], correlationId],
      );
    const origination = (tenantId: string, id: string, transport: string, tokens: [number, number] | null) =>
      setup.query(
        `insert into heby_origination_invocations (id, tenant_id, transport, state, provider, model, input_tokens, output_tokens, finalized_at)
         values ($1, $2, $3, 'no-action', $4, $5, $6, $7, now())`,
        [id, tenantId, transport, tokens ? "claude" : null, tokens ? MODEL : null, tokens?.[0] ?? null, tokens?.[1] ?? null],
      );
    await message(acme.tenantId, conversation, first.correlationId, [100, 20]);
    assert.deepEqual((await usageOf(acme.tenantId)).totals, usage.totals, "the answer's own message adds nothing");
    const orig = await call(acme, answer({ input_tokens: 10, output_tokens: 1 }), { purpose: "agent-origination" });
    await origination(acme.tenantId, orig.correlationId, "live", [10, 1]);
    usage = await usageOf(acme.tenantId);
    assert.equal(usage.totals.recordedCalls, 6, "an origination and its usage row are one call");
    assert.equal(usage.totals.inputTokens, 610);
    /* Two calls under one correlation are two calls. */
    await call(acme, answer({ input_tokens: 1, output_tokens: 1 }), { correlationId: orig.correlationId });
    assert.equal((await usageOf(acme.tenantId)).totals.recordedCalls, 7, "a shared correlation does not merge two calls");
    /* The same call's row written twice is still one call. */
    await setup.query(
      `insert into audit_log (tenant_id, actor_type, actor_id, action, entity_type, entity_id, correlation_id, occurred_at, metadata, result, source, authority_source)
       select tenant_id, actor_type, actor_id, action, entity_type, entity_id, correlation_id, occurred_at, metadata, result, source, authority_source
       from audit_log where tenant_id = $1 and action = $2 and correlation_id = $3`,
      [acme.tenantId, MODEL_CALL_USAGE_RECORDED, first.correlationId],
    );
    assert.equal((await usageOf(acme.tenantId)).totals.recordedCalls, 7, "a duplicated row is not a second call");
    console.log("ok 6 message, origination and duplicate rows: counted once");

    /* ═══ 7. A RECORDER THAT FAILS NEVER FAILS THE ANSWER, AND IS NOT HIDDEN ═══════════════════ */
    warned.length = 0;
    assert.equal((await call(acme, answer({ input_tokens: 9, output_tokens: 9 }), { record: async () => false })).ended, "generated");
    assert.equal((await call(acme, answer({ input_tokens: 9, output_tokens: 9 }), { record: async () => { throw new Error("db down"); } })).ended, "generated");
    const began = Date.now();
    assert.equal((await call(acme, answer({ input_tokens: 9, output_tokens: 9 }), { record: () => new Promise(() => {}) })).ended, "generated");
    assert.ok(Date.now() - began < 10_000, "a recorder that never settles does not hold the answer back");
    assert.equal(warned.filter((l) => l.includes("model-call-usage-not-recorded")).length, 3);
    assert.ok(!warned.join().includes("db down"), "the log line carries no error text");
    usage = await usageOf(acme.tenantId);
    assert.equal(usage.totals.recordedCalls, 7);
    assert.equal(usage.unrecordedCalls, 3, "all three show as not measured");
    assert.equal(await recordModelCallUsage({} as never, { getDb: () => null }), false, "no database: false, not a throw");
    console.log("ok 7 lost record: the answer stands and the call shows as not measured");

    /* ═══ 8. CALLS OLDER THAN THE USAGE ROW KEEP COUNTING ══════════════════════════════════════ */
    const oldConversation = (await setup.query<{ id: string }>(`insert into conversations (tenant_id, subject) values ($1, 's') returning id`, [legacy.tenantId])).rows[0]!.id;
    await message(legacy.tenantId, oldConversation, randomUUID(), [40, 4]);
    await message(legacy.tenantId, oldConversation, null, [2, 2]);
    await origination(legacy.tenantId, randomUUID(), "live", [30, 3]);
    await origination(legacy.tenantId, randomUUID(), "fake", [999, 999]);
    await origination(legacy.tenantId, randomUUID(), "live", null);
    const old = await usageOf(legacy.tenantId);
    assert.deepEqual([old.totals.recordedCalls, old.totals.inputTokens, old.totals.outputTokens], [3, 72, 9], "live rows count; simulated and never-dispatched ones do not");
    console.log("ok 8 older messages and originations: still counted, simulated ones not");

    /* ═══ 9. MEDIA IS REPORTED APART ═══════════════════════════════════════════════════════════ */
    await setup.query("set session_replication_role = replica");
    for (const [transport, tokens] of [["live", [50, 5]], ["live", [null, null]], ["fake", [7, 7]]] as const) {
      await setup.query(
        `insert into media_generation_invocations
           (tenant_id, request_key, requested_by_actor_type, requested_by_actor_id, agent_id, source_artifact_id, source_revision_no,
            prompt_text, input_digest, transport, provider, model, state, requested_at, provider_input_tokens, provider_output_tokens)
         values ($1, gen_random_uuid(), 'human', $2, gen_random_uuid(), gen_random_uuid(), 1, 'p', repeat('a', 64), $3, 'openai', 'm', 'registered', now(), $4, $5)`,
        [legacy.tenantId, legacy.userId, transport, tokens[0], tokens[1]],
      );
    }
    await setup.query("set session_replication_role = origin");
    const withMedia = await usageOf(legacy.tenantId);
    assert.deepEqual(withMedia.media, { calls: 2, measuredCalls: 1, inputTokens: 50, outputTokens: 5 });
    assert.deepEqual(withMedia.totals, old.totals, "media never enters the model totals");
    console.log("ok 9 media: its own line, live only");

    /* ═══ 10. TENANT ISOLATION ═══════════════════════════════════════════════════════════════ */
    /* A usage row of another tenant under the SAME correlation must not hide this tenant's message. */
    const shared = randomUUID();
    await message(legacy.tenantId, oldConversation, shared, [1, 1]);
    await call(globex, answer({ input_tokens: 11, output_tokens: 2 }), { correlationId: shared });
    assert.equal((await usageOf(legacy.tenantId)).totals.recordedCalls, 4, "another tenant's row hides nothing");
    const other = await usageOf(globex.tenantId);
    assert.deepEqual([other.totals.recordedCalls, other.totals.totalTokens, other.unrecordedCalls], [1, 13, 0], "Globex sees its own call only");
    assert.equal((await usageOf(randomUUID())).totals.recordedCalls, 0);
    console.log("ok 10 tenants: isolated both ways");

    async function generateNotSent() {
      const correlationId = randomUUID();
      const fetchImpl: FetchLike = async () => { reached += 1; throw new Error("must not be reached"); };
      try {
        const outcome = await generateHebyModelAnswer(
          { correlationId, tenantId: acme.tenantId, systemInstructions: SYSTEM, userPrompt: "p", evidence: [], modelId: "", maxOutputTokens: 0, webSearch: { maxUses: 999 } },
          {
            env: ENV,
            transport: createLiveClaudeTransport({ apiKey: "sk-fake", spendBudget: createLiveSpendBudget(9), fetchImpl }),
            disclosure: { tenantId: acme.tenantId, actorUserId: acme.userId, purpose: "research", actingAgent: servingAgent, dataClasses: ["conversation", "web-search"] },
            /* More searches than the live transport allows: refused there, after admission and before the network. */
            authorizeDisclosure: async (...args) => ({ ...(await authorizedDisclosure(...args)), authorizedDataClasses: ["conversation", "web-search"] }),
            resolveOperatorEnabled: async () => true,
            checkIdentityAddresses: async () => ({ status: "clear" }),
            admitDispatch: admittedDispatch,
            recordDisclosure: (e) => recordExternalAiDisclosureDecision(e, deps),
            recordUsage: (e) => recordModelCallUsage(e, deps),
          },
        );
        return { correlationId, ended: outcome.status as string };
      } catch (error) {
        return { correlationId, ended: (error as ModelConnectivityError).code as string };
      }
    }
    console.log("PASS TD-11 model call usage (postgres)");
  } finally {
    console.warn = realWarn;
    await setup.end().catch(() => {});
    await controlPlane.dispose().catch(() => {});
    await harness.dropDatabase();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
