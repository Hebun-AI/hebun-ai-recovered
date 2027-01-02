/*
 * MV-4 — the asynchronous generation lifecycle on the EXISTING `media_generation_invocations`
 * authority. Real Postgres, real migrations, real authority code, SIMULATED provider.
 *
 * THE CLAIM UNDER TEST:
 *
 *   "Migration 65 extends only `media_generation_invocations` and rewrites no row: every existing
 *    invocation stays valid and reads as an image request that was never polled. One CAS writer moves
 *    an asynchronous video request registered → dispatching → provider-pending → provider-succeeded |
 *    provider-failed, or to dispatch-unknown, which is distinct from failure, terminal, and never
 *    retried. Polling is idempotent; a duplicate completion is a no-op. Provider completion records an
 *    opaque reference and creates NO Media asset. Tenants are isolated; the simulated transport is
 *    labelled simulated and is not resolvable in production; the synchronous image path is unchanged."
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client } from "pg";
import sharp from "sharp";
import { createDisposablePostgresHarness } from "../helpers/disposable-postgres";
import { createControlPlaneDb } from "../../src/db/client.server";
import { MIGRATIONS_DIR } from "../../scripts/lib/canonical-migrations";
import { applyPendingMigrations } from "../../scripts/lib/production-migration";
import * as lifecycle from "../../src/features/media-assets/async-generation-lifecycle.server";
import { resolveMediaAsyncGenerationTransport } from "../../src/features/media-assets/async-generation-transport.server";
import { requestMediaGeneration } from "../../src/features/media-assets/request-media-generation.server";
import { canonicalMediaGenerationInput, digestMediaGenerationInput, digestVideoGenerationInput } from "../../src/features/media-assets/input-digest";
import type { MediaStorageResolution } from "../../src/features/media-assets/media-object-store";
import { createFakeMediaGenerationTransport, createMemoryMediaObjectStore } from "../helpers/media-fakes";
import { createFakeAsyncVideoTransport } from "../helpers/fake-async-video-transport";
import { row, runScenarios, seedTenant } from "./scenarios";

globalThis.fetch = (() => {
  throw new Error("REAL NETWORK REACHED");
}) as typeof fetch;

const MV4_TAG = "20260926140423_mv4_async_generation_lifecycle";
const SRC = path.resolve(process.cwd(), "src");

let finished = false;
process.on("exit", (code) => {
  if (code === 0 && !finished) {
    console.error("mv4-async-generation/lifecycle-postgres: exited before completing");
    process.exitCode = 1;
  }
});

function truncatedMigrations(count: number): string {
  const dir = mkdtempSync(path.join(tmpdir(), "hebun-mv4-"));
  mkdirSync(path.join(dir, "meta"), { recursive: true });
  const journal = JSON.parse(readFileSync(path.join(MIGRATIONS_DIR, "meta", "_journal.json"), "utf8")) as { entries: { tag: string }[] };
  const entries = journal.entries.slice(0, count);
  for (const e of entries) cpSync(path.join(MIGRATIONS_DIR, `${e.tag}.sql`), path.join(dir, `${e.tag}.sql`));
  writeFileSync(path.join(dir, "meta", "_journal.json"), JSON.stringify({ ...journal, entries }));
  return dir;
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

async function migrationProof(): Promise<void> {
  const journal = JSON.parse(readFileSync(path.join(MIGRATIONS_DIR, "meta", "_journal.json"), "utf8")) as { entries: { tag: string }[] };
  assert.equal(journal.entries.length, 97, "MV-4 authored exactly one migration: 64 -> 65"); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* L-1b: ledger 75 -> 76 (governance_domain gains 'agent-lifecycle'; additive). */ /* AP-4A: ledger 74 -> 75 (work_domains + agent_mandate_responsibilities + work_items work-scope provenance + agent_mandates (tenant_id, id) unique; additive). */ /* AP-1: ledger 73 -> 74 (agents in-service canonical-name unique index + visible-name CHECK). */ /* SCI-2B: ledger 72 -> 73 (knowledge_nodes.integrity_protected_at_insert: one nullable column + one BEFORE INSERT stamp trigger; no backfill). */ /* SCI-2A: ledger 71 -> 72 (knowledge_nodes version immutability: one trigger function + three triggers; no table, column or data change). */ /* EXTERNAL-AI-DATA-USE-1A: ledger 70 -> 71 (processor_attestations + tenant_ai_data_use_authorizations + tenant_ai_data_use_scopes, two state enums, governance_domain += 'external-ai-data-use'; additive). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: ledger 68 -> 69 (media_assets.supplied_source_integration_id: one nullable column, one composite FK, one CHECK; additive). */ /* YOUTUBE-WRITE-2: ledger 67 -> 68 (publish-youtube-video joins the recipient-less allowlist of action_execution_attempts_recipient_binding_chk; one CHECK, additive). */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66. */ /* KT-3: ledger 69 -> 70 (governance_domain += 'knowledge-public-use': one ALTER TYPE ... ADD VALUE; additive). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
  assert.equal(journal.entries[64]!.tag, MV4_TAG, "and it is the 65th");
  const sql = readFileSync(path.join(MIGRATIONS_DIR, `${MV4_TAG}.sql`), "utf8");
  assert.ok(!/\b(update|delete|drop\s+table|drop\s+column|truncate|create\s+table|trigger)\b/i.test(sql), "no data rewrite, no dropped column, no table, no trigger");
  const tables = new Set([...sql.matchAll(/(?:ALTER TABLE|ON) "([a-z_]+)"/g)].map((m) => m[1]));
  assert.deepEqual([...tables], ["media_generation_invocations"], "only the existing generation authority is touched");
  assert.deepEqual([...sql.matchAll(/DROP CONSTRAINT "([^"]+)"/g)].map((m) => m[1]!).sort(), ["media_generation_invocations_state_chk", "media_generation_invocations_finalized_chk"].sort(), "only the state and finalized CHECKs are dropped, each re-added wider");
  assert.equal([...sql.matchAll(/CREATE INDEX/g)].length, 1, "one index: the pending-poll partial index");

  /* Existing rows, as production holds them, survive 64 -> 65 unchanged and valid. */
  const harness = createDisposablePostgresHarness("hebun_mv4_backfill");
  await harness.createDatabase();
  const client = new Client({ connectionString: harness.dbUrl });
  await client.connect();
  const folder = truncatedMigrations(64);
  const handle = createControlPlaneDb(harness.dbUrl);
  try {
    await applyPendingMigrations(client, folder);
    const cols = await client.query(`select 1 from information_schema.columns where table_name='media_generation_invocations' and column_name='output_media_kind'`);
    assert.equal(cols.rowCount, 0, "at 64 there is no output_media_kind yet");
    const t = await seedTenant(client, () => handle.db, "Legacy");
    const agent = (await client.query(`select id from agents where tenant_id=$1 limit 1`, [t.tenantId])).rows[0]!.id as string;
    const ids: string[] = [];
    for (const [state, failure, admission] of [["provider-succeeded", null, "refused"], ["provider-failed", "provider-unavailable", "not-attempted"]] as const) {
      const r = await client.query<{ id: string }>(
        `insert into media_generation_invocations (tenant_id, request_key, requested_by_actor_type, requested_by_actor_id, agent_id,
           source_artifact_id, source_revision_no, prompt_text, input_digest, transport, provider, model, provider_job_id,
           provider_failure, state, admission_outcome, admission_failure, requested_at, finalized_at)
         values ($1,$2,'human',$3,$4,$5,1,'Legacy image',$6,'live','openai','gpt-image-1','req_abc',$7,$8,$9,$10, now(), now()) returning id`,
        [t.tenantId, randomUUID(), t.ctx.userId, agent, t.draft, "a".repeat(64), failure, state, admission, admission === "refused" ? "not-an-image" : null],
      );
      ids.push(r.rows[0]!.id);
    }
    const before = await Promise.all(ids.map((id) => row(client, id)));
    await applyPendingMigrations(client);
    for (const [i, id] of ids.entries()) {
      const after = await row(client, id);
      for (const [k, v] of Object.entries(before[i]!)) assert.deepEqual(after[k], v, `existing column ${k} unchanged`);
      assert.equal(after.output_media_kind, "image", "an existing invocation reads as an image request");
      assert.equal(after.poll_count, 0);
      for (const c of ["provider_accepted_at", "provider_completed_at", "last_polled_at", "provider_output_ref"]) assert.equal(after[c], null, `${c} NULL`);
    }
  } finally {
    await client.end();
    await handle.dispose().catch(() => undefined);
    await harness.dropDatabase();
    rmSync(folder, { recursive: true, force: true });
  }
}

