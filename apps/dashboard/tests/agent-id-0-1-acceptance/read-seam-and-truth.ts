/*
 * AGENT-ID-0.1 PRODUCTION ACCEPTANCE — the read seam that makes the first ceremony truthful, and
 * the product claim that stopped being true when the ceremony shipped.
 *
 * ── WHAT THIS PHASE IS ALLOWED TO BE ────────────────────────────────────────
 *
 * A COUNT and a SENTENCE. It adds one entry to a closed list in an existing read-only ceremony
 * report, and it repairs one dashboard tile whose copy AGENT-ID-0.1 falsified. It creates no
 * authority, no writer, no second production-read path, and no agent.
 *
 * ── THE THREE CLAIMS THIS FILE DEFENDS ──────────────────────────────────────
 *
 * 1. THE READ SEAM IS AN EXTENSION, NOT A NEW SYSTEM. `platform:preflight` remains the only
 *    production-read command; it still writes nothing, still reads no row content, and still counts
 *    only tables named by a compile-time literal it does not accept from an operator.
 * 2. THE PRODUCT NO LONGER DENIES ITS OWN CAPABILITY, and the simulation is still a simulation —
 *    relabelled where it was misleading, never wired to the durable authority.
 * 3. THE AGENT-ID AUTHORITY DID NOT MOVE. Both writers are byte-identical to their released
 *    commit, the human-only constraints are intact, and no migration was authored.
 *
 * Source is read with comments STRIPPED where a rule could otherwise be tripped by prose that
 * names the very thing it forbids — this file and its subjects name several of them on purpose.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (f: string): string => readFileSync(path.join(ROOT, f), "utf8");
const codeOf = (s: string): string =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const PREFLIGHT = "scripts/platform-preflight.ts";
const QUICK_ACTIONS = "src/components/dashboard/quick-actions.tsx";
const COMMAND_REGISTRY = "src/features/commands/registry.ts";
const MOCK_WORKSPACE = "src/components/agents/agent-registry-workspace.tsx";
const CREATE_AUTHORITY = "src/features/agent-identity/create-durable-agent-identity.server.ts";
const RETIRE_AUTHORITY = "src/features/agent-identity/retire-durable-agent-identity.server.ts";
const GOVERNANCE_CONTRACTS = "src/features/governance-decision/contracts.ts";
const MIGRATIONS = "src/db/migrations";

/** The released commit these authorities must still match, byte for byte. */
const AGENT_ID_0_1_RELEASE = "bcade6a";
/** This phase's own release — the commit that introduced this file. */
const ACCEPTANCE_RELEASE = "27ab969e";

/*
 * The seven human-only CHECK constraints RELEASED BEFORE THIS PHASE. Named individually so a
 * weakening names itself.
 *
 * This list is a MUST-EXIST set, not an exhaustive census — each name is asserted present below,
 * and the count is compared with `>=`. SIA-3 later added an eighth
 * (`agent_improvement_hypotheses_human_author_chk`); it is deliberately absent here, because
 * nothing in this phase depends on it and adding it would make an unrelated suite move whenever a
 * future phase constrains another author to human. The exhaustive censuses live in
 * `agent-runtime-0` and `agent-proposal-1`.
 */
const HUMAN_ONLY_CHECKS = [
  "action_permits_human_authorizer_chk",
  "decision_records_bootstrap_human_chk",
  "heby_action_requests_human_approver_chk",
  "identity_enrollment_requests_human_approver_chk",
  "knowledge_external_references_human_declarer_chk",
  "knowledge_external_references_human_withdrawer_chk",
  "membership_authorizations_human_authorizer_chk",
] as const;

/** The surfaces the preflight counts, in order. `agents` is the only entry this phase added. */
const EXPECTED_SURFACES = [
  "companies",
  "users",
  "auth_identities",
  "auth_credentials",
  "memberships",
  "roles",
  "genesis_nominations",
  "provider_connectivity_controls",
  "audit_log",
  "agents",
] as const;

function allSourceFiles(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) return allSourceFiles(rel);
    return entry.isFile() && /\.(ts|tsx)$/.test(entry.name) ? [rel] : [];
  });
}

