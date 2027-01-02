/*
 * G5A.1 — BOOTSTRAP CREDENTIAL RECOVERY BOUNDARIES (structural, no DB, no network).
 *
 * THE SUCCESS CONDITION THIS FILE PROVES:
 *
 *   "Recovery cannot choose whom it acts on, cannot outlive the bootstrap window, owns no
 *    credential SQL and no cryptography, cannot be reached from the product, and adds no schema."
 *
 * Assertions run over comment-stripped source, and anything about a secret is asserted over source
 * with STRING LITERALS STRIPPED — G5A learned four times that prose, refusal reasons and denials
 * are made of the same words as the things they forbid.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import {
  MIN_RECOVERY_PASSWORD_LENGTH,
  RECOVERY_LOCK_MODE,
  RECOVERY_REVOCATION_REASON,
} from "../../scripts/lib/recover-bootstrap-credential";
import { MIN_ENROLLMENT_PASSWORD_LENGTH } from "../../src/features/identity-enrollment/contracts";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(path.join(ROOT, p), "utf8");
const codeOf = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const stripStrings = (source: string): string =>
  source
    .replace(/`(?:[^`\\]|\\.)*`/g, "``")
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''");
const collect = (dir: string): string[] =>
  readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = path.join(dir, e.name);
    return e.isDirectory()
      ? e.name === "migrations"
        ? []
        : collect(rel)
      : /\.tsx?$/.test(e.name)
        ? [rel]
        : [];
  });

const CORE = codeOf(read("scripts/lib/recover-bootstrap-credential.ts"));
const CLI = codeOf(read("scripts/recover-bootstrap-credential.ts"));
const BOTH = `${CORE}\n${CLI}`;
const AUTHORITY = codeOf(read("src/features/auth-runtime/credential-repository.server.ts"));
const SRC_FILES = collect("src");

/* ═══════════════════════════════════════════════════════════════════════════
 * 1. IT IS NOT A CREDENTIAL AUTHORITY.
 * ═════════════════════════════════════════════════════════════════════════ */
