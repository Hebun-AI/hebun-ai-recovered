/*
 * G4 — THE PRODUCTION-CAPABLE CEREMONY, PROVED AGAINST A REAL PostgreSQL DATABASE.
 *
 * THE CLAIM UNDER TEST. The production posture binds to ONE cluster and ONE database and refuses
 * every other target; the production root is written into the rows the released G1 vocabulary
 * admits; the bootstrap transaction is still closed at three tables; the first human is still
 * refused; and preflight mutates nothing.
 *
 * WHY A DISPOSABLE LOCAL DATABASE PROVES A PRODUCTION BINDING. The binding is
 * `pg_control_system().system_identifier` — a fact of the CLUSTER, not of the network. A disposable
 * database on the local cluster reports a real identifier and a distinct `current_database()`, so
 * every branch of `verifyProductionTarget` is exercised against a real server: bound, wrong
 * identifier, wrong database, incomplete ledger. What is NOT exercised here is the loopback refusal
 * — that is an environment-only decision proved by execution in `possession-and-firewall.ts`, and
 * it is the reason this file never needs a remote database.
 *
 * NOTHING IN THIS FILE TOUCHES THE REAL PRODUCTION DATABASE. The harness is localhost-only by
 * construction and refuses any other admin URL.
 *
 * FIXTURES ARE STATE-RELATIVE: counts are measured before an act and compared after it, so a later
 * phase that adds a table or a migration does not falsify this file.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { createDisposablePostgresHarness } from "../helpers/disposable-postgres";
// Loaded FIRST on purpose: the schema barrel is the only safe entry point for
// `src/db/schema/*` (a pre-existing _base → company → organization cycle).
import { createControlPlaneDb } from "../../src/db/client.server";
import {
  CEREMONY_SOURCE_LOCAL,
  CEREMONY_SOURCE_PRODUCTION,
  type ProductionPosture,
  verifyProductionTarget,
} from "../../scripts/lib/production-possession";
import { authoredMigrationCount, preflight } from "../../scripts/lib/ceremony-preflight";
import { provisionTenant, findTenantBySlug } from "../../scripts/lib/provision-tenant";
import {
  nominateGenesisHuman,
  resolveNominationTarget,
} from "../../scripts/lib/nominate-genesis-human";

void createControlPlaneDb;

interface Human {
  readonly userId: string;
  readonly authIdentityId: string;
  readonly email: string;
}

async function seedHuman(client: Client, email: string): Promise<Human> {
  const user = await client.query<{ id: string }>(
    `insert into users (email, name) values ($1, $1) returning id`,
    [email],
  );
  const userId = user.rows[0]!.id;
  const identity = await client.query<{ id: string }>(
    `insert into auth_identities (user_id, provider, issuer, subject, status, is_primary, verified_at)
     values ($1, 'local', 'hebun-local', $2, 'active', true, now()) returning id`,
    [userId, `local:${email}`],
  );
  return { userId, authIdentityId: identity.rows[0]!.id, email };
}

const count = async (client: Client, table: string): Promise<number> => {
  const r = await client.query<{ n: string }>(`select count(*)::text as n from "${table}"`);
  return Number(r.rows[0]!.n);
};

/*
 * SEQUENTIAL on purpose. One `Client` executes one query at a time; `Promise.all` over the same
 * client emits pg's already-executing deprecation and is removed in pg@9. The counts are a snapshot
 * of an idle database, so ordering costs nothing.
 */
const countAll = async (client: Client, tables: readonly string[]): Promise<number[]> => {
  const out: number[] = [];
  for (const table of tables) out.push(await count(client, table));
  return out;
};

const SNAPSHOT = [
  "companies",
  "roles",
  "memberships",
  "genesis_nominations",
  "users",
  "audit_log",
] as const;

const productionPosture = (systemIdentifier: string, database: string): ProductionPosture =>
  ({
    mode: "production",
    source: CEREMONY_SOURCE_PRODUCTION,
    expected: { systemIdentifier, database },
  }) as const;