async function checkProof(client: Client, id: string): Promise<void> {
  /* Structural invariants hold even against a writer that bypasses the CAS module. */
  const refusedBy = async (set: string, name: string) => {
    await client.query("savepoint c");
    try {
      await client.query(`update media_generation_invocations set ${set} where id=$1`, [id]);
      assert.fail(`${name} accepted: ${set}`);
    } catch (e) {
      assert.equal((e as { code?: string }).code, "23514", `${name} refused by CHECK (${(e as Error).message})`);
    } finally {
      await client.query("rollback to savepoint c");
    }
  };
  await client.query("begin");
  try {
    await refusedBy(`state='provider-pending', provider_job_id=null`, "pending without a job");
    await refusedBy(`state='provider-pending', provider_job_id='j', provider_output_ref='o'`, "output ref before success");
    await refusedBy(`state='provider-succeeded', provider_output_ref='https://cdn.example/x.mp4'`, "a URL as output ref");
    await refusedBy(`state='provider-pending', provider_job_id='j', provider_completed_at=now()`, "completed while pending");
    await refusedBy(`state='registered', provider_accepted_at=now()`, "accepted while registered");
    await refusedBy(`output_media_kind='audio'`, "unknown output kind");
    await refusedBy(`poll_count=-1`, "negative poll count");
    await refusedBy(`poll_count=2`, "polled without a poll time");
    await refusedBy(`state='dispatch-unknown', provider_failure='timeout'`, "unknown carrying a failure");
    await refusedBy(`state='weird'`, "an unknown state");
    await refusedBy(`state='provider-pending', provider_job_id='j', finalized_at=now()`, "a pending job finalized");
    await refusedBy(`state='dispatch-unknown'`, "a terminal state left unfinalized");
    await refusedBy(`state='provider-pending', provider_job_id='j', admission_outcome='admitted'`, "admission before success");
  } finally {
    await client.query("rollback");
  }
}

