/*
 * G1 — production provenance vocabulary, proved against a real PostgreSQL.
 *
 * ── WHAT THIS PHASE ACTUALLY CHANGED ─────────────────────────────────────────
 *
 * Two CHECK constraints, and nothing else. Before G1:
 *
 *   companies_provisioning_source_chk    provisioning_source IS NULL
 *                                        OR provisioning_source = 'local-operator-ceremony'
 *   genesis_nominations_source_chk       nomination_source = 'local-operator-ceremony'
 *
 * The second admits no NULL, so `nomination_source` was mandatorily "local". A production-born
 * tenant and a production Genesis nomination were therefore not merely undesigned — they were
 * SCHEMA-IMPOSSIBLE to record truthfully. Either the row claimed a local root it did not have, or
 * PostgreSQL rejected it. `provisioning_source` is the only evidence a ceremony leaves (tenant
 * birth writes no `audit_log` row and cannot: `actor_id` and `actor_type` are both NOT NULL), so a
 * wrong value would be a permanent lie in the one place the truth is kept.
 *
 * ── WHAT THIS TEST MUST NOT LET DRIFT ────────────────────────────────────────
 *
 * The vocabulary is a CLOSED set, and it stays closed. Widening it by two values must not turn the
 * column into free text — so the rejection of an unknown value is asserted against the DATABASE,
 * and the assertion is bite-proofed by dropping the CHECK and watching the proof die.
 *
 * The widening is also VOCABULARY ONLY. No ceremony writes the new value, no guard was relaxed, no
 * writer was added. Those are asserted here as source-level facts because a database that accepts a
 * value says nothing about whether anything can reach it.
 *
 * Uses a disposable local database, dropped on exit.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { Client } from "pg";
import { createDisposablePostgresHarness } from "../helpers/disposable-postgres";
import { EXTERNAL_AI_CONTROL_SOURCES_SQL } from "../../src/db/schema/external-ai-data-use";
import { ATTESTATION_CONTROL_SOURCES } from "../../src/features/external-ai-data-use/contracts";
import {
  COMPANY_PROVISIONING_SOURCE_LOCAL_OPERATOR,
  COMPANY_PROVISIONING_SOURCE_PRODUCTION_OPERATOR,
} from "../../src/db/schema/company";
import {
  GENESIS_NOMINATION_SOURCE_LOCAL_OPERATOR,
  GENESIS_NOMINATION_SOURCE_PRODUCTION_OPERATOR,
} from "../../src/db/schema/genesis-nomination";
import {
  PROVIDER_CONTROL_SOURCE_LOCAL_OPERATOR,
  PROVIDER_CONTROL_SOURCE_PRODUCTION_OPERATOR,
} from "../../src/db/schema/provider-connectivity-control";

const MIGRATIONS_DIR = "src/db/migrations";
const MIGRATION = `${MIGRATIONS_DIR}/20260818172455_production_provenance_vocabulary.sql`;

function read(path: string): string {
  return readFileSync(path, "utf8");
}

/* Comment-stripped source. A prohibition proved by `includes()` over raw text is trivially tripped
 * by prose that merely NAMES the thing it forbids — R2F.1's guard learned that the hard way. */