async function main(): Promise<void> {
  const harness = createDisposablePostgresHarness("hebun_g4_production");
  await harness.createDatabase();
  const client = new Client({ connectionString: harness.dbUrl });

  try {
    harness.migrateDatabase();
    await client.connect();

    const authored = authoredMigrationCount();
    const identity = await client.query<{ sid: string; db: string }>(
      `select system_identifier::text as sid, current_database() as db from pg_control_system()`,
    );
    const REAL_SID = identity.rows[0]!.sid;
    const REAL_DB = identity.rows[0]!.db;

    /* ══════════════════════════════════════════════════════════════════════
     * 1. TARGET BINDING against a real server: one target is accepted.
     * ════════════════════════════════════════════════════════════════════ */
    {
      const bound = await verifyProductionTarget(
        client,
        { systemIdentifier: REAL_SID, database: REAL_DB },
        authored,
      );
      assert.equal(bound.status, "bound", "the pinned target must bind");
      assert.equal(bound.status === "bound" && bound.observed.systemIdentifier, REAL_SID);
      assert.equal(bound.status === "bound" && bound.observed.database, REAL_DB);
      assert.equal(bound.status === "bound" && bound.observed.appliedMigrations, authored);
    }

    /* ── …and every other target is refused. ───────────────────────────── */
    {
      /*
       * A DIFFERENT cluster identifier. This is the whole point of the binding: a valid credential
       * on a reachable, correctly-migrated, structurally identical Hebun database is still refused
       * when it is not the pinned one.
       */
      const wrongCluster = await verifyProductionTarget(
        client,
        { systemIdentifier: "1234567890123456789", database: REAL_DB },
        authored,
      );
      assert.equal(wrongCluster.status, "refused");
      assert.equal(
        wrongCluster.status === "refused" && wrongCluster.reason,
        "system-identifier-mismatch",
      );

      /* The right cluster, the wrong database on it. */
      const wrongDatabase = await verifyProductionTarget(
        client,
        { systemIdentifier: REAL_SID, database: "some_other_database" },
        authored,
      );
      assert.equal(wrongDatabase.status, "refused");
      assert.equal(wrongDatabase.status === "refused" && wrongDatabase.reason, "database-mismatch");

      /* The right target, an out-of-date ledger. */
      const staleLedger = await verifyProductionTarget(
        client,
        { systemIdentifier: REAL_SID, database: REAL_DB },
        authored + 1,
      );
      assert.equal(staleLedger.status, "refused");
      assert.equal(staleLedger.status === "refused" && staleLedger.reason, "ledger-incomplete");
    }

    /*
     * THE MEASUREMENT THAT SHAPED THE DESIGN, re-proved here: this disposable database and the
     * canonical one share a ledger digest, because they share a release. A schema fingerprint
     * cannot distinguish two Hebun deployments — only the cluster identifier can.
     */
    {
      const digest = await client.query<{ d: string; n: string }>(
        `select md5(string_agg(hash, ',' order by created_at, id)) as d, count(*)::text as n
           from drizzle.__drizzle_migrations`,
      );
      assert.equal(Number(digest.rows[0]!.n), authored, "the disposable carries the full ledger");
      assert.equal(
        digest.rows[0]!.d,
        /* G6D: the ledger grew to 32, so the shared digest moved with the release — which is the
         * point being made. It identifies a RELEASE, never a deployment.
         *
         * I1: it grew to 33 and the digest moved again, for the same reason. NOTE that this is
         * measured on the DISPOSABLE database, which carries the ledger this working tree
         * authors. Canonical and production match it only once migration 33 is applied to them,
         * which is a separate, gated act. */
        /* R2H: migration 35 (`control_source`) grew the ledger again, and the digest moved with it —
         * on the DISPOSABLE database, which carries what this working tree authors. Production
         * stands at 34 (`8b5f0d71…`) until its own gated migration ceremony. */
        /* KR-EXT1: migration 36 (`knowledge_external_references`) grew the ledger once more, and the
         * digest moved with it — again on the DISPOSABLE database, which carries what this working
         * tree authors. Production stands at 35 (`97f1151f…`) until its own gated ceremony. */
        /* AMA-1: migration 40 (`agent_mandates`) grew the ledger again, and the digest moved with
         * it — still on the DISPOSABLE database, which carries what this working tree authors.
         * Production stands at 39 (`bbc1d66c…`) until its own gated migration ceremony. */
        /* OSA-1: migration 41 (the `departments` additive hardening) grew it once more, and the
         * digest moved with it for the same reason. PRODUCTION STANDS AT 40 (`2a9522bb…`) — the
         * value this line held until now — and converges only when its own gated ceremony runs.
         * That gap is deliberate: WORK-1 authored the migration and applied it nowhere but here,
         * exactly as OSA-1 did before it (`42186bb31b22a719a9b57b528ed42161`, the value this line
         * held until now, and the one production still carries). */
        /* DEPARTMENTAL PLACEMENT: migration 43 (`department_placements`) grew the ledger once more,
         * and the digest moved with it for the same reason — still on the DISPOSABLE database,
         * which carries what this working tree authors. PRODUCTION STANDS AT 42
         * (`19f0f97195c4cdc17fca61e736f0fe44`, the value this line held until now) and converges
         * only when its own gated ceremony runs. The gap is the point: authoring a migration is not
         * applying one. */
        /* SELF-SERVICE SIGNUP: migration 53 widens `companies_provisioning_source_chk` to admit
         * `self-service-signup`, so the ledger grew and the digest moved with it — still on the
         * DISPOSABLE database, which carries what this working tree authors. PRODUCTION STANDS AT 52
         * (`74c3ac54bf016ac2196765c186b27b8c`, the value this line held until now) and converges
         * only when its own gated ceremony runs.
         *
         * That this line moved at all is also the migration's first proof: the assertion above it
         * counted the full authored ledger on a database that applied every file including the new
         * one, so the SQL is valid against a real PostgreSQL rather than merely well-formed. */
        /* MEDIA-2A: migration 57 widens `media_generation_invocations_transport_chk` to fake|live and
         * adds `provider_failure` and provider token usage, so the ledger grew and the digest moved —
         * still on the DISPOSABLE database. PRODUCTION STANDS AT 56 (`3296764e10a243fa621c03b0bfd3cbd7`,
         * the value this line held until now) and converges only when its own gated ceremony runs. */
        /* MV-0: MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 (two) and MEDIA-SUPPLIED appended six migrations (57 -> 63, none edited), so the release digest moved; 91ea9382… was the 57-migration release. */
        /* SCI-2B: 72 -> 73 appended; 0fea5966f15de3a95ace25715c5463e3 is the 72-migration release (SCI-2A). */ /* SCI-2A: 71 -> 72 appended; 2b57c0408c3198b73e54b923e14365ee is the 71-migration release (EXTERNAL-AI-DATA-USE-1A). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: 68 -> 69 appended; 9a9793b12058c292a2dbe78ec659ecfd is the 68-migration release (YOUTUBE-WRITE-2). */ /* YOUTUBE-WRITE-2: 67 -> 68 appended; 5e950db8d0f5ddd1858a8b8aadd4f2f9 is the 67-migration release (production after MV-6). */ /* MV-6: 66 -> 67 appended; 51a288a38d93d55448491ae797ca83a0 is the 66-migration release (production after MV-5). */ /* MV-5: 65 -> 66 appended; the first 65 files still digest to the MV-4 values. */ /* MV-4: 64 -> 65 appended; the first 64 files still digest to the MV-2 values. */ /* MV-2: one appended migration (63 -> 64), so the release digest moved from 71058586…. */ /* KT-3: 69 -> 70 appended; 08d7acabeccf0b1982b2fa9e23ccd402 is the 69-migration release (SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1). */ /* EXTERNAL-AI-DATA-USE-1A: 70 -> 71 appended; c34da5fcfd0ad8b5a890ab0a9ae0b645 is the 70-migration release (KT-3). */ /* AP-1: 73 -> 74 appended; 86c098e1bed9c9ece50a810a39f085fc is the 73-migration release (SCI-2B, = production). */ "93040591c1e834000cbecf38c4afef3f" /* T2A-RESUME-1: 96 -> 97 appended; db2104d1e872d8f378f08209fed2f4d6 is the 96-migration release (HEBY-COORDINATOR-1, = production). */ /* HEBY-COORDINATOR-1: 95 -> 96 appended; 47d4ee3aba99062df984f006b59fe199 is the 95-migration release (AGENT-TASK-GRANT-1, = production), and the first 95 files still digest to it. */ /* AGENT-TASK-GRANT-1: 94 -> 95 appended; dadea71f26f6820ebbc97e8018624565 is the 94-migration release (ACTIVATION-1, = production), and the first 94 files still digest to it. */ /* ACTIVATION-1: 93 -> 94 appended; 536609093728d14eb6a46caebd335747 is the 93-migration release (P5-5, = production), and the first 93 files still digest to it. */ /* P5-5: 92 -> 93 appended; f74dd46e59c1f2e94f0daca8c7285745 is the 92-migration release (P5-2, = production), and the first 92 files still digest to it. */ /* P5-2: 91 -> 92 appended; a0ea584d501d958acb86f9159ae3944b is the 91-migration release (P1 COMMERCIAL-ACTIVATION). */ /* P1 COMMERCIAL-ACTIVATION: 90 -> 91 appended; 3911655973f604962b196126d5dd81d4 is the 90-migration release (P6-4, = production), and the first 90 files still digest to it. */ /* P6-4: 89 -> 90 appended; 01126461862e7f3d3385fa41e6dfd1a2 is the 89-migration release (P6-3, = production), and the first 89 files still digest to it. */ /* P6-3: 88 -> 89 appended; bd3a1eccd013c1a52efbbf5d967f7409 is the 88-migration release (P6-2, = production), and the first 88 files still digest to it. */ /* P6-2: 87 -> 88 appended; 718ab87271b425294c49882d35e45fd4 is the 87-migration release (P5-BYOK-2, = production), and the first 87 files still digest to it. */ /* P5-BYOK-2: 86 -> 87 appended; c0dff9b868eab5128834b9c9eb159787 is the 86-migration release (P4-OPERATOR-MFA). */ /* P4-OPERATOR-MFA: 85 -> 86 appended; 7630db7431e40d3179eee2fd8063e4eb is the 85-migration release (V1-STAGE-5). */ /* V1-STAGE-5: 84 -> 85 appended; 8ec82780744cd3a227d95e70fb289a51 is the 84-migration release (V1-STAGE-2), and the first 84 files still digest to it. */ /* V1-STAGE-2: 83 -> 84 appended; 3f114ef305ce39c580ba0282103b26b7 is the 83-migration release. */ /* RA-EAI-1: 82 -> 83 appended; 0b5c377bdc7415f672ba87c08ae7192a is the 82-migration release (RA-AUTH-1, = production). */ /* RA-AUTH-1: 81 -> 82 appended; 709c61502d8121fe14706af9b74957a3 is the 81-migration release (AUTH-EMAIL-OWNERSHIP-1). */ /* AUTH-EMAIL-OWNERSHIP-1: 80 -> 81 appended; 771a7118128a4b2aaea16a757987b3ce is the 80-migration release (PLAN-STEP-IDEMPOTENCY-1). */ /* PLAN-STEP-IDEMPOTENCY-1: 79 -> 80 appended; a69aca9af0a9a2f61ab17281259814a1 is the 79-migration release (PLAN-FOLLOW-UP-REFERENCE-V1). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: 78 -> 79 appended; 631074fb3a09e4b83ba981daa946f634 is the 78-migration release (WORK-UPDATE V1, = production). */ /* WORK-UPDATE V1: 77 -> 78 appended; 66fde9c77c3593f8a98c4f1a88a92b6a is the 77-migration release (D1 work-planning, = production). */ /* D1 work-planning: 76 -> 77 appended; 03d142f8e2dcb6e04e58b5b4ff471bfd is the 76-migration digest (L-1b). */ /* L-1b: 75 -> 76 appended; efa325ced8b33975cb6ef462405866ee is the 75-migration release (AP-4A, = production). */ /* AP-4A: 74 -> 75 appended; 639a3c28349c85d107146ce0c63810e0 is the 74-migration digest. */,
        /*
         * THE MESSAGE, REPAIRED. It read "…equals the canonical and production one", and that
         * sentence had been false since R2H — whose own comment, three lines above it, said
         * production stood at 34. A claim its own evidence contradicts is the shape of defect this
         * repository has had to fix before: a green suite carrying a stale sentence.
         *
         * What is actually being measured, and all that is: the digest of the ledger THIS WORKING
         * TREE authors. Deployments converge on it only once each runs its own gated migration
         * ceremony, and the point the section makes is unchanged either way — the digest identifies
         * a RELEASE, never a deployment.
         */
        "…and its digest is the release's, not a deployment's — the ledger is not an identity",
      );
    }

    /* ══════════════════════════════════════════════════════════════════════
     * 2. PREFLIGHT MUTATES NOTHING — measured, not asserted from source.
     * ════════════════════════════════════════════════════════════════════ */
    {
      const before = await countAll(client, SNAPSHOT);
      const ready = await preflight(client, productionPosture(REAL_SID, REAL_DB), {
        provenance: "company",
        expectedMigrations: authored,
      });
      assert.equal(ready.status, "ready", "the bound target is ready");
      const readyGenesis = await preflight(client, productionPosture(REAL_SID, REAL_DB), {
        provenance: "genesis",
        expectedMigrations: authored,
      });
      assert.equal(readyGenesis.status, "ready");

      const after = await countAll(client, SNAPSHOT);
      assert.deepEqual(after, before, "preflight wrote nothing");
      /* And a REFUSED preflight writes nothing either. */
      const refused = await preflight(client, productionPosture("999", REAL_DB), {
        provenance: "company",
        expectedMigrations: authored,
      });
      assert.equal(refused.status, "refused");
      assert.deepEqual(
        await countAll(client, SNAPSHOT),
        before,
        "a refused preflight wrote nothing",
      );
    }

    /* ══════════════════════════════════════════════════════════════════════
     * 3. THE TARGET'S RELEASED VOCABULARY IS PROBED, NOT ASSUMED.
     * ════════════════════════════════════════════════════════════════════ */
    {
      const admits = await client.query<{ def: string }>(
        `select pg_get_constraintdef(c.oid) as def
           from pg_constraint c join pg_class t on t.oid = c.conrelid
          where t.relname = 'companies' and c.conname = 'companies_provisioning_source_chk'`,
      );
      assert.ok(
        admits.rows[0]!.def.includes(CEREMONY_SOURCE_PRODUCTION),
        "the released CHECK admits the production root",
      );
      assert.ok(admits.rows[0]!.def.includes(CEREMONY_SOURCE_LOCAL));
    }

    /* ══════════════════════════════════════════════════════════════════════
     * 4. THE PRODUCTION ROOT IS WRITTEN, AND ONLY WHERE IT IS ADMITTED.
     * ════════════════════════════════════════════════════════════════════ */
    const human = await seedHuman(client, "operator@example.test");
    {
      const beforeAudit = await count(client, "audit_log");

      const outcome = await provisionTenant(client, {
        slug: "prod-root-tenant",
        displayName: "Production Root Tenant",
        identityEmail: human.email,
        provisioningSource: CEREMONY_SOURCE_PRODUCTION,
      });
      assert.equal(outcome.status, "provisioned");

      const row = await client.query<{
        provisioning_source: string;
        created_by: string | null;
        tenant_status: string;
      }>(`select provisioning_source, created_by, tenant_status from companies where slug = $1`, [
        "prod-root-tenant",
      ]);
      assert.equal(row.rows[0]!.provisioning_source, CEREMONY_SOURCE_PRODUCTION);
      assert.equal(row.rows[0]!.tenant_status, "active", "provisioning is never observable");
      /* Possession is a SOURCE and never an ACTOR — unchanged by posture. */
      assert.equal(row.rows[0]!.created_by, null, "no actor is fabricated in production posture");
      assert.equal(
        await count(client, "audit_log"),
        beforeAudit,
        "no audit row is written in production posture either",
      );

      /* The transaction is still closed at exactly three tables. */
      const tenantId = (await findTenantBySlug(client, "prod-root-tenant"))!.tenantId;
      assert.equal(
        (await client.query(`select 1 from roles where tenant_id = $1`, [tenantId])).rowCount,
        1,
      );
      assert.equal(
        (await client.query(`select 1 from memberships where tenant_id = $1`, [tenantId])).rowCount,
        1,
      );
      assert.equal(
        (await client.query(`select 1 from genesis_nominations where tenant_id = $1`, [tenantId]))
          .rowCount,
        0,
        "provisioning still does not nominate genesis",
      );
      assert.equal(
        (await client.query(`select 1 from invitations where tenant_id = $1`, [tenantId])).rowCount,
        0,
        "provisioning still issues no invitation",
      );
    }

    /* The local root remains the DEFAULT — a caller that says nothing gets local, not production. */
    {
      const outcome = await provisionTenant(client, {
        slug: "local-root-tenant",
        displayName: "Local Root Tenant",
        identityEmail: human.email,
      });
      assert.equal(outcome.status, "provisioned");
      const row = await client.query<{ provisioning_source: string }>(
        `select provisioning_source from companies where slug = $1`,
        ["local-root-tenant"],
      );
      assert.equal(
        row.rows[0]!.provisioning_source,
        CEREMONY_SOURCE_LOCAL,
        "omitting the source must never silently produce a production claim",
      );
    }

    /* ══════════════════════════════════════════════════════════════════════
     * 5. GENESIS NOMINATION carries the posture's root, and still only 'pending'.
     * ════════════════════════════════════════════════════════════════════ */
    {
      const target = await resolveNominationTarget(client, "prod-root-tenant", human.email);
      assert.ok(target, "the bootstrap membership resolves a nomination target");
      const outcome = await nominateGenesisHuman(client, target, CEREMONY_SOURCE_PRODUCTION);
      assert.equal(outcome.status, "nominated");

      const row = await client.query<{ nomination_source: string; status: string }>(
        `select nomination_source, status from genesis_nominations where id = $1`,
        [outcome.status === "nominated" ? outcome.nominationId : ""],
      );
      assert.equal(row.rows[0]!.nomination_source, CEREMONY_SOURCE_PRODUCTION);
      assert.equal(row.rows[0]!.status, "pending", "the operator half still cannot accept");

      /* Default stays local here too. */
      const localTarget = await resolveNominationTarget(client, "local-root-tenant", human.email);
      const localOutcome = await nominateGenesisHuman(client, localTarget!);
      assert.equal(localOutcome.status, "nominated");
      const localRow = await client.query<{ nomination_source: string }>(
        `select nomination_source from genesis_nominations where id = $1`,
        [localOutcome.status === "nominated" ? localOutcome.nominationId : ""],
      );
      assert.equal(localRow.rows[0]!.nomination_source, CEREMONY_SOURCE_LOCAL);
    }

    /* ══════════════════════════════════════════════════════════════════════
     * 6. THE FIRST HUMAN IS STILL REFUSED, IN PRODUCTION POSTURE TOO.
     * ════════════════════════════════════════════════════════════════════ */
    {
      const usersBefore = await count(client, "users");
      const companiesBefore = await count(client, "companies");
      const outcome = await provisionTenant(client, {
        slug: "no-such-human",
        displayName: "No Such Human",
        identityEmail: "nobody@example.test",
        provisioningSource: CEREMONY_SOURCE_PRODUCTION,
      });
      assert.equal(outcome.status, "refused");
      assert.equal(
        outcome.status === "refused" && outcome.reason,
        "identity-not-found",
        "production posture does not smuggle in first-human creation",
      );
      assert.equal(await count(client, "users"), usersBefore, "no user was created");
      assert.equal(await count(client, "companies"), companiesBefore, "no tenant was created");
    }

    /* ══════════════════════════════════════════════════════════════════════
     * 7. ROLLBACK: a failed production ceremony leaves nothing partial.
     * ════════════════════════════════════════════════════════════════════ */
    {
      const before = {
        companies: await count(client, "companies"),
        roles: await count(client, "roles"),
        memberships: await count(client, "memberships"),
      };
      /* The slug is taken, so the whole transaction is refused after the courtesy read. */
      const outcome = await provisionTenant(client, {
        slug: "prod-root-tenant",
        displayName: "Duplicate",
        identityEmail: human.email,
        provisioningSource: CEREMONY_SOURCE_PRODUCTION,
      });
      assert.equal(outcome.status, "refused");
      assert.equal(outcome.status === "refused" && outcome.reason, "slug-already-taken");
      assert.deepEqual(
        {
          companies: await count(client, "companies"),
          roles: await count(client, "roles"),
          memberships: await count(client, "memberships"),
        },
        before,
        "no orphan role, no orphan membership, no stranded tenant",
      );

      /*
       * ── A FAILURE *INSIDE* THE TRANSACTION, AFTER TWO ROWS ARE ALREADY WRITTEN ──
       *
       * The refusal above never reaches the transaction's catch: a taken slug is decided by the
       * courtesy read, which rolls back explicitly, and an unknown human is refused before `begin`.
       * A bite-proof that replaced the catch's `rollback` with `commit` therefore SURVIVED both —
       * the rollback path was never executed by this file. That is why the failure below is
       * provoked at the third insert, which is the only place an orphan company and an orphan role
       * can exist.
       *
       * A trigger is used because it fails deterministically at exactly the right statement. It is
       * created and dropped inside this disposable database and touches nothing else.
       */
      await client.query(`
        create function g4_reject_membership() returns trigger language plpgsql as $$
        begin raise exception 'g4 bite-proof: membership insert rejected'; end $$`);
      await client.query(`
        create trigger g4_reject_membership_trg before insert on memberships
        for each row execute function g4_reject_membership()`);

      let threw = false;
      try {
        await provisionTenant(client, {
          slug: "midflight-tenant",
          displayName: "Midflight Tenant",
          identityEmail: human.email,
          provisioningSource: CEREMONY_SOURCE_PRODUCTION,
        });
      } catch {
        /* The ceremony rolls back and rethrows anything that is not a unique violation. */
        threw = true;
      }
      await client.query(`drop trigger g4_reject_membership_trg on memberships`);
      await client.query(`drop function g4_reject_membership()`);

      assert.ok(threw, "a mid-transaction failure surfaces rather than being swallowed");
      assert.deepEqual(
        {
          companies: await count(client, "companies"),
          roles: await count(client, "roles"),
          memberships: await count(client, "memberships"),
        },
        before,
        "the company and role written before the failing membership were rolled back",
      );
      assert.equal(
        (await client.query(`select 1 from companies where slug = $1`, ["midflight-tenant"]))
          .rowCount,
        0,
        "no orphan tenant survives a mid-transaction failure",
      );

      /*
       * ── WHICH STATEMENT ACTUALLY GUARANTEES THIS, MEASURED ────────────────
       *
       * Two mutations were run against this file. Replacing the catch's `rollback` with `commit`
       * left it GREEN; removing the `begin` turned it RED. Both results are correct and neither is
       * a gap: once a statement raises, PostgreSQL puts the transaction in an aborted state where
       * `COMMIT` performs an implicit rollback, so the explicit `rollback` is connection hygiene
       * rather than the atomicity guarantee. `begin` is the load-bearing statement.
       *
       * Recorded rather than papered over, because a reader who assumes the rollback call is what
       * protects the bootstrap would draw the wrong conclusion about what is safe to change.
       *
       * ── THE STATEMENT MOVED; THE GUARANTEE DID NOT ────────────────────────
       *
       * Self-service signup made the three-table write a SHARED authority that must compose with
       * identity and credential creation in ONE transaction, so the authority stopped owning a
       * transaction and the caller started. The explicit `client.query("begin")` this assertion
       * used to name is therefore gone, replaced by `db.transaction(...)` around the same writes.
       *
       * The behavioural proof above is unchanged and still the real evidence: the injected failure
       * leaves no orphan tenant, role or membership. What is asserted here is the narrower true
       * fact — the ceremony still opens a transaction of its own, and the shared authority still
       * cannot open one, which is what keeps signup's larger transaction genuinely atomic.
       */
      const provisionSource = readFileSync(
        path.join(process.cwd(), "scripts/lib/provision-tenant.ts"),
        "utf8",
      );
      assert.match(
        provisionSource,
        /await db\.transaction\(/,
        "the bootstrap opens an explicit transaction — this is what makes it atomic",
      );
      /*
       * SCANNED ON COMMENT-STRIPPED CODE, and the first version of this assertion was not — it
       * failed on the authority's own header, which explains `db.transaction(...)` in order to say
       * the authority does not call it. A rule about code must look at code; prose that names a
       * prohibition is not the violation.
       */
      const authorityCode = readFileSync(
        path.join(process.cwd(), "src/features/tenant-provisioning/provision-tenant.server.ts"),
        "utf8",
      )
        .replace(/\/\*[\s\S]*?\*\//g, " ")
        .replace(/(^|[^:])\/\/.*$/gm, "$1");
      assert.doesNotMatch(
        authorityCode,
        /\.transaction\(|query\("begin"\)/,
        "the shared authority never opens a transaction — its caller owns one, so signup stays atomic",
      );
    }

    /* ══════════════════════════════════════════════════════════════════════
     * 8. THE PROVIDER IS UNTOUCHED BY EVERY ACT ABOVE.
     * ════════════════════════════════════════════════════════════════════ */
    {
      assert.equal(
        await count(client, "provider_connectivity_controls"),
        0,
        "no ceremony in this file created a provider control row",
      );
      assert.equal(await count(client, "providers"), 0);
      assert.equal(await count(client, "audit_log"), 0, "and no possession act wrote an audit row");
    }

    console.log("G4 production ceremony (PostgreSQL): all assertions passed.");
  } finally {
    await client.end().catch(() => {});
    await harness.dropDatabase();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
