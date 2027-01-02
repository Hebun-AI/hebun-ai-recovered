/*
 * Production migration authority — DATABASE-PROVED.
 *
 * Every case here runs against a real disposable PostgreSQL and a real drizzle migration engine.
 * None of it is simulated, because the thing under test is precisely what the engine does with a
 * ledger it did not expect, and a mock returns the behaviour I imagined rather than the behaviour
 * that ships.
 *
 * ── HOW A PARTIAL LEDGER IS PRODUCED ─────────────────────────────────────────
 *
 * A target at "35 of 36" is made by pointing the REAL engine at a migrations folder holding the
 * first 35 canonical entries. That is the honest way to build the state: every hash and every
 * timestamp in the resulting ledger is the one the engine itself would have written, so a prefix
 * that verifies here verifies for the same reason it would in production. Hand-inserting ledger
 * rows would have tested my idea of the engine's format instead.
 */
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client } from "pg";
import { createDisposablePostgresHarness } from "../helpers/disposable-postgres";
import {
  MIGRATIONS_DIR,
  canonicalDigest,
  readAppliedLedger,
  readCanonicalMigrations,
  verifyCanonicalMigrationPrefix,
} from "../../scripts/lib/canonical-migrations";
import {
  ORGANIZATIONAL_TABLES,
  acquireMigrationLock,
  applyPendingMigrations,
  assertBackupPathSafe,
  createValidatedBackup,
  fingerprintDrift,
  libpqEnvFor,
  organizationalFingerprint,
  readServerVersion,
  releaseMigrationLock,
} from "../../scripts/lib/production-migration";
import { verifyProductionIdentity, verifyProductionTarget } from "../../scripts/lib/production-possession";

const CANONICAL = readCanonicalMigrations();

/** Build a migrations folder holding the first `count` canonical entries, optionally mutated. */
function truncatedMigrations(
  count: number,
  options: { readonly corruptAt?: number; readonly extra?: string } = {},
): string {
  const dir = mkdtempSync(path.join(tmpdir(), "hebun-mig-"));
  mkdirSync(path.join(dir, "meta"), { recursive: true });
  const journal = JSON.parse(readFileSync(path.join(MIGRATIONS_DIR, "meta", "_journal.json"), "utf8")) as {
    entries: { idx: number; when: number; tag: string; version: string; breakpoints: boolean }[];
  };
  const entries = journal.entries.slice(0, count).map((e) => ({ ...e }));
  for (const entry of entries) {
    cpSync(path.join(MIGRATIONS_DIR, `${entry.tag}.sql`), path.join(dir, `${entry.tag}.sql`));
  }
  if (options.corruptAt !== undefined) {
    const tag = entries[options.corruptAt]!.tag;
    const file = path.join(dir, `${tag}.sql`);
    /* A comment: different bytes, therefore a different sha256, and still valid SQL. */
    writeFileSync(file, `-- divergent lineage\n${readFileSync(file, "utf8")}`);
  }
  if (options.extra) {
    const last = entries[entries.length - 1]!;
    const tag = "29990101000000_beyond_this_release";
    writeFileSync(path.join(dir, `${tag}.sql`), options.extra);
    entries.push({ idx: entries.length, when: last.when + 1_000, tag, version: last.version, breakpoints: true });
  }
  writeFileSync(path.join(dir, "meta", "_journal.json"), JSON.stringify({ ...journal, entries }));
  return dir;
}