function notAnAuthority(): void {
  /* No credential SQL, no builder call, no cryptography, in either ceremony file. */
  for (const forbidden of [
    "insert into",
    ".insert(",
    ".values(",
    "update auth_credentials",
    ".update(",
    "delete from",
    "on conflict",
    "hashPassword",
    "verifyPassword",
    "scrypt",
    "secretHash",
    "secret_hash",
    "salt",
    "insertPasswordCredential",
  ]) {
    assert.ok(
      !BOTH.toLowerCase().includes(forbidden.toLowerCase()),
      `recovery must not contain ${forbidden.trim()} — Credential authority owns it`,
    );
  }

  /* It calls exactly one credential primitive, and that primitive lives in the authority. */
  assert.match(
    CORE,
    /replacePasswordCredential\(\s*tx,\s*human\.authIdentityId,\s*input\.password,/,
    "Credential authority performs the replacement, inside the caller's transaction",
  );
  assert.match(
    AUTHORITY,
    /export async function replacePasswordCredential/,
    "the replacement primitive belongs to the credential repository",
  );

  /* And there is still exactly ONE module under src/ that writes auth_credentials. */
  const writers = SRC_FILES.filter((f) =>
    /\.(insert|update)\(authCredentials\)/.test(codeOf(read(f))),
  );
  assert.deepEqual(
    writers,
    ["src/features/auth-runtime/credential-repository.server.ts"],
    "no second credential repository was created",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 2. THE TRANSITION IS REVOKE-THEN-INSERT, DERIVED FROM THE INDEX.
 * ═════════════════════════════════════════════════════════════════════════ */
function transition(): void {
  const body = AUTHORITY.slice(AUTHORITY.indexOf("export async function replacePasswordCredential"));
  const revokeAt = body.indexOf('status: "revoked"');
  const insertAt = body.indexOf("insertPasswordCredential(");
  assert.ok(revokeAt > 0, "the old credential is revoked");
  assert.ok(insertAt > revokeAt, "…BEFORE the replacement is written — the partial index demands it");

  /*
   * Not an update in place, not a delete. The record that a credential existed survives.
   *
   * Scoped to the UPDATE statement itself. A `/set\(\{[\s\S]*?secretHash/` version spanned the whole
   * function and matched the `secretHash` in the INSERT's arguments — an unscoped regex reading two
   * different statements as one.
   */
  assert.ok(!/delete/i.test(body), "the old credential is never deleted");
  const updateStatement = body.slice(
    body.indexOf(".update(authCredentials)"),
    body.indexOf(".where("),
  );
  assert.ok(updateStatement.length > 0, "the update statement must be findable");
  for (const forbidden of ["secretHash", "salt", "algorithm", "params", "authIdentityId"]) {
    assert.ok(
      !updateStatement.includes(forbidden),
      `the revoke must not touch ${forbidden} — it changes status, not the secret`,
    );
  }
  /* `[,:]` because `revocationReason` is written as a shorthand property, with no colon. */
  const setBlock = updateStatement.slice(updateStatement.indexOf(".set({"));
  assert.deepEqual(
    [...setBlock.matchAll(/^\s+(\w+)\s*[,:]/gm)].map((m) => m[1]!).sort(),
    ["revocationReason", "revokedAt", "status", "updatedAt"],
    "the revoke sets exactly four columns",
  );

  /* Scoped so it can only ever touch the one row the partial index permits to be active. */
  for (const clause of [
    "eq(authCredentials.authIdentityId, authIdentityId)",
    'eq(authCredentials.credentialType, "password")',
    'eq(authCredentials.status, "active")',
  ]) {
    assert.ok(body.includes(clause), `the revoke must be scoped by ${clause}`);
  }

  /* A non-blank reason is written, because the schema requires one. */
  assert.match(body, /revocationReason,/, "the revocation carries its reason");
  assert.ok(RECOVERY_REVOCATION_REASON.trim().length > 0);

  /* Derivation happens BEFORE the revoke: a hash failure must not strand the human. */
  assert.ok(
    body.indexOf("hashPassword(password)") < revokeAt,
    "the password is derived before anything is revoked",
  );

  /* No actor is named on the revoked row. */
  for (const forbidden of ["revokedBy", "revoked_by", "actorId", "actorType"]) {
    assert.ok(!body.includes(forbidden), `the revoke must not name ${forbidden}`);
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 3. THE BOOTSTRAP WINDOW, AND ITS CLOSURE CONDITION.
 * ═════════════════════════════════════════════════════════════════════════ */
function window(): void {
  /* Two predicates, both read from the database, neither from configuration. */
  assert.match(CORE, /select count\(\*\)::int from users/, "the window counts humans");
  assert.match(CORE, /select count\(\*\)::int from companies/, "…and organizations");
  assert.match(CORE, /companyCount > 0/, "one company closes the window");
  assert.match(CORE, /humanCount === 0/, "no human means nothing to recover");
  assert.match(CORE, /humanCount > 1/, "more than one human is unanswerable");

  /* The window is state, not a flag. There is no override anywhere in this phase. */
  const envReads = [...CLI.matchAll(/process\.env\.([A-Z_]+)/g)].map((m) => m[1]!);
  assert.deepEqual(
    [...new Set(envReads)].sort(),
    ["DATABASE_URL", "NODE_ENV"],
    "no environment variable may open, widen or reopen the window",
  );
  assert.ok(!CORE.includes("process.env"), "the ceremony core reads no environment at all");
  for (const forbidden of ["force", "override", "ignoreWindow", "allowAfter", "skipGuard"]) {
    assert.ok(
      !BOTH.toLowerCase().includes(forbidden.toLowerCase()),
      `there is no ${forbidden} — the window closes permanently`,
    );
  }

  /* Closure is checked FIRST, so "an organization exists" is the answer an operator sees. */
  const resolveBody = CORE.slice(CORE.indexOf("export async function resolveRecoveryEligibility"));
  assert.ok(
    resolveBody.indexOf("companyCount > 0") < resolveBody.indexOf("humanCount === 0"),
    "a closed window is reported as closed even when the human count is also wrong",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 4. THE HUMAN IS RESOLVED, NEVER SELECTED.
 * ═════════════════════════════════════════════════════════════════════════ */
function noTargeting(): void {
  /* The CLI takes no arguments at all. */
  assert.ok(!CLI.includes("process.argv"), "recovery takes no arguments — there is nothing to choose");

  /*
   * The resolution accepts nothing to resolve WITH.
   *
   * Asserted as the absence of any injected value — a bind placeholder or a template hole — rather
   * than as forbidden SQL text. An `"id ="` substring version failed on the join condition
   * `i.user_id = u.id`, which is the query's own structure and not a caller's input.
   */
  const resolveQuery = CORE.slice(CORE.indexOf("select u.id as user_id"), CORE.indexOf("limit 1"));
  assert.ok(resolveQuery.length > 0, "the resolution query must be findable");
  for (const forbidden of ["$1", "$2", "${", "+ "]) {
    assert.ok(
      !resolveQuery.includes(forbidden),
      `the resolution must carry no ${forbidden} — it reads the only row that exists`,
    );
  }
  /* And the function it lives in takes a reader, and nothing that could name a human. */
  const signature = read("scripts/lib/recover-bootstrap-credential.ts").match(
    /export async function resolveRecoveryEligibility\([\s\S]*?\): Promise<RecoveryEligibility>/,
  )?.[0];
  assert.ok(signature, "the resolution signature must be findable");
  assert.deepEqual(
    [...signature!.matchAll(/(\w+):\s*Pick</g)].map((m) => m[1]!),
    ["reader"],
    "one parameter, and it is a database reader",
  );
  for (const forbidden of ["email", "userId", "identityId", "id:"]) {
    assert.ok(!signature!.includes(forbidden), `the resolution must not take ${forbidden}`);
  }

  /* The input can express a password and a CONFIRMATION, and nothing else. */
  const input = read("scripts/lib/recover-bootstrap-credential.ts").match(
    /export interface RecoverBootstrapCredentialInput \{[\s\S]*?\n\}/,
  )?.[0];
  assert.ok(input, "the input interface must exist");
  assert.deepEqual(
    [...input!.matchAll(/readonly (\w+)\??:/g)].map((m) => m[1]!).sort(),
    ["confirmEmail", "password"],
    "two fields, and no third",
  );
  for (const forbidden of ["userId", "authIdentityId", "targetEmail", "tenantId", "roleId"]) {
    assert.doesNotMatch(
      input!,
      new RegExp(`\\b${forbidden}\\b`, "i"),
      `the input must not be able to select ${forbidden}`,
    );
  }

  /*
   * `confirmEmail` is COMPARED, never used to look anything up. Asserted as the shape of its only
   * use: an equality against the human the database already resolved.
   */
  const uses = [...CORE.matchAll(/confirmEmail/g)];
  assert.ok(uses.length >= 2, "confirmEmail is used");
  assert.match(
    CORE,
    /typed !== human\.email\.trim\(\)\.toLowerCase\(\)/,
    "the confirmation is compared against the resolved human, never queried with",
  );
  assert.ok(
    !/where[\s\S]{0,120}confirmEmail/i.test(CORE),
    "confirmEmail must never reach a predicate",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 5. ONE-AT-A-TIME: the lock, its level, and its position.
 * ═════════════════════════════════════════════════════════════════════════ */
function serialization(): void {
  const body = CORE.slice(CORE.indexOf("export async function recoverBootstrapCredential"));
  const txAt = body.indexOf("db.transaction");
  const lockAt = body.indexOf("lock table auth_credentials");
  const resolveAt = body.indexOf("resolveRecoveryEligibility(tx)");
  const writeAt = body.indexOf("replacePasswordCredential(");

  assert.ok(txAt > 0, "one transaction");
  assert.ok(lockAt > txAt, "the lock is inside it");
  assert.ok(resolveAt > lockAt, "the window is re-resolved AFTER the lock, never before");
  assert.ok(writeAt > resolveAt, "the write follows the proven window");

  assert.equal(RECOVERY_LOCK_MODE, "share row exclusive");
  assert.match(CORE, /lock table auth_credentials in \$\{RECOVERY_LOCK_MODE\} mode/);
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 6. SECRET CONFINEMENT — over STRING-STRIPPED source.
 * ═════════════════════════════════════════════════════════════════════════ */
function secrets(): void {
  const cliCode = stripStrings(CLI);
  const coreCode = stripStrings(CORE);

  /* Never from argv, never from the environment, never from or to a file. */
  assert.ok(!cliCode.includes("process.argv"), "the password cannot arrive in argv");
  const envReads = [...cliCode.matchAll(/process\.env\.([A-Z_]+)/g)].map((m) => m[1]!);
  assert.deepEqual([...new Set(envReads)].sort(), ["DATABASE_URL", "NODE_ENV"]);
  for (const forbidden of ["readFileSync", "writeFileSync", "appendFileSync", "createWriteStream"]) {
    assert.ok(!BOTH.includes(forbidden), `recovery must not use ${forbidden}`);
  }

  /* Hidden, on a real TTY, entered twice. */
  assert.match(CLI, /_writeToOutput/, "the password prompt suppresses echo");
  assert.match(CLI, /isTTY/, "a piped password is refused");
  assert.equal((CLI.match(/promptHidden\(/g) ?? []).length, 3, "declared once, called twice");
  assert.match(CLI, /password !== passwordAgain/, "confirmed by retyping");

  /* The VARIABLE never reaches an output sink or a returned value. */
  for (const sink of ["console.log", "console.error", "process.stdout.write", "process.stderr.write"]) {
    for (const [, args] of cliCode.matchAll(
      new RegExp(`${sink.replace(".", "\\.")}\\(([^;]*)\\)`, "g"),
    )) {
      assert.ok(
        !/\b(password|passwordAgain)\b/.test(args ?? ""),
        `${sink} must never receive the password variable`,
      );
    }
  }
  assert.ok(cliCode.includes("console.log("), "the string-stripper kept the call sites");
  assert.ok(!/return[^;]*\bpassword\b/.test(coreCode), "the ceremony never returns the plaintext");

  /* The declared success shape carries ids and a count — never a secret. */
  const outcome = read("scripts/lib/recover-bootstrap-credential.ts").match(
    /export type RecoveryOutcome =[\s\S]*?\n  \| \{ readonly status: "refused"[^\n]*\n/,
  )?.[0];
  assert.ok(outcome, "the outcome type must be findable");
  assert.ok(!/\bpassword\b/.test(stripStrings(outcome!)), "the success value carries no password");

  /* Only the message escapes an error — never a frame that could hold the plaintext. */
  assert.match(CLI, /fail\(error instanceof Error \? error\.message : String\(error\)\)/);

  /* The floor is the product's, imported rather than restated. */
  assert.equal(MIN_RECOVERY_PASSWORD_LENGTH, MIN_ENROLLMENT_PASSWORD_LENGTH);
  assert.equal(MIN_RECOVERY_PASSWORD_LENGTH, 12);
  assert.ok(
    !/MIN_RECOVERY_PASSWORD_LENGTH = \d/.test(CORE),
    "the floor is derived from the enrollment contract, never restated as a number",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 7. NO ORGANIZATIONAL OR IDENTITY SIDE EFFECT.
 * ═════════════════════════════════════════════════════════════════════════ */
function noSideEffects(): void {
  for (const forbidden of [
    "insertLocalIdentity",
    "bootstrapFirstHuman",
    "provisionTenant",
    "nominateGenesisHuman",
    "memberships",
    "roles",
    "invitations",
    "genesis_nominations",
    "governance_sessions",
    "decision_records",
    "audit_log",
    "provider_connectivity_controls",
    "director_enabled",
    "knowledge_nodes",
    "user_session_contexts",
    "issueLocalSession",
    "setSessionCookie",
    "authIdentities",
    "users.email",
  ]) {
    assert.ok(!CORE.includes(forbidden), `recovery must not reference ${forbidden}`);
  }
  /* It reads `users` and `companies` for the window, and nothing else touches them. */
  assert.ok(
    !/update\s+users|update\s+companies|insert\s+into\s+users/i.test(BOTH),
    "the window predicate reads; it never writes",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 8. POSSESSION AND TARGET BINDING ARE G4'S.
 * ═════════════════════════════════════════════════════════════════════════ */
function possession(): void {
  assert.match(CLI, /resolveCeremonyPosture\(process\.env\)/);
  assert.match(CLI, /preflightEnvironment\(posture, databaseUrl\)/);
  assert.match(CLI, /preflight\(probe, environment\.posture,/);
  assert.match(CLI, /NODE_ENV === "production"/, "the runtime fence is unchanged");
  assert.match(CLI, /createControlPlaneDb\(databaseUrl!\)/, "reachability stays a separate guard");

  for (const forbidden of [
    "pg_control_system",
    "system_identifier",
    "assertLocalDatabaseUrl",
    "assertNonLocalDatabaseUrl",
    "HEBUN_PRODUCTION_TARGET",
    "HEBUN_RECOVERY",
  ]) {
    assert.ok(!BOTH.includes(forbidden), `recovery must not re-implement ${forbidden}`);
  }

  /*
   * Target binding is proved BEFORE the window is even read — asserted inside `main()`.
   *
   * `resolveRecoveryEligibility` also appears in the import block at the top of the file, so a
   * module-wide `indexOf` puts it first and the assertion can never pass. Third time this repo has
   * hit that shape; the answer is always to scope the search to the body that runs.
   */
  const MAIN_BODY = CLI.slice(CLI.indexOf("async function main("));
  assert.ok(MAIN_BODY.length > 0, "main() must be findable");
  assert.ok(
    MAIN_BODY.indexOf("preflight(probe") < MAIN_BODY.indexOf("resolveRecoveryEligibility(handle.db)"),
    "a wrong target refuses before any credential state is read",
  );
  /* …and the posture is resolved before the target probe is even opened. */
  assert.ok(
    MAIN_BODY.indexOf("resolveCeremonyPosture") < MAIN_BODY.indexOf("preflight(probe"),
    "a malformed posture refuses before a connection is spent",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 9. CONTAINMENT — src/, routes and Heby cannot reach it.
 * ═════════════════════════════════════════════════════════════════════════ */
function containment(): void {
  const SRC_CODE = SRC_FILES.map((f) => codeOf(read(f))).join("\n");

  const importers = SRC_FILES.filter((f) =>
    /(?:from|require\()\s*["'][^"'\n]*scripts\//.test(codeOf(read(f))),
  );
  assert.deepEqual(importers, [], "no file under src may import anything under scripts/");
  assert.ok(!/import\s*\(\s*["'][^"'\n]*scripts\//.test(SRC_CODE), "no dynamic import either");

  for (const name of [
    "recoverBootstrapCredential",
    "recover-bootstrap-credential",
    "resolveRecoveryEligibility",
    "RECOVERY_LOCK_MODE",
  ]) {
    assert.deepEqual(
      SRC_FILES.filter((f) => codeOf(read(f)).includes(name)),
      [],
      `no file under src may name ${name}`,
    );
  }

  /* The new AUTHORITY primitive exists in src — and no product surface calls it. */
  const callers = SRC_FILES.filter(
    (f) =>
      f !== "src/features/auth-runtime/credential-repository.server.ts" &&
      codeOf(read(f)).includes("replacePasswordCredential"),
  );
  /*
   * ACTIVATION-1 — ONE NAMED EXCEPTION (Director-approved delivery, 2026-11-24): the email reset
   * authority replaces a password, and only inside `confirmPasswordReset`, after the mailed link was
   * consumed in the same transaction. Any other caller, or a second call site, still fails here.
   */
  const RESET_AUTHORITY = "src/features/auth-email-ownership/email-verification.server.ts";
  assert.deepEqual(callers, [RESET_AUTHORITY], "only the email reset authority may call the replacement primitive");
  const reset = codeOf(read(RESET_AUTHORITY));
  assert.equal(reset.split("replacePasswordCredential(").length - 1, 1, "and it calls it at exactly one site");
  const confirmBody = reset.slice(reset.indexOf("export async function confirmPasswordReset"));
  assert.ok(confirmBody.includes("replacePasswordCredential("), "that site is inside confirmPasswordReset");
  assert.ok(
    confirmBody.indexOf("if (consumed.length !== 1)") !== -1 &&
      confirmBody.indexOf("if (consumed.length !== 1)") < confirmBody.indexOf("replacePasswordCredential("),
    "and runs only after the link was consumed",
  );

  const routes = collect("src/app").filter((f) => /(^|\/)route\.tsx?$/.test(f));
  for (const route of routes) {
    assert.ok(!codeOf(read(route)).includes("scripts/"), `${route} must not reach scripts/`);
  }
  for (const f of SRC_FILES.filter((f) => f.includes("heby"))) {
    for (const forbidden of ["replacePasswordCredential", "recoverBootstrapCredential", "revokeCredential"]) {
      assert.ok(!codeOf(read(f)).includes(forbidden), `${f} must not reach ${forbidden}`);
    }
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 10. NO SCHEMA, AND NOTHING RELEASED WAS CHANGED.
 * ═════════════════════════════════════════════════════════════════════════ */
function noSchema(): void {
  /* Phase-relative: G5A.1's claim is about G5A.1. See tests/authentication-schema/migration.ts. */
  const files = readdirSync(path.join(ROOT, "src/db/migrations")).filter((f) => f.endsWith(".sql"));
  const G5A1_BOUNDARY = "20260818172455_production_provenance_vocabulary.sql";
  assert.ok(files.includes(G5A1_BOUNDARY), "the migration G5A.1 inherited is intact");
  assert.deepEqual(
    files.filter((f) => f > G5A1_BOUNDARY).sort(),
    ["20260819133901_g6d_answer_source_evidence.sql", "20260822140116_i1_integration_connection_authority.sql", "20260822195716_int2_integration_credential_authority.sql",
      /* R2H — control_source: the column R5.1 designed and deferred. */
      "20260825080110_provider_control_source.sql",
      /* KR-EXT1 — the Knowledge-owned external-system reference table. Additive: one CREATE TABLE,
       * two foreign keys and three indexes, zero DROP, `knowledge_nodes` untouched. */
      "20260826064423_kr_ext1_knowledge_external_references.sql",
      "20260828071500_ap4b_origination_invocation_provenance.sql",
      "20260828173456_sia26_origination_agent_attribution.sql",
      "20260828190630_sia3_agent_improvement_hypothesis.sql",
      /* AMA-1 — the Agent Mandate Authority table. A declared later phase, not this one's. */
      "20260831110423_ama1_agent_mandate_authority.sql",
      /* OSA-1 — the departments additive hardening. A declared later phase, not this one's. */
      "20260831212454_osa1_department_structure_authority.sql",
      /* WORK-1 — the Organizational Work Authority table. A declared later phase, not this one's. */
      "20260901122013_work1_organizational_work_authority.sql",
      "20260901170404_osa3_departmental_placement.sql",
      /* GIA-1 — the `record-work` mandate-scope CHECK. A declared later phase, not this one's. */
      "20260902115846_gia1_record_work_mandate_scope.sql",
      /* WEV-1 — the `work_evidence_references` table. A declared later phase, not this one's. */
      "20260902183808_wev1_work_evidence_reference.sql",
      "20260902212106_pbga1_action_request_work_purpose.sql",
      "20260903093716_cgo1_content_draft_destination.sql",
      "20260905212157_trh10_artifact_review_domain.sql",
      "20260906195534_trh19_agent_proposal_rationale.sql",
      /* TRH-21 — the `provider_observations` table. A declared later phase, not this one's. */
      "20260907124912_trh21_provider_observation_history.sql",
      /* TRH-23 — the `standing_observation_authorizations` table and the `standing-observation` governance domain. A declared later phase, not this one's. */
      "20260907202659_trh23_standing_observation_authorization.sql",
      /* TRH-24 — machine observation provenance on `provider_observations`. A declared later phase, not this one's. */
      "20260908072926_trh24_machine_observation_provenance.sql",
      /* SELF-SERVICE SIGNUP — the third provisioning root. A declared later phase, not this one's. */
      "20260911200000_self_service_signup_provenance.sql",
      /* RUNG 2 PREREQUISITE — `tenant_machine_execution_authorizations`, one additive table plus the
         `machine-execution` governance domain. A declared later phase, */
      "20260914120405_rung2_tenant_machine_execution_authorization.sql", "20260915100638_rung2_standing_mutation_authorization.sql", "20260917001519_media1_media_asset_authority.sql", "20260917135027_media2a_live_image_transport.sql", /* MV-0: declared later phases — MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 (two), MEDIA-SUPPLIED. */ "20260918105811_media5_reference_edit_lineage.sql", "20260922181241_contentcompose1_selected_media.sql", "20260923071401_tenantarm1_tenant_external_send_authorization.sql", "20260924133417_publish0_recipientless_attempts.sql", "20260924173451_publish0_derived_media.sql", "20260925055841_media_supplied_origin.sql", "20260926083521_mv2_media_video_kind.sql", "20260926140423_mv4_async_generation_lifecycle.sql", "20260926145724_mv5_video_derivation.sql", /* MV-6 */ "20260927064103_mv6_higgsfield_failure_codes.sql", /* SUITE-RECOVERY-1 B3: migrations 68–78, each a declared later phase — YOUTUBE-WRITE-2, SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1, KT-3, EXTERNAL-AI-DATA-USE-1A, SCI-2A, SCI-2B, AP-1, AP-4A, L-1b, D1 work-planning, WORK-UPDATE V1. */ "20260928084834_youtube_write2_recipientless_kind.sql", "20260929134334_supplied_media_account_provenance.sql", "20261003074659_knowledge_public_use_domain.sql", "20261004073713_external_ai_data_use_authority.sql", "20261006111812_sci2a_knowledge_version_immutability.sql", "20261006175909_sci2b_knowledge_integrity_at_insert.sql", "20261007064348_ap1_agent_name_in_service_uniqueness.sql", "20261007175237_ap4a_work_domain_foundation.sql", "20261008143657_l1b_agent_lifecycle_domain.sql", "20261013113340_eai_work_planning_purpose.sql", "20261014042643_work_update_v1_mandate_scope.sql", /* PLAN-FOLLOW-UP-REFERENCE-V1 — a declared later phase. */ "20261020170430_plan_follow_up_source_work.sql", /* PLAN-STEP-IDEMPOTENCY-1 — one open proposal per AI plan step on action requests. A declared later phase. */ "20261022003246_plan_step_idempotency.sql", /* AUTH-EMAIL-OWNERSHIP-1 — the email ownership challenge table and the two identity proof columns. A declared later phase. */ "20261024105301_auth_email_ownership.sql", /* RA-AUTH-1 — the `prepare-research` preparation kind joins the mandate scope CHECK and `research-report` joins `work_artifact_type`; additive. A declared later phase. */ "20261028183456_ra_auth_1_research_preparation.sql", /* RA-EAI-1 — `tenant_ai_data_use_scopes_purpose_chk` gains `research`; additive. A declared later phase. */ "20261029090953_ra_eai_1_research_purpose.sql", /* V1-STAGE-2 — content publication schedules (one additive table). A declared later phase. */ "20261109131304_v1_content_publication_intent.sql", "20261109142723_v1_support_tickets.sql", "20261110151557_p4_operator_mfa.sql", "20261111140821_p5_byok_attribution_and_attestation.sql", "20261115064039_p6_2_standing_research_authorization.sql", "20261115142234_p6_3_web_search_data_class.sql", "20261115183900_p6_4_scheduled_research_runs.sql", /* P1 COMMERCIAL-ACTIVATION — billing tables and the plan CHECK; a declared later phase. */ "20261116135716_commercial_billing.sql", "20261123113927_p5_2_agent_mandate_data_class.sql", "20261124092543_p5_5_standing_agent_task.sql", /* ACTIVATION-1 — the password-reset challenge purpose; a declared later phase. */ "20261124191852_activation_1_password_reset.sql", /* AGENT-TASK-GRANT-1 — a person's data permission for one agent on one work item; a declared later phase. */ "20261227101623_agent_task_grant_1.sql", /* HEBY-COORDINATOR-1 — approved plans and their steps. A declared later phase. */ "20261228110834_heby_coordinator_1.sql", /* T2A-RESUME-1 — one table of sealed, temporary drafts. A declared later phase. */ "20270102105742_t2a_resume_1.sql"],
    "G5A.1 authored no migration; what follows is a declared later phase",
  );
  /* Journal and directory agree — a relative claim, not another copy of a global total. */
  assert.equal(
    (JSON.parse(read("src/db/migrations/meta/_journal.json")) as { entries: unknown[] }).entries
      .length,
    files.length,
  );

  /* The released primitives are untouched. */
  assert.match(AUTHORITY, /export async function establishFirstPasswordCredential/);
  assert.match(AUTHORITY, /export async function insertPasswordCredential/);
  assert.match(AUTHORITY, /export async function revokeCredential/);
  assert.match(
    codeOf(read("scripts/lib/bootstrap-first-human.ts")),
    /establishFirstPasswordCredential\(\s*tx,/,
    "the G5A first-human ceremony still uses its own primitive, unchanged",
  );
  assert.match(
    codeOf(read("src/features/identity-enrollment/complete-enrollment.server.ts")),
    /establishFirstPasswordCredential\(tx, identity\.authIdentityId, password, now\)/,
    "enrollment is unchanged",
  );
  assert.match(
    codeOf(read("scripts/lib/provision-dev-credential.ts")),
    /insert into auth_credentials/,
    "the local dev tool is untouched and still quarantined",
  );
}

notAnAuthority();
transition();
window();
noTargeting();
serialization();
secrets();
noSideEffects();
possession();
containment();
noSchema();

console.log("G5A.1 recovery boundaries: all assertions passed.");