function codeOf(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/** Insert a company with an explicit provisioning_source, returning the PostgreSQL error or null. */
async function tryCompanySource(db: Client, source: string | null): Promise<string | null> {
  try {
    await db.query(
      `insert into companies (id, name, slug, plan, provisioning_source)
       values (gen_random_uuid(), 'probe', 'probe-' || gen_random_uuid()::text, 'free', $1)`,
      [source],
    );
    return null;
  } catch (error) {
    return (error as { message?: string }).message ?? "unknown";
  }
}

async function main(): Promise<void> {
  /* ── The vocabulary constants ────────────────────────────────────────────── */
  assert.equal(COMPANY_PROVISIONING_SOURCE_LOCAL_OPERATOR, "local-operator-ceremony");
  assert.equal(COMPANY_PROVISIONING_SOURCE_PRODUCTION_OPERATOR, "production-operator-ceremony");
  assert.equal(GENESIS_NOMINATION_SOURCE_LOCAL_OPERATOR, "local-operator-ceremony");
  assert.equal(GENESIS_NOMINATION_SOURCE_PRODUCTION_OPERATOR, "production-operator-ceremony");
  /*
   * R2H — a THIRD column records these roots, and it must not spell them differently.
   *
   * `provider_connectivity_controls.control_source` differs from its two siblings in WHEN it is
   * written — per transition rather than at creation, because the row is a switch — but the
   * vocabulary is identical. A second spelling of a root is a second root.
   */
  assert.equal(PROVIDER_CONTROL_SOURCE_LOCAL_OPERATOR, "local-operator-ceremony");
  assert.equal(PROVIDER_CONTROL_SOURCE_PRODUCTION_OPERATOR, "production-operator-ceremony");

  /* The columns name the SAME roots — one root vocabulary, three places it is recorded. */
  assert.equal(
    COMPANY_PROVISIONING_SOURCE_PRODUCTION_OPERATOR,
    GENESIS_NOMINATION_SOURCE_PRODUCTION_OPERATOR,
    "a production tenant and its Genesis nomination must name the same root",
  );
  for (const [label, local, production] of [
    ["provider control", PROVIDER_CONTROL_SOURCE_LOCAL_OPERATOR, PROVIDER_CONTROL_SOURCE_PRODUCTION_OPERATOR],
  ] as const) {
    assert.equal(local, COMPANY_PROVISIONING_SOURCE_LOCAL_OPERATOR, `${label} shares the local root`);
    assert.equal(production, COMPANY_PROVISIONING_SOURCE_PRODUCTION_OPERATOR, `${label} shares the production root`);
  }

  /* ── R2H: the third column's own migration obeys the same inline-literal rule ───── */
  {
    const dir = "src/db/migrations";
    const { readdirSync } = await import("node:fs");
    const files = readdirSync(dir).filter((f) => /control_source/.test(f));
    assert.equal(files.length, 1, "exactly one migration introduces control_source");
    const sql = read(`${dir}/${files[0]!}`);
    for (const value of [
      PROVIDER_CONTROL_SOURCE_LOCAL_OPERATOR,
      PROVIDER_CONTROL_SOURCE_PRODUCTION_OPERATOR,
    ]) {
      assert.ok(
        sql.includes(`"provider_connectivity_controls"."control_source" = '${value}'`),
        `the provider-control CHECK must name ${value} inline`,
      );
    }
    assert.doesNotMatch(sql, /\$\d/, "no bind parameter may appear inside the provider-control CHECK");
    /* NULL is admitted here and NOT on genesis — the two forms are deliberate, not accidental. */
    assert.match(sql, /"control_source" is null or/, "control_source admits NULL (the companies form)");
    assert.match(
      read("src/db/schema/provider-connectivity-control.ts"),
      /= "production-operator-ceremony"/,
      "the constant is declared beside the table that uses it",
    );
  }

  /* ── Test 8: inline CHECK literals agree with the TypeScript constants ───── */
  {
    const migration = read(MIGRATION);
    for (const value of [
      COMPANY_PROVISIONING_SOURCE_LOCAL_OPERATOR,
      COMPANY_PROVISIONING_SOURCE_PRODUCTION_OPERATOR,
    ]) {
      assert.ok(
        migration.includes(`"companies"."provisioning_source" = '${value}'`),
        `the companies CHECK must name ${value} inline`,
      );
      assert.ok(
        migration.includes(`"genesis_nominations"."nomination_source" = '${value}'`),
        `the genesis CHECK must name ${value} inline`,
      );
    }
    /* A bind parameter inside a CHECK is not valid SQL — R4A's reason for the inline literal. */
    assert.doesNotMatch(migration, /\$\d/, "no bind parameter may appear inside a CHECK");
    assert.match(read("src/db/schema/company.ts"), /= "production-operator-ceremony"/);
    assert.match(read("src/db/schema/genesis-nomination.ts"), /= "production-operator-ceremony"/);
  }

  /* ── Test 7: the migration performs no backfill and adds no structure ───── */
  {
    const migration = read(MIGRATION);
    const statements = migration
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean);
    assert.equal(statements.length, 4, "exactly two DROP CONSTRAINT and two ADD CONSTRAINT");
    for (const forbidden of [
      /UPDATE\s/i,
      /INSERT\s+INTO/i,
      /DELETE\s+FROM/i,
      /CREATE\s+TABLE/i,
      /ADD\s+COLUMN/i,
      /DROP\s+COLUMN/i,
      /DROP\s+TABLE/i,
      /CREATE\s+TYPE/i,
      /CREATE\s+(UNIQUE\s+)?INDEX/i,
      /REFERENCES/i,
    ]) {
      assert.doesNotMatch(migration, forbidden, `G1 must not emit ${forbidden}`);
    }
    /* Every statement touches only the two named constraints. */
    for (const statement of statements) {
      assert.match(
        statement,
        /CONSTRAINT "(companies_provisioning_source_chk|genesis_nominations_source_chk)"/,
        `unrelated statement in the G1 migration: ${statement.slice(0, 80)}`,
      );
    }
  }

  /* ── Test 9 + 10: vocabulary only — no writer, no relaxed guard ──────────── */
  {
    /* `src/` writes no company row at all, so the new value cannot be reached from the app. */
    const srcFiles: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = `${dir}/${entry.name}`;
        if (entry.isDirectory()) {
          if (entry.name !== "migrations") walk(full);
        } else if (/\.tsx?$/.test(entry.name)) srcFiles.push(full);
      }
    };
    walk("src");

    const writers = srcFiles.filter((f) =>
      /\.(insert|update)\(\s*companies\s*\)|insert\s+into\s+companies|update\s+companies\s+set/i.test(
        codeOf(read(f)),
      ),
    );
    /*
     * ── ONE WRITER NOW, AND IT IS NAMED ───────────────────────────────────────
     *
     * This asserted zero because tenant birth lived under `scripts/`, structurally unreachable from
     * the application tree. The Director approved moving it into `src/` so a new customer can create
     * their own organization, so the honest assertion is no longer "none" — it is "exactly this one".
     *
     * The property being protected is unchanged and is arguably better stated: a SECOND module
     * writing `companies` would be a tenant authority nobody approved, and this list is what stops
     * one appearing quietly.
     */
    /*
     * COMMERCIAL-ACTIVATION-1 (Director-approved): the Stripe sync is the second writer, and it may set
     * ONLY `plan` (and `updatedAt`) — never create, rename, suspend or delete an organization.
     */
    assert.deepEqual(
      writers.sort(),
      ["src/features/billing/billing.server.ts", "src/features/tenant-provisioning/provision-tenant.server.ts"],
      "exactly two files under src may write companies — the tenant provisioning authority and the plan sync",
    );
    {
      const billingCode = codeOf(read("src/features/billing/billing.server.ts"));
      assert.ok(!/\.insert\(\s*companies\s*\)|\.delete\(\s*companies\s*\)/.test(billingCode), "the plan sync never inserts or deletes a company");
      const sets = [...billingCode.matchAll(/\.update\(companies\)\.set\(\{([^}]*)\}\)/g)].map((m) => m[1]!.replace(/\s+/g, " ").trim());
      assert.deepEqual(sets, ["plan: target, updatedAt: now"], "the plan sync sets plan and updatedAt, nothing else");
    }

    /*
     * Nothing under src/ names the production root either — it is schema vocabulary, not a value
     * any application code may supply. A schema module that DEFINES it is the only exception.
     *
     * ── REPAIRED AT R2H, AND DELIBERATELY NOT BY EXTENDING A LIST ─────────────────────────
     *
     * This exempted two hard-coded paths, which was an enumeration of the vocabulary owners as they
     * stood at G1. `provider_connectivity_controls.control_source` is a third owner, so the list was
     * stale — but a list is the wrong shape: it rots on every new owner, and it exempts a path
     * because of its NAME rather than because of what it does.
     *
     * The exemption is now STRUCTURAL: a file may name the production root only if it is a schema
     * module that EXPORTS it as a constant. That is strictly stronger than the list it replaces —
     * adding a non-declaring file to `src/db/schema/` would no longer be silently exempt, and a
     * declaring module cannot be forgotten.
     */
    /*
     * ── EXTENDED BY SELF-SERVICE SIGNUP, STRUCTURALLY AGAIN ───────────────────
     *
     * The exemption was "a SCHEMA module that exports it", because at R2H every declarer was one.
     * Tenant provisioning now owns the closed provenance vocabulary in a feature module — it is the
     * single place the three roots are enumerated and the place the database CHECK is mirrored — so
     * the directory half of the rule had become an accident of where declarers happened to live.
     *
     * It is widened by CAPABILITY, not by path: a file is a declarer if it exports the constant AND
     * is either a schema module or the module that enumerates the CLOSED SET. An incidental consumer
     * satisfies neither, which is the property this rule has always been protecting.
     */
    const declaresVocabulary = (file: string): boolean => {
      const src = read(file);
      /* The declaration may wrap, and may carry `as const`; both are the same declaring act. */
      if (!/export const [A-Z_]+ =\s*"production-operator-ceremony"(\s+as const)?;/.test(src)) {
        return false;
      }
      return (
        file.startsWith("src/db/schema/") ||
        /export const TENANT_PROVISIONING_SOURCES:/.test(src)
      );
    };

    /*
     * SUITE-RECOVERY-1 — EXTERNAL-AI-DATA-USE (601db194) declares the root as one member of a CLOSED
     * LIST, the attestation control sources: the schema module owns the CHECK
     * (`EXTERNAL_AI_CONTROL_SOURCES_SQL`), and the contracts module mirrors it
     * (`ATTESTATION_CONTROL_SOURCES`) under the equality invariant `external-ai-data-use-1a` already
     * enforces (Director decision, 2026-10-18: preserve that invariant). Both are recognized here by
     * NAME, only while they spell the same two roots in the same order; any other file still fails.
     */
    /*
     * P5 BYOK B6 (Director, 2026-11-11) adds `tenant-attestation`: a tenant's own-account row, owner-
     * bound by CHECK. It is not an operator root; the two operator roots are unchanged and still first.
     */
    const EAI_CLOSED_LIST = ["local-operator-ceremony", "production-operator-ceremony", "tenant-attestation"];
    assert.deepEqual([...EXTERNAL_AI_CONTROL_SOURCES_SQL], EAI_CLOSED_LIST, "the EAI CHECK lists exactly the two operator roots and the tenant attestation source");
    assert.deepEqual([...ATTESTATION_CONTROL_SOURCES], [...EXTERNAL_AI_CONTROL_SOURCES_SQL], "and its contract mirror spells them identically");
    const EAI_DECLARERS: ReadonlySet<string> = new Set([
      "src/db/schema/external-ai-data-use.ts",
      "src/features/external-ai-data-use/contracts.ts",
    ]);
    const namers = srcFiles.filter(
      (f) => !declaresVocabulary(f) && !EAI_DECLARERS.has(f) && codeOf(read(f)).includes("production-operator-ceremony"),
    );
    assert.deepEqual(namers, [], "only a declaring schema module may name the production root");

    /*
     * And the declaring set is exactly the three columns that record a ceremony root, PLUS the one
     * module that owns the closed tenant-provisioning vocabulary.
     *
     * The fourth is not a fourth column. `companies.provisioning_source` is still the only tenant
     * column, and `company.ts` still declares what the database admits; the feature module is where
     * the closed TypeScript union lives so a caller cannot pass a root the CHECK would reject. Two
     * declarers for one column is the cost of having the vocabulary typed as well as constrained,
     * and a test asserts they agree.
     */
    assert.deepEqual(
      srcFiles.filter(declaresVocabulary).sort(),
      [
        "src/db/schema/company.ts",
        "src/db/schema/genesis-nomination.ts",
        "src/db/schema/provider-connectivity-control.ts",
        "src/features/tenant-provisioning/contracts.ts",
      ],
      "three columns record a ceremony root, and the provisioning vocabulary declares the closed set",
    );

    /*
     * ── REPAIRED BY G4, WHICH IS THE CEREMONY G1 SAID A LATER GATE WOULD BUILD ──
     *
     * G1's claim was "vocabulary only — no writer exists", and it pinned that by asserting the two
     * ceremonies never NAME the production root and that all five CLIs call the local guard
     * directly. Both assertions were true of G1 and are false of G4, which is the gate G1's own
     * schema header anticipated in as many words.
     *
     * The repair keeps everything G1 actually owned and re-expresses only what G4 legitimately
     * changed. What G1 owned — the vocabulary, the CHECK constraints, `src/` naming and writing
     * nothing — is asserted above and below, unweakened.
     */

    /*
     * The two writers still do not CONTAIN the production literal: it arrives as a parameter
     * derived from deployment posture, so there is still no string in either module that could
     * make a production claim on its own. This is a stronger property than G1 pinned, not a weaker
     * one — G1 forbade the literal, and it is still absent.
     */
    const provisionCeremony = codeOf(read("scripts/lib/provision-tenant.ts"));
    const genesisCeremony = codeOf(read("scripts/lib/nominate-genesis-human.ts"));
    for (const [label, source] of [
      ["provision-tenant", provisionCeremony],
      ["nominate-genesis-human", genesisCeremony],
    ] as const) {
      assert.ok(
        !source.includes('"production-operator-ceremony"'),
        `${label} must not hard-code the production root — G4 derives it from posture`,
      );
      /*
       * ── NAMING IT, OR REACHING IT ─────────────────────────────────────────
       *
       * `nominate-genesis-human` still carries the literal. `provision-tenant` no longer does: the
       * closed vocabulary moved to the tenant-provisioning authority and the ceremony re-exports the
       * constant rather than restating the string. That is the same strengthening this block already
       * records for the production root — one definition the database CHECK is mirrored against,
       * instead of two copies that have to be kept in agreement.
       *
       * So the assertion is "reaches the local root", satisfied either way, and never satisfied by a
       * ceremony that stopped declaring its provenance altogether.
       */
      assert.ok(
        source.includes("local-operator-ceremony") ||
          /TENANT_PROVISIONING_SOURCE_LOCAL_OPERATOR/.test(source),
        `${label} still names or reaches the local root`,
      );
    }

    /* NODE_ENV=production is refused by all five, unchanged. G4 relaxed nothing here. */
    for (const cli of [
      "scripts/tenant-provision.ts",
      "scripts/genesis-nominate.ts",
      "scripts/provider-connectivity.ts",
      "scripts/tenant-lifecycle.ts",
      "scripts/auth-dev-credential.ts",
    ]) {
      assert.match(
        codeOf(read(cli)),
        /NODE_ENV === "production"/,
        `${cli} must still refuse NODE_ENV=production`,
      );
    }

    /*
     * The LOCALITY fence: still present in all five, but reached two different ways after G4.
     *
     * The two ceremonies G4 deliberately did NOT make production-capable still call the released
     * guard directly. The three it did call it through the shared posture path, which applies the
     * SAME guard in local posture and its exact complement in production posture. Asserting the old
     * call site on all five would now be satisfied by an unused import — a grep passing while the
     * property rotted — so each is asserted where its guard actually lives.
     */
    /*
     * ── MOVED AT R2H, BY THE RULE THIS BLOCK ALREADY STATES ────────────────────────────────
     *
     * `provider-connectivity.ts` was in the local-only group because it was local-only. R2H makes
     * it production-capable through the same shared posture path, so its locality fence now lives
     * where the other production-capable ceremonies keep theirs. Asserting the direct call site on
     * it would from here on be satisfied by an unused import — the exact failure mode the comment
     * above warns about — so it moves groups rather than keeping a guard that no longer guards.
     *
     * Nothing is relaxed: the local branch still runs `assertLocalDatabaseUrl`, and the shared path
     * is asserted to contain it (and its production complement) below.
     */
    for (const cli of ["scripts/auth-dev-credential.ts"]) {
      assert.match(
        codeOf(read(cli)),
        /assertLocalDatabaseUrl/,
        `${cli} is local-only and must still call the local guard directly`,
      );
    }
    for (const cli of [
      "scripts/tenant-provision.ts",
      "scripts/genesis-nominate.ts",
      "scripts/tenant-lifecycle.ts",
      "scripts/provider-connectivity.ts",
    ]) {
      assert.match(
        codeOf(read(cli)),
        /preflightEnvironment\(posture, databaseUrl\)/,
        `${cli} must resolve locality through the shared posture path`,
      );
    }
    const sharedPath = codeOf(read("scripts/lib/ceremony-preflight.ts"));
    assert.match(
      sharedPath,
      /assertLocalDatabaseUrl\(trimmed\)/,
      "local posture still refuses a remote database",
    );
    assert.match(
      sharedPath,
      /assertNonLocalDatabaseUrl\(trimmed\)/,
      "production posture refuses a local one",
    );
  }

  /* ── Database-proved behaviour ───────────────────────────────────────────── */
  const harness = createDisposablePostgresHarness("hebun_g1_provenance");
  await harness.createDatabase();
  const db = new Client({ connectionString: harness.dbUrl });

  try {
    harness.migrateDatabase();
    await db.connect();

    /* The migration ledger is state-relative: the files, the journal and the applied rows agree,
     * and G1 is the latest entry. Never a hard-coded total. */
    {
      const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql"));
      const journal = JSON.parse(read(`${MIGRATIONS_DIR}/meta/_journal.json`)) as {
        entries: { tag: string }[];
      };
      const applied = await db.query<{ count: string }>(
        "select count(*)::text as count from drizzle.__drizzle_migrations",
      );
      assert.equal(files.length, journal.entries.length, "every migration file is journalled");
      assert.equal(
        Number(applied.rows[0]!.count),
        journal.entries.length,
        "every journalled migration applied",
      );
      /*
       * G1 IS JOURNALLED — not "is last". Last was only ever true until the next phase shipped, and
       * a later authorized migration is not a G1 regression.
       */
      const tags = journal.entries.map((e) => e.tag);
      assert.ok(tags.includes("20260818172455_production_provenance_vocabulary"), "G1 is journalled");
      assert.deepEqual(
        tags.filter((t) => t > "20260818172455_production_provenance_vocabulary"),
        [
          "20260819133901_g6d_answer_source_evidence",
          "20260822140116_i1_integration_connection_authority",
          "20260822195716_int2_integration_credential_authority",
          /* R2H — control_source, the column G1's sibling R5.1 designed and deferred. */
          "20260825080110_provider_control_source",
          /* KR-EXT1 — the Knowledge-owned external-system reference table. Additive: one
           * CREATE TABLE, two foreign keys, three indexes, zero DROP. */
          "20260826064423_kr_ext1_knowledge_external_references",
          /* AGENT-PROPOSAL-4B — agent-origination invocation provenance. Additive: one CREATE
           * TABLE, one nullable column on `heby_action_requests`, zero DROP, and deliberately no
           * foreign key on the causal link. */
          "20260828071500_ap4b_origination_invocation_provenance",
          "20260828173456_sia26_origination_agent_attribution",
          "20260828190630_sia3_agent_improvement_hypothesis",
          /* AMA-1 — the Agent Mandate Authority table. A declared later phase, not this one's. */
          "20260831110423_ama1_agent_mandate_authority",
    "20260831212454_osa1_department_structure_authority",
      /* WORK-1 — the Organizational Work Authority table. A declared later phase, not this one's. */
      "20260901122013_work1_organizational_work_authority",
      "20260901170404_osa3_departmental_placement",
      /* GIA-1 — the `record-work` mandate-scope CHECK. A declared later phase, not this one's. */
      "20260902115846_gia1_record_work_mandate_scope",
      /* WEV-1 — the `work_evidence_references` table. A declared later phase, not this one's. */
      "20260902183808_wev1_work_evidence_reference",
"20260902212106_pbga1_action_request_work_purpose",
      /* CGO-1 — the `content-draft` type and its destination. A declared later phase, not this one's. */
      "20260903093716_cgo1_content_draft_destination",
      /* TRH-10 — the `artifact-review` governance domain. A declared later phase, not this one's. */
      "20260905212157_trh10_artifact_review_domain",
      "20260906195534_trh19_agent_proposal_rationale",
      /* TRH-21 — the `provider_observations` table. A declared later phase, not this one's. */
      "20260907124912_trh21_provider_observation_history",
      /* TRH-23 — the `standing_observation_authorizations` table and the `standing-observation` governance domain. A declared later phase, not this one's. */
      "20260907202659_trh23_standing_observation_authorization",
      /* TRH-24 — machine observation provenance on `provider_observations`. A declared later phase, not this one's. */
      "20260908072926_trh24_machine_observation_provenance",
      /* SELF-SERVICE SIGNUP — `companies_provisioning_source_chk` widened to admit a THIRD root,
       * `self-service-signup`, so a tenant a visitor created stays distinguishable from one an
       * operator ceremony created. A declared later phase, not this one's. */
      "20260911200000_self_service_signup_provenance",
      /* RUNG 2 PREREQUISITE — `tenant_machine_execution_authorizations`, one additive table plus the
         `machine-execution` governance domain. A declared later phase, */
      "20260914120405_rung2_tenant_machine_execution_authorization",
      /* RUNG 2 — `standing_mutation_authorizations` plus the `standing-mutation` governance domain. */
      "20260915100638_rung2_standing_mutation_authorization",
      /* MEDIA-1 — `media_generation_invocations`, `media_assets` and the `media-asset-review` governance domain. */
      "20260917001519_media1_media_asset_authority",
      "20260917135027_media2a_live_image_transport", /* MV-0: declared later phases — MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 (two), MEDIA-SUPPLIED. */ "20260918105811_media5_reference_edit_lineage", "20260922181241_contentcompose1_selected_media", "20260923071401_tenantarm1_tenant_external_send_authorization", "20260924133417_publish0_recipientless_attempts", "20260924173451_publish0_derived_media", "20260925055841_media_supplied_origin", "20260926083521_mv2_media_video_kind", "20260926140423_mv4_async_generation_lifecycle", "20260926145724_mv5_video_derivation", /* MV-6 */ "20260927064103_mv6_higgsfield_failure_codes", /* SUITE-RECOVERY-1 B3: migrations 68–78, each a declared later phase — YOUTUBE-WRITE-2, SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1, KT-3, EXTERNAL-AI-DATA-USE-1A, SCI-2A, SCI-2B, AP-1, AP-4A, L-1b, D1 work-planning, WORK-UPDATE V1. */ "20260928084834_youtube_write2_recipientless_kind", "20260929134334_supplied_media_account_provenance", "20261003074659_knowledge_public_use_domain", "20261004073713_external_ai_data_use_authority", "20261006111812_sci2a_knowledge_version_immutability", "20261006175909_sci2b_knowledge_integrity_at_insert", "20261007064348_ap1_agent_name_in_service_uniqueness", "20261007175237_ap4a_work_domain_foundation", "20261008143657_l1b_agent_lifecycle_domain", "20261013113340_eai_work_planning_purpose", "20261014042643_work_update_v1_mandate_scope", /* PLAN-FOLLOW-UP-REFERENCE-V1 — a declared later phase. */ "20261020170430_plan_follow_up_source_work", /* PLAN-STEP-IDEMPOTENCY-1 — one open proposal per AI plan step on action requests. A declared later phase. */ "20261022003246_plan_step_idempotency", /* AUTH-EMAIL-OWNERSHIP-1 — the email ownership challenge table and the two identity proof columns. A declared later phase. */ "20261024105301_auth_email_ownership", /* RA-AUTH-1 — the `prepare-research` preparation kind joins the mandate scope CHECK and `research-report` joins `work_artifact_type`; additive. A declared later phase. */ "20261028183456_ra_auth_1_research_preparation", /* RA-EAI-1 — `tenant_ai_data_use_scopes_purpose_chk` gains `research`; additive. A declared later phase. */ "20261029090953_ra_eai_1_research_purpose", /* V1-STAGE-2 — content publication schedules (one additive table). A declared later phase. */ "20261109131304_v1_content_publication_intent", "20261109142723_v1_support_tickets", "20261110151557_p4_operator_mfa", "20261111140821_p5_byok_attribution_and_attestation", "20261115064039_p6_2_standing_research_authorization", "20261115142234_p6_3_web_search_data_class", "20261115183900_p6_4_scheduled_research_runs", /* P1 COMMERCIAL-ACTIVATION — billing tables and the plan CHECK; a declared later phase. */ "20261116135716_commercial_billing", "20261123113927_p5_2_agent_mandate_data_class", "20261124092543_p5_5_standing_agent_task", /* ACTIVATION-1 — the password-reset challenge purpose; a declared later phase. */ "20261124191852_activation_1_password_reset", /* AGENT-TASK-GRANT-1 — a person's data permission for one agent on one work item; a declared later phase. */ "20261227101623_agent_task_grant_1", /* HEBY-COORDINATOR-1 — approved plans and their steps. A declared later phase. */ "20261228110834_heby_coordinator_1", /* T2A-RESUME-1 — one table of sealed, temporary drafts. A declared later phase. */ "20270102105742_t2a_resume_1",
        ],
        "and what follows it is a declared later phase",
      );
    }

    /* Both CHECKs exist and name both roots, read from the catalog rather than the file. */
    {
      const { rows } = await db.query<{ conname: string; def: string }>(
        `select conname, pg_get_constraintdef(oid) as def from pg_constraint
          where conname in ('companies_provisioning_source_chk','genesis_nominations_source_chk')`,
      );
      assert.equal(rows.length, 2, "both provenance CHECKs survive the migration");
      for (const row of rows) {
        assert.ok(row.def.includes("local-operator-ceremony"), `${row.conname} keeps the local root`);
        assert.ok(
          row.def.includes("production-operator-ceremony"),
          `${row.conname} admits the production root`,
        );
      }
    }

    /* ── Test 1 + 2: both roots accepted on companies ─────────────────────── */
    assert.equal(
      await tryCompanySource(db, COMPANY_PROVISIONING_SOURCE_LOCAL_OPERATOR),
      null,
      "the local root must still be accepted",
    );
    assert.equal(
      await tryCompanySource(db, COMPANY_PROVISIONING_SOURCE_PRODUCTION_OPERATOR),
      null,
      "the production root must be accepted",
    );
    /* NULL still means "no ceremony provenance exists". */
    assert.equal(await tryCompanySource(db, null), null, "NULL remains legal and meaningful");

    /* ── Test 4: an unknown root is refused by PostgreSQL, not by TypeScript ─ */
    for (const rogue of [
      "platform-admin",
      "production-operator",
      "PRODUCTION-OPERATOR-CEREMONY",
      "staging-operator-ceremony",
      "",
    ]) {
      const error = await tryCompanySource(db, rogue);
      assert.ok(error, `an unknown root (${JSON.stringify(rogue)}) must be refused`);
      assert.match(
        error,
        /companies_provisioning_source_chk/,
        "the refusal must come from the CHECK, not from something incidental",
      );
    }

    /* ── Test 3 + 5: genesis_nominations vocabulary and NOT NULL ──────────── */
    {
      /* Asserted against the column and its CHECK directly: a full nomination row needs a
       * membership, which needs Governance, which needs a nomination — the R4A bootstrap cycle. The
       * constraint is what G1 changed, so the constraint is what is proved. */
      const nullable = await db.query<{ is_nullable: string }>(
        `select is_nullable from information_schema.columns
          where table_name='genesis_nominations' and column_name='nomination_source'`,
      );
      assert.equal(nullable.rows[0]!.is_nullable, "NO", "nomination_source stays NOT NULL");

      const def = (
        await db.query<{ def: string }>(
          `select pg_get_constraintdef(oid) as def from pg_constraint
            where conname='genesis_nominations_source_chk'`,
        )
      ).rows[0]!.def;
      /* No NULL escape was introduced while widening — the CHECK still tests equality only. */
      assert.ok(!/IS NULL/i.test(def), "the genesis CHECK must not gain a NULL allowance");

      /* And the CHECK itself accepts exactly the two roots and nothing else. */
      const probe = async (value: string | null): Promise<boolean> => {
        const { rows } = await db.query<{ ok: boolean | null }>(
          `select (${def.replace(/^CHECK\s*/i, "")}) as ok
             from (select $1::varchar as nomination_source) as genesis_nominations`,
          [value],
        );
        return rows[0]!.ok === true;
      };
      assert.equal(await probe(GENESIS_NOMINATION_SOURCE_LOCAL_OPERATOR), true);
      assert.equal(await probe(GENESIS_NOMINATION_SOURCE_PRODUCTION_OPERATOR), true);
      assert.equal(await probe("platform-admin"), false);
      assert.equal(await probe(null), false, "NULL does not satisfy the CHECK either");

      /* ── BITE-PROOF B: the probe's `false` means the CHECK refused, not that the harness
       * always refuses. Evaluated against a deliberately permissive predicate it must return
       * true for the very values it just rejected — otherwise the four assertions above prove
       * nothing about the constraint. */
      const permissive = async (value: string | null): Promise<boolean> => {
        const { rows } = await db.query<{ ok: boolean | null }>(
          "select (nomination_source is not null or nomination_source is null) as ok" +
            " from (select $1::varchar as nomination_source) as genesis_nominations",
          [value],
        );
        return rows[0]!.ok === true;
      };
      assert.equal(
        await permissive("platform-admin"),
        true,
        "BITE-PROOF FAILED: the probe cannot return true, so its false results were vacuous",
      );
      assert.equal(await permissive(null), true, "and NULL too, under a predicate that allows it");
    }

    /* ── Test 6: pre-existing NULL rows are preserved, never backfilled ────── */
    {
      await db.query(
        `insert into companies (id, name, slug, plan)
         values (gen_random_uuid(), 'pre-existing', 'pre-existing-row', 'free')`,
      );
      const { rows } = await db.query<{ count: string }>(
        "select count(*)::text as count from companies where provisioning_source is null",
      );
      assert.ok(Number(rows[0]!.count) >= 1, "a company may still carry no provenance at all");
    }

    /* ── Test 11 + 12: no audit row, no provider state change ─────────────── */
    {
      const audit = await db.query<{ count: string }>(
        "select count(*)::text as count from audit_log",
      );
      assert.equal(Number(audit.rows[0]!.count), 0, "G1 writes no audit_log row");
      const provider = await db.query<{ count: string }>(
        "select count(*)::text as count from provider_connectivity_controls",
      );
      assert.equal(Number(provider.rows[0]!.count), 0, "G1 creates no provider control row");
    }

    /* ── BITE-PROOF A: the rejection test depends on the CHECK ─────────────── */
    {
      await db.query(
        'alter table companies drop constraint "companies_provisioning_source_chk"',
      );
      const error = await tryCompanySource(db, "platform-admin");
      assert.equal(
        error,
        null,
        "BITE-PROOF FAILED: an unknown root was still refused with the CHECK dropped, so the " +
          "rejection above was proving something other than the constraint",
      );
      /* The row that just got in is itself proof the constraint was gone: re-adding the CHECK
       * fails while it exists ("is violated by some row"). Remove it, then restore. */
      const removed = await db.query(
        "delete from companies where provisioning_source = 'platform-admin'",
      );
      assert.equal(removed.rowCount, 1, "exactly the rogue row entered while the CHECK was absent");
      /* Restore it exactly as the migration writes it, and confirm the bite returns. */
      await db.query(
        `alter table companies add constraint "companies_provisioning_source_chk"
           check ("companies"."provisioning_source" is null
                  or "companies"."provisioning_source" = 'local-operator-ceremony'
                  or "companies"."provisioning_source" = 'production-operator-ceremony')`,
      );
      assert.match(
        (await tryCompanySource(db, "platform-admin")) ?? "",
        /companies_provisioning_source_chk/,
        "the CHECK must bite again once restored",
      );
    }

    console.log("G1 provenance vocabulary: all assertions passed.");
  } finally {
    await db.end().catch(() => undefined);
    await harness.dropDatabase();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
