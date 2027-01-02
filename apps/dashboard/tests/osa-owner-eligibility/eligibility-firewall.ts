/*
 * OSA OWNER ELIGIBILITY HARDENING — NO AUTHORITY MOVED.
 *
 * THE SUCCESS CONDITION THIS FILE PROVES:
 *
 *   "Hardening the owner check changed what the Organization Structure Authority ACCEPTS and nothing
 *    about what it OWNS. The eligibility rule is a pure predicate, not an authority: no handle, no
 *    query, no writer, and not even a `.server` module. Identity still owns `users`, Membership
 *    Authority still owns `memberships`, and OSA still writes one table. No roster appeared, no
 *    assignment appeared, no schema and no migration were added, Heby was not touched, and the
 *    dormant agent-department writer in the passive persistence adapter is exactly as unreachable
 *    as it was."
 *
 * The pins:
 *
 *   A PREDICATE != AN AUTHORITY        ELIGIBLE != AUTHORIZED
 *   VERIFYING A FACT != OWNING IT      HARDENED != WIDENED
 *
 * Structural assertions run over COMMENT-STRIPPED source. Pure: no database, no network, no model.
 */
import "../../src/db/schema";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import {
  ACTIVE_LIFECYCLE,
  ACTIVE_MEMBERSHIP_STATUS,
} from "../../src/features/auth-runtime/member-eligibility";
import { ACTIVE_LIFECYCLE_STATUS } from "../../src/features/organization-authority/read-structure.server";
import { ORGANIZATION_STRUCTURE_AUTHORITY_MODEL } from "../../src/features/organization-authority/structure-contracts";
import { HEBY_SOURCE_CLASSES } from "../../src/features/heby-integration/contracts";

const ROOT = process.cwd();
const read = (p: string): string => readFileSync(path.join(ROOT, p), "utf8");
const withoutComments = (s: string): string =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const ELIGIBILITY = "src/features/auth-runtime/member-eligibility.ts";
const WRITER = "src/features/organization-authority/write-structure.server.ts";
/* WORK-1 — the second authority that names an accountable human, and the read beside it. */
const WORK_WRITER = "src/features/organizational-work/write-work.server.ts";
const WORK_READER = "src/features/organizational-work/read-work.server.ts";
const READER = "src/features/organization-authority/read-structure.server.ts";
const PICKER = "src/features/auth-runtime/human-label-read.server.ts";
/* Departmental Placement — a third authority act that names a human, so it consults the same rule. */
const PLACEMENT_WRITER = "src/features/organization-authority/write-placement.server.ts";
const PLACEMENT_READER = "src/features/organization-authority/read-placement.server.ts";
const IDENTITY_REPO = "src/features/auth-runtime/identity-repository.server.ts";
const PASSIVE_ADAPTER = "src/features/persistence/supabase-postgres-adapter.ts";

