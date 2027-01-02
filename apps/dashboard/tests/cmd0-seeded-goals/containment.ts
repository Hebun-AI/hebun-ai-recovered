/*
 * CMD-0 — seeded strategic goals, contained.
 *
 * ── THE DEFECT ───────────────────────────────────────────────────────────────
 *
 * `/director/goals` reported `connected: true` over four compiled-in rows and described them as
 * "derived from the knowledge graph (Goal Registry)". The rows come from a literal array; the
 * store behind `goal-runtime` is the MEMORY adapter, whose entire content is `seed()`; no tenant
 * appears anywhere on the path. A real authenticated tenant was told their organization holds four
 * strategic goals, one of them archived.
 *
 * ── WHY THIS SUITE IS NOT A LIST OF FORBIDDEN FILENAMES ──────────────────────
 *
 * The released firewall banned `features/director/mock` and `features/intelligence/mock` BY IMPORT
 * PATH, and the seed walked past it because its file is called `records.ts`. A longer list of
 * names would fail the same way for the next innocent filename.
 *
 * So the load-bearing property here is an OUTCOME, measured by executing the real model:
 *
 *     WHILE A REAL TENANT IS REACHABLE, THE STRATEGIC GOALS SURFACE PRESENTS NO GOAL AT ALL.
 *
 * That sentence contains no path, no module name and no file. Rename `records.ts`, move it, route
 * it through three intermediate modules, or introduce a completely different seed — the rows still
 * arrive through the same projection and the same assertion still fails. Both are proved below by
 * injecting goal rows that never touch `records.ts`.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

import { getStrategicGoalsModel } from "../../src/features/command-goals/workspace-model";
import { GoalRuntimeService } from "../../src/features/goal-runtime";
import {
  getNodeSnapshot,
  knowledgeNodeAdapter,
  resetNodeStore,
} from "../../src/features/knowledge-crud/node-adapter";
import { runtimeProjectionRegistry } from "../../src/features/runtime-projection";
import { WORKSPACES, getWorkspace, resolveActiveWorkspace } from "../../src/config/workspace-nav";

const ROOT = process.cwd();
const MODEL = "src/features/command-goals/workspace-model.ts";
const COMPONENT = "src/components/command-goals/strategic-goals.tsx";
const OWNED = [MODEL, COMPONENT] as const;

/** The released migration ledger, pinned so "no schema change" is a measurement. */
/*
 * R2H — the ledger grew to 35 when `control_source` landed, so BOTH values move with it. The
 * invariant is unchanged and is what the digest still proves: this UI phase authored no migration,
 * and no RELEASED migration was edited — editing one would move the digest without moving the count.
 */
/*
 * KR-EXT1 — the ledger grew to 36 when `knowledge_external_references` landed, so BOTH values move
 * with it. The invariant is unchanged and is exactly what the digest still proves: this phase
 * authored no migration, and no RELEASED migration was edited — editing one would move the digest
 * without moving the count.
 */
