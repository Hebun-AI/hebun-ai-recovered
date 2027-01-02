/*
 * L-1b — structural guarantees, read from source. No database.
 *
 * F1 Migration 76 is exactly one additive enum value, and the schema enum carries it.
 * F2 Retirement writes its decision and audit INSIDE its transaction, AFTER the guarded UPDATE, and
 *    through the one decision authority and the one Governance audit writer — no direct insert.
 * F3 The decision authority files the agent-lifecycle subject in its own domain, maps its outcome
 *    on the subject before any generic branch, and refuses any decision type but `revoke`.
 * F4 The agent-lifecycle subject is named only by its owner, the decision authority and retirement.
 * F5 Registration is untouched: still `approve` on subject `agent` in `agent-registration`.
 * F6 Agent identity owns no successor or resume verb (L-2b added suspend and reactivate, nothing else).
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (p: string): string => readFileSync(path.join(ROOT, p), "utf8");
const code = (p: string): string =>
  read(p)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

const MIGRATION = "src/db/migrations/20261008143657_l1b_agent_lifecycle_domain.sql";
const ENUMS = "src/db/schema/_enums.ts";
const RETIRE = "src/features/agent-identity/retire-durable-agent-identity.server.ts";
const PRIOR = "src/features/agent-identity/agent-prior-authority.server.ts";
const CONTRACTS = "src/features/agent-identity/contracts.ts";
const DECISION = "src/features/governance-decision/decision-authority.server.ts";

function walk(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(rel);
    return /\.(ts|tsx)$/.test(entry.name) ? [rel] : [];
  });
}

/* ── F1 ── */
assert.equal(
  read(MIGRATION).trim(),
  `ALTER TYPE "public"."governance_domain" ADD VALUE 'agent-lifecycle';`,
  "migration 76 is exactly one additive enum value",
);
const journal = JSON.parse(read("src/db/migrations/meta/_journal.json")) as { entries: { tag: string }[] };
assert.equal(journal.entries.length, 97); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
assert.equal(journal.entries[75]!.tag, "20261008143657_l1b_agent_lifecycle_domain", "migration 76 is L-1b's");
assert.match(code(ENUMS), /"external-ai-data-use",\s*"agent-lifecycle",\s*"standing-research",\s*"standing-agent-task",\s*"agent-task-data-grant",\s*\]\);/, "the enum gained agent-lifecycle last, P6-2's standing-research after it, and P5-5's standing-agent-task after that, and AGENT-TASK-GRANT-1's agent-task-data-grant last");

/* ── F2 ── */
{
  const retire = code(RETIRE);
  assert.ok(!/\.insert\(/.test(retire), "retirement inserts nothing directly — decision and audit go through their authorities");
  const tx = retire.indexOf("db.transaction(");
  const update = retire.indexOf(".update(agents)");
  const decide = retire.indexOf("writeGovernanceDecisionWithin(");
  const audit = retire.indexOf("recordGovernanceEventWithin(");
  assert.ok(tx > 0 && update > tx, "the transition is inside the transaction");
  assert.ok(decide > update, "the decision is written after the guarded UPDATE");
  assert.ok(audit > decide, "the audit event follows the decision");
  assert.match(retire, /subjectType: AGENT_LIFECYCLE_SUBJECT_TYPE/);
  assert.match(retire, /decisionType: AGENT_RETIREMENT_DECISION_TYPE/);
  assert.ok(retire.indexOf("validateJustification(") < tx, "the reason is checked before the transaction opens");
}

/* ── F3 ── */
{
  const decision = code(DECISION);
  assert.match(decision, /input\.subjectType === AGENT_LIFECYCLE_SUBJECT_TYPE\s*\?\s*AGENT_LIFECYCLE_DOMAIN/, "own domain");
  const outcomeStart = decision.indexOf("const outcome =");
  const firstBranch = decision.slice(outcomeStart, outcomeStart + 200);
  /* L-2b — the lifecycle outcome is chosen on the subject (then by type) before any generic branch. */
  assert.match(firstBranch, /agentLifecycleOutcome !== null\s*\?\s*agentLifecycleOutcome/, "outcome mapped on the subject first");
  assert.match(
    decision,
    /input\.subjectType !== AGENT_LIFECYCLE_SUBJECT_TYPE\s*\?\s*null\s*:\s*input\.decisionType === AGENT_RETIREMENT_DECISION_TYPE\s*\?\s*AGENT_RETIRED_OUTCOME/,
    "revoke on the agent-lifecycle subject is agent-retired",
  );
  const guard = decision.indexOf('"agent-lifecycle-decision-type-unsupported"');
  assert.ok(guard > 0 && guard < decision.indexOf("const domain ="), "unsupported decision types are refused before routing");
  const c = code(CONTRACTS);
  assert.match(c, /AGENT_LIFECYCLE_SUBJECT_TYPE = "agent-lifecycle"/);
  assert.match(c, /AGENT_RETIREMENT_DECISION_TYPE = "revoke"/);
  assert.match(c, /AGENT_LIFECYCLE_DOMAIN = "agent-lifecycle"/);
  assert.match(c, /AGENT_RETIRED_OUTCOME = "agent-retired"/);
}

/* ── F4 ── */
{
  /* L-2b — the suspension writer is the fourth owner. AGENT-REVOCATION-1 — the prior-authority reader finds the
     suspension decision by its own subject type, to ask whether an agent was stopped since. It writes none. */
  const allowed = new Set([CONTRACTS, DECISION, RETIRE, "src/features/agent-identity/suspend-durable-agent-identity.server.ts", PRIOR]);
  assert.ok(!/\b(insert|update|delete)\s*\(|writeGovernanceDecisionWithin/.test(code(PRIOR)), "the prior-authority reader writes nothing");
  for (const file of walk("src")) {
    if (/AGENT_LIFECYCLE_SUBJECT_TYPE|AGENT_RETIREMENT_DECISION_TYPE|AGENT_RETIRED_OUTCOME/.test(code(file))) {
      assert.ok(allowed.has(file), `${file} names the agent-lifecycle decision outside its named owners and one reader`);
    }
  }
}

/* ── F5 ── */
{
  const c = code(CONTRACTS);
  assert.match(c, /AGENT_REGISTRATION_SUBJECT_TYPE = "agent"/);
  assert.match(c, /AGENT_REGISTRATION_DECISION_TYPE = "approve"/);
  assert.match(c, /AGENT_REGISTRATION_DOMAIN = "agent-registration"/);
}

/* ── F6 ── */
{
  const feature = walk("src/features/agent-identity").map(code).join("\n");
  for (const verb of ["resumeDurableAgent", "succeedDurableAgent", "replacedByAgentId:"]) {
    assert.ok(!feature.includes(verb), `agent identity owns no ${verb}`);
  }
}

console.log("l1b firewall: ok");