function walk(dir: string): string[] {
  const abs = path.join(ROOT, dir);
  if (!existsSync(abs)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(abs)) {
    const rel = path.join(dir, entry);
    if (statSync(path.join(ROOT, rel)).isDirectory()) out.push(...walk(rel));
    else if (/\.tsx?$/.test(rel)) out.push(rel);
  }
  return out;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 1. THE RULE IS A PREDICATE. IT CANNOT BECOME AN AUTHORITY.
 * ═══════════════════════════════════════════════════════════════════════════ */
{
  const code = withoutComments(read(ELIGIBILITY));
  for (const forbidden of [
    ".insert(",
    ".update(",
    ".delete(",
    ".transaction(",
    ".select(",
    "getControlPlaneDb",
    "ControlPlaneDatabase",
    "TenantContext",
    "resolveGovernanceAuthority",
  ]) {
    assert.ok(!code.includes(forbidden), `the eligibility rule holds no ${forbidden}`);
  }
  assert.ok(!ELIGIBILITY.endsWith(".server.ts"), "and it is pure, so it is not a .server module");

  /*
   * WHY THAT LAST ONE MATTERS. OSA's released firewall pins the WRITER's reachable `.server.ts`
   * modules to an exact list. A rule shipped as a server module would have forced that list open;
   * a pure one does not appear in it at all, and that assertion still passes untouched.
   */
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 2. THE SEMANTICS ARE BORROWED, NOT INVENTED.
 * ═══════════════════════════════════════════════════════════════════════════ */
{
  /*
   * THE DUPLICATION PIN THE MODULE'S OWN COMMENT PROMISES. `member-eligibility` states the active
   * lifecycle value as a literal because it must not depend on a feature above it; OSA states the
   * same value for its own reasons. Two constants with one meaning drift unless something reads
   * both, so this does.
   */
  assert.equal(
    ACTIVE_LIFECYCLE,
    ACTIVE_LIFECYCLE_STATUS,
    "the shared rule and OSA agree on what 'in service' means",
  );
  assert.equal(ACTIVE_MEMBERSHIP_STATUS, "active");

  /*
   * THE MEMBERSHIP HALF IS THE SESSION PREDICATE. `identity-repository.server.ts` decides whether a
   * human may hold a session in a tenant, and this milestone deliberately reused that rule rather
   * than authoring one. Asserted against the file that owns it, so a change there is visible here.
   */
  const identity = withoutComments(read(IDENTITY_REPO));
  for (const condition of [
    'eq(memberships.status, "active")',
    'eq(memberships.lifecycleStatus, "active")',
    "isNull(memberships.revokedAt)",
  ]) {
    assert.ok(
      identity.includes(condition),
      `the session path still applies ${condition} — the rule this milestone borrowed`,
    );
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 3. ONE DEFINITION, AND THE THREE CONSUMERS THAT SHARE IT.
 * ═══════════════════════════════════════════════════════════════════════════ */
{
  const consumers = [...walk("src/features"), ...walk("src/app"), ...walk("src/components")]
    .filter((file) => file !== ELIGIBILITY)
    .filter((file) => read(file).includes("member-eligibility"));

  /*
   * SEVEN CONSUMERS, AND THE COUNT GREW FOR THE RIGHT REASON — TWICE.
   *
   * WORK-1 established a second authority that names an accountable human, so it MUST consult this
   * rule rather than re-type it — that is the entire point of the rule existing.
   *
   * Departmental Placement is the third, and the reason is sharper: its first draft HAND-WROTE the
   * six conditions as raw SQL in its read. Correct on the day, and the exact shape this rule exists
   * to prevent. It was caught in review and replaced by an import, which is why this census grew
   * rather than this file passing while a second copy of the rule drifted somewhere.
   *
   * Its READ takes the FULL predicate, not the membership half, because — unlike the structure read
   * — no firewall forbids it from naming `users`. So its derived flag agrees with its writer
   * exactly, instead of being a strict subset of it.
   *
   * OSA-4's people register is the FOURTH read, and the first whose whole subject is the rule
   * itself: it does not derive a flag from eligibility, it ENUMERATES by it. It takes the full
   * predicate — including the two identity conditions — and projects no column of `users` at all.
   *
   * The assertion is widened, never weakened: it is still an EXACT list, so a ninth consumer
   * appearing without a deliberate edit still fails here. What must never happen is a module
   * enforcing eligibility with its own copy of the conditions, and §2 above is what catches that.
   */
  const PEOPLE_READER = "src/features/auth-runtime/people-register-read.server.ts";
  /*
   * THE NINTH CONSUMER — the membership revocation authority.
   *
   * It is the first consumer that is neither a reader nor a placement writer: it asks the predicate
   * a COUNTING question, "would revoking this membership leave the tenant with no eligible owner",
   * and refuses the transition when the answer is none.
   *
   * It uses the FULL predicate rather than `activeMembershipOnlyConditions`, deliberately. The
   * subset can call a human eligible whose identity has been soft-deleted, and such a human cannot
   * sign in — counting one as the remaining owner would strand the tenant while reporting that it
   * had not been stranded. An earlier version spelled the conditions out locally, which is exactly
   * the local-copy anti-pattern §2 exists to catch; it now shares this definition.
   */
  const MEMBERSHIP_REVOCATION = "src/features/membership-lifecycle/revoke-membership.server.ts";
  /* CONNECTION-AUTHORITY-1 — the tenth: only an eligible member may connect, change or end a connection. */
  const CONNECTION_AUTHORITY = "src/features/integration-authority/connection-authority.server.ts";
  assert.deepEqual(
    consumers.sort(),
    [
      PICKER,
      READER,
      WRITER,
      WORK_READER,
      WORK_WRITER,
      PLACEMENT_READER,
      PLACEMENT_WRITER,
      PEOPLE_READER,
      MEMBERSHIP_REVOCATION,
      CONNECTION_AUTHORITY,
    ].sort(),
    "the eligibility rule has exactly ten consumers: the three writers that enforce it, the " +
      "picker that offers by it, the three reads that derive their accountability or standing " +
      "flag from it, the register that enumerates by it, the revocation authority, and the " +
      "connection authority",
  );

  /* The writer takes the WHOLE rule. The reader takes the membership half and says so. */
  assert.match(
    withoutComments(read(WRITER)),
    /eligibleTenantMemberWhere\(tenantId, userId\)/,
    "the writer enforces the full rule for one named human",
  );
  assert.match(
    withoutComments(read(READER)),
    /activeMembershipOnlyConditions\(tenant\.tenantId\)/,
    "the reader takes the membership half, because it may not name `users`",
  );
  assert.ok(
    !/\busers\b/.test(withoutComments(read(READER))),
    "and it still names `users` nowhere, so no name or email can travel with a department",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 4. NOTHING WAS ADDED THAT THIS MILESTONE WAS FORBIDDEN TO ADD.
 * ═══════════════════════════════════════════════════════════════════════════ */
{
  assert.equal(ORGANIZATION_STRUCTURE_AUTHORITY_MODEL.humanRoster, false, "still no roster");
  /*
   * `humanAssignment` WAS false and is now true — and this milestone still added none of it.
   *
   * Departmental Placement added the fact, in its own table with its own writer. The claim worth
   * keeping here is not "the flag is false" but "the OWNER eligibility hardening did not add it",
   * so the assertion moves to what it always meant: the fact belongs to a module this milestone
   * never touched, and OSA-1's own writer still writes exactly one table.
   */
  assert.equal(ORGANIZATION_STRUCTURE_AUTHORITY_MODEL.humanAssignment, true, "assignment now exists");
  assert.equal(
    ORGANIZATION_STRUCTURE_AUTHORITY_MODEL.humanAssignmentWriter,
    "organization-authority/write-placement.server.ts",
    "and it is owned by a module the hardening did not write",
  );
  assert.deepEqual(
    [...ORGANIZATION_STRUCTURE_AUTHORITY_MODEL.writesTables],
    ["departments"],
    "while the structural writer this milestone hardened still writes exactly one table",
  );
  assert.equal(ORGANIZATION_STRUCTURE_AUTHORITY_MODEL.agentAssignmentWriter, false);

  const migrations = readdirSync(path.join(ROOT, "src/db/migrations")).filter((f) =>
    f.endsWith(".sql"),
  );
  /* WORK-1 grew the ledger to 42; Departmental Placement to 43. Neither is this milestone's. */
  /* SUITE-RECOVERY-1 B3: the first 67 migrations, then exactly migrations 68–78, each a declared later phase — YOUTUBE-WRITE-2, SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1, KT-3, EXTERNAL-AI-DATA-USE-1A, SCI-2A, SCI-2B, AP-1, AP-4A, L-1b, D1 work-planning, WORK-UPDATE V1. None is this phase's; any other addition, removal or reordering fails. */
  const LATER_MIGRATIONS = [
    "20260928084834_youtube_write2_recipientless_kind",
    "20260929134334_supplied_media_account_provenance",
    "20261003074659_knowledge_public_use_domain",
    "20261004073713_external_ai_data_use_authority",
    "20261006111812_sci2a_knowledge_version_immutability",
    "20261006175909_sci2b_knowledge_integrity_at_insert",
    "20261007064348_ap1_agent_name_in_service_uniqueness",
    "20261007175237_ap4a_work_domain_foundation",
    "20261008143657_l1b_agent_lifecycle_domain",
    "20261013113340_eai_work_planning_purpose",
    "20261014042643_work_update_v1_mandate_scope",
    /* PLAN-FOLLOW-UP-REFERENCE-V1 — two insert-only provenance tables (request source work; Work follow-up sources). A declared later phase. */ "20261020170430_plan_follow_up_source_work", /* PLAN-STEP-IDEMPOTENCY-1 — one open proposal per AI plan step on action requests. A declared later phase. */ "20261022003246_plan_step_idempotency", /* AUTH-EMAIL-OWNERSHIP-1 — the email ownership challenge table and the two identity proof columns. A declared later phase. */ "20261024105301_auth_email_ownership", /* RA-AUTH-1 — the `prepare-research` preparation kind joins the mandate scope CHECK and `research-report` joins `work_artifact_type`; additive. A declared later phase. */ "20261028183456_ra_auth_1_research_preparation", /* RA-EAI-1 — `tenant_ai_data_use_scopes_purpose_chk` gains `research`; additive. A declared later phase. */ "20261029090953_ra_eai_1_research_purpose", /* V1-STAGE-2 — content publication schedules (one additive table). A declared later phase. */ "20261109131304_v1_content_publication_intent", "20261109142723_v1_support_tickets", "20261110151557_p4_operator_mfa", "20261111140821_p5_byok_attribution_and_attestation", "20261115064039_p6_2_standing_research_authorization", "20261115142234_p6_3_web_search_data_class", "20261115183900_p6_4_scheduled_research_runs", /* P1 COMMERCIAL-ACTIVATION — billing tables and the plan CHECK; a declared later phase. */ "20261116135716_commercial_billing", "20261123113927_p5_2_agent_mandate_data_class", "20261124092543_p5_5_standing_agent_task", /* ACTIVATION-1 — the password-reset challenge purpose; a declared later phase. */ "20261124191852_activation_1_password_reset", /* AGENT-TASK-GRANT-1 — a person's data permission for one agent on one work item; a declared later phase. */ "20261227101623_agent_task_grant_1", /* HEBY-COORDINATOR-1 — approved plans and their steps. A declared later phase. */ "20261228110834_heby_coordinator_1", /* T2A-RESUME-1 — one table of sealed, temporary drafts. A declared later phase. */ "20270102105742_t2a_resume_1",
  ];
  assert.deepEqual([...migrations].sort().slice(67).map((f) => f.replace(/\.sql$/, "")), LATER_MIGRATIONS, "no migration was added by the hardening"); /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* WEV-1 grew the ledger 44 -> 45; PBGA-1 45 -> 46; CGO-1 46 -> 47 (content-draft + destination). TRH-10 47 -> 48 (the `artifact-review` governance domain); TRH-19 48 -> 49 (`heby_action_requests.proposal_rationale`, one additive nullable column). TRH-21 49 -> 50 (`provider_observations`, one additive table recording what a provider reported, when, and through which connection). TRH-23 50 -> 51 (`standing_observation_authorizations`, one additive table plus the `standing-observation` governance domain: Governance's permission to observe one exact provider read scope, repeatedly, until a later revision withdraws it). TRH-24 51 -> 52 (`provider_observations` gains machine provenance: the human actor pair becomes nullable, `standing_authorization_id` and `invocation_id` arrive, and a CHECK admits exactly one provenance mode — schema EVOLUTION, not purely additive DDL). SELF-SERVICE SIGNUP 52 -> 53 (`companies_provisioning_source_chk` widened to admit `self-service-signup`, so a tenant a visitor created stays distinguishable from one an operator ceremony created). RUNG 2 PREREQUISITE 53 -> 54 (`tenant_machine_execution_authorizations`, one additive table plus the `machine-execution` governance domain: Governance's permission for ONE TENANT to participate in machine delivery of work a human already authorized — never the authorization of any act, which `action_permits` keeps owning). RUNG 2 54 -> 55 (`standing_mutation_authorizations`, one additive table plus the `standing-mutation` governance domain, plus a nullable `standing_authorization_id` on `action_permits` and `heby_action_requests` and the two decision-uniqueness indexes made PARTIAL on it: one Governance decision still backs at most one ORDINARY permit and approval, and a bounded standing envelope is the decision that it may back several.) */

  /* WORK-2 added the 18th class `work`, Departmental Placement the 19th, OSA-4 the 20th. None is the hardening's. */
  /* SUITE-RECOVERY-1 B4a: the twenty-one classes in their historical order, then exactly HEBY-MEDIA-1's `content-media` (3328a7f0) as the 22nd. None is this phase's; any other addition, removal or reordering fails. */
  assert.deepEqual([...HEBY_SOURCE_CLASSES], [
      "knowledge", "memory", "intelligence", "operations", "workforce", "governance", "platform", "decision-records", "work-artifacts", "external-recipients", "integrations", "organization", "work", "placement", "people", "agents", "agent-mandate", "recorded-acts", "recorded-act-windows", "knowledge-coverage", "provider-observations",
      "content-media",
    ], "Heby's source-class census is unchanged by the hardening; SOC-ACT1 later added the 21st");
  const eligibilityConsumersUnderHeby = walk("src/features")
    .filter((f) => f.includes("heby"))
    .filter((f) => read(f).includes("member-eligibility"));
  assert.deepEqual(eligibilityConsumersUnderHeby, [], "and no Heby module reaches the rule");

  /* No Governance vocabulary entered any of the three changed files. */
  for (const file of [ELIGIBILITY, READER, PICKER]) {
    const code = withoutComments(read(file));
    for (const forbidden of ["decisionRecords", "governanceSessions", "actionPermits"]) {
      assert.ok(!code.includes(forbidden), `${file} names no Governance table: ${forbidden}`);
    }
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 5. THE DORMANT ASSIGNMENT PATH DID NOT WAKE UP.
 *
 * The brief is explicit: if this change made `supabase-postgres-adapter.ts`'s agent-department
 * writer reachable, that is a STOP rather than a scope widening. It did not — measured, not assumed.
 * ═══════════════════════════════════════════════════════════════════════════ */
{
  const adapter = withoutComments(read(PASSIVE_ADAPTER));
  assert.match(adapter, /set department_id/, "the dormant writer is still there, unchanged");

  const adapterConsumers = [...walk("src/features"), ...walk("src/app"), ...walk("src/components")]
    .filter((file) => file !== PASSIVE_ADAPTER)
    .filter((file) => withoutComments(read(file)).includes("supabase-postgres-adapter"));
  assert.deepEqual(
    adapterConsumers.sort(),
    [
      "src/features/persistence/provider-registry.ts",
      "src/features/tenant-registry/durable-registry-repository.server.ts",
    ].sort(),
    "its consumers are unchanged — this milestone added no caller and no reachability",
  );

  /* And nothing this milestone touched imports it. */
  for (const file of [ELIGIBILITY, WRITER, READER, PICKER]) {
    assert.ok(
      !read(file).includes("supabase-postgres-adapter"),
      `${file} does not reach the passive adapter`,
    );
  }
}

console.log("OSA owner eligibility (firewall): all assertions passed.");
