/*
 * AGENT-RUNTIME-0 — STRUCTURAL BOUNDARIES.
 *
 * `attribution-postgres.ts` proves what the code DOES. This file proves what it does NOT contain,
 * because a phase that names an agent as an author is exactly the phase where authority would leak
 * in if it were going to: the tempting next line is always "and while we have the agent, let it …".
 *
 * The claims here are absences, and an absence is only evidence when it is asserted:
 *
 *   • no schema column, no migration, no environment variable, no credential, no ingress
 *   • no second agent lookup authority, and no second artifact writer
 *   • no proposal, no permit, no execution, no Governance, no role/membership/permission
 *   • no mock or simulated agent system anywhere on the production authorship path
 *   • no hard-coded agent name, uuid, or genesis identifier — the rule is a PROPERTY
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import {
  isAgentAuthorship,
  resolveAgentAuthorship,
} from "../../src/features/work-artifacts/agent-authorship.server";

const ROOT = process.cwd();
const read = (p: string): string => readFileSync(path.join(ROOT, p), "utf8");

/** Source with comments stripped: assertions are about CODE, not about what prose discusses. */
function codeOf(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

function collect(dir: string, ext = /\.tsx?$/): string[] {
  const abs = path.join(ROOT, dir);
  return readdirSync(abs, { withFileTypes: true }).flatMap((e) => {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) return collect(rel, ext);
    return ext.test(e.name) ? [rel] : [];
  });
}

const AUTHORSHIP = "src/features/work-artifacts/agent-authorship.server.ts";
const WRITER = "src/features/work-artifacts/write-work-artifacts.server.ts";
const SEAM = "src/features/work-artifacts/prepare-work-artifact.server.ts";
const READ_SEAM = "src/features/agent-identity/read-durable-agent-identity.server.ts";

/** Every file this phase touched or created. The blast radius, stated. */
const PHASE_FILES = [AUTHORSHIP, WRITER, SEAM, "src/features/work-artifacts/contracts.ts"];

/* ═══════════════════════════════════════════════════════════════════════════
 * 1. THE AUTHORITY BOUNDARY — attribution grants nothing.
 * ═════════════════════════════════════════════════════════════════════════ */