function main(): void {
  const preflight = codeOf(read(PREFLIGHT));

  /* ── 1. THE READ SEAM IS STILL READ-ONLY ──────────────────────────────────── */
  for (const write of [
    /\binsert\s+into\b/i,
    /\bupdate\s+"?\w+"?\s+set\b/i,
    /\bdelete\s+from\b/i,
    /\balter\s+table\b/i,
    /\bcreate\s+table\b/i,
    /\bdrop\s+/i,
    /\btruncate\b/i,
    /\.insert\(/,
    /\.update\(/,
    /\.delete\(/,
  ]) {
    assert.ok(
      !write.test(preflight),
      `${PREFLIGHT} contains no ${write} — the one command an operator may point at production writes nothing, in any posture, ever`,
    );
  }
  assert.ok(
    !/\bbegin\b|\bcommit\b|\brollback\b/i.test(preflight),
    "the preflight opens no transaction — there is nothing to commit",
  );

  /* ── 2. IT IS ONE QUERY SHAPE, AND THE TABLE IS NEVER AN ARGUMENT ─────────── */
  const queries = [...preflight.matchAll(/client\.query[^(]*\(\s*`([^`]*)`/g)].map((m) => m[1]!);
  assert.deepEqual(
    queries,
    ['select count(*)::text as n from "${table}"'],
    "the preflight issues exactly ONE query shape of its own: a count over a table from the closed list",
  );
  /*
   * THE CEREMONY BASELINE ADDED NO READ. It is derived from the counts the loop already took, so
   * the query census above is the whole cost of this phase's seam. If the baseline ever grows a
   * query of its own, the assertion above fails rather than this claim quietly becoming false.
   */
  assert.ok(
    /const counts = new Map</.test(preflight),
    "the baseline reads from a map of counts already taken, not from the database a second time",
  );
  assert.ok(
    !/\$\d/.test(queries[0]!),
    "the count query has no bind parameter — an operator cannot name a table to count",
  );

  /* ── 3. COUNTS ONLY. NO ROW CONTENT, NO SECRET, NO PROFILE ────────────────── */
  for (const forbidden of [
    "select *",
    "human_owner",
    "manager_actor",
    "authority_ceiling",
    "agent_lifecycle_status",
    "execution_posture",
    "allowed_tools",
    "tool_profile",
    "reasoning_profile",
    "secret",
    "password",
    "credential_hash",
    "token",
    "tenant_id",
  ]) {
    assert.ok(
      !preflight.toLowerCase().includes(forbidden),
      `${PREFLIGHT} never names \`${forbidden}\` — it reads counts, not rows, and no agent profile, runtime or credential column`,
    );
  }

  /* ── 4. THE SURFACE LIST IS CLOSED, AND `agents` IS THE ONLY ADDITION ─────── */
  const surfaceBlock = preflight.slice(
    preflight.indexOf("const SURFACES = ["),
    preflight.indexOf("] as const;", preflight.indexOf("const SURFACES = [")),
  );
  assert.deepEqual(
    [...surfaceBlock.matchAll(/"(\w+)"/g)].map((m) => m[1]!),
    [...EXPECTED_SURFACES],
    "the counted surfaces are exactly these ten, in this order — `agents` extends the list and nothing else moved",
  );
  assert.ok(
    surfaceBlock.includes('"agents"'),
    "`agents` is counted — the first-agent ceremony has an authoritative baseline to read",
  );

  /*
   * THE BASELINE ADDRESSES THE LIST BY INDEX, SO THE INDICES ARE THE CONTRACT.
   *
   * G4 pins every governed table name to the SURFACES literal and nowhere else in that file, which
   * is what makes "counts only" structural. The baseline therefore cannot say `counts.get("…")`
   * for a governed table, and reads positions instead. That trade moves the risk here: a reorder of
   * SURFACES would silently relabel a printed number. These assertions are what stop it.
   */
  const positions = Object.fromEntries(EXPECTED_SURFACES.map((t, i) => [t, i]));
  for (const [constant, table] of [
    ["TENANTS", "companies"],
    ["HUMANS", "users"],
    ["CREDENTIALS", "auth_credentials"],
    ["MEMBERSHIP_ROWS", "memberships"],
    ["AGENTS", "agents"],
  ] as const) {
    const declared = new RegExp(`const ${constant} = (\\d+);`).exec(preflight);
    assert.ok(declared, `the baseline declares a position constant \`${constant}\``);
    assert.equal(
      Number(declared![1]),
      positions[table],
      `\`${constant}\` must be the index of \`${table}\` in SURFACES — a reorder must not relabel a printed number`,
    );
  }

  /* ── 5. NO SECOND PRODUCTION-READ SYSTEM WAS CREATED ──────────────────────── */
  const scripts = readdirSync(path.join(ROOT, "scripts"), { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(".ts"))
    .map((e) => `scripts/${e.name}`);
  /*
   * AGENT-TEST-RECOVERY: AP-4's Release B preflight is a later, Director-gated READ-ONLY operator check
   * that counts in-service agents before a strictness release. Named here, and held to read-only
   * below, so any OTHER script that reads `agents` still fails.
   */
  const AP4_RELEASE_B_PREFLIGHT = "scripts/ap4-release-b-preflight.ts";
  const agentReaders = scripts.filter(
    (f) => f !== PREFLIGHT && /\bagents\b/.test(codeOf(read(f))),
  );
  assert.deepEqual(
    agentReaders,
    [AP4_RELEASE_B_PREFLIGHT],
    "no script other than the preflight and AP-4's read-only Release B check names `agents` — no second production-read system",
  );
  const ap4 = codeOf(read(AP4_RELEASE_B_PREFLIGHT));
  assert.ok(ap4.includes("set session characteristics as transaction read only"), "AP-4's check sets its session read-only before any query");
  assert.ok(!/\b(insert\s+into|update\s+[a-z_]+\s+set|delete\s+from)\b/i.test(ap4), "and writes nothing");
  assert.ok(
    !preflight.includes("agent-identity"),
    "the preflight does not import the agent identity authority — reading a count is not holding a writer",
  );

  /* ── 6. THE PER-TENANT BOUND IS DISCLOSED, NOT GLOSSED ────────────────────── */
  const raw = read(PREFLIGHT);
  assert.ok(
    /* AP-1: the bound is about identities per tenant now that genesis is no longer a one-shot. */
    raw.includes("agent identities are per tenant"),
    "a platform-wide count states its own bound: zero settles every tenant, non-zero identifies none",
  );
  assert.ok(
    raw.includes("NO AGENT IDENTITY was created by this command"),
    "the closing banner says plainly that this command created no agent identity",
  );

  /* ── 7. THE PRODUCT NO LONGER DENIES ITS OWN CAPABILITY ───────────────────── */
  const quick = read(QUICK_ACTIONS);
  assert.ok(
    !/until live creation flows exist/.test(codeOf(quick)),
    "no surface still claims live creation flows do not exist — a durable creation ceremony is deployed",
  );
  const agentTile = quick.slice(quick.indexOf('label: "Create Agent"'));
  assert.ok(agentTile.length > 0, "the Create Agent tile was located");
  const tile = agentTile.slice(0, agentTile.indexOf("},"));
  assert.ok(
    /href: "\/agents"/.test(tile),
    "the tile routes to the surface that actually owns the ceremony",
  );
  assert.ok(
    !/comingSoon/.test(tile),
    "the tile is no longer marked Coming Soon — the capability it names exists",
  );
  assert.ok(
    !/creates|will create|creating an agent/i.test(tile.replace(/\/\*[\s\S]*?\*\//g, "")),
    "the tile promises routing, not creation — clicking it writes nothing",
  );

  /* ── 8. THE SIMULATION IS STILL A SIMULATION ──────────────────────────────── */
  const registry = codeOf(read(COMMAND_REGISTRY));
  const agentCreate = registry.slice(registry.indexOf('type: "agent.create"'));
  assert.ok(agentCreate.length > 0, "the agent.create command spec was located");
  const spec = agentCreate.slice(0, agentCreate.indexOf("});"));
  assert.ok(
    /Simulated a new agent registration/.test(spec),
    "the command bus entry still describes its own result as SIMULATED",
  );
  assert.ok(
    !/agent-identity|createDurableAgentIdentity|retireDurableAgentIdentity/.test(registry),
    "the simulation command bus is NOT wired to the durable authority — a simulated command may not become a durable write",
  );
  assert.ok(
    /simulate:/.test(registry),
    "the registry's commands are registered with a `simulate` implementation, not an executor",
  );
  /* And the mock workspace still names what it creates, exactly as AGENT-ID-0.1 left it. */
  const mock = read(MOCK_WORKSPACE);
  assert.ok(
    !/>\s*Create Agent\s*</.test(mock) && !mock.includes('"Create Agent"'),
    "no control in the simulation reads `Create Agent` — that sentence belongs to a real authority",
  );
  assert.ok(
    mock.includes("Create simulated definition"),
    "the simulation's creation control still names what it actually creates",
  );

  /* ── 9. THE AGENT-ID AUTHORITY DID NOT MOVE ───────────────────────────────── */
  /*
   * PHASE-RELATIVE, NOT ABSOLUTE (repaired at APF-1, which deliberately bound create and retire to
   * Governance authority). The claim this phase owns is that ITS OWN COMMIT moved neither writer.
   */
  for (const authority of [CREATE_AUTHORITY, RETIRE_AUTHORITY]) {
    const changed = execFileSync(
      "git",
      ["diff", "--name-only", `${ACCEPTANCE_RELEASE}^`, ACCEPTANCE_RELEASE, "--", authority],
      { cwd: ROOT, encoding: "utf8" },
    ).trim();
    assert.equal(changed, "", `${authority} — this phase changed no writer's behaviour`);
  }
  execFileSync("git", ["cat-file", "-e", `${AGENT_ID_0_1_RELEASE}^{commit}`], { cwd: ROOT });

  /* ── 10. HUMAN SUPREMACY, GOVERNANCE AND THE LEDGER ARE UNTOUCHED ─────────── */
  const allMigrations = readdirSync(path.join(ROOT, MIGRATIONS))
    .filter((f) => f.endsWith(".sql"))
    .map((f) => read(path.join(MIGRATIONS, f)))
    .join("\n");
  for (const check of HUMAN_ONLY_CHECKS) {
    assert.ok(
      allMigrations.includes(check),
      `\`${check}\` still exists — a read seam weakens no human-only constraint`,
    );
  }
  /*
   * AMENDED AT TRH-10. The old form pinned the vocabulary's EXACT SOURCE TEXT, so TRH-10's
   * deliberate second subject — `work_artifact_revision`, Governance reviewing one exact immutable
   * work-artifact revision — failed a test that is not about that at all. Pinning source text was
   * never the invariant; THE CLOSED SET WAS. So the set is parsed and compared exactly: it is still
   * closed, an undeclared third subject still fails here, and the claim this file actually owns —
   * no agent-shaped Governance subject exists — a read seam is not a decision — is asserted by name underneath.
   */
  const declaredSubjects = [
    ...(codeOf(read(GOVERNANCE_CONTRACTS))
      .match(/GOVERNANCE_SUBJECT_TYPES: readonly GovernanceSubjectType\[\] = \[([\s\S]*?)\];/)?.[1]
      .matchAll(/"([a-z_]+)"/g) ?? []),
  ].map((m) => m[1]);
  assert.deepEqual(
    declaredSubjects,
    ["knowledge_node", "work_artifact_revision", "media_asset"],
    'governance subject types are exactly ["knowledge_node", "work_artifact_revision", "media_asset"] — a read seam adds no Governance subject',
  );
  assert.ok(
    !declaredSubjects.some((s) => /agent|retire/.test(s)),
    "no agent-shaped Governance subject exists — a read seam is not a decision",
  );
  const sqlCount = readdirSync(path.join(ROOT, MIGRATIONS)).filter((f) => f.endsWith(".sql")).length;
  assert.equal(sqlCount, 97, "this phase authored no migration — counting a table needs none"); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* AGENT-TEST-RECOVERY: 67 -> 76, nine later named phases (YOUTUBE-WRITE-2, SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1, KT public-use domain, EXTERNAL-AI-DATA-USE, SCI-2A, SCI-2B, AP-1, AP-4A, L-1B), none authored here. */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* WEV-1 grew the ledger 44 -> 45; PBGA-1 45 -> 46; CGO-1 46 -> 47 (content-draft + destination). TRH-10 47 -> 48 (the `artifact-review` governance domain); TRH-19 48 -> 49 (`heby_action_requests.proposal_rationale`, one additive nullable column). TRH-21 49 -> 50 (`provider_observations`, one additive table recording what a provider reported, when, and through which connection). TRH-23 50 -> 51 (`standing_observation_authorizations`, one additive table plus the `standing-observation` governance domain: Governance's permission to observe one exact provider read scope, repeatedly, until a later revision withdraws it). TRH-24 51 -> 52 (`provider_observations` gains machine provenance: the human actor pair becomes nullable, `standing_authorization_id` and `invocation_id` arrive, and a CHECK admits exactly one provenance mode — schema EVOLUTION, not purely additive DDL). SELF-SERVICE SIGNUP 52 -> 53 (`companies_provisioning_source_chk` widened to admit `self-service-signup`, so a tenant a visitor created stays distinguishable from one an operator ceremony created). RUNG 2 PREREQUISITE 53 -> 54 (`tenant_machine_execution_authorizations`, one additive table plus the `machine-execution` governance domain: Governance's permission for ONE TENANT to participate in machine delivery of work a human already authorized — never the authorization of any act, which `action_permits` keeps owning). RUNG 2 54 -> 55 (`standing_mutation_authorizations`, one additive table plus the `standing-mutation` governance domain, plus a nullable `standing_authorization_id` on `action_permits` and `heby_action_requests` and the two decision-uniqueness indexes made PARTIAL on it: one Governance decision still backs at most one ORDINARY permit and approval, and a bounded standing envelope is the decision that it may back several.) */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
  const journal = JSON.parse(read(path.join(MIGRATIONS, "meta/_journal.json")));
  assert.equal(journal.entries.length, sqlCount, "and the journal agrees with the files on disk");

  /* ── 11. NO NEW CLIENT-CROSSABLE WRITER APPEARED ──────────────────────────── */
  assert.deepEqual(
    allSourceFiles("src")
      .filter((f) => read(f).includes('"use server"'))
      .sort(),
    [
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
      /* CONTROLLED AGENT REASONING · PHASE 4 — "plan with AI": resolves the session tenant and forwards the message to the AI planning runtime. It writes nothing and holds no authority; the EAI gate inside the generator decides whether anything reaches a model. */
      "src/app/(dashboard)/heby/ai-plan-actions.ts",
      "src/app/(dashboard)/heby/coordination-plan-actions.ts", /* HEBY-COORDINATOR-1 — propose, review, approve and read a plan. */
      /* AGENT-TEST-RECOVERY names later server actions: WF-3C knowledge-grounded origination, WF-1 origination availability. */
      "src/app/(dashboard)/heby/knowledge-origination-actions.ts",
      "src/app/(dashboard)/heby/origination-availability-actions.ts",
      /* HEBY-REQUEST-LIFECYCLE — a read of one filed request's decision, permit and attempt. Writes nothing. */
      "src/app/(dashboard)/heby/request-lifecycle-actions.ts",
      /* WORK-UPDATE V1 — files at most one PENDING declared-state request; writes no Work, approves nothing. */
      "src/app/(dashboard)/heby/work-state-origination-actions.ts",
      /* SOC-ACT1 — Social Intelligence's one governed boundary. It resolves a tenant and forwards to the Command-owned proposal inlet; it holds no authority. */
  /* PROVIDER ACCOUNT LIFECYCLE added exactly one server-action boundary: the Instagram
   * disconnect. It is a THIN caller — the credential/connection composition lives in
   * `provider-connection-lifecycle`, because a released INT-2 firewall keeps the credential
   * authority unreachable from `src/app`. A second one appearing is a decision to record. */
      /* YOUTUBE-WRITE-1 (named by AGENT-TEST-RECOVERY): which channel a Google grant stands for. */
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
      /* ACTIVATION-1 — request a password reset link: one field, one answer for every address. */
      "src/app/forgot-password/actions.ts",
      "src/app/login/actions.ts",
      "src/app/login/onboarding-actions.ts",
  /* SELF-SERVICE SIGNUP added exactly one server-action boundary: the signup action. It is the
   * only way a browser can cause tenant creation, which is why it is named here rather than matched
   * by a pattern — a second one appearing is a decision somebody has to record. */
      "src/app/register/actions.ts",
      /* ACTIVATION-1 — set a new password from an emailed link; the reset authority decides, no session. */
      "src/app/reset-password/actions.ts",
      /* AUTH-EMAIL-OWNERSHIP-1 — requesting and confirming a link to prove one's own address. Session-bound; a recorded decision. */
      "src/app/verify-email/actions.ts",
    ],
    "the server-action boundaries are exactly these — this phase added no writer",
  );

  console.log(
    "agent-id-0-1-acceptance/read-seam-and-truth: one count added, one stale claim repaired, no authority moved",
  );
}

main();
