/*
 * MV-5 — normalized video derivation inside the existing Media authority.
 *
 * THE CLAIM UNDER TEST:
 *
 *   "Migration 66 touches only two CHECKs on `media_assets` and rewrites no row. An admitted ORIGINAL
 *    video of a tenant becomes a NEW `mp4-normalize-v1` Media asset — H.264/AAC-or-silent MP4, ≤1920,
 *    even, never upscaled, duration within 250 ms — with explicit lineage, through the store's DERIVE-V1
 *    and application-side re-verification. The source row and bytes are unchanged; a repeat reuses the
 *    one derivative without running ffmpeg; every failure after the store creates no row; tenants are
 *    isolated; images, derivatives and retired videos are refused; the video stays out of image-only
 *    paths; the DB itself refuses a mis-profiled normalize row."
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { createDisposablePostgresHarness } from "../helpers/disposable-postgres";
import { createControlPlaneDb } from "../../src/db/client.server";
import { MIGRATIONS_DIR } from "../../scripts/lib/canonical-migrations";
import * as writer from "../../src/features/media-assets/derive-normalized-video.server";
import { startLocalVpsStore, type LocalVpsStore } from "../helpers/media-vps-store-process";
import { FFMPEG, FFPROBE, runScenarios } from "./scenarios";

const MV5_TAG = readdirSync(MIGRATIONS_DIR).find((f) => f.endsWith("_mv5_video_derivation.sql"))!.replace(/\.sql$/, "");
const SRC = path.resolve(process.cwd(), "src");

let finished = false;
process.on("exit", (code) => {
  if (code === 0 && !finished) {
    console.error("mv5-video-derivation/derivation-postgres: exited before completing");
    process.exitCode = 1;
  }
});

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

function migrationProof(): void {
  const journal = JSON.parse(readFileSync(path.join(MIGRATIONS_DIR, "meta", "_journal.json"), "utf8")) as { entries: { tag: string }[] };
  assert.equal(journal.entries.length, 97, "MV-5 authored exactly one migration: 65 -> 66"); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* L-1b: ledger 75 -> 76 (governance_domain gains 'agent-lifecycle'; additive). */ /* AP-4A: ledger 74 -> 75 (work_domains + agent_mandate_responsibilities + work_items work-scope provenance + agent_mandates (tenant_id, id) unique; additive). */ /* AP-1: ledger 73 -> 74 (agents in-service canonical-name unique index + visible-name CHECK). */ /* SCI-2B: ledger 72 -> 73 (knowledge_nodes.integrity_protected_at_insert: one nullable column + one BEFORE INSERT stamp trigger; no backfill). */ /* SCI-2A: ledger 71 -> 72 (knowledge_nodes version immutability: one trigger function + three triggers; no table, column or data change). */ /* EXTERNAL-AI-DATA-USE-1A: ledger 70 -> 71 (processor_attestations + tenant_ai_data_use_authorizations + tenant_ai_data_use_scopes, two state enums, governance_domain += 'external-ai-data-use'; additive). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: ledger 68 -> 69 (media_assets.supplied_source_integration_id: one nullable column, one composite FK, one CHECK; additive). */ /* YOUTUBE-WRITE-2: ledger 67 -> 68 (publish-youtube-video joins the recipient-less allowlist of action_execution_attempts_recipient_binding_chk; one CHECK, additive). */ /* MV-6: ledger 66 -> 67. */ /* KT-3: ledger 69 -> 70 (governance_domain += 'knowledge-public-use': one ALTER TYPE ... ADD VALUE; additive). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
  assert.equal(journal.entries[65]!.tag, MV5_TAG, "and it is the newest");
  const sql = readFileSync(path.join(MIGRATIONS_DIR, `${MV5_TAG}.sql`), "utf8");
  assert.ok(!/\b(update|delete|insert|drop\s+table|drop\s+column|add\s+column|truncate|create\s+table|create\s+index|trigger)\b/i.test(sql), "constraints only");
  assert.deepEqual([...new Set([...sql.matchAll(/ALTER TABLE "([a-z_]+)"/g)].map((m) => m[1]))], ["media_assets"]);
  assert.deepEqual([...sql.matchAll(/DROP CONSTRAINT "([^"]+)"/g)].map((m) => m[1]), ["media_assets_derivation_chk"], "only the closed derivation set is re-added wider");
  assert.deepEqual([...sql.matchAll(/ADD CONSTRAINT "([^"]+)"/g)].map((m) => m[1]).sort(), ["media_assets_derivation_chk", "media_assets_derivation_mp4_chk"]);
}

function firewallProof(): void {
  const files = walk(SRC).filter((f) => /\.(ts|tsx)$/.test(f));
  const owner = path.join(SRC, "features/media-assets/derive-normalized-video.server.ts");
  const text = readFileSync(owner, "utf8");
  assert.ok(!/\.update\(\s*mediaAssets\s*\)/.test(text), "the writer never updates a Media row — the source is never written");
  assert.ok(!/\.delete\(/.test(text), "and deletes nothing");
  assert.ok(!/higgsfield|youtube|instagram/i.test(text), "provider-neutral, publish-free");
  const mentions = files.filter((f) => f !== owner && readFileSync(f, "utf8").includes("MP4_NORMALIZE_DERIVATION"));
  assert.deepEqual(mentions.map((f) => path.relative(SRC, f)), ["features/media-assets/contracts.ts"], "no other module writes a normalize row");
}

async function checkProof(client: Client): Promise<void> {
  const donor = (await client.query<{ id: string; tenant_id: string }>(`select m.id, m.tenant_id from media_assets m where m.media_kind='video' and m.derived_from_asset_id is null and not exists (select 1 from media_assets d where d.derived_from_asset_id = m.id) limit 1`)).rows[0]!;
  const insert = (over: string) =>
    client.query(
      `insert into media_assets (id, tenant_id, derived_from_asset_id, derivation, media_kind, mime_type, byte_size, byte_digest,
         width, height, video_container, video_duration_ms, video_codec, audio_codec, video_frame_rate, storage_backend, storage_key, admitted_at)
       select $1::uuid, $2::uuid, $3::uuid, 'mp4-normalize-v1', ${over}, 10, repeat('a',64), 2, 2, 'mov,mp4', 1000, 'h264', null, '25/1', 'test', 'tenants/'||$2::text||'/media/'||$1::text, now()`,
      [randomUUID(), donor.tenant_id, donor.id],
    );
  await assert.rejects(insert("'image', 'image/jpeg'"), (e: { code?: string; constraint?: string }) => e.code === "23514", "an image normalize row");
  await client.query("begin");
  try {
    await insert("'video', 'video/mp4'");
    await client.query("rollback");
  } catch (e) {
    await client.query("rollback");
    throw new Error(`a well-profiled normalize row must be representable: ${(e as Error).message}`);
  }
  const bad = async (set: string, why: string) => {
    await client.query("begin");
    try {
      await client.query(`update media_assets set ${set} where derivation='mp4-normalize-v1' and id = (select id from media_assets where derivation='mp4-normalize-v1' limit 1)`);
      assert.fail(`${why} accepted`);
    } catch (e) {
      assert.equal((e as { code?: string }).code, "23514", `${why} refused by CHECK (${(e as Error).message})`);
    } finally {
      await client.query("rollback");
    }
  };
  await bad(`video_codec='hevc'`, "a non-H.264 normalize row");
  await bad(`audio_codec='opus'`, "a non-AAC normalize row");
  await bad(`derivation='mp4-normalize-v2'`, "an unknown derivation");
}

async function main(): Promise<void> {
  assert.ok(FFMPEG && FFPROBE, "MV-5 acceptance needs a real ffmpeg and ffprobe (HEBUN_TEST_FFMPEG / HEBUN_TEST_FFPROBE)");
  migrationProof();
  firewallProof();

  const harness = createDisposablePostgresHarness("hebun_mv5_derive");
  await harness.createDatabase();
  const client = new Client({ connectionString: harness.dbUrl });
  const handle = createControlPlaneDb(harness.dbUrl);
  let vps: LocalVpsStore | undefined;
  let vpsNoVideo: LocalVpsStore | undefined;
  try {
    harness.migrateDatabase();
    await client.connect();
    vps = await startLocalVpsStore({ HEBUN_MEDIA_STORE_ENABLE_VIDEO: "1", HEBUN_MEDIA_STORE_FFPROBE: FFPROBE, HEBUN_MEDIA_STORE_FFMPEG: FFMPEG });
    vpsNoVideo = await startLocalVpsStore({ HEBUN_MEDIA_STORE_FFPROBE: FFPROBE, HEBUN_MEDIA_STORE_FFMPEG: FFMPEG });
    await runScenarios(writer, { client, getDb: () => handle.db, vps, vpsNoVideo }, "released");
    await checkProof(client);
    assert.equal(writer.checkNormalizedProfile({ width: 1280, height: 720, durationMs: 2000, audioCodec: "aac" }, { width: 1280, height: 720, durationMs: 2021, videoCodec: "h264", audioCodec: "aac", byteSize: 10 }), null);
    assert.equal(writer.checkNormalizedProfile({ width: 640, height: 360, durationMs: 2000, audioCodec: null }, { width: 1280, height: 720, durationMs: 2000, videoCodec: "h264", audioCodec: null, byteSize: 10 }), "upscaled");
    assert.equal(writer.checkNormalizedProfile({ width: 3840, height: 2160, durationMs: 2000, audioCodec: null }, { width: 2560, height: 1440, durationMs: 2000, videoCodec: "h264", audioCodec: null, byteSize: 10 }), "dimension-over-1920");
    assert.equal(writer.checkNormalizedProfile({ width: 1280, height: 720, durationMs: 2000, audioCodec: null }, { width: 720, height: 720, durationMs: 2000, videoCodec: "h264", audioCodec: null, byteSize: 10 }), "aspect-changed");
  } finally {
    await vps?.dispose().catch(() => undefined);
    await vpsNoVideo?.dispose().catch(() => undefined);
    await client.end().catch(() => undefined);
    await handle.dispose().catch(() => undefined);
    await harness.dropDatabase();
  }
  finished = true;
  console.log("mv5-video-derivation/derivation-postgres: ok");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