function grantsNoAuthority(): void {
  const FORBIDDEN: readonly [RegExp, string][] = [
    [/actionPermits|action_permits/, "a permit"],
    [/hebyActionRequests|recordActionRequest/, "an action proposal"],
    [/decisionRecords|governanceSessions|resolveGovernanceAuthority/, "a Governance decision"],
    [/actionExecutionAttempts|executeAuthorizedAction/, "an execution"],
    [/@\/db\/schema\/membership|@\/db\/schema\/role|@\/db\/schema\/permission/, "a principal grant"],
    [/insertLocalIdentity|establishFirstPasswordCredential|authCredentials/, "a credential"],
    [/createSession|sessionCookie|session-service/, "a session"],
    [/process\.env/, "an environment read"],
    [/\bfetch\s*\(/, "an outbound call"],
  ];
  for (const file of PHASE_FILES) {
    const code = codeOf(read(file));
    for (const [pattern, what] of FORBIDDEN) {
      assert.equal(pattern.test(code), false, `${file} must not reach ${what}`);
    }
  }

  /*
   * THE AGENT NEVER BECOMES A PRINCIPAL. `asHumanTenantContext` is the nominal firewall's only
   * constructor (PRINCIPAL-FW-1); nothing in this phase calls it, so there is no representation in
   * which a resolved agent identity could be handed onward as an authorization context.
   */
  for (const file of PHASE_FILES) {
    assert.equal(
      /asHumanTenantContext|asTenantContext\s*\(/.test(codeOf(read(file))),
      false,
      `${file} must not manufacture a TenantContext — the agent is never a principal`,
    );
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 2. THE READ SEAM IS NOT DUPLICATED, AND STAYS READ-ONLY.
 * ═════════════════════════════════════════════════════════════════════════ */

function oneAgentLookupAuthority(): void {
  /* The authorship module owns a DECISION, not a query. It touches no table and no handle. */
  const authorship = codeOf(read(AUTHORSHIP));
  for (const banned of [
    "@/db/schema/agent",
    "getControlPlaneDb",
    "resolveGovernanceDbOrNull",
    "drizzle-orm",
    ".select(",
    ".insert(",
    ".update(",
    ".delete(",
  ]) {
    assert.equal(
      authorship.includes(banned),
      false,
      `${AUTHORSHIP} must contain no query of its own ("${banned}") — it is not a second lookup authority`,
    );
  }
  assert.ok(
    authorship.includes("readDurableAgentIdentityState"),
    "it reads through the released AGENT-ID-0.1 seam and nothing else",
  );

  /* And that seam is still read-only, exactly as AGENT-ID-0.1 released it. */
  const readSeam = codeOf(read(READ_SEAM));
  for (const banned of [".insert(", ".update(", ".delete(", ".transaction(", "lock table"]) {
    assert.equal(
      readSeam.includes(banned),
      false,
      `${READ_SEAM} must remain read-only ("${banned}")`,
    );
  }

  /*
   * Exactly these modules in `src/` resolve an agent author.
   *
   * MEDIA-1 adds the second, and it is the same use: a generation invocation records WHICH durable
   * agent authored an image, through this one seam, and refuses before any write when none serves.
   * It adds no second lookup, and the census stays exact so a third caller still fails here.
   *
   * MV-4 adds the asynchronous path of the SAME generation authority: a video invocation records its
   * authoring agent exactly as an image invocation does. Same use, same seam; the census stays exact.
   */
  const resolvers = collect("src").filter(
    (f) => f !== AUTHORSHIP && /resolveAgentAuthorship\s*\(/.test(codeOf(read(f))),
  );
  assert.deepEqual(
    resolvers.sort(),
    /* RA-PREP-1 — the research seam names its report's author through the same one seam; same use, census stays exact. */
    [SEAM, "src/features/media-assets/request-media-generation.server.ts", "src/features/media-assets/async-generation-lifecycle.server.ts", "src/features/agent-work/assign-research-report.server.ts", /* P6-4 (D9) — the scheduled research run names its report's author through the same seam. */ "src/features/standing-research-authority/scheduled-research.server.ts", /* P5-5 — the scheduled agent task, the same seam and ceiling. */ "src/features/standing-agent-task/scheduled-agent-task.server.ts"].sort(),
    "the preparation seam, the research seam and media generation are the only callers of the resolver",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 3. THE WRITER IS STILL THE ONLY WRITER, AND THE AGENT ID IS NEVER THE HUMAN'S.
 * ═════════════════════════════════════════════════════════════════════════ */

function attributionCannotRegress(): void {
  const WRITE_RE = /\.(insert|update|delete)\(\s*workArtifact/;
  const writers = collect("src").filter((f) => WRITE_RE.test(codeOf(read(f))));
  assert.deepEqual(writers, [WRITER], "exactly one module still writes work artifacts");

  const code = codeOf(read(WRITER));

  /*
   * THE DEFECT THIS PHASE REPAIRED, ASSERTED AS AN ABSENCE. `authoredByActorId: tenant.userId` is
   * the exact line that made one row assert two contradictory things, and it must never come back
   * in any spacing.
   */
  assert.equal(
    /authoredByActorId\s*:\s*tenant\.userId/.test(code),
    false,
    "THE HUMAN USER ID MUST NEVER BE WRITTEN INTO THE AUTHOR COLUMN",
  );
  /* Both author columns come from the same resolved pair — never from two different places. */
  const pairs = [...code.matchAll(/authoredByActorId\s*:\s*([A-Za-z_.]+)/g)].map((m) => m[1]);
  assert.deepEqual(
    [...new Set(pairs)],
    ["author.actorId"],
    "every author id comes from the single resolved author pair",
  );

  /* The agent entry points cannot be called without an authorship — there is no default. */
  for (const fn of ["createWorkArtifactFromHebyPreparation", "reviseWorkArtifactFromHebyPreparation"]) {
    const signature = code.slice(code.indexOf(`export function ${fn}(`));
    assert.ok(
      /authorship:\s*AgentAuthorship,/.test(signature.slice(0, 400)),
      `${fn} takes a required AgentAuthorship`,
    );
    assert.equal(
      /authorship:\s*AgentAuthorship\s*=/.test(signature.slice(0, 400)),
      false,
      `${fn} must not default its authorship — a default would be an unverified author`,
    );
  }

  /* And a forged authorship is rejected at RUNTIME, not merely by the type system. */
  assert.ok(code.includes("isAgentAuthorship"), "the writer checks the brand at runtime");
  assert.equal(isAgentAuthorship({ agentId: "11111111-1111-4111-8111-111111111111" }), false);
  assert.equal(isAgentAuthorship(null), false);
  assert.equal(isAgentAuthorship(undefined), false);
  assert.equal(isAgentAuthorship({}), false);

  /* Nothing outside the authorship module may cast its way to an authorship. */
  const casters = collect("src").filter(
    (f) => f !== AUTHORSHIP && /as\s+(unknown\s+as\s+)?AgentAuthorship/.test(codeOf(read(f))),
  );
  assert.deepEqual(casters, [], "no module in src/ forges an AgentAuthorship with a cast");
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 4. NO MOCK OR SIMULATED AGENT SYSTEM IS ON THE PRODUCTION PATH.
 * ═════════════════════════════════════════════════════════════════════════ */

function noSimulationEntersTheProductionPath(): void {
  /*
   * `features/agent-runtime`, `features/agent-crud` and `features/agents/mock` are in-process
   * simulations fed by seeded fixtures. A durable author resolved from any of them would be a
   * fabricated organizational fact wearing a real column.
   */
  for (const file of [...PHASE_FILES, READ_SEAM]) {
    const code = codeOf(read(file));
    for (const banned of [
      "@/features/agent-runtime",
      "@/features/agent-crud",
      "@/features/agents/mock",
      "@/features/agent-context",
      "AgentRuntimeEngine",
      "AgentRegistry",
      "getSnapshot",
      "runtimeProjectionRegistry",
    ]) {
      assert.equal(
        code.includes(banned),
        false,
        `${file} must not consume the agent simulation ("${banned}")`,
      );
    }
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 5. MULTI-AGENT FITNESS — the rule is a property, not a name.
 * ═════════════════════════════════════════════════════════════════════════ */

function nothingIsHardCodedToOneAgent(): void {
  const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  for (const file of PHASE_FILES) {
    const code = codeOf(read(file));
    assert.equal(UUID_RE.test(code), false, `${file} must contain no literal uuid`);
    assert.equal(
      /["'`]Heby["'`]/.test(code),
      false,
      `${file} must not name one agent — a department agent must need no new code`,
    );
    for (const banned of ["genesis", "firstAgent", "primaryAgent", "defaultAgent"]) {
      assert.equal(
        code.toLowerCase().includes(banned.toLowerCase()),
        false,
        `${file} must not select an agent by "${banned}"`,
      );
    }
  }

  /*
   * The seam does not pick when the answer is ambiguous. Today genesis makes a second in-service
   * identity unreachable; the refusal is the boundary that keeps it that way, so that the day
   * Marketing exists the CALLER must say which agent — never this module by guessing.
   */
  assert.ok(
    read(AUTHORSHIP).includes("ambiguous-durable-agent-identity"),
    "more than one serving identity is refused, never silently resolved to the first",
  );
  const authorshipCode = codeOf(read(AUTHORSHIP));
  assert.equal(
    /serving\[0\]!?\.agentId/.test(authorshipCode) && !authorshipCode.includes("serving.length > 1"),
    false,
    "the single-identity read is guarded by the ambiguity refusal, never taken blindly",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 6. ZERO SCHEMA, ZERO MIGRATION.
 * ═════════════════════════════════════════════════════════════════════════ */

function schemaIsUntouched(): void {
  const sql = readdirSync(path.join(ROOT, "src/db/migrations")).filter((f) => f.endsWith(".sql"));
  assert.equal(sql.length, 97, "AGENT-RUNTIME-0 adds no migration"); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* AGENT-TEST-RECOVERY: ledger 67 -> 76, each a later named phase, none authored here: YOUTUBE-WRITE-2 68 (recipient-less kind CHECK), SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1 69, KT knowledge_public_use domain 70, EXTERNAL-AI-DATA-USE 71, SCI-2A 72, SCI-2B 73, AP-1 74 (agent name in-service uniqueness), AP-4A 75 (work domains), L-1B 76 (agent-lifecycle governance domain). */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* WEV-1 grew the ledger 44 -> 45; PBGA-1 45 -> 46; CGO-1 46 -> 47 (content-draft + destination). TRH-10 47 -> 48 (the `artifact-review` governance domain); TRH-19 48 -> 49 (`heby_action_requests.proposal_rationale`, one additive nullable column). TRH-21 49 -> 50 (`provider_observations`, one additive table recording what a provider reported, when, and through which connection). TRH-23 50 -> 51 (`standing_observation_authorizations`, one additive table plus the `standing-observation` governance domain: Governance's permission to observe one exact provider read scope, repeatedly, until a later revision withdraws it). TRH-24 51 -> 52 (`provider_observations` gains machine provenance: the human actor pair becomes nullable, `standing_authorization_id` and `invocation_id` arrive, and a CHECK admits exactly one provenance mode — schema EVOLUTION, not purely additive DDL). SELF-SERVICE SIGNUP 52 -> 53 (`companies_provisioning_source_chk` widened to admit `self-service-signup`, so a tenant a visitor created stays distinguishable from one an operator ceremony created). RUNG 2 PREREQUISITE 53 -> 54 (`tenant_machine_execution_authorizations`, one additive table plus the `machine-execution` governance domain: Governance's permission for ONE TENANT to participate in machine delivery of work a human already authorized — never the authorization of any act, which `action_permits` keeps owning). RUNG 2 54 -> 55 (`standing_mutation_authorizations`, one additive table plus the `standing-mutation` governance domain, plus a nullable `standing_authorization_id` on `action_permits` and `heby_action_requests` and the two decision-uniqueness indexes made PARTIAL on it: one Governance decision still backs at most one ORDINARY permit and approval, and a bounded standing envelope is the decision that it may back several.) */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
  const journal = JSON.parse(read("src/db/migrations/meta/_journal.json")) as {
    entries: readonly unknown[];
  };
  assert.equal(journal.entries.length, 97, "and the ledger is unchanged by this phase"); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* AGENT-TEST-RECOVERY: 67 -> 76, the same nine later named phases as the file count above. */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* TRH-10 47 -> 48 (the `artifact-review` governance domain); TRH-19 48 -> 49 (`heby_action_requests.proposal_rationale`, one additive nullable column). TRH-21 49 -> 50 (`provider_observations`, one additive table recording what a provider reported, when, and through which connection). TRH-23 50 -> 51 (`standing_observation_authorizations`, one additive table plus the `standing-observation` governance domain: Governance's permission to observe one exact provider read scope, repeatedly, until a later revision withdraws it). TRH-24 51 -> 52 (`provider_observations` gains machine provenance: the human actor pair becomes nullable, `standing_authorization_id` and `invocation_id` arrive, and a CHECK admits exactly one provenance mode — schema EVOLUTION, not purely additive DDL). RUNG 2 PREREQUISITE 53 -> 54 (`tenant_machine_execution_authorizations`, one additive table plus the `machine-execution` governance domain: Governance's permission for ONE TENANT to participate in machine delivery of work a human already authorized — never the authorization of any act, which `action_permits` keeps owning). RUNG 2 54 -> 55 (`standing_mutation_authorizations`, one additive table plus the `standing-mutation` governance domain, plus a nullable `standing_authorization_id` on `action_permits` and `heby_action_requests` and the two decision-uniqueness indexes made PARTIAL on it: one Governance decision still backs at most one ORDINARY permit and approval, and a bounded standing envelope is the decision that it may back several.) */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */

  /* The two tables this phase writes and reads gained no column. */
  const artifactSchema = read("src/db/schema/work-artifact.ts");
  assert.ok(artifactSchema.includes('authoredByActorType: actorTypeEnum("authored_by_actor_type")'));
  assert.ok(artifactSchema.includes('authoredByActorId: uuid("authored_by_actor_id")'));
  assert.equal(
    /agentId:\s*uuid\("agent_id"\)/.test(artifactSchema),
    false,
    "no agent-specific column was added — the polymorphic pair already said it",
  );

  /* No file in this phase declares a table at all. */
  for (const file of PHASE_FILES) {
    assert.equal(
      /pgTable\s*\(/.test(codeOf(read(file))),
      false,
      `${file} declares no table`,
    );
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 7. THE HUMAN-ONLY CHECKS ARE STILL DECLARED, ALL SEVEN.
 * ═════════════════════════════════════════════════════════════════════════ */

function humanOnlyChecksAreIntact(): void {
  const declared = collect("src/db/schema", /\.ts$/)
    .flatMap((f) => {
      const source = read(f);
      return [...source.matchAll(/check\(\s*\n?\s*"([a-z0-9_]+)"/g)]
        .map((m) => ({ name: m[1]!, file: f }))
        .filter(({ name }) => {
          const at = source.indexOf(`"${name}"`);
          /*
           * AGENT-TEST-RECOVERY: read THIS check's own body only. A fixed 400-character window ran
           * into the NEXT check() and credited it with that neighbour's `= 'human'` — the EAI
           * `bound_attestation_chk` sits directly above `human_authorizer_chk`. Stricter, not looser.
           */
          const next = source.indexOf("check(", at + name.length);
          const end = next === -1 ? at + 400 : Math.min(at + 400, next);
          return /= '?human'?/.test(source.slice(at, end));
        });
    })
    .map((c) => c.name)
    .sort();

  assert.deepEqual(
    declared,
    [
      "action_permits_human_authorizer_chk",
      /*
       * SIA-3. The census GREW; nothing in it was widened, which is what this assertion has always
       * been about. A new table constrained its own author to `human` — the strictest direction —
       * and the seven released CHECKs below are byte-for-byte the ones that were there before.
       *
       * Extending the enumeration is the strict repair. Loosening the assertion to "at least seven"
       * would have been the weak one: it would let a future phase DELETE a released CHECK and pass.
       */
      "agent_improvement_hypotheses_human_author_chk",
      /*
       * AMA-1. The census GREW AGAIN, in the same strict direction. `agent_mandates` constrains its
       * own ESTABLISHER to `human`, so an agent cannot establish — or widen — its own mandate, and
       * that refusal belongs to PostgreSQL rather than to the writer.
       */
      "agent_mandates_human_establisher_chk",
      /* AGENT-TASK-GRANT-1 — a task data grant is authorized by a human, CHECK-enforced. */ "agent_task_data_grants_human_authorizer_chk",
      /* HEBY-COORDINATOR-1 — a plan is approved by a human, CHECK-enforced. */ "coordination_plans_human_approver_chk",
      "decision_records_bootstrap_human_chk",
      /*
       * OSA-1. The census GREW A THIRD TIME, in the same strict direction. `departments` constrains
       * its own OWNER to `human`, so an agent cannot be recorded as accountable for part of a human
       * organization — and that refusal belongs to PostgreSQL rather than to the writer.
       *
       * Naming the census "the nine" and then finding ten is exactly what this enumeration is for.
       */
      "departments_human_owner_chk",
      "heby_action_requests_human_approver_chk",
    /* PBGA-1. The census GREW AGAIN, strictly: `heby_action_requests` constrains who may declare
     * ORGANIZATIONAL PURPOSE to `human`. An agent may propose an act and may not say what the
     * organization is doing it for. */
    "heby_action_requests_human_purpose_declarer_chk",
      "identity_enrollment_requests_human_approver_chk",
      "knowledge_external_references_human_declarer_chk",
      "knowledge_external_references_human_withdrawer_chk",
      /* MEDIA-1 — only a human may ask for an image. A DATABASE fact. */
      /* MEDIA-SUPPLIED — a supplied image's supplier, when recorded, may only be a human. Strict direction. */
      "media_assets_supplied_human_chk",
      "media_generation_invocations_human_requester_chk",
      "membership_authorizations_human_authorizer_chk",
      /*
       * WORK-1. The census GREW AGAIN, in the same strict direction. `work_items` constrains its
       * own ACCOUNTABLE PARTY to `human`: an agent cannot be accountable for a unit of the
       * organization's work, and PostgreSQL refuses it — the same guarantee `departments` makes
       * about ownership, made about work.
       */
      /* WEV-1's own human-only CHECK, absent from these censuses since it shipped: a work
       * evidence reference may only be DECLARED by a human. Restored here so the census matches
       * the migrated database it reads. */
      /*
       * TRH-23. The census GREW AGAIN, in the same strict direction.
       * `standing_observation_authorizations` constrains its own AUTHORIZER to `human`, so an agent
       * cannot authorize — or widen — standing permission to collect from a provider.
       */
      /* RUNG 2 — an agent may never authorize its own standing envelope. A DATABASE fact. */
      /* P5-5 — the standing agent task is authorized by a human, CHECK-enforced. */ "standing_agent_task_authorizations_human_authorizer_chk",
      "standing_mutation_authorizations_human_authorizer_chk",
      "standing_observation_authorizations_human_authorizer_chk",
      /* P6-2 — standing research is authorized by a human, CHECK-enforced. */ "standing_research_authorizations_human_authorizer_chk",
      /*
       * RUNG 2 PREREQUISITE. The census GREW AGAIN, in the same strict direction.
       * `tenant_machine_execution_authorizations` constrains its own AUTHORIZER to `human`, so an
       * AGENT CANNOT ENROL ITS OWN ORGANIZATION into machine delivery of already-authorized work.
       * The one authority that could widen who may trigger an act is itself closed to machines.
       */
      /* EXTERNAL-AI-DATA-USE — only a human may authorize a tenant's external AI data use. Strict direction. */
      "tenant_ai_data_use_authorizations_human_authorizer_chk",
      /* TENANT-ARM-1 — only a human may arm (or disarm) a tenant's external send. Strict direction. */
      "tenant_external_send_authorizations_human_authorizer_chk",
      "tenant_machine_execution_authorizations_human_authorizer_chk",
      "work_evidence_references_human_declarer_chk",
      "work_items_human_accountable_chk",
    ],
    "the twenty-three human-only CHECKs (HEBY-COORDINATOR-1 added the approved plan's; AGENT-TASK-GRANT-1 added the task data grant's; P5-5 added the standing agent task's) are exactly these — this phase widened none of them",
  );

  /*
   * ARTIFACT AUTHORSHIP IS NOT PROPOSAL CAPABILITY.
   *
   * AGENT-RUNTIME-0 originally pinned this as "the proposal writer hard-codes `human`, so
   * AGENT_PROPOSAL_CAPABLE is NO". AGENT-PROPOSAL-1 deliberately changed that fact, and a green
   * test asserting the old sentence would be green BECAUSE a stale claim survived — the failure
   * this repository has already been taught once by the R3W canonical migration.
   *
   * What AGENT-RUNTIME-0 actually guaranteed, and still guarantees, is narrower and is what is
   * asserted now: NOTHING IN THIS PHASE'S BLAST RADIUS PROPOSES ANYTHING. An artifact-authorship
   * token cannot become a proposer, and no work-artifact module writes a proposal column. Whether
   * some OTHER phase may propose is that phase's claim to make, not this one's.
   */
  const requestWriter = codeOf(read("src/features/action-authorization/record-action-request.server.ts"));
  assert.equal(
    /AgentAuthorship|agent-authorship/.test(requestWriter),
    false,
    "the proposal writer cannot be reached with an ARTIFACT-AUTHORSHIP token",
  );
  for (const file of PHASE_FILES) {
    const code = codeOf(read(file));
    for (const banned of [
      "proposedByActorType",
      "proposedByActorId",
      "recordActionRequest",
      "recordAgentOriginatedActionRequest",
      "hebyActionRequests",
    ]) {
      assert.equal(
        code.includes(banned),
        false,
        `${file} must not touch the proposal authority ("${banned}") — authorship proposes nothing`,
      );
    }
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 8. THE REFUSAL VOCABULARY IS CLOSED AND DISTINGUISHES REAL DIFFERENCES.
 * ═════════════════════════════════════════════════════════════════════════ */

async function refusalsAreHonest(): Promise<void> {
  /* No tenant is refused before any read happens — the resolver never guesses a tenant. */
  const noTenant = await resolveAgentAuthorship(null);
  assert.equal(noTenant.status, "refused");
  assert.equal(
    noTenant.status === "refused" ? noTenant.reason : "",
    "no-authorized-tenant-context",
  );

  const source = read(AUTHORSHIP);
  for (const reason of [
    "no-authorized-tenant-context",
    "agent-identity-authority-unavailable",
    "no-durable-agent-identity",
    "durable-agent-identity-retired",
    "ambiguous-durable-agent-identity",
  ]) {
    assert.ok(source.includes(reason), `the refusal "${reason}" is declared`);
  }

  /* There is no availability-preserving escape hatch anywhere in the vocabulary. */
  const code = codeOf(source);
  for (const banned of ["fallback", "randomUUID", "crypto.", "?? tenant.userId", "|| tenant.userId"]) {
    assert.equal(
      code.includes(banned),
      false,
      `the resolver must not preserve availability with "${banned}"`,
    );
  }
  assert.equal(
    /tenant\.userId/.test(code),
    false,
    "THE RESOLVER NEVER READS THE HUMAN USER ID — it could not fall back to it if it tried",
  );
}

async function main(): Promise<void> {
  grantsNoAuthority();
  oneAgentLookupAuthority();
  attributionCannotRegress();
  noSimulationEntersTheProductionPath();
  nothingIsHardCodedToOneAgent();
  schemaIsUntouched();
  humanOnlyChecksAreIntact();
  await refusalsAreHonest();
  console.log("PASS agent-runtime-0 boundaries and firewall");
}

void main();