/*
 * SUITE-RECOVERY-1 B1: the read-only lifecycle observer OBSERVES the asynchronous lifecycle and
 * never moves it — no write, no transition, no writer, transport, store or network in reach.
 */
function readerObservesOnly(reader: string, owner: string): void {
  const codeOf = (f: string) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  /* Static, re-export, side-effect, dynamic and require imports alike. */
  const specs = (c: string) => [...c.matchAll(/(?:\bfrom|\bimport|\brequire)\s*\(?\s*["']([^"']+)["']/g)].map((m) => m[1]!);
  const code = codeOf(reader);
  for (const m of code.matchAll(/^.*\b(providerOutputRef|providerAcceptedAt|providerCompletedAt|lastPolledAt|pollCount)\s*:.*$/gm)) {
    const f = m[1]!;
    const line = m[0].trim();
    assert.ok(
      line.startsWith(`readonly ${f}:`) || [`${f}: t.${f},`, `${f}: r.${f},`, `${f}: iso(r.${f}),`].includes(line),
      `the reader names ${f} only as a view type, a select projection or a view mapping: ${line}`,
    );
  }
  assert.ok(!/state:\s*"/.test(code), "the reader names no lifecycle state to move to");
  assert.ok(!/\.(insert|update|delete|set|values|returning|execute|transaction|onConflict\w*)\s*\(/.test(code), "the reader makes no database write");
  assert.ok(!/\b(insert|update|delete|truncate|alter)\b/i.test(code), "nor one in raw SQL");
  assert.deepEqual([...code.matchAll(/export\s+(?:async\s+)?function\s+(\w+)/g)].map((m) => m[1]), ["listArtifactVideoGenerations"], "the reader exports one read and no transition");
  assert.deepEqual(
    specs(code),
    ["drizzle-orm", "@/db/client.server", "@/db/schema/media-asset", "@/features/auth/tenant/tenant-context", "./contracts", "./media-db.server"],
    "the reader's imports are pinned",
  );
  const resolve = (spec: string, from: string): string | null => {
    const base = spec.startsWith("@/") ? path.join(SRC, spec.slice(2)) : spec.startsWith(".") ? path.join(path.dirname(from), spec) : null;
    if (!base) return null;
    for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) if (existsSync(base + ext) && statSync(base + ext).isFile()) return base + ext;
    return null;
  };
  const reached = new Set([reader]);
  const queue = [reader];
  while (queue.length) {
    const f = queue.shift()!;
    for (const s of specs(codeOf(f))) {
      const t = resolve(s, f);
      if (t && !reached.has(t)) {
        reached.add(t);
        queue.push(t);
      }
    }
  }
  for (const f of reached) {
    const rel = path.relative(SRC, f);
    assert.ok(f !== owner && !/transport|object-store|storage|media-generation-live|lifecycle/.test(rel), `the reader reaches no writer, transport or store: ${rel}`);
    assert.ok(!/\bfetch\s*\(|\.(insert|update|delete|execute|transaction)\s*\(/.test(codeOf(f)), `nothing the reader reaches writes or calls the network: ${rel}`);
  }
}

function firewallProof(): void {
  const files = walk(SRC).filter((f) => /\.(ts|tsx)$/.test(f));
  const owner = path.join(SRC, "features/media-assets/async-generation-lifecycle.server.ts");
  const writes = /\b(providerOutputRef|providerAcceptedAt|providerCompletedAt|lastPolledAt|pollCount)\s*:|state:\s*"(dispatching|dispatch-unknown|provider-pending)"/;
  /*
   * SUITE-RECOVERY-1 B1: ONE named read-only module may NAME lifecycle fields, because it observes
   * them (select projection, view mapping, view type). It is proven below to observe only; no other
   * file gains the exception, and the pattern every other file is held to is unchanged.
   */
  const reader = path.join(SRC, "features/media-assets/read-video-generations.server.ts");
  const offenders = files.filter((f) => f !== owner && f !== reader && !f.includes("/db/schema/") && writes.test(readFileSync(f, "utf8")));
  assert.deepEqual(offenders, [], "only the lifecycle writer writes the asynchronous lifecycle");
  const ownerText = readFileSync(owner, "utf8");
  assert.ok(writes.test(ownerText) && /\.update\(mediaGenerationInvocations\)/.test(ownerText), "the lifecycle writer remains the writer");
  readerObservesOnly(reader, owner);
  assert.ok(!/mediaAssets\b/.test(ownerText), "the lifecycle writer never names media_assets");
  assert.ok(!/admissionOutcome\s*:\s*"/.test(ownerText) && !/admissionFailure/.test(ownerText), "and never writes admission_outcome");
  assert.ok(!/fake-async-video-transport|SIMULATED/.test(readFileSync(path.join(SRC, "features/media-assets/async-generation-transport.server.ts"), "utf8")), "the production resolver cannot reach the simulated transport");
  for (const f of files) {
    assert.ok(!readFileSync(f, "utf8").includes("fake-async-video-transport"), `${f} does not import the simulated transport`);
  }
  assert.ok(!/higgsfield/i.test(ownerText + readFileSync(path.join(SRC, "features/media-assets/async-generation-transport.ts"), "utf8")), "provider-neutral core");
}

async function main(): Promise<void> {
  /* Digest: v1 text-to-image bytes unchanged; a video request digests differently. */
  const base = { promptText: "p", sourceArtifactId: randomUUID(), sourceRevisionNo: 1, sourceContentDigest: "d".repeat(64), transport: "fake", provider: "x", model: "m" };
  assert.ok(canonicalMediaGenerationInput(base).startsWith(`{"v":1,"promptText":"p","source":`), "v1 canonical form unchanged");
  assert.notEqual(digestVideoGenerationInput(base), digestMediaGenerationInput(base), "asking for a video is a different request");
  assert.deepEqual(await resolveMediaAsyncGenerationTransport(), { status: "unavailable", reason: "no-video-generation-provider" }, "REAL PROVIDER: NOT CONNECTED");

  firewallProof();
  await migrationProof();

  const harness = createDisposablePostgresHarness("hebun_mv4_lifecycle");
  await harness.createDatabase();
  const client = new Client({ connectionString: harness.dbUrl });
  const handle = createControlPlaneDb(harness.dbUrl);
  const getDb = () => handle.db;
  try {
    harness.migrateDatabase();
    await client.connect();
    await runScenarios(lifecycle, client, getDb, "released");

    /* CHECKs against a real registered video row. */
    const t = await seedTenant(client, getDb, "Checks");
    const fake = createFakeAsyncVideoTransport("accept");
    const reg = await lifecycle.registerAsyncMediaGeneration(t.ctx, { artifactId: t.draft, revisionNo: 1, promptText: "x", requestKey: randomUUID() }, { getDb, resolveTransport: () => ({ status: "available", transport: fake }) });
    assert.equal(reg.status, "registered");
    await checkProof(client, (reg as { invocationId: string }).invocationId);

    /* Regression: the synchronous image path is unchanged and never polled. */
    const store = createMemoryMediaObjectStore();
    const png = new Uint8Array(await sharp({ create: { width: 32, height: 24, channels: 3, background: { r: 10, g: 90, b: 40 } } }).png().toBuffer());
    const img = await requestMediaGeneration(t.ctx, { artifactId: t.draft, revisionNo: 1, promptText: "An image.", requestKey: randomUUID() }, {
      getDb,
      resolveStorage: (): MediaStorageResolution => ({ status: "available", store }),
      resolveTransport: () => ({ status: "available", transport: createFakeMediaGenerationTransport({ kind: "bytes", bytes: png }) }),
    });
    assert.equal(img.status, "admitted", `image generation still admits (${JSON.stringify(img).slice(0, 120)})`);
    const inv = await row(client, (img as { invocationId: string }).invocationId) as Record<string, unknown> & { id: string };
    assert.equal(inv.state, "provider-succeeded");
    assert.equal(inv.output_media_kind, "image");
    assert.equal(inv.poll_count, 0);
    assert.equal(inv.provider_output_ref, null);
    assert.equal(inv.provider_accepted_at, null);
    assert.equal(
      (await lifecycle.pollAsyncMediaGeneration(t.ctx, inv.id, { getDb, resolveTransport: () => ({ status: "available", transport: fake }) })).status,
      "refused",
      "the async writer refuses an image invocation",
    );
    assert.deepEqual(await lifecycle.readAsyncMediaGeneration(t.ctx, inv.id, { getDb }), { status: "not-found" }, "and does not read it as a video job");
  } finally {
    await client.end().catch(() => undefined);
    await handle.dispose().catch(() => undefined);
    await harness.dropDatabase();
  }

  finished = true;
  console.log("mv4-async-generation/lifecycle-postgres: ok");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