async function withDatabase(
  label: string,
  run: (client: Client, url: string) => Promise<void>,
): Promise<void> {
  const harness = createDisposablePostgresHarness(label);
  await harness.createDatabase();
  const client = new Client({ connectionString: harness.dbUrl });
  await client.connect();
  try {
    await run(client, harness.dbUrl);
  } finally {
    await client.end();
    await harness.dropDatabase();
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 1. THE CANONICAL LEDGER ITSELF
 * ═════════════════════════════════════════════════════════════════════════ */
function theCanonicalLedgerIsWellFormed(): void {
  /*
   * THE NUMBER AND THE SENTENCE MUST AGREE. This read "authors 47 canonical migrations" while
   * asserting 49: two earlier phases moved the value and left the prose behind, so the message a
   * failure would have printed was already false. It is stated once, from the constant, so the
   * two can no longer drift apart.
   */
  assert.equal(
    CANONICAL.length,
    97, /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* L-1b: ledger 75 -> 76 (governance_domain gains 'agent-lifecycle'; additive). */ /* AP-4A: ledger 74 -> 75 (work_domains + agent_mandate_responsibilities + work_items work-scope provenance + agent_mandates (tenant_id, id) unique; additive). */ /* AP-1: ledger 73 -> 74 (agents in-service canonical-name unique index + visible-name CHECK). */ /* SCI-2B: ledger 72 -> 73 (knowledge_nodes.integrity_protected_at_insert: one nullable column + one BEFORE INSERT stamp trigger; no backfill). */ /* SCI-2A: ledger 71 -> 72 (knowledge_nodes version immutability: one trigger function + three triggers; no table, column or data change). */ /* EXTERNAL-AI-DATA-USE-1A: ledger 70 -> 71 (processor_attestations + tenant_ai_data_use_authorizations + tenant_ai_data_use_scopes, two state enums, governance_domain += 'external-ai-data-use'; additive). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: ledger 68 -> 69 (media_assets.supplied_source_integration_id: one nullable column, one composite FK, one CHECK; additive). */ /* YOUTUBE-WRITE-2: ledger 67 -> 68 (publish-youtube-video joins the recipient-less allowlist of action_execution_attempts_recipient_binding_chk; one CHECK, additive). */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: 63 -> 64. */ /* KT-3: ledger 69 -> 70 (governance_domain += 'knowledge-public-use': one ALTER TYPE ... ADD VALUE; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
    `this checkout authors ${CANONICAL.length} canonical migrations, and the pin expected 97`, /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* L-1b: ledger 75 -> 76 (governance_domain gains 'agent-lifecycle'; additive). */ /* AP-4A: ledger 74 -> 75 (work_domains + agent_mandate_responsibilities + work_items work-scope provenance + agent_mandates (tenant_id, id) unique; additive). */ /* AP-1: ledger 73 -> 74 (agents in-service canonical-name unique index + visible-name CHECK). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
  ); /* WEV-1 grew the ledger 44 -> 45; PBGA-1 45 -> 46; CGO-1 46 -> 47 (content-draft + destination). TRH-10 47 -> 48 (the `artifact-review` governance domain); TRH-19 48 -> 49 (`heby_action_requests.proposal_rationale`, one additive nullable column). TRH-21 49 -> 50 (`provider_observations`, one additive table recording what a provider reported, when, and through which connection). SELF-SERVICE SIGNUP 52 -> 53 (`companies_provisioning_source_chk` widened to admit `self-service-signup`). */
  /*
   * PHASE-RELATIVE, not an index. This read `CANONICAL[40]` and therefore named the last entry only
   * while the ledger happened to be 41 long — every migration since has had to move two numbers in
   * lockstep, and one of them was silently the wrong one. `.at(-1)` says what the assertion always
   * meant: the newest canonical migration is the one this phase expects.
   */
  assert.equal(
    CANONICAL.at(-1)!.tag,
    /* MEDIA-2A — the live image transport's provenance, so this is now the newest canonical migration. */
    /* HEBY-COORDINATOR-1 holds the newest line now; AGENT-TASK-GRANT-1 held it before. */ /* AGENT-TASK-GRANT-1 holds the newest line now; ACTIVATION-1 held it before. */ /* ACTIVATION-1 holds the newest line now; P5-5 held it before. */ /* P5-5 holds the newest line now; P5-2 held it before. */ /* P5-2 holds the newest line now; P1 COMMERCIAL-ACTIVATION held it before. */ /* P6-2 holds the newest line now; P5-BYOK-2 held it before. */ /* P5-BYOK-2 holds the newest line now; P4-OPERATOR-MFA held it before. */ /* P4-OPERATOR-MFA holds the newest line now; V1-STAGE-5 held it before. */ /* V1-STAGE-5 holds the newest line now; V1-STAGE-2 held it before. */ /* SCI-2B holds the newest line now; SCI-2A, EXTERNAL-AI-DATA-USE-1A, KT-3, SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1, YOUTUBE-WRITE-2, MV-6, MV-5 and MV-4 held it before. */ /* AP-1 holds the newest line now (agents in-service name invariant); SCI-2B held it before. */ /* AP-4A holds the newest line now (work domains + mandate responsibility); AP-1 held it before. */ /* L-1b holds the newest line now (governance_domain gains agent-lifecycle); AP-4A held it before. */ /* D1 work-planning holds the newest line now; L-1b held it before. */ /* WORK-UPDATE V1 holds the newest line now; D1 work-planning held it before. */ /* PLAN-FOLLOW-UP-REFERENCE-V1 holds the newest line now; WORK-UPDATE V1 held it before. */ /* PLAN-STEP-IDEMPOTENCY-1 holds the newest line now; PLAN-FOLLOW-UP-REFERENCE-V1 held it before. */ /* AUTH-EMAIL-OWNERSHIP-1 holds the tail now; PLAN-STEP-IDEMPOTENCY-1 held it before. */ /* RA-AUTH-1 holds the tail now; AUTH-EMAIL-OWNERSHIP-1 held it before. */ /* RA-EAI-1 holds the newest line now; RA-AUTH-1 held it before. */ /* V1-STAGE-2 holds the newest line now; RA-EAI-1 held it before. */ /* P6-3 holds the newest line now; P6-2 held it before. */ /* P6-4 holds the newest line now; P6-3 held it before. */ /* ACTIVATION-1 holds the newest line now; P5-5 held it before. */ /* P1 COMMERCIAL-ACTIVATION holds the newest line now; P6-4 held it before. */ /* T2A-RESUME-1 holds the newest line now; HEBY-COORDINATOR-1 held it before. */ "20270102105742_t2a_resume_1",
    "and the last of them is the live image transport — the Media Asset authority held this line before it",
  );

  /* Strictly increasing `when` — the precondition that makes delegating to the engine sound. */
  for (let i = 1; i < CANONICAL.length; i += 1) {
    assert.ok(CANONICAL[i]!.when > CANONICAL[i - 1]!.when, `journal timestamp regresses at ${CANONICAL[i]!.tag}`);
  }
  /* Contiguous positions. */
  CANONICAL.forEach((m, i) => assert.equal(m.index, i));

  /*
   * THE RELEASE DIGEST MOVES WITH THE LEDGER, AND THAT IS THE POINT.
   *
   * `2a9522bb36ca3d8406efc4abc0ef3088` was the digest at 40. `42186bb31b22a719a9b57b528ed42161`
   * was the digest at 41 and is what PRODUCTION still carries — WORK-1 authored a migration and did
   * not apply it to production, so the checkout and production are deliberately one migration apart
   * until the WORK-1 production ceremony is authorized. The digest below is the CHECKOUT's, which is
   * what this test measures; the prefix verifier is what reconciles the two.
   *
   * GIA-1 MOVED IT AGAIN, for the same reason and by the same mechanism: one authored migration —
   * the `record-work` mandate-scope CHECK — appended to the ledger. WEV-1 moved it once more with
   * `work_evidence_references`. The checkout and production are therefore TWO migrations apart
   * until those ceremonies are authorized, which is a fact this file exists to make visible rather
   * than one it exists to hide.
   */
  /*
   * TRH-10 authored migration 48 (`artifact-review` governance domain), so the checkout digest
   * moves again: `8394a8f461cdc9a9bf7dac9e13af8192` was the digest at 47. TRH-19 authored 49 — one
   * additive column on `heby_action_requests` plus its two CHECKs — and moves it once more:
   * `f11fb805ef8d822e4a59226e4600404e` was the digest at 48. TRH-21 authored 50 — one additive
   * `provider_observations` table with its composite tenant/connection foreign key — and moves it
   * again: `3054a933444257110870a773d5afe4ce` was the digest at 49. Production still
   * carries the digest for ITS ledger until the migration ceremony is authorized — the gap is a
   * TRH-23 authored 51 — one additive `standing_observation_authorizations` table plus the
   * `standing-observation` governance domain — and moves it again:
   * `76d35e01e43a609029bcd2cb86152282` was the digest at 50. Production still
   * carries the digest for ITS ledger until the migration ceremony is authorized — the gap is a
   * TRH-24 authored 52 — the machine-observation provenance evolution on `provider_observations`,
   * which drops two NOT NULL constraints and adds the XOR provenance check — and moves it again:
   * `960f7d53c126d67fdaf9cda30cc3c405` was the digest at 51. Production still
   * carries the digest for ITS ledger until the migration ceremony is authorized — the gap is a
   * PENDING ROLLOUT, which is exactly what this assertion exists to make visible.
   */
  assert.equal(canonicalDigest(CANONICAL), "93040591c1e834000cbecf38c4afef3f" /* T2A-RESUME-1: 96 -> 97 appended; db2104d1e872d8f378f08209fed2f4d6 is the 96-migration release (HEBY-COORDINATOR-1, = production). */ /* HEBY-COORDINATOR-1: 95 -> 96 appended; 47d4ee3aba99062df984f006b59fe199 is the 95-migration release (AGENT-TASK-GRANT-1, = production), and the first 95 files still digest to it. */ /* AGENT-TASK-GRANT-1: 94 -> 95 appended; dadea71f26f6820ebbc97e8018624565 is the 94-migration release (ACTIVATION-1, = production), and the first 94 files still digest to it. */ /* ACTIVATION-1: 93 -> 94 appended; 536609093728d14eb6a46caebd335747 is the 93-migration release (P5-5, = production), and the first 93 files still digest to it. */ /* P5-5: 92 -> 93 appended; f74dd46e59c1f2e94f0daca8c7285745 is the 92-migration release (P5-2, = production), and the first 92 files still digest to it. */ /* P5-2: 91 -> 92 appended; a0ea584d501d958acb86f9159ae3944b is the 91-migration release (P1 COMMERCIAL-ACTIVATION, = production), and the first 91 files still digest to it. */ /* P1 COMMERCIAL-ACTIVATION: 90 -> 91 appended; 3911655973f604962b196126d5dd81d4 is the 90-migration release (P6-4, = production), and the first 90 files still digest to it. */ /* P6-4: 89 -> 90 appended; 01126461862e7f3d3385fa41e6dfd1a2 is the 89-migration release (P6-3, = production), and the first 89 files still digest to it. */ /* P6-3: 88 -> 89 appended; bd3a1eccd013c1a52efbbf5d967f7409 is the 88-migration release (P6-2, = production), and the first 88 files still digest to it. */ /* P6-2: 87 -> 88 appended; 718ab87271b425294c49882d35e45fd4 is the 87-migration release (P5-BYOK-2, = production), and the first 87 files still digest to it. */ /* P5-BYOK-2: 86 -> 87 appended; c0dff9b868eab5128834b9c9eb159787 is the 86-migration release (P4-OPERATOR-MFA). */ /* P4-OPERATOR-MFA: 85 -> 86 appended; 7630db7431e40d3179eee2fd8063e4eb is the 85-migration release (V1-STAGE-5). */ /* V1-STAGE-5: 84 -> 85 appended; 8ec82780744cd3a227d95e70fb289a51 is the 84-migration release (V1-STAGE-2), and the first 84 files still digest to it. */ /* V1-STAGE-2: 83 -> 84 appended; 3f114ef305ce39c580ba0282103b26b7 is the 83-migration release (RA-EAI-1), and the first 83 files still digest to it. */ /* RA-EAI-1: 82 -> 83 appended; 0b5c377bdc7415f672ba87c08ae7192a is the 82-migration release (RA-AUTH-1, = production). */ /* RA-AUTH-1: 81 -> 82 appended; 709c61502d8121fe14706af9b74957a3 is the 81-migration release (AUTH-EMAIL-OWNERSHIP-1). */ /* AUTH-EMAIL-OWNERSHIP-1: 80 -> 81 appended; 771a7118128a4b2aaea16a757987b3ce is the 80-migration release (PLAN-STEP-IDEMPOTENCY-1). */ /* PLAN-STEP-IDEMPOTENCY-1: 79 -> 80 appended; a69aca9af0a9a2f61ab17281259814a1 is the 79-migration release. */ /* PLAN-FOLLOW-UP-REFERENCE-V1: 78 -> 79 appended; 631074fb3a09e4b83ba981daa946f634 is the 78-migration release (WORK-UPDATE V1, = production). */ /* WORK-UPDATE V1: 77 -> 78 appended; 66fde9c77c3593f8a98c4f1a88a92b6a is the 77-migration release (D1 work-planning, = production). */ /* D1 work-planning: 76 -> 77 appended; 03d142f8e2dcb6e04e58b5b4ff471bfd is the 76-migration digest (L-1b). */ /* L-1b: 75 -> 76 appended; efa325ced8b33975cb6ef462405866ee is the 75-migration release (AP-4A, = production). */ /* AP-4A: 74 -> 75 appended; 639a3c28349c85d107146ce0c63810e0 is the 74-migration digest. */ /* AP-1: 73 -> 74 appended; 86c098e1bed9c9ece50a810a39f085fc is the 73-migration release (SCI-2B, = production). */, "the release digest"); /* SCI-2B: 72 -> 73 appended; 0fea5966f15de3a95ace25715c5463e3 is the 72-migration release (SCI-2A). */ /* SCI-2A: 71 -> 72 appended; 2b57c0408c3198b73e54b923e14365ee is the 71-migration release (EXTERNAL-AI-DATA-USE-1A). */ /* EXTERNAL-AI-DATA-USE-1A: 70 -> 71 appended; c34da5fcfd0ad8b5a890ab0a9ae0b645 is the 70-migration release (KT-3). */ /* KT-3: 69 -> 70 appended; 08d7acabeccf0b1982b2fa9e23ccd402 is the 69-migration release (SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: 68 -> 69 appended; the first 68 files still digest to 9a9793b12058c292a2dbe78ec659ecfd (YOUTUBE-WRITE-2). */ /* YOUTUBE-WRITE-2: 67 -> 68 appended; 5e950db8d0f5ddd1858a8b8aadd4f2f9 is the 67-migration release (production after MV-6). */ /* MV-6: 66 -> 67 appended; the first 66 files still digest to 51a288a38d93d55448491ae797ca83a0 (MV-5, production). */ /* MV-5: 65 -> 66 appended; the first 65 files still digest to the MV-4 values. */ /* MV-4: 64 -> 65 appended; the first 64 files still digest to the MV-2 values. */ /* MV-2: one appended migration (63 -> 64, none edited) moved the release digest from 71058586…. */ /* MV-0: six appended migrations (57 -> 63, none edited) moved the release digest from 91ea9382…; the disposable-database assertions below follow it. */ /* MEDIA-2A 56 -> 57; production stands at 56 (`3296764e10a243fa621c03b0bfd3cbd7`) until its gated ceremony runs. */
  assert.equal(
    canonicalDigest(CANONICAL.slice(0, 35)),
    "97f1151fd57bec5142621f00c1913708",
    "and the digest this repository already recorded at 35 — reproduced by the same method",
  );

  /*
   * THE ENGINE'S SINGLE-TRANSACTION GUARANTEE HAS ONE LIMIT, AND IT IS PINNED HERE.
   *
   * `session.transaction(...)` wraps the whole pending set, so it is all-or-nothing — UNLESS a
   * statement cannot run inside a transaction. `CREATE INDEX CONCURRENTLY` is the one that shows up
   * in practice. No canonical migration uses one, and if that ever changes, the ceremony's
   * all-or-nothing claim stops being true and this assertion is what says so.
   */
  for (const m of CANONICAL) {
    const sql = readFileSync(path.join(MIGRATIONS_DIR, `${m.tag}.sql`), "utf8");
    assert.ok(
      !/concurrently/i.test(sql),
      `${m.tag} uses CONCURRENTLY, which cannot run inside the engine's transaction`,
    );
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 2. PREFIX VERDICTS, AGAINST REAL LEDGERS
 * ═════════════════════════════════════════════════════════════════════════ */
async function aTargetOneBehindAppliesOnlyTheLast(): Promise<void> {
  /* DERIVED: "one behind the canonical ledger" is the scenario, not the number 39. */
  const folder = truncatedMigrations(CANONICAL.length - 1);
  try {
    await withDatabase("prodmig_behind1", async (client) => {
      await applyPendingMigrations(client, folder);

      const verdict = await verifyCanonicalMigrationPrefix(client, CANONICAL);
      assert.equal(verdict.status, "pending");
      if (verdict.status !== "pending") return;
      assert.equal(verdict.applied, CANONICAL.length - 1);
      /* DERIVED: exactly the newest canonical migration is pending, whichever one that is. */
      assert.deepEqual(
        verdict.pending.map((m) => m.tag),
        [CANONICAL[CANONICAL.length - 1]!.tag],
        "exactly one migration is pending, and it is the newest release",
      );
      assert.equal(verdict.finalDigest, "93040591c1e834000cbecf38c4afef3f" /* T2A-RESUME-1: 96 -> 97 appended; db2104d1e872d8f378f08209fed2f4d6 is the 96-migration release (HEBY-COORDINATOR-1, = production). */ /* HEBY-COORDINATOR-1: 95 -> 96 appended; 47d4ee3aba99062df984f006b59fe199 is the 95-migration release (AGENT-TASK-GRANT-1, = production), and the first 95 files still digest to it. */ /* AGENT-TASK-GRANT-1: 94 -> 95 appended; dadea71f26f6820ebbc97e8018624565 is the 94-migration release (ACTIVATION-1, = production), and the first 94 files still digest to it. */ /* ACTIVATION-1: 93 -> 94 appended; 536609093728d14eb6a46caebd335747 is the 93-migration release (P5-5, = production), and the first 93 files still digest to it. */ /* P5-5: 92 -> 93 appended; f74dd46e59c1f2e94f0daca8c7285745 is the 92-migration release (P5-2, = production), and the first 92 files still digest to it. */ /* P5-2: 91 -> 92 appended; a0ea584d501d958acb86f9159ae3944b is the 91-migration release (P1 COMMERCIAL-ACTIVATION, = production), and the first 91 files still digest to it. */ /* P1 COMMERCIAL-ACTIVATION: 90 -> 91 appended; 3911655973f604962b196126d5dd81d4 is the 90-migration release (P6-4, = production), and the first 90 files still digest to it. */ /* P6-4: 89 -> 90 appended; 01126461862e7f3d3385fa41e6dfd1a2 is the 89-migration release (P6-3, = production), and the first 89 files still digest to it. */ /* P6-3: 88 -> 89 appended; bd3a1eccd013c1a52efbbf5d967f7409 is the 88-migration release (P6-2, = production), and the first 88 files still digest to it. */ /* P6-2: 87 -> 88 appended; 718ab87271b425294c49882d35e45fd4 is the 87-migration release (P5-BYOK-2, = production), and the first 87 files still digest to it. */ /* P5-BYOK-2: 86 -> 87 appended; c0dff9b868eab5128834b9c9eb159787 is the 86-migration release (P4-OPERATOR-MFA). */ /* P4-OPERATOR-MFA: 85 -> 86 appended; 7630db7431e40d3179eee2fd8063e4eb is the 85-migration release (V1-STAGE-5). */ /* V1-STAGE-5: 84 -> 85 appended; 8ec82780744cd3a227d95e70fb289a51 is the 84-migration release (V1-STAGE-2), and the first 84 files still digest to it. */ /* V1-STAGE-2: 83 -> 84 appended; 3f114ef305ce39c580ba0282103b26b7 is the 83-migration release. */ /* RA-EAI-1: 82 -> 83 appended; 0b5c377bdc7415f672ba87c08ae7192a is the 82-migration release (RA-AUTH-1, = production). */ /* RA-AUTH-1: 81 -> 82 appended; 709c61502d8121fe14706af9b74957a3 is the 81-migration release (AUTH-EMAIL-OWNERSHIP-1). */ /* AUTH-EMAIL-OWNERSHIP-1: 80 -> 81 appended; 771a7118128a4b2aaea16a757987b3ce is the 80-migration release (PLAN-STEP-IDEMPOTENCY-1). */ /* PLAN-STEP-IDEMPOTENCY-1: 79 -> 80 appended; a69aca9af0a9a2f61ab17281259814a1 is the 79-migration release. */ /* PLAN-FOLLOW-UP-REFERENCE-V1: 78 -> 79 appended; 631074fb3a09e4b83ba981daa946f634 is the 78-migration release (WORK-UPDATE V1, = production). */ /* WORK-UPDATE V1: 77 -> 78 appended; 66fde9c77c3593f8a98c4f1a88a92b6a is the 77-migration release (D1 work-planning, = production). */ /* D1 work-planning: 76 -> 77 appended; 03d142f8e2dcb6e04e58b5b4ff471bfd is the 76-migration digest (L-1b). */ /* L-1b: 75 -> 76 appended; efa325ced8b33975cb6ef462405866ee is the 75-migration release (AP-4A, = production). */ /* AP-4A: 74 -> 75 appended; 639a3c28349c85d107146ce0c63810e0 is the 74-migration digest. */ /* AP-1: 73 -> 74 appended; 86c098e1bed9c9ece50a810a39f085fc is the 73-migration release (SCI-2B, = production). */);

      /*
       * THE PENDING MIGRATION'S OWN ADDITION IS ABSENT BEFORE MIGRATING.
       *
       * THE PROBE FOLLOWS THE NEWEST MIGRATION'S ACTUAL SHAPE, and has now been both kinds. It
       * probed a TABLE under AP-4B, which created one; SIA-2.6 added a COLUMN to a table that
       * already existed, so a table probe would have been satisfied by the PREVIOUS release and
       * proven nothing about the pending one. SIA-3 creates a table again, so it is a table probe
       * again — and `agent_improvement_hypotheses` did not exist before it. AMA-1 creates a table
       * too, so the probe followed `agent_mandates` for the same reason.
       *
       * OSA-1 was the third kind and the one the rule was written for: it created NO table. It
       * hardened `departments`, which has existed since the foundation baseline, so a table probe
       * would have been satisfied BEFORE migrating and proven nothing; the probe followed a
       * CONSTRAINT that migration added and nothing earlier could have.
       *
       * WORK-1 is a table probe again — `work_items` did not exist before it, and no earlier
       * migration mentions it.
       *
       * DEPARTMENTAL PLACEMENT is a table probe too, and the probe MOVED TO IT: `work_items` is now
       * added by an EARLIER migration, so probing it would have been satisfied before migrating and
       * proven nothing about the pending one. `department_placements` is what this release adds.
       *
       * GIA-1 WAS THE OSA-1 KIND AGAIN — no table, no column, one CHECK swapped — so the probe
       * followed the CONSTRAINT DEFINITION. WEV-1 is a table probe once more, and the probe MOVED
       * BACK TO ONE: that CHECK is now added by an EARLIER migration, so probing it would be
       * satisfied before migrating and prove nothing about the pending one.
       * `work_evidence_references` is what this release adds.
       *
       * PBGA-1 IS THE OSA-1/GIA-1 KIND AGAIN — no table, four columns and two CHECKs on a table
       * that has existed since R3A — so the probe FOLLOWS THE CONSTRAINT once more.
       * `work_evidence_references` is now added by an EARLIER migration and would be satisfied
       * before migrating; `heby_action_requests_human_purpose_declarer_chk` is what this release
       * adds and nothing earlier could have.
       *
       * CGO-1 IS THAT KIND AGAIN — one enum value, one new type, one column and two CHECKs on
       * `work_artifacts`, which has existed since R3W — so the probe STAYS ON A CONSTRAINT and
       * MOVES TO THIS RELEASE'S. PBGA-1's declarer CHECK is now added by an EARLIER migration and
       * would be satisfied before migrating, proving nothing about the pending one;
       * `work_artifacts_content_draft_destination_chk` is what this release adds.
       *
       * TRH-10 IS A NEW KIND: one `ALTER TYPE ... ADD VALUE` and nothing else — no table, no
       * column, no constraint. So the probe LEAVES pg_constraint for the first time and follows the
       * ENUM VALUE. CGO-1's destination CHECK is now added by an EARLIER migration and would be
       * satisfied before migrating, proving nothing about the pending one; the `artifact-review`
       * member of `governance_domain` is what this release adds and nothing earlier could have.
       *
       * TRH-19 RETURNS THE PROBE TO pg_constraint, because that is what this release adds: one
       * additive column on `heby_action_requests` and two CHECKs. TRH-10's `artifact-review` enum
       * member is now added by an EARLIER migration and would be satisfied before migrating,
       * proving nothing about the pending one; `heby_action_requests_agent_rationale_chk` is what
       * this release adds and nothing earlier could have.
       *
       * TRH-24 MOVES THE PROBE AGAIN — AND CHANGES ITS SHAPE, WHICH IS THE POINT.
       * `standing_observation_authorizations` is now created by an EARLIER migration and would be
       * satisfied before migrating. TRH-24 creates NO TABLE at all: it evolves an existing one. So
       * the probe becomes a COLUMN — `provider_observations.standing_authorization_id` — which is
       * what THIS release adds and which no earlier migration mentions.
       *
       * The rule survives the change of shape: probe what the PENDING migration adds, never
       * something an earlier one already added.
       *
       * SELF-SERVICE SIGNUP MOVES IT ONCE MORE, AND CHANGES ITS SHAPE AGAIN.
       * `provider_observations.standing_authorization_id` is now added by an EARLIER migration and
       * would be satisfied before migrating. The pending migration adds NO table and NO column: it
       * widens a CHECK constraint. So the probe becomes the constraint's own definition — does
       * `companies_provisioning_source_chk` admit `self-service-signup`? — which is exactly what
       * THIS release changes and what no earlier migration mentions.
       *
       * The rule, which is the part that survives every change of shape: probe what the PENDING
       * migration adds, never something an earlier one already added.
       */
      const before = await organizationalFingerprint(client);
      /*
       * THE RUNG 2 PREREQUISITE MOVES IT AGAIN, AND BACK TO A TABLE.
       *
       * `companies_provisioning_source_chk` now admits `self-service-signup` through an EARLIER
       * migration and would be satisfied before migrating. The pending migration adds a TABLE —
       * `tenant_machine_execution_authorizations` — which no earlier migration mentions. The rule
       * is unchanged and is the only part that was ever meant to survive: probe what the PENDING
       * migration adds, never something an earlier one already added.
       */
      const admitsSelfService = async (): Promise<string> => {
        const r = await client.query<{ n: string }>(
          /* MV-0: MEDIA-SUPPLIED is now the pending migration, so this probes ITS column; MEDIA-2A's `provider_failure` would already exist. `media_assets` already exists (MEDIA-1), so a table
             probe would be satisfied before migrating and prove nothing about the pending one. */
          /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1 is the pending migration now: it adds a column, a FK and a CHECK to
             `media_assets`, which already exists — so probe the FK only THIS release adds. YOUTUBE-WRITE-2's
             recipient-binding CHECK would already admit its kind before migrating and prove nothing. */
          /* KT-3 is the pending migration now, and it is the TRH-10 kind again: one `ALTER TYPE ... ADD VALUE`
             and nothing else. SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1's FK is now added by an EARLIER migration and
             would be satisfied before migrating, so the probe follows the ENUM VALUE only THIS release adds. */
          /* EXTERNAL-AI-DATA-USE-1A is the pending migration now, and it CREATES TABLES again. KT-3's
             `knowledge-public-use` enum member is now added by an EARLIER migration and would be satisfied
             before migrating, so the probe follows the table only THIS release adds. */
          /* SCI-2A is the pending migration now: no table, no column — one trigger function and three
             triggers on `knowledge_nodes`. EXTERNAL-AI-DATA-USE-1A's `processor_attestations` would already
             exist before migrating, so the probe follows the trigger function only THIS release adds. */
          /* SCI-2B is the pending migration now: SCI-2A's guard function would already exist before
             migrating, so the probe follows the stamp function only THIS release adds. */
          /* AP-1 is the pending migration now: SCI-2B's stamp function would already exist before
             migrating, so the probe follows the agents name index only THIS release adds. */
          /* AP-4A is the pending migration now and CREATES A TABLE again: AP-1's name index would already
             exist before migrating, so the probe follows `work_domains`, which only THIS release adds. */
          /* L-1b is the pending migration now: no table, no column — one enum value. AP-4A's
             `work_domains` would already exist before migrating, so the probe follows the
             `governance_domain` value 'agent-lifecycle', which only THIS release adds. */
          /* D1 work-planning: 'agent-lifecycle' would already exist before migrating, so the probe
             follows the purpose CHECK admitting 'work-planning', which only THIS release adds. */
          /* WORK-UPDATE V1 is the pending migration now: D1's 'work-planning' would already be admitted
             before migrating, so the probe follows the mandate scope CHECK admitting
             'set-work-declared-state', which only THIS release adds. */
          /* PLAN-FOLLOW-UP-REFERENCE-V1 is the pending migration now and CREATES TABLES again: WORK-UPDATE V1's
             widened scope CHECK would already be admitted before migrating, so the probe follows
             `heby_action_request_source_work_items`, which only THIS release adds. */
          /* PLAN-STEP-IDEMPOTENCY-1 is the pending migration now: PLAN-FOLLOW-UP-REFERENCE-V1's tables would
             already exist before migrating, so the probe follows `heby_action_requests.plan_step_ref`, the
             column only THIS release adds. */
          /* AUTH-EMAIL-OWNERSHIP-1 is the pending migration now and CREATES A TABLE again: PLAN-STEP-IDEMPOTENCY-1's
             `plan_step_ref` would already exist before migrating, so the probe follows `auth_email_challenges`,
             the table only THIS release adds. */
          /* RA-AUTH-1 is the pending migration now and creates NO table: it widens a CHECK and adds an enum
             value. `auth_email_challenges` would already exist before migrating, so the probe follows the
             mandate scope CHECK admitting `prepare-research`, which only THIS release adds. */
          /* RA-EAI-1 is the pending migration now; it also creates no table, so the probe follows the
             tenant data-use purpose CHECK admitting `research`, which only THIS release adds. */
          /* V1-STAGE-2 is the pending migration now and CREATES A TABLE again: RA-EAI-1's `research` would
             already be admitted before migrating, so the probe follows `content_publication_intents`, the
             table only THIS release adds. */
          /* V1-STAGE-5 is the pending migration now and also CREATES A TABLE: the probe follows `support_tickets`. */
          /* P4-OPERATOR-MFA is the pending migration now and CREATES TABLES: `support_tickets` would already exist
             before migrating, so the probe follows `platform_operator_grants`, which only THIS release adds. */
          /* P5-BYOK-2 is the pending migration now and creates NO table: `platform_operator_grants` would already
             exist before migrating, so the probe follows `messages.credential_source`, the column only THIS release adds. */
          /* P6-2 is the pending migration now and CREATES A TABLE: `messages.credential_source` would already exist
             before migrating, so the probe follows `standing_research_authorizations`, the table only THIS release adds. */
          /* P6-3 is the pending migration now and creates NO table: `standing_research_authorizations` would already
             exist before migrating, so the probe follows the tenant data-use class CHECK admitting `web-search`, which
             only THIS release adds. */
          /* P6-4 is the pending migration now and CREATES A TABLE: the web-search CHECK would already admit its class
             before migrating, so the probe follows `scheduled_research_runs`, the table only THIS release adds. */
          /* P1 COMMERCIAL-ACTIVATION is the pending migration now and CREATES TABLES: `scheduled_research_runs` would
             already exist before migrating, so the probe follows `billing_accounts`, the table only THIS release adds. */
          /* P5-2 is the pending migration now and creates no table: `billing_accounts` would already exist before
             migrating, so the probe follows the tenant data-use class CHECK admitting `agent-mandate`, which only THIS release adds. */
          /* P5-5 is the pending migration now and CREATES TABLES: the agent-mandate CHECK would already exist before
             migrating, so the probe follows `standing_agent_task_authorizations`, the table only THIS release adds. */
          /* ACTIVATION-1 is the pending migration now and creates NO table: `standing_agent_task_authorizations` would
             already exist before migrating, so the probe follows the `password-reset` enum value only THIS release adds. */
          /* AGENT-TASK-GRANT-1 is the pending migration now and CREATES A TABLE: the `password-reset` value would already
             exist before migrating, so the probe follows `agent_task_data_grants`, the table only THIS release adds. */
          /* HEBY-COORDINATOR-1 is the pending migration now and CREATES TABLES: `agent_task_data_grants` would already exist
             before migrating, so the probe follows `coordination_plans`, the table only THIS release adds. */
          /* T2A-RESUME-1 is the pending migration now and CREATES A TABLE: `coordination_plans` would already exist before
             migrating, so the probe follows `unchecked_agent_drafts`, the table only THIS release adds. */
          `select count(*)::text as n from information_schema.tables where table_name = 'unchecked_agent_drafts'`,
        );
        return r.rows[0]!.n;
      };
      assert.equal(
        await admitsSelfService(),
        "0",
        "the PENDING migration's widened CHECK is absent before migrating",
      );

      await applyPendingMigrations(client);

      const after = await verifyCanonicalMigrationPrefix(client, CANONICAL);
      assert.equal(after.status, "converged");
      if (after.status !== "converged") return;
      assert.equal(after.applied, 97); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* L-1b: ledger 75 -> 76 (governance_domain gains 'agent-lifecycle'; additive). */ /* AP-4A: ledger 74 -> 75 (work_domains + agent_mandate_responsibilities + work_items work-scope provenance + agent_mandates (tenant_id, id) unique; additive). */ /* AP-1: ledger 73 -> 74 (agents in-service canonical-name unique index + visible-name CHECK). */ /* SCI-2B: ledger 72 -> 73 (knowledge_nodes.integrity_protected_at_insert: one nullable column + one BEFORE INSERT stamp trigger; no backfill). */ /* SCI-2A: ledger 71 -> 72 (knowledge_nodes version immutability: one trigger function + three triggers; no table, column or data change). */ /* EXTERNAL-AI-DATA-USE-1A: ledger 70 -> 71 (processor_attestations + tenant_ai_data_use_authorizations + tenant_ai_data_use_scopes, two state enums, governance_domain += 'external-ai-data-use'; additive). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: ledger 68 -> 69 (media_assets.supplied_source_integration_id: one nullable column, one composite FK, one CHECK; additive). */ /* YOUTUBE-WRITE-2: ledger 67 -> 68 (publish-youtube-video joins the recipient-less allowlist of action_execution_attempts_recipient_binding_chk; one CHECK, additive). */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64. */ /* KT-3: ledger 69 -> 70 (governance_domain += 'knowledge-public-use': one ALTER TYPE ... ADD VALUE; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
      assert.equal(after.digest, "93040591c1e834000cbecf38c4afef3f" /* T2A-RESUME-1: 96 -> 97 appended; db2104d1e872d8f378f08209fed2f4d6 is the 96-migration release (HEBY-COORDINATOR-1, = production). */ /* HEBY-COORDINATOR-1: 95 -> 96 appended; 47d4ee3aba99062df984f006b59fe199 is the 95-migration release (AGENT-TASK-GRANT-1, = production), and the first 95 files still digest to it. */ /* AGENT-TASK-GRANT-1: 94 -> 95 appended; dadea71f26f6820ebbc97e8018624565 is the 94-migration release (ACTIVATION-1, = production), and the first 94 files still digest to it. */ /* ACTIVATION-1: 93 -> 94 appended; 536609093728d14eb6a46caebd335747 is the 93-migration release (P5-5, = production), and the first 93 files still digest to it. */ /* P5-5: 92 -> 93 appended; f74dd46e59c1f2e94f0daca8c7285745 is the 92-migration release (P5-2, = production), and the first 92 files still digest to it. */ /* P5-2: 91 -> 92 appended; a0ea584d501d958acb86f9159ae3944b is the 91-migration release (P1 COMMERCIAL-ACTIVATION, = production), and the first 91 files still digest to it. */ /* P1 COMMERCIAL-ACTIVATION: 90 -> 91 appended; 3911655973f604962b196126d5dd81d4 is the 90-migration release (P6-4, = production), and the first 90 files still digest to it. */ /* P6-4: 89 -> 90 appended; 01126461862e7f3d3385fa41e6dfd1a2 is the 89-migration release (P6-3, = production), and the first 89 files still digest to it. */ /* P6-3: 88 -> 89 appended; bd3a1eccd013c1a52efbbf5d967f7409 is the 88-migration release (P6-2, = production), and the first 88 files still digest to it. */ /* P6-2: 87 -> 88 appended; 718ab87271b425294c49882d35e45fd4 is the 87-migration release (P5-BYOK-2, = production), and the first 87 files still digest to it. */ /* P5-BYOK-2: 86 -> 87 appended; c0dff9b868eab5128834b9c9eb159787 is the 86-migration release (P4-OPERATOR-MFA). */ /* P4-OPERATOR-MFA: 85 -> 86 appended; 7630db7431e40d3179eee2fd8063e4eb is the 85-migration release (V1-STAGE-5). */ /* V1-STAGE-5: 84 -> 85 appended; 8ec82780744cd3a227d95e70fb289a51 is the 84-migration release (V1-STAGE-2), and the first 84 files still digest to it. */ /* V1-STAGE-2: 83 -> 84 appended; 3f114ef305ce39c580ba0282103b26b7 is the 83-migration release. */ /* RA-EAI-1: 82 -> 83 appended; 0b5c377bdc7415f672ba87c08ae7192a is the 82-migration release (RA-AUTH-1, = production). */ /* RA-AUTH-1: 81 -> 82 appended; 709c61502d8121fe14706af9b74957a3 is the 81-migration release (AUTH-EMAIL-OWNERSHIP-1). */ /* AUTH-EMAIL-OWNERSHIP-1: 80 -> 81 appended; 771a7118128a4b2aaea16a757987b3ce is the 80-migration release (PLAN-STEP-IDEMPOTENCY-1). */ /* PLAN-STEP-IDEMPOTENCY-1: 79 -> 80 appended; a69aca9af0a9a2f61ab17281259814a1 is the 79-migration release. */ /* PLAN-FOLLOW-UP-REFERENCE-V1: 78 -> 79 appended; 631074fb3a09e4b83ba981daa946f634 is the 78-migration release (WORK-UPDATE V1, = production). */ /* WORK-UPDATE V1: 77 -> 78 appended; 66fde9c77c3593f8a98c4f1a88a92b6a is the 77-migration release (D1 work-planning, = production). */ /* D1 work-planning: 76 -> 77 appended; 03d142f8e2dcb6e04e58b5b4ff471bfd is the 76-migration digest (L-1b). */ /* L-1b: 75 -> 76 appended; efa325ced8b33975cb6ef462405866ee is the 75-migration release (AP-4A, = production). */ /* AP-4A: 74 -> 75 appended; 639a3c28349c85d107146ce0c63810e0 is the 74-migration digest. */ /* AP-1: 73 -> 74 appended; 86c098e1bed9c9ece50a810a39f085fc is the 73-migration release (SCI-2B, = production). */);

      assert.equal(await admitsSelfService(), "1", "and present after");

      /* NOTHING ORGANIZATIONAL MOVED. */
      assert.deepEqual(fingerprintDrift(before, await organizationalFingerprint(client)), []);
    });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

async function aTargetTwoBehindAppliesBoth(): Promise<void> {
  /* DERIVED: "two behind the canonical ledger". */
  const folder = truncatedMigrations(CANONICAL.length - 2);
  try {
    await withDatabase("prodmig_behind2", async (client) => {
      await applyPendingMigrations(client, folder);

      const verdict = await verifyCanonicalMigrationPrefix(client, CANONICAL);
      assert.equal(verdict.status, "pending");
      if (verdict.status !== "pending") return;
      assert.equal(verdict.applied, CANONICAL.length - 2);
      /*
       * DERIVED FROM THE LEDGER, NOT A LITERAL. The pending set is "everything after 38", which is
       * a fact about how far behind the target is — pinning `[38, 39]` re-stated the ledger LENGTH
       * and broke the moment OSA-1 authored a migration, without anything this scenario tests
       * having moved.
       */
      assert.deepEqual(
        verdict.pending.map((m) => m.index),
        CANONICAL.slice(CANONICAL.length - 2).map((m) => m.index),
        "every canonical migration after the 38 applied is pending",
      );

      /*
       * THE 34-VS-35 CONTRADICTION, ANSWERED BY MECHANISM. The repository disagreed with itself
       * about whether production stood at 34 or 35. Neither number is written down anywhere here:
       * the ceremony reads the target and derives the pending set from what it finds, so both
       * states converge and neither has to be guessed.
       */
      await applyPendingMigrations(client);
      const after = await verifyCanonicalMigrationPrefix(client, CANONICAL);
      assert.equal(after.status, "converged");
      if (after.status !== "converged") return;
      assert.equal(after.digest, "93040591c1e834000cbecf38c4afef3f" /* T2A-RESUME-1: 96 -> 97 appended; db2104d1e872d8f378f08209fed2f4d6 is the 96-migration release (HEBY-COORDINATOR-1, = production). */ /* HEBY-COORDINATOR-1: 95 -> 96 appended; 47d4ee3aba99062df984f006b59fe199 is the 95-migration release (AGENT-TASK-GRANT-1, = production), and the first 95 files still digest to it. */ /* AGENT-TASK-GRANT-1: 94 -> 95 appended; dadea71f26f6820ebbc97e8018624565 is the 94-migration release (ACTIVATION-1, = production), and the first 94 files still digest to it. */ /* ACTIVATION-1: 93 -> 94 appended; 536609093728d14eb6a46caebd335747 is the 93-migration release (P5-5, = production), and the first 93 files still digest to it. */ /* P5-5: 92 -> 93 appended; f74dd46e59c1f2e94f0daca8c7285745 is the 92-migration release (P5-2, = production), and the first 92 files still digest to it. */ /* P5-2: 91 -> 92 appended; a0ea584d501d958acb86f9159ae3944b is the 91-migration release (P1 COMMERCIAL-ACTIVATION, = production), and the first 91 files still digest to it. */ /* P1 COMMERCIAL-ACTIVATION: 90 -> 91 appended; 3911655973f604962b196126d5dd81d4 is the 90-migration release (P6-4, = production), and the first 90 files still digest to it. */ /* P6-4: 89 -> 90 appended; 01126461862e7f3d3385fa41e6dfd1a2 is the 89-migration release (P6-3, = production), and the first 89 files still digest to it. */ /* P6-3: 88 -> 89 appended; bd3a1eccd013c1a52efbbf5d967f7409 is the 88-migration release (P6-2, = production), and the first 88 files still digest to it. */ /* P6-2: 87 -> 88 appended; 718ab87271b425294c49882d35e45fd4 is the 87-migration release (P5-BYOK-2, = production), and the first 87 files still digest to it. */ /* P5-BYOK-2: 86 -> 87 appended; c0dff9b868eab5128834b9c9eb159787 is the 86-migration release (P4-OPERATOR-MFA). */ /* P4-OPERATOR-MFA: 85 -> 86 appended; 7630db7431e40d3179eee2fd8063e4eb is the 85-migration release (V1-STAGE-5). */ /* V1-STAGE-5: 84 -> 85 appended; 8ec82780744cd3a227d95e70fb289a51 is the 84-migration release (V1-STAGE-2), and the first 84 files still digest to it. */ /* V1-STAGE-2: 83 -> 84 appended; 3f114ef305ce39c580ba0282103b26b7 is the 83-migration release. */ /* RA-EAI-1: 82 -> 83 appended; 0b5c377bdc7415f672ba87c08ae7192a is the 82-migration release (RA-AUTH-1, = production). */ /* RA-AUTH-1: 81 -> 82 appended; 709c61502d8121fe14706af9b74957a3 is the 81-migration release (AUTH-EMAIL-OWNERSHIP-1). */ /* AUTH-EMAIL-OWNERSHIP-1: 80 -> 81 appended; 771a7118128a4b2aaea16a757987b3ce is the 80-migration release (PLAN-STEP-IDEMPOTENCY-1). */ /* PLAN-STEP-IDEMPOTENCY-1: 79 -> 80 appended; a69aca9af0a9a2f61ab17281259814a1 is the 79-migration release. */ /* PLAN-FOLLOW-UP-REFERENCE-V1: 78 -> 79 appended; 631074fb3a09e4b83ba981daa946f634 is the 78-migration release (WORK-UPDATE V1, = production). */ /* WORK-UPDATE V1: 77 -> 78 appended; 66fde9c77c3593f8a98c4f1a88a92b6a is the 77-migration release (D1 work-planning, = production). */ /* D1 work-planning: 76 -> 77 appended; 03d142f8e2dcb6e04e58b5b4ff471bfd is the 76-migration digest (L-1b). */ /* L-1b: 75 -> 76 appended; efa325ced8b33975cb6ef462405866ee is the 75-migration release (AP-4A, = production). */ /* AP-4A: 74 -> 75 appended; 639a3c28349c85d107146ce0c63810e0 is the 74-migration digest. */ /* AP-1: 73 -> 74 appended; 86c098e1bed9c9ece50a810a39f085fc is the 73-migration release (SCI-2B, = production). */);
    });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

async function aConvergedTargetIsANoOp(): Promise<void> {
  await withDatabase("prodmig_converged", async (client) => {
    await applyPendingMigrations(client);
    const verdict = await verifyCanonicalMigrationPrefix(client, CANONICAL);
    assert.equal(verdict.status, "converged");
    if (verdict.status !== "converged") return;
    assert.equal(verdict.applied, 97); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* L-1b: ledger 75 -> 76 (governance_domain gains 'agent-lifecycle'; additive). */ /* AP-4A: ledger 74 -> 75 (work_domains + agent_mandate_responsibilities + work_items work-scope provenance + agent_mandates (tenant_id, id) unique; additive). */ /* AP-1: ledger 73 -> 74 (agents in-service canonical-name unique index + visible-name CHECK). */ /* SCI-2B: ledger 72 -> 73 (knowledge_nodes.integrity_protected_at_insert: one nullable column + one BEFORE INSERT stamp trigger; no backfill). */ /* SCI-2A: ledger 71 -> 72 (knowledge_nodes version immutability: one trigger function + three triggers; no table, column or data change). */ /* EXTERNAL-AI-DATA-USE-1A: ledger 70 -> 71 (processor_attestations + tenant_ai_data_use_authorizations + tenant_ai_data_use_scopes, two state enums, governance_domain += 'external-ai-data-use'; additive). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: ledger 68 -> 69 (media_assets.supplied_source_integration_id: one nullable column, one composite FK, one CHECK; additive). */ /* YOUTUBE-WRITE-2: ledger 67 -> 68 (publish-youtube-video joins the recipient-less allowlist of action_execution_attempts_recipient_binding_chk; one CHECK, additive). */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64. */ /* KT-3: ledger 69 -> 70 (governance_domain += 'knowledge-public-use': one ALTER TYPE ... ADD VALUE; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
    assert.equal(verdict.digest, "93040591c1e834000cbecf38c4afef3f" /* T2A-RESUME-1: 96 -> 97 appended; db2104d1e872d8f378f08209fed2f4d6 is the 96-migration release (HEBY-COORDINATOR-1, = production). */ /* HEBY-COORDINATOR-1: 95 -> 96 appended; 47d4ee3aba99062df984f006b59fe199 is the 95-migration release (AGENT-TASK-GRANT-1, = production), and the first 95 files still digest to it. */ /* AGENT-TASK-GRANT-1: 94 -> 95 appended; dadea71f26f6820ebbc97e8018624565 is the 94-migration release (ACTIVATION-1, = production), and the first 94 files still digest to it. */ /* ACTIVATION-1: 93 -> 94 appended; 536609093728d14eb6a46caebd335747 is the 93-migration release (P5-5, = production), and the first 93 files still digest to it. */ /* P5-5: 92 -> 93 appended; f74dd46e59c1f2e94f0daca8c7285745 is the 92-migration release (P5-2, = production), and the first 92 files still digest to it. */ /* P5-2: 91 -> 92 appended; a0ea584d501d958acb86f9159ae3944b is the 91-migration release (P1 COMMERCIAL-ACTIVATION, = production), and the first 91 files still digest to it. */ /* P1 COMMERCIAL-ACTIVATION: 90 -> 91 appended; 3911655973f604962b196126d5dd81d4 is the 90-migration release (P6-4, = production), and the first 90 files still digest to it. */ /* P6-4: 89 -> 90 appended; 01126461862e7f3d3385fa41e6dfd1a2 is the 89-migration release (P6-3, = production), and the first 89 files still digest to it. */ /* P6-3: 88 -> 89 appended; bd3a1eccd013c1a52efbbf5d967f7409 is the 88-migration release (P6-2, = production), and the first 88 files still digest to it. */ /* P6-2: 87 -> 88 appended; 718ab87271b425294c49882d35e45fd4 is the 87-migration release (P5-BYOK-2, = production), and the first 87 files still digest to it. */ /* P5-BYOK-2: 86 -> 87 appended; c0dff9b868eab5128834b9c9eb159787 is the 86-migration release (P4-OPERATOR-MFA). */ /* P4-OPERATOR-MFA: 85 -> 86 appended; 7630db7431e40d3179eee2fd8063e4eb is the 85-migration release (V1-STAGE-5). */ /* V1-STAGE-5: 84 -> 85 appended; 8ec82780744cd3a227d95e70fb289a51 is the 84-migration release (V1-STAGE-2), and the first 84 files still digest to it. */ /* V1-STAGE-2: 83 -> 84 appended; 3f114ef305ce39c580ba0282103b26b7 is the 83-migration release. */ /* RA-EAI-1: 82 -> 83 appended; 0b5c377bdc7415f672ba87c08ae7192a is the 82-migration release (RA-AUTH-1, = production). */ /* RA-AUTH-1: 81 -> 82 appended; 709c61502d8121fe14706af9b74957a3 is the 81-migration release (AUTH-EMAIL-OWNERSHIP-1). */ /* AUTH-EMAIL-OWNERSHIP-1: 80 -> 81 appended; 771a7118128a4b2aaea16a757987b3ce is the 80-migration release (PLAN-STEP-IDEMPOTENCY-1). */ /* PLAN-STEP-IDEMPOTENCY-1: 79 -> 80 appended; a69aca9af0a9a2f61ab17281259814a1 is the 79-migration release. */ /* PLAN-FOLLOW-UP-REFERENCE-V1: 78 -> 79 appended; 631074fb3a09e4b83ba981daa946f634 is the 78-migration release (WORK-UPDATE V1, = production). */ /* WORK-UPDATE V1: 77 -> 78 appended; 66fde9c77c3593f8a98c4f1a88a92b6a is the 77-migration release (D1 work-planning, = production). */ /* D1 work-planning: 76 -> 77 appended; 03d142f8e2dcb6e04e58b5b4ff471bfd is the 76-migration digest (L-1b). */ /* L-1b: 75 -> 76 appended; efa325ced8b33975cb6ef462405866ee is the 75-migration release (AP-4A, = production). */ /* AP-4A: 74 -> 75 appended; 639a3c28349c85d107146ce0c63810e0 is the 74-migration digest. */ /* AP-1: 73 -> 74 appended; 86c098e1bed9c9ece50a810a39f085fc is the 73-migration release (SCI-2B, = production). */);

    /* And the released convergence check agrees, so the split did not change its answer. */
    const legacy = await verifyProductionTarget(
      client,
      { systemIdentifier: "x", database: "y" },
      36,
    );
    assert.equal(legacy.status, "refused");
    assert.equal(legacy.reason, "system-identifier-mismatch", "identity is still judged FIRST");
  });
}

async function aTargetAheadIsRefused(): Promise<void> {
  /*
   * DERIVED, NOT A LITERAL. This scenario is "the target holds the WHOLE canonical ledger plus one
   * migration this repository does not know about". Written as `40` it silently became "one short
   * of the ledger, plus a stranger" the moment OSA-1 authored a migration — which is DIVERGENCE, a
   * different verdict, so the test failed while the behaviour it checks was unchanged.
   */
  const folder = truncatedMigrations(CANONICAL.length, {
    extra: 'CREATE TABLE "beyond_this_release" ("id" uuid PRIMARY KEY);',
  });
  try {
    await withDatabase("prodmig_ahead", async (client) => {
      await applyPendingMigrations(client, folder);
      const verdict = await verifyCanonicalMigrationPrefix(client, CANONICAL);
      assert.equal(verdict.status, "refused", "a target ahead of this repository is ledger-ahead");
      if (verdict.status !== "refused") return;
      assert.equal(verdict.reason, "ledger-ahead", "a target ahead of this repository is ledger-ahead");
      /* The whole canonical ledger PLUS the one migration this repository does not author. */
      assert.equal(verdict.applied, CANONICAL.length + 1);
      assert.match(verdict.detail, /AHEAD of this repository/);
    });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

async function aDivergentLineageIsRefused(): Promise<void> {
  /* Same COUNT as the target would have, different SQL at position 10. */
  /* DERIVED: "one behind the canonical ledger", which `truncatedCount` below already states. */
  const folder = truncatedMigrations(CANONICAL.length - 1, { corruptAt: 10 });
  try {
    await withDatabase("prodmig_diverged", async (client) => {
      await applyPendingMigrations(client, folder);
      const verdict = await verifyCanonicalMigrationPrefix(client, CANONICAL);
      assert.equal(verdict.status, "refused", "a divergent lineage is ledger-diverged");
      if (verdict.status !== "refused") return;
      assert.equal(verdict.reason, "ledger-diverged", "a divergent lineage is ledger-diverged");
      assert.match(verdict.detail, /position 10/);
      assert.match(verdict.detail, /different SQL/);

      /*
       * AND THIS IS WHY A COUNT WAS NEVER ENOUGH. The released count check calls this target
       * perfectly healthy at 39-of-39 — it cannot see that position 10 holds somebody else's
       * migration.
       *
       * The number follows the truncation, which is one behind the canonical ledger, so it is
       * derived rather than written twice. AMA-1 moved it from 38 to 39 and would have moved a
       * literal in three places instead of one.
       */
      const truncatedCount = CANONICAL.length - 1;
      const byCount = await verifyProductionTarget(
        client,
        { systemIdentifier: "s", database: "d" },
        truncatedCount,
      );
      assert.equal(byCount.status, "refused");
      assert.equal(byCount.reason, "system-identifier-mismatch", "it never even reaches the ledger");
      const observed = await verifyProductionIdentity(client, { systemIdentifier: "s", database: "d" });
      assert.equal(observed.status, "refused");
      assert.equal(
        observed.observed?.appliedMigrations,
        truncatedCount,
        "the count alone reports a healthy ledger it cannot actually vouch for",
      );
    });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

async function aDivergentTimestampIsRefused(): Promise<void> {
  await withDatabase("prodmig_timestamp", async (client) => {
    await applyPendingMigrations(client, truncatedMigrations(5));
    /* Move one applied timestamp. Hash still matches; ordering no longer does. */
    await client.query(
      `update drizzle.__drizzle_migrations set created_at = created_at - 1
        where id = (select min(id) from drizzle.__drizzle_migrations)`,
    );
    const verdict = await verifyCanonicalMigrationPrefix(client, CANONICAL);
    assert.equal(verdict.status, "refused", "a moved timestamp is ledger-diverged");
    if (verdict.status !== "refused") return;
    assert.equal(verdict.reason, "ledger-diverged", "a moved timestamp is ledger-diverged");
    assert.match(verdict.detail, /timestamp/);
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 3. THE ENGINE'S BLIND SPOT — why the prefix proof must come first
 * ═════════════════════════════════════════════════════════════════════════ */
async function theEngineCannotSeeAMissingMiddleMigration(): Promise<void> {
  await withDatabase("prodmig_hole", async (client) => {
    await applyPendingMigrations(client, truncatedMigrations(20));
    /* Delete a middle ledger row: the schema keeps the change, the history loses it. */
    const applied = await readAppliedLedger(client);
    await client.query(
      `delete from drizzle.__drizzle_migrations
        where hash = $1`,
      [applied[9]!.hash],
    );

    /*
     * THE ENGINE WOULD NEVER FILL THAT HOLE. It selects pending work by comparing against the
     * NEWEST applied timestamp only, so migration 10 — older than the newest — is skipped forever
     * and the target stays permanently short by one, silently.
     */
    await applyPendingMigrations(client);
    const ledger = await readAppliedLedger(client);
    /* DERIVED: the whole canonical ledger MINUS the one row deleted from the middle. */
    assert.equal(
      ledger.length,
      CANONICAL.length - 1,
      "the engine applied everything after the newest applied and never went back for the hole",
    );

    /* The prefix proof catches it, which is the whole reason it runs BEFORE the engine. */
    const verdict = await verifyCanonicalMigrationPrefix(client, CANONICAL);
    assert.equal(verdict.status, "refused", "a missing middle migration is ledger-diverged");
    if (verdict.status !== "refused") return;
    assert.equal(verdict.reason, "ledger-diverged", "a missing middle migration is ledger-diverged");
    assert.match(verdict.detail, /position 9/);
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 3b. IDENTITY — both pins, against a live cluster that really reports them
 * ═════════════════════════════════════════════════════════════════════════ */
async function bothTargetPinsAreEnforced(): Promise<void> {
  await withDatabase("prodmig_identity", async (client) => {
    const real = (
      await client.query<{ sid: string; db: string }>(
        "select system_identifier::text as sid, current_database() as db from pg_control_system()",
      )
    ).rows[0]!;

    /*
     * A DATABASE WITH NO DRIZZLE LEDGER REFUSES, FAIL-CLOSED — even with both pins correct.
     * The identity probe reads the ledger in the same round, so an empty database is not silently
     * treated as "zero applied": it is a target this ceremony cannot describe, and it says so.
     */
    const bare = await verifyProductionIdentity(client, {
      systemIdentifier: real.sid,
      database: real.db,
    });
    assert.equal(bare.status, "refused");
    if (bare.status === "refused") assert.equal(bare.reason, "ledger-unreadable");

    await applyPendingMigrations(client);

    /* The truthful pins bind. */
    const bound = await verifyProductionIdentity(client, {
      systemIdentifier: real.sid,
      database: real.db,
    });
    assert.equal(bound.status, "bound", "the real cluster identity binds");

    /* A wrong cluster refuses — and this is judged FIRST, before the database name. */
    const wrongCluster = await verifyProductionIdentity(client, {
      systemIdentifier: "1234567890123456789",
      database: "not-even-this-database",
    });
    assert.equal(wrongCluster.status, "refused", "the cluster pin is enforced");
    if (wrongCluster.status !== "refused") return;
    assert.equal(wrongCluster.reason, "system-identifier-mismatch", "the cluster pin is enforced");

    /*
     * A RIGHT CLUSTER AND A WRONG DATABASE STILL REFUSES. This is the case the second pin exists
     * for: a cluster holds many databases, so the identifier alone names a machine and not a
     * deployment. Without this check a ceremony could migrate the neighbouring database.
     */
    const wrongDatabase = await verifyProductionIdentity(client, {
      systemIdentifier: real.sid,
      database: "some_other_database",
    });
    assert.equal(wrongDatabase.status, "refused", "the database pin is enforced");
    if (wrongDatabase.status !== "refused") return;
    assert.equal(wrongDatabase.reason, "database-mismatch", "the database pin is enforced");
    assert.equal(wrongDatabase.observed?.database, real.db);
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 3c. BACKUP — a real dump of a real database, really validated
 * ═════════════════════════════════════════════════════════════════════════ */
async function theBackupIsRealAndValidated(): Promise<void> {
  await withDatabase("prodmig_backup", async (client, url) => {
    await applyPendingMigrations(client);
    /*
     * READ THROUGH THE RELEASED SEAM, not through a hand-written query. This line used to carry the
     * very defect that shipped — `rows[0].v` against a column named `server_version` — so the
     * `pg_dump-too-old` branch below could never be reached: the version was `undefined`, the major
     * was 0, and no pg_dump was ever older than the server. The test agreed with the bug.
     */
    const resolved = await readServerVersion(client);
    assert.equal(resolved.status, "parsed", `the live server reported no usable version: ${JSON.stringify(resolved)}`);
    if (resolved.status !== "parsed") return;
    const serverVersion = resolved.version;
    assert.ok(serverVersion.major >= 9, `a live PostgreSQL reports a real major version, got ${serverVersion.major}`);

    const dir = mkdtempSync(path.join(tmpdir(), "hebun-backup-"));
    try {
      const made = createValidatedBackup({
        connectionString: url,
        serverVersion,
        directory: dir,
        filename: "proof.dump",
        repositoryRoot: path.join(import.meta.dirname, "..", ".."),
      });

      if (made.status === "refused" && made.reason === "pg_dump-too-old") {
        /*
         * HONEST SKIP, AND ONLY FOR THIS ONE REASON. If the local pg_dump predates the local
         * server, no valid archive can be produced here and the refusal IS the correct behaviour —
         * which is itself the assertion. Every other refusal is a real failure.
         */
        assert.match(made.detail, /refuses to dump a server newer than itself/);
        console.log("  (backup round-trip skipped: local pg_dump is older than the local server)");
        return;
      }

      assert.equal(made.status, "created", `the backup was not created: ${JSON.stringify(made)}`);
      if (made.status !== "created") return;
      assert.ok(made.bytes > 0, "a backup of a 36-migration schema is not empty");
      assert.ok(
        made.entries > 50,
        `pg_restore -l parsed only ${made.entries} archive entries — a 57-table schema has more`,
      );

      /* A BACKUP NEVER OVERWRITES A BACKUP. */
      const again = createValidatedBackup({
        connectionString: url,
        serverVersion,
        directory: dir,
        filename: "proof.dump",
        repositoryRoot: path.join(import.meta.dirname, "..", ".."),
      });
      assert.equal(again.status, "refused");
      if (again.status !== "refused") return;
      assert.equal(again.reason, "path-occupied");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 4. SERIALIZATION
 * ═════════════════════════════════════════════════════════════════════════ */
async function twoCeremoniesCannotRunTogether(): Promise<void> {
  await withDatabase("prodmig_lock", async (client, url) => {
    assert.equal(await acquireMigrationLock(client), true, "the first ceremony takes the lock");

    const second = new Client({ connectionString: url });
    await second.connect();
    try {
      assert.equal(await acquireMigrationLock(second), false, "the second is refused, not queued");
    } finally {
      await second.end();
    }

    await releaseMigrationLock(client);
    const third = new Client({ connectionString: url });
    await third.connect();
    try {
      assert.equal(await acquireMigrationLock(third), true, "and the lock is reusable once released");
      await releaseMigrationLock(third);
    } finally {
      await third.end();
    }
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 5. FINGERPRINTS, AND THE ABSENT/EMPTY DISTINCTION
 * ═════════════════════════════════════════════════════════════════════════ */
async function theFingerprintSeparatesAbsentFromEmpty(): Promise<void> {
  await withDatabase("prodmig_fingerprint", async (client) => {
    const bare = await organizationalFingerprint(client);
    for (const table of ORGANIZATIONAL_TABLES) {
      assert.equal(bare[table], null, `${table} is ABSENT before any migration, not empty`);
    }
    await applyPendingMigrations(client);
    const migrated = await organizationalFingerprint(client);
    for (const table of ORGANIZATIONAL_TABLES) {
      assert.equal(migrated[table], 0, `${table} is present and empty after migrating`);
    }
    /*
     * Absent → empty IS drift, and is reported. That is correct: a schema ceremony creating a table
     * is legitimate, and the ceremony shows it rather than hiding it inside a `0 === 0`.
     */
    assert.equal(fingerprintDrift(bare, migrated).length, ORGANIZATIONAL_TABLES.length);
    assert.deepEqual(fingerprintDrift(migrated, migrated), [], "and a still database shows none");
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 6. SECRETS AND PATHS — pure, no database needed
 * ═════════════════════════════════════════════════════════════════════════ */
function theConnectionStringNeverReachesArgv(): void {
  const env = libpqEnvFor("postgresql://someone:s3cr3t@db.example.com:5433/neondb?sslmode=verify-full");
  assert.equal(env.PGHOST, "db.example.com");
  assert.equal(env.PGPORT, "5433");
  assert.equal(env.PGDATABASE, "neondb");
  assert.equal(env.PGUSER, "someone");
  assert.equal(env.PGPASSWORD, "s3cr3t", "the password travels in the child ENVIRONMENT");
  assert.equal(env.PGSSLMODE, "verify-full");

  /* Percent-encoded credentials survive intact — a mangled password is a failed backup. */
  const encoded = libpqEnvFor("postgresql://a%40b:p%2Fw%3F@h/db");
  assert.equal(encoded.PGUSER, "a@b");
  assert.equal(encoded.PGPASSWORD, "p/w?");

  /*
   * SSL MODE IS DERIVED FROM THE HOST, and asymmetrically: a remote dump is the whole database in
   * flight and must reach a VERIFIED server, while a loopback development server commonly has no TLS
   * at all and demanding it would break the rehearsal path — which is how a production path ends up
   * being exercised for the first time in production.
   *
   * CHANGED by SH1-PG-CEREMONY-TLS-1: a remote target used to default to libpq `require` (encrypted,
   * unverified) and to honour an explicit `disable`. It now always gets `verify-full` with system
   * roots, and any weaker explicit mode is refused. The full contract is tests/prodmig-flow/backup-tls.ts.
   */
  assert.equal(libpqEnvFor("postgresql://u:p@h/db").PGSSLMODE, "verify-full", "remote defaults to verified TLS");
  for (const local of ["127.0.0.1", "localhost", "[::1]"]) {
    assert.equal(
      libpqEnvFor(`postgresql://u:p@${local}:55432/db`).PGSSLMODE,
      "prefer",
      `${local} does not demand TLS`,
    );
  }
  /* On loopback an explicit sslmode still wins; on a remote target a weaker one is refused. */
  assert.equal(libpqEnvFor("postgresql://u:p@127.0.0.1/db?sslmode=require").PGSSLMODE, "require");
  assert.throws(() => libpqEnvFor("postgresql://u:p@h/db?sslmode=disable"), /sslmode=disable/);

  /* IPv6 hosts lose their brackets, as libpq expects. */
  assert.equal(libpqEnvFor("postgresql://u:p@[2001:db8::1]:5432/db").PGHOST, "2001:db8::1");
}

function backupsMayNotLandInTheRepositoryOrInASyncedFolder(): void {
  const root = "/Users/someone/Developer/Hebun AI";
  assert.throws(
    () => assertBackupPathSafe(path.join(root, "apps/dashboard/x.dump"), root),
    /inside the repository/,
  );
  for (const bad of [
    "/Users/someone/Documents/x.dump",
    "/Users/someone/Library/Mobile Documents/x.dump",
    "/Users/someone/Dropbox/x.dump",
    "/Users/someone/Google Drive/x.dump",
    "/Users/someone/OneDrive/x.dump",
  ]) {
    assert.throws(() => assertBackupPathSafe(bad, root), /synchronized directory/, bad);
  }
  /* The sanctioned location is accepted. */
  assertBackupPathSafe("/Users/someone/Developer/hebun-backups/x.dump", root);
}

async function main(): Promise<void> {
  theCanonicalLedgerIsWellFormed();
  theConnectionStringNeverReachesArgv();
  backupsMayNotLandInTheRepositoryOrInASyncedFolder();

  /*
   * IDENTITY FIRST — and the order is load-bearing, not cosmetic.
   *
   * Several later cases also touch identity in passing, so if one of those ran first a defeated
   * pin would be reported by whichever assertion happened to come earlier, and a bite-proof
   * checking WHY the suite failed would read the wrong reason. The most specific case for a
   * property runs before any case that merely brushes against it.
   */
  await bothTargetPinsAreEnforced();

  await aTargetOneBehindAppliesOnlyTheLast();
  await aTargetTwoBehindAppliesBoth();
  await aTargetAheadIsRefused();
  await aDivergentLineageIsRefused();
  await aDivergentTimestampIsRefused();
  await aConvergedTargetIsANoOp();
  await theEngineCannotSeeAMissingMiddleMigration();
  await theBackupIsRealAndValidated();
  await twoCeremoniesCannotRunTogether();
  await theFingerprintSeparatesAbsentFromEmpty();

  console.log("prodmig-flow/canonical-prefix-postgres: OK");
}

void main();