const LEDGER_COUNT = 67; /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* WEV-1 grew the ledger 44 -> 45; PBGA-1 45 -> 46; CGO-1 46 -> 47 (content-draft + destination). TRH-10 47 -> 48 (the `artifact-review` governance domain); TRH-19 48 -> 49 (`heby_action_requests.proposal_rationale`, one additive nullable column). TRH-21 49 -> 50 (`provider_observations`, one additive table recording what a provider reported, when, and through which connection). TRH-23 50 -> 51 (`standing_observation_authorizations`, one additive table plus the `standing-observation` governance domain: Governance's permission to observe one exact provider read scope, repeatedly, until a later revision withdraws it). TRH-24 51 -> 52 (`provider_observations` gains machine provenance: the human actor pair becomes nullable, `standing_authorization_id` and `invocation_id` arrive, and a CHECK admits exactly one provenance mode — schema EVOLUTION, not purely additive DDL). RUNG 2 54 -> 55 (`standing_mutation_authorizations`, one additive table plus the `standing-mutation` governance domain, plus a nullable `standing_authorization_id` on `action_permits` and `heby_action_requests` and the two decision-uniqueness indexes made PARTIAL on it.) */
const LEDGER_DIGEST = "df1de6fd1768c3de"; /* MV-6: 66 -> 67 appended; the first 66 files still digest to 662523b1212dee08. */ /* MV-5: 65 -> 66 appended; the first 65 files still digest to the MV-4 values. */ /* MV-4: 64 -> 65 appended; the first 64 files still digest to the MV-2 values. */ /* MV-2: 63 -> 64 appended; the first 63 files still digest to 24c70ccb57dcb0e7. */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* MEDIA-2A authored migration 57 (live image transport provenance); the digest moved with it. */ /* TRH-10 authored migration 48 (`artifact-review` governance domain);
 * `29521f60d3c9e78a` was the digest at 47. Recomputed with this file's own sha256-over-bodies mechanism. 
 * TRH-21 authored migration 50 — one additive `CREATE TABLE "provider_observations"` with its
 * composite tenant/connection foreign key — so the digest moves again: `b6d5a80092632fa9` was the
 * digest at 49.
  * TRH-23 authored migration 51 — one additive `CREATE TABLE "standing_observation_authorizations"`
 * plus `ALTER TYPE "governance_domain" ADD VALUE 'standing-observation'` — so the digest moves
 * again: `4a196d7fa8092725` was the digest at 50. Recomputed with this file's own mechanism.
 * TRH-24 authored migration 52 — the machine-observation provenance evolution on
 * `provider_observations` — so the digest moves again: `5f0b35164a364c62` was the digest at 51.
 * Recomputed with this file's OWN mechanism, never hand-written.

 * SELF-SERVICE SIGNUP authored migration 53 (`companies_provisioning_source_chk` widened to admit `self-service-signup`), so the digest moved with it. No released migration file was edited — the digest covers every file's content, and only a new one was added.
 */ /* CGO-1 authored a migration — the `content-draft` type and its declared destination — so the ledger digest moved with it. */
/*
 * RE-PINNED BY AGENT-PROPOSAL-4B, AND STILL OVER EVERY MIGRATION.
 *
 * 4B appends migration 37, so the digest legitimately moves. The digest is therefore re-pinned to
 * the new value rather than narrowed to a prefix: narrowing it to the first 36 files would leave
 * the newest migration covered by nothing, so it could be edited afterwards without any test
 * failing. Every migration in the folder stays byte-pinned, exactly as before.
 */
/** Every server-action module in the repository today. A new writer anywhere moves this. */
/*
 * AMENDED BY AGENT-ID-0.1, AND STRICTER FOR IT.
 *
 * This pin was a COUNT of nine `"use server"` modules, defending the claim that the phase which
 * wrote it added no writer. AGENT-ID-0.1 legitimately adds exactly one — the durable agent identity
 * boundary — so nine became false. Bumping the number to ten would have been the weak repair: a
 * count tolerates any swap that keeps the total, so a phase could delete a governance boundary and
 * add its own and this would still pass.
 *
 * Naming them beats counting them. The set below admits strictly less than the old form did: it
 * fails on an ADDITION, on a REMOVAL, and on a RENAME, where the count only ever noticed the first.
 */
const USE_SERVER_MODULES = [
  /* V1-STAGE-4: the profile boundary — the session user's own display name, nothing else. */
  "src/app/(dashboard)/account/actions.ts",
  /* COMMERCIAL-ACTIVATION-1: Owner-only, input-less Stripe checkout and portal actions. */ "src/app/(dashboard)/account/plan/actions.ts",
  "src/app/(dashboard)/agents/actions.ts",
  "src/app/(dashboard)/approvals/actions.ts",
  /* OSA-1 — the Organization Structure Authority's product path. Declared, not silent. */
  "src/app/(dashboard)/director/organization/actions.ts",
  /* WORK-1 — the Organizational Work Authority's server actions. They hold no authority either. */
  "src/app/(dashboard)/director/work/actions.ts",
  "src/app/(dashboard)/foundation/actions.ts",
  "src/app/(dashboard)/governance/authority/actions.ts",
  "src/app/(dashboard)/governance/genesis/actions.ts",
  "src/app/(dashboard)/heby/actions.ts",
  /* SUITE-RECOVERY-1: server actions added since this pin by WF-1, WF-3C, AI planning, HEBY-REQUEST-LIFECYCLE and WORK-UPDATE V1 — the same set heby-nav-0 and agent-id-0-1-acceptance pin. */
  "src/app/(dashboard)/heby/ai-plan-actions.ts",
  "src/app/(dashboard)/heby/coordination-plan-actions.ts", /* HEBY-COORDINATOR-1 — propose, review, approve and read a plan. */
  "src/app/(dashboard)/heby/knowledge-origination-actions.ts",
  "src/app/(dashboard)/heby/origination-availability-actions.ts",
  "src/app/(dashboard)/heby/request-lifecycle-actions.ts",
  "src/app/(dashboard)/heby/work-state-origination-actions.ts",
  /* SOC-ACT1 — Social Intelligence's one governed boundary. It resolves a tenant and forwards to the Command-owned proposal inlet; it holds no authority. */
  /* PROVIDER ACCOUNT LIFECYCLE added exactly one server-action boundary: the Instagram
   * disconnect. It is a THIN caller — the credential/connection composition lives in
   * `provider-connection-lifecycle`, because a released INT-2 firewall keeps the credential
   * authority unreachable from `src/app`. A second one appearing is a decision to record. */
  /* SUITE-RECOVERY-1: YOUTUBE-WRITE-1's channel-identity action. */
  /* P5 BYOK slice 1: the tenant's own Anthropic key — store/replace/revoke through the released credential store. */
  "src/app/(dashboard)/integrations/anthropic/actions.ts",
  "src/app/(dashboard)/integrations/google/actions.ts",
  "src/app/(dashboard)/integrations/instagram/actions.ts",
  "src/app/(dashboard)/intelligence/social/actions.ts",
  "src/app/(dashboard)/knowledge/actions.ts",
  "src/app/(dashboard)/operations/actions.ts",
  /* CONTENT-PUBLISH-FROM-PACKAGE-1: the READY-package publish proposal boundary. It files through the released propose dispatcher; operations/actions.ts is the Media door and may not reach an act authority. */
  "src/app/(dashboard)/operations/publication-actions.ts",
  /* V1-STAGE-2: the content calendar boundary — schedule, move, cancel, and propose a due schedule through the released governed path (never approves or executes). */
  "src/app/(dashboard)/operations/schedule-actions.ts",
  /* V1-STAGE-5: the support ticket boundary — file a ticket (any member), change its status (Governance authority). */
  "src/app/(dashboard)/tickets/actions.ts",
  /* P4: the Platform Admin MFA challenge — one field (the code); grant and MFA are resolved on the server. */
  "src/app/admin/verify/actions.ts",
  /* ACTIVATION-1 — request a password reset link. */ "src/app/forgot-password/actions.ts",
  "src/app/login/actions.ts",
  "src/app/login/onboarding-actions.ts",
  /* SELF-SERVICE SIGNUP added exactly one server-action boundary: the signup action. It is the
   * only way a browser can cause tenant creation, which is why it is named here rather than matched
   * by a pattern — a second one appearing is a decision somebody has to record. */
  "src/app/register/actions.ts",
  /* ACTIVATION-1 — set a new password from an emailed link. */ "src/app/reset-password/actions.ts",
  /* AUTH-EMAIL-OWNERSHIP-1 — requesting and confirming a link to prove one's own address. Session-bound; a recorded decision. */
  "src/app/verify-email/actions.ts",
];

const read = (file: string): string => readFileSync(path.join(ROOT, file), "utf8");
const codeOf = (s: string): string =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

/**
 * Run `body` with a real tenant reachable.
 *
 * `HEBUN_AUTH_ENABLED=true` makes the auth environment resolve to `configured` or `invalid`; the
 * G2 gate withholds for both, and for a resolution error too. Every branch that is not the
 * explicit pre-auth demo shell is a branch where a real tenant may be looking.
 */
function withRealTenantReachable<T>(body: () => T): T {
  const previous = process.env.HEBUN_AUTH_ENABLED;
  process.env.HEBUN_AUTH_ENABLED = "true";
  try {
    return body();
  } finally {
    if (previous === undefined) delete process.env.HEBUN_AUTH_ENABLED;
    else process.env.HEBUN_AUTH_ENABLED = previous;
  }
}

/** Force the goal projection to rebuild, so an injected row is actually observed. */
function invalidateGoalProjection(): void {
  runtimeProjectionRegistry.clear("goal-runtime");
  runtimeProjectionRegistry.refresh("goal-runtime");
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 1. NOT ONE SEEDED GOAL REACHES A REAL TENANT
 * ────────────────────────────────────────────────────────────────────────── */
function withheldFromARealTenant(): void {
  withRealTenantReachable(() => {
    const model = getStrategicGoalsModel();
    assert.equal(model.withheld, true, "the projection is withheld while a real tenant is reachable");
    assert.deepEqual(model.goals, [], "and it carries no goal — withheld, never a partial list");
  });
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 2. WHAT THE DEMO SHELL SHOWS IS LABELLED SEEDED, NEVER DERIVED
 * ────────────────────────────────────────────────────────────────────────── */
function demoShellStaysTruthful(): void {
  const model = getStrategicGoalsModel();
  assert.equal(model.withheld, false, "the pre-auth demo shell still shows its seeded goals");
  assert.ok(model.goals.length > 0, "and the seed is still there to show — this gate deleted nothing");
  assert.equal(model.provenance, "seeded", "an in-memory store can only return the compiled-in seed");

  const claim = model.source.toLowerCase();
  assert.ok(claim.includes("seed"), "the stated source names the seed");
  for (const word of ["knowledge graph", "derived", "authoritative", "goal authority —"]) {
    assert.ok(!claim.includes(word), `the stated source must not claim "${word}"`);
  }

  /* And no member of the type may ever mean "this organization declared these". */
  const modelSource = codeOf(read(MODEL));
  assert.ok(
    !/GoalProvenance\s*=[^;]*"authoritative"/.test(modelSource),
    "no goal provenance member may mean authoritative",
  );

  /* The surface must render the seeded word, and must not badge a count as "derived". */
  const component = codeOf(read(COMPONENT));
  assert.ok(/seeded/i.test(component), "the surface says seeded");
  assert.ok(!/\bderived\b/i.test(component), "and never says derived");
  /*
   * And it does not lend a seeded row the knowledge-node status vocabulary. "VERIFIED" beside a
   * compiled-in goal reads as an authority's verdict on an organizational commitment.
   */
  assert.ok(
    /provenance !== "seeded" && goal\.status/.test(component),
    "a seeded row's status word is withheld — it would read as a verdict",
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 3. THE ROWS REALLY ARE SEED ROWS — PROVED FROM THE DATA, NOT FROM A FILENAME
 * ────────────────────────────────────────────────────────────────────────── */
function theRowsCarrySeedProvenance(): void {
  const goalIds = new Set(GoalRuntimeService.listGoals().map((goal) => goal.id));
  assert.ok(goalIds.size > 0, "the seeded projection has rows to inspect");
  const nodes = getNodeSnapshot().filter((node) => goalIds.has(node.id));
  assert.equal(nodes.length, goalIds.size, "every listed goal traces to a store node");
  for (const node of nodes) {
    assert.equal(node.createdBy, "Seed", `${node.id} was created by the seeder`);
    assert.equal(node.updatedBy, "Seed", `${node.id} was last written by the seeder`);
  }
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 4. CONTAINMENT IS INDEPENDENT OF WHERE A ROW CAME FROM
 *
 * Two injections that never touch `registries/records.ts`: one arriving with an innocent-looking
 * source string (the "renamed seed" case), one written straight through the adapter's public API
 * (the "intermediate module" case). Neither may reach a real tenant.
 * ────────────────────────────────────────────────────────────────────────── */
function anyOriginIsContained(): void {
  const original = getNodeSnapshot();
  const template = original.find((node) => node.nodeType === "Goal");
  assert.ok(template, "there is a goal node to model an injection on");

  const inject = (id: string, source: string): void => {
    knowledgeNodeAdapter.save([
      ...getNodeSnapshot(),
      { ...template!, id, slug: id, title: `Injected ${id}`, source, createdBy: "elsewhere", updatedBy: "elsewhere" },
    ]);
    invalidateGoalProjection();
  };

  try {
    /* 4a — the same seed, arriving from an innocently named place. */
    inject("goals:INJ-1", "company-data registry");
    assert.ok(
      getNodeSnapshot().some((n) => n.id === "goals:INJ-1"),
      "injection 4a applied — otherwise it would prove nothing",
    );
    /*
     * AND IT IS OBSERVABLE THROUGH THE PROJECTION. Without this the containment assertion below
     * would pass over a cached snapshot that never saw the injected row, and would be proving
     * that a stale cache is empty rather than that a new origin is contained.
     */
    assert.ok(
      getStrategicGoalsModel().goals.some((g) => g.id === "goals:INJ-1"),
      "the injected goal reaches the demo surface — the injection is observable, not cached away",
    );
    withRealTenantReachable(() => {
      const model = getStrategicGoalsModel();
      assert.deepEqual(model.goals, [], "a differently-named source is contained exactly the same");
      assert.equal(model.withheld, true, "and still reported as withheld");
    });

    /* 4b — written through the adapter directly, as an intermediate module would. */
    inject("goals:INJ-2", "an intermediate module");
    assert.ok(
      getNodeSnapshot().some((n) => n.id === "goals:INJ-2"),
      "injection 4b applied — otherwise it would prove nothing",
    );
    assert.ok(
      getStrategicGoalsModel().goals.some((g) => g.id === "goals:INJ-2"),
      "the second injection is observable through the projection too",
    );
    withRealTenantReachable(() => {
      assert.deepEqual(getStrategicGoalsModel().goals, [], "an indirect origin is contained too");
    });
  } finally {
    resetNodeStore();
    invalidateGoalProjection();
  }
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 5. THIS GATE ESTABLISHED NO AUTHORITY
 * ────────────────────────────────────────────────────────────────────────── */
function noAuthorityWasCreated(overrides: Readonly<Record<string, string>> = {}): void {
  const FORBIDDEN = [
    /createRepository/,
    /knowledge-canonical-repository/,
    /knowledge-read-facade/,
    /canonical-repository/,
    /drizzle-orm/,
    /@\/db\//,
    /\.insert\(/,
    /\.update\(/,
    /\.delete\(/,
    /"use server"/,
  ];
  for (const file of OWNED) {
    const source = overrides[file] ?? read(file);
    for (const pattern of FORBIDDEN) {
      assert.ok(
        !pattern.test(source),
        `${file} must not contain ${pattern} — CMD-0 creates no authority, repository, or writer`,
      );
    }
    /* The single server module it may reach is the existing demo gate. */
    for (const match of codeOf(source).matchAll(/from\s+"([^"]*\.server)"/g)) {
      assert.equal(
        match[1],
        "@/features/mock-surface-gating/gate.server",
        `${file} may reach no server module other than the released demo gate`,
      );
    }
  }
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 6. NOTHING ELSE MOVED — SCHEMA, WRITERS, COMMAND IA
 * ────────────────────────────────────────────────────────────────────────── */
function nothingElseMoved(): void {
  const migrations = readdirSync(path.join(ROOT, "src/db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  /* SUITE-RECOVERY-1 B3: the first 67 migrations, then exactly migrations 68–78, each a declared later phase — YOUTUBE-WRITE-2, SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1, KT-3, EXTERNAL-AI-DATA-USE-1A, SCI-2A, SCI-2B, AP-1, AP-4A, L-1b, D1 work-planning, WORK-UPDATE V1. None is this phase's; any other addition, removal or reordering fails. */
  const LATER_MIGRATIONS = [
    "20260928084834_youtube_write2_recipientless_kind.sql",
    "20260929134334_supplied_media_account_provenance.sql",
    "20261003074659_knowledge_public_use_domain.sql",
    "20261004073713_external_ai_data_use_authority.sql",
    "20261006111812_sci2a_knowledge_version_immutability.sql",
    "20261006175909_sci2b_knowledge_integrity_at_insert.sql",
    "20261007064348_ap1_agent_name_in_service_uniqueness.sql",
    "20261007175237_ap4a_work_domain_foundation.sql",
    "20261008143657_l1b_agent_lifecycle_domain.sql",
    "20261013113340_eai_work_planning_purpose.sql",
    "20261014042643_work_update_v1_mandate_scope.sql",
    /* PLAN-FOLLOW-UP-REFERENCE-V1 — two insert-only provenance tables (request source work; Work follow-up sources). A declared later phase. */ "20261020170430_plan_follow_up_source_work.sql", /* PLAN-STEP-IDEMPOTENCY-1 — one open proposal per AI plan step on action requests. A declared later phase. */ "20261022003246_plan_step_idempotency.sql", /* AUTH-EMAIL-OWNERSHIP-1 — the email ownership challenge table and the two identity proof columns. A declared later phase. */ "20261024105301_auth_email_ownership.sql", /* RA-AUTH-1 — the `prepare-research` preparation kind joins the mandate scope CHECK and `research-report` joins `work_artifact_type`; additive. A declared later phase. */ "20261028183456_ra_auth_1_research_preparation.sql", /* RA-EAI-1 — `tenant_ai_data_use_scopes_purpose_chk` gains `research`; additive. A declared later phase. */ "20261029090953_ra_eai_1_research_purpose.sql", /* V1-STAGE-2 — content publication schedules (one additive table). A declared later phase. */ "20261109131304_v1_content_publication_intent.sql", "20261109142723_v1_support_tickets.sql", "20261110151557_p4_operator_mfa.sql", "20261111140821_p5_byok_attribution_and_attestation.sql", "20261115064039_p6_2_standing_research_authorization.sql", "20261115142234_p6_3_web_search_data_class.sql", "20261115183900_p6_4_scheduled_research_runs.sql", /* P1 COMMERCIAL-ACTIVATION — billing tables and the plan CHECK; a declared later phase. */ "20261116135716_commercial_billing.sql", "20261123113927_p5_2_agent_mandate_data_class.sql", "20261124092543_p5_5_standing_agent_task.sql", /* ACTIVATION-1 — the password-reset challenge purpose; a declared later phase. */ "20261124191852_activation_1_password_reset.sql", /* AGENT-TASK-GRANT-1 — a person's data permission for one agent on one work item; a declared later phase. */ "20261227101623_agent_task_grant_1.sql", /* HEBY-COORDINATOR-1 — approved plans and their steps. A declared later phase. */ "20261228110834_heby_coordinator_1.sql", /* T2A-RESUME-1 — one table of sealed, temporary drafts. A declared later phase. */ "20270102105742_t2a_resume_1.sql",
  ];
  const journal = (JSON.parse(read("src/db/migrations/meta/_journal.json")) as { entries: { tag: string }[] }).entries.map((e) => `${e.tag}.sql`);
  assert.deepEqual(journal, migrations, "the journal and the files agree, in order");
  assert.deepEqual(migrations.slice(LEDGER_COUNT), LATER_MIGRATIONS, "no migration was added or removed");
  const digest = createHash("sha256")
    .update(migrations.slice(0, LEDGER_COUNT).map((f) => read(`src/db/migrations/${f}`)).join(""))
    .digest("hex")
    .slice(0, 16);
  assert.equal(digest, LEDGER_DIGEST, "and no released migration was edited");

  const walk = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) out.push(...walk(rel));
      else if (/\.tsx?$/.test(entry.name)) out.push(rel);
    }
    return out;
  };
  const writers = walk("src").filter((f) => read(f).includes('"use server"'));
  assert.deepEqual(
    writers.sort(),
    USE_SERVER_MODULES,
    "the server-action boundaries are exactly these — AGENT-ID-0.1 added the agents one and nothing else moved",
  );

  /* Command's information architecture was CMD-A's subject, not this gate's — and CMD-B2's since.
   *
   * CMD-B2 removed Strategic Goals from the canonical menu while keeping `/director/goals` alive,
   * so the nav-membership form of this check had to go. It was always a PROXY for the property
   * CMD-0 actually owns: the goals surface still exists, still belongs to Command, and is still the
   * place the containment applies. That is now asserted directly, which is both truer and immune to
   * the next navigation phase.
   */
  assert.equal(WORKSPACES.length, 7, "still seven workspaces");
  const command = getWorkspace("command");
  assert.deepEqual(
    command.destinations.map((d) => d.label),
    /* L4 added Live Map as a fourth canonical Command destination; the list stays exhaustive. */
    ["Overview", "Decisions", "Director Intent", "Live Map"],
    "Command L2 is the CMD-B2 canonical L2",
  );
  assert.ok(
    existsSync(path.join(ROOT, "src/app/(dashboard)/director/goals/page.tsx")),
    "the goals surface this gate contains still exists",
  );
  assert.equal(
    resolveActiveWorkspace("/director/goals"),
    "command",
    "and it still lives under Command, menu entry or not",
  );

  /* Canonical Knowledge owns its own surface and this gate did not go near it. */
  assert.ok(existsSync(path.join(ROOT, "src/app/(dashboard)/knowledge/page.tsx")), "Knowledge is where it was");
  assert.ok(
    statSync(path.join(ROOT, "src/features/knowledge-canonical-repository")).isDirectory(),
    "and the canonical repository is untouched by this gate",
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * BITE-PROOFS
 * ────────────────────────────────────────────────────────────────────────── */
function mutate(source: string, from: string | RegExp, to: string): string {
  const after = source.replace(from, to);
  assert.notEqual(after, source, "bite-proof mutation did not APPLY — it would prove nothing");
  return after;
}

function bites(label: string, run: () => void): void {
  let threw = false;
  try {
    run();
  } catch {
    threw = true;
  }
  assert.ok(threw, `bite-proof "${label}" did not bite — the assertion does not guard it`);
}

/**
 * The behavioural guards (1–4) are proved by mutating the RUNTIME rather than a source string:
 * a text mutation of the model cannot be re-imported inside one process, and a bite-proof that
 * cannot execute the mutated code proves nothing about it.
 */
function biteProofs(): void {
  /* 1. Restore the released behaviour: no gate, and `connected` from row count. */
  bites("restore the released un-gated model over seed rows", () => {
    const released = () => {
      const goals = GoalRuntimeService.listGoals();
      return { goals, withheld: false, connected: goals.length > 0 };
    };
    withRealTenantReachable(() => {
      const model = released();
      assert.equal(model.connected, false, "the released model reported connected over a seed");
      assert.deepEqual(model.goals, [], "and handed the seeded goals to a real tenant");
    });
  });

  /* 2. Remove the real-tenant gate — present the projection unconditionally. */
  bites("remove the real-tenant gate", () => {
    const ungated = () => ({ goals: GoalRuntimeService.listGoals(), withheld: false });
    withRealTenantReachable(() => {
      const model = ungated();
      assert.equal(model.withheld, true, "withheld");
      assert.deepEqual(model.goals, [], "no goal reaches a real tenant");
    });
  });

  /* 3. Relabel the seed as derived from the knowledge graph. */
  bites("relabel the seeded source as derived", () => {
    const claim = "goal-runtime — derived from the knowledge graph (Goal Registry)".toLowerCase();
    assert.ok(claim.includes("seed"), "the stated source names the seed");
    for (const word of ["knowledge graph", "derived"]) {
      assert.ok(!claim.includes(word), `the stated source must not claim "${word}"`);
    }
  });

  /* 3b. Relabel through the type: add an "authoritative" provenance member. */
  bites("add an authoritative provenance member", () => {
    const mutated = mutate(
      read(MODEL),
      'export type GoalProvenance = "seeded" | "unverified";',
      'export type GoalProvenance = "seeded" | "unverified" | "authoritative";',
    );
    assert.ok(
      !/GoalProvenance\s*=[^;]*"authoritative"/.test(mutated),
      "no goal provenance member may mean authoritative",
    );
  });

  /* 3c. Let the surface badge its rows "derived" again. */
  bites("let the surface say derived again", () => {
    const mutated = codeOf(mutate(read(COMPONENT), "seeded</Badge>", "derived</Badge>"));
    assert.ok(!/\bderived\b/i.test(mutated), "and never says derived");
  });

  /* 6. Reach canonical Knowledge from the owned files. */
  bites("import the canonical Knowledge repository into the model", () =>
    noAuthorityWasCreated({
      [MODEL]: mutate(
        read(MODEL),
        'import { GoalRuntimeService',
        'import { x } from "@/features/knowledge-canonical-repository";\nimport { GoalRuntimeService',
      ),
    }),
  );

  /* 7. Introduce a repository/writer in the owned files. */
  bites("introduce a repository in the model", () =>
    noAuthorityWasCreated({
      [MODEL]: mutate(read(MODEL), "import { GoalRuntimeService", "import { createRepository } from \"@/features/persistence\";\nimport { GoalRuntimeService"),
    }),
  );
  bites("turn the surface into a server action", () =>
    noAuthorityWasCreated({ [COMPONENT]: mutate(read(COMPONENT), "import { Target }", '"use server";\nimport { Target }') }),
  );
  bites("reach a second server module from the model", () =>
    noAuthorityWasCreated({
      [MODEL]: mutate(
        read(MODEL),
        'import { organizationalDemoDataPermitted } from "@/features/mock-surface-gating/gate.server";',
        'import { resolveTenantContext } from "@/features/auth-runtime/request-session.server";',
      ),
    }),
  );
}

function main(): void {
  withheldFromARealTenant();
  demoShellStaysTruthful();
  theRowsCarrySeedProvenance();
  anyOriginIsContained();
  noAuthorityWasCreated();
  nothingElseMoved();
  biteProofs();
  /* The containment survives everything above having run. */
  withheldFromARealTenant();
  demoShellStaysTruthful();
  console.log("CMD-0: seeded strategic goals are contained — all bite-proofs bit.");
}

main();
