/*
 * AGENT-PROPOSAL-2 — the Director surface, structurally.
 *
 * THE SUCCESS CONDITION THIS FILE PROVES:
 *
 *   "A human may ask Heby for a bounded proposal, and the ONLY thing the browser may say is a
 *    sentence. Every other decision — which agent, which action, which recipient, which draft,
 *    which tenant — is made on the server, and asking cannot approve, authorize or execute
 *    anything."
 *
 * The panel is where authority would leak in if it were going to. A single extra form field —
 * "choose a recipient", "pick the action" — would flip the attribution from the agent back to the
 * human without changing a line of the server, and every proposal the surface produced would then
 * be misattributed. That is asserted here rather than trusted.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { AGENT_ORIGINABLE_ACTION_KINDS } from "../../src/features/agent-origination";
import { resolveAgentProposerDisplays } from "../../src/features/action-authorization/agent-proposer-display.server";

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

const PANEL = "src/components/decision-workspace/agent-proposal-request.tsx";
const PAGE = "src/app/(dashboard)/approvals/page.tsx";
const DASHBOARD = "src/components/approvals-dashboard/approvals-dashboard.tsx";
const HEBY_ACTIONS = "src/app/(dashboard)/heby/actions.ts";
const APPROVALS_ACTIONS = "src/app/(dashboard)/approvals/actions.ts";
const READER = "src/features/action-authorization/read-action-authorizations.server.ts";
const DISPLAY = "src/features/action-authorization/agent-proposer-display.server.ts";

/* ═══════════════════════════════════════════════════════════════════════════
 * 1. THE BROWSER MAY SAY ONE SENTENCE, AND NOTHING ELSE.
 * ═════════════════════════════════════════════════════════════════════════ */

function theBrowserSuppliesOnlyAGoal(): void {
  const actions = read(HEBY_ACTIONS);
  const entry = actions.slice(actions.indexOf("export async function originateHebyActionProposalAction("));
  const signature = entry.slice(0, entry.indexOf("{", entry.indexOf(")")) + 1);

  /*
   * THE FIELDS THAT WOULD FLIP THE ATTRIBUTION, ASSERTED FIRST. If any of these were accepted from
   * the client, the human would be choosing the act and the proposer would have to be recorded as
   * human. It comes before the shape check on purpose: adding a field also changes the shape, and a
   * shape assertion placed above would report a formatting defect rather than the ATTRIBUTION
   * defect it actually is.
   */
  const body = entry.slice(0, entry.indexOf("\n}\n") + 3);
  /*
   * AP-1 REMOVED `agentId` FROM THIS LIST, BY NAME. With more than one agent in service the human
   * says WHICH agent to ask; that is a lookup key `resolveAgentProposer` verifies against the
   * tenant's own identities, and it chooses no act: the agent still chooses the action and both
   * arguments from the server-built candidate set, so the proposer is still truthfully the agent.
   * Everything else that would flip the attribution stays forbidden.
   */
  for (const forbidden of [
    "actorType",
    "actorId",
    "tenantId",
    "actionKind",
    "recipientRef",
    "draftRef",
    "permitId",
    "proposer",
  ]) {
    assert.ok(
      !body.includes(forbidden),
      `the origination action must not accept "${forbidden}" from the browser`,
    );
  }

  /* Only then: the contract really is that one field and no more. */
  assert.ok(
    /input:\s*\{\s*readonly goal:\s*string;\s*readonly agentId\?:\s*string;\s*readonly workScope\?:\s*unknown;\s*readonly planBinding\?:\s*unknown;?\s*\}/.test(signature.replace(/\s+/g, " ")),
    /* PLAN-FOLLOW-UP-REFERENCE-V1 (Director-approved 2026-10-20) added `planBinding`: an opaque, server-signed token the
     * origination verifies against the session before any model call. It names no recipient, draft, permit or proposer,
     * so every forbidden-field assertion above still holds unchanged. */
    "the server action accepts the human's goal, (AP-1) an optional agent lookup key, (AP-4B) the human's work scope and (PLAN-FOLLOW-UP-REFERENCE-V1) an opaque signed plan binding — nothing else",
  );

  /* And the panel has no control that could produce one. */
  const panel = codeOf(read(PANEL));
  /*
   * AP-5A — WHICH AGENT is the human's to name once several are in service (AP-1 made the id a
   * LOOKUP KEY the origination seam verifies). It may reach the action by exactly one road: the
   * shared chooser over the in-service list the PAGE read, through `agentSelectionFor`, which sends
   * nothing for a single agent. Everything else on this list stays the agent's job.
   */
  assert.equal(
    panel.split("agentSelectionFor(agentOptions, agentId)").length - 1,
    1,
    "the agent lookup key reaches the action only through the shared chooser, once",
  );
  assert.ok(
    /<AgentChoiceSelect id="heby-agent" value=\{agentId\} onChange=\{setAgentId\} agents=\{agentOptions\} \/>/.test(panel),
    "and the only agent control is the shared chooser over the page's in-service list",
  );
  const withoutChooser = panel
    .replaceAll("agentSelectionFor(agentOptions, agentId)", "")
    .replace(/<AgentChoiceSelect[^>]*\/>/, "")
    .replace(/const \[agentId, setAgentId\] = useState\(""\);/, "")
    .replace(/agentNameFor\(agentOptions, agentId\)/, "")
    .replace(/agentId !== ""/, "");
  for (const forbidden of [
    "agentId",
    "actorType",
    "tenantId",
    "actionKind",
    "recipientRef",
    "draftRef",
    "permitId",
    "<select",
    "listActiveRecipients",
    "listWorkArtifacts",
  ]) {
    assert.ok(
      !withoutChooser.includes(forbidden),
      `the panel must offer no way to choose "${forbidden}" — that is the agent's job, not the browser's`,
    );
  }
  /* One input, and it is prose. */
  assert.ok(panel.includes("<textarea"), "the one input is free text");
  assert.equal(
    (panel.match(/<textarea/g) ?? []).length,
    1,
    "exactly one input — a second would be a second decision the browser was making",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 2. THE SURFACE APPROVES, AUTHORIZES AND EXECUTES NOTHING.
 * ═════════════════════════════════════════════════════════════════════════ */

function theSurfaceGrantsNothing(): void {
  const panel = codeOf(read(PANEL));
  for (const forbidden of [
    "approveActionRequest",
    "rejectActionRequest",
    "revokeActionPermit",
    "executeAuthorizedAction",
    "consumeActionPermit",
    "approvals/actions",
    "@/db/",
    "drizzle-orm",
    "fetch(",
    "heby-model",
    "setInterval",
    "setTimeout",
  ]) {
    assert.ok(!panel.includes(forbidden), `the panel must not reach "${forbidden}"`);
  }

  /*
   * BOTH SIDES OF THE RELEASED BOUNDARY STILL HOLD. `approvals/actions.ts` says it has no propose
   * action and that Heby cannot reach it; that is why origination was exported from Heby's module
   * instead. Asserted from both directions so neither sentence can quietly become false.
   */
  const approvals = codeOf(read(APPROVALS_ACTIONS));
  for (const forbidden of [
    "originateAgentAction",
    "agent-origination",
    "recordActionRequest",
    "recordAgentOriginatedActionRequest",
    "heby-action-inlet",
  ]) {
    assert.ok(
      !approvals.includes(forbidden),
      `approvals/actions.ts must still have no propose action ("${forbidden}")`,
    );
  }
  const heby = codeOf(read(HEBY_ACTIONS));
  for (const forbidden of [
    "approveActionRequest",
    "rejectActionRequest",
    "revokeActionPermit",
    "executeAuthorizedAction",
    "decide-action-request",
    "action-execution",
    'from "next/cache"',
  ]) {
    assert.ok(!heby.includes(forbidden), `the Heby boundary must still not reach "${forbidden}"`);
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 3. THE UI NEVER CLAIMS AN ACT OCCURRED.
 * ═════════════════════════════════════════════════════════════════════════ */

function theWordingStaysTruthful(): void {
  const panel = read(PANEL);
  for (const forbidden of [
    "will send",
    "has sent",
    "was sent",
    "Heby sent",
    "executed",
    "approved automatically",
    "on your behalf",
  ]) {
    assert.ok(!panel.includes(forbidden), `the panel must not say "${forbidden}"`);
  }
  assert.ok(
    panel.includes("nothing has been authorized"),
    "success wording says explicitly that nothing was authorized",
  );
  assert.ok(
    /Heby proposes\. A human authorizes\. Execution is a separate, later act\./.test(panel),
    "the ladder is stated on the surface itself",
  );
  assert.ok(
    panel.includes("it cannot") || panel.includes("cannot\n"),
    "and the panel states what asking cannot do",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 4. EVERY OUTCOME IS ITS OWN SENTENCE.
 *
 * The requirement is not "handle errors" — it is that a Director can tell an agent that does not
 * exist from a model that is down from a model that answered off-contract from a proposal that is
 * already waiting. Collapsing any pair of these hides a refusal that is working correctly.
 * ═════════════════════════════════════════════════════════════════════════ */

function outcomesAreDistinguishable(): void {
  const panel = read(PANEL);
  const wording = panel.slice(panel.indexOf("REFUSAL_WORDING"), panel.indexOf("type Outcome"));

  const REQUIRED = [
    "no-action-proposed",
    "no-candidates",
    "model-unavailable",
    "goal-rejected",
    "unauthenticated",
    "no-authorized-tenant-context",
    "no-durable-agent-identity",
    "durable-agent-identity-retired",
    "ambiguous-durable-agent-identity",
    "agent-identity-authority-unavailable",
    "not-a-structured-object",
    "unexpected-shape",
    "unsupported-action-kind",
    "invalid-arguments",
    "malformed-reference",
    "reference-not-offered",
    "invalid-reason",
    "proposal-refused",
  ] as const;
  for (const reason of REQUIRED) {
    /* Either spelling of the key — `unauthenticated` needs no quotes to be a valid one. */
    assert.ok(
      wording.includes(`"${reason}"`) || new RegExp(`^\\s*${reason}:`, "m").test(wording),
      `"${reason}" has its own wording`,
    );
  }

  /* Distinct STRINGS, not merely distinct keys — a shared sentence is a collapsed outcome. */
  const sentences = [...wording.matchAll(/"[a-z-]+":\s*\n?\s*"([^"]+)"/g)].map((m) => m[1]!);
  const shared = sentences.filter((s, i) => sentences.indexOf(s) !== i && s !== "Sign in to ask Heby for a proposal.");
  assert.deepEqual(shared, [], "no two distinct failures share one sentence");

  /* The duplicate is called a duplicate, not a failure to file. */
  assert.ok(
    panel.includes("already, and it is still waiting for your review"),
    "an already-pending proposal is described as already pending, never as a broken write",
  );

  /* And nothing collapses into a generic apology. */
  for (const generic of ["Something went wrong", "An error occurred", "Try again later", "Unknown error"]) {
    assert.ok(!panel.includes(generic), `the panel must not say "${generic}"`);
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 5. THE IDENTITY DISPLAY SEAM READS, AND OWNS NOTHING.
 * ═════════════════════════════════════════════════════════════════════════ */

function theDisplaySeamIsARead(): void {
  const display = codeOf(read(DISPLAY));
  for (const banned of [
    "@/db/schema/agent",
    "getControlPlaneDb",
    "resolveGovernanceDbOrNull",
    "drizzle-orm",
    ".select(",
    ".insert(",
    ".update(",
    ".delete(",
    "agent-runtime",
    "agent-crud",
    "@/features/agents",
  ]) {
    assert.ok(
      !display.includes(banned),
      `${DISPLAY} must contain no store of its own ("${banned}")`,
    );
  }
  assert.ok(
    display.includes("readDurableAgentIdentityState"),
    "it reads through the released AGENT-ID-0.1 seam and nothing else",
  );

  /* It takes a tenant, so it cannot be asked about another organization's agent. */
  assert.equal(
    resolveAgentProposerDisplays.length,
    2,
    "it requires a tenant and the ids — never a tenant-free lookup",
  );

  /* No UI file queries the agents table directly. */
  for (const file of collect("src/components/decision-workspace")) {
    const code = codeOf(read(file));
    for (const banned of ["@/db/", "drizzle-orm", "agents", "getControlPlaneDb"]) {
      if (banned === "agents") {
        assert.ok(
          !/@\/db\/schema\/agent|from "drizzle/.test(code),
          `${path.basename(file)} must not query agents directly`,
        );
        continue;
      }
      assert.ok(!code.includes(banned), `${path.basename(file)} must not reach "${banned}"`);
    }
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 6. NO NEW ROUTE, NO SECOND HEBY UI, NO SECOND PROPOSAL DASHBOARD.
 * ═════════════════════════════════════════════════════════════════════════ */

function noSurfaceProliferation(): void {
  const routes = collect("src/app/(dashboard)", /page\.tsx$/).length;
  assert.ok(routes > 0, "routes are discoverable");

  /* The panel is mounted inside the EXISTING slot on the EXISTING route. */
  const page = codeOf(read(PAGE));
  assert.ok(
    page.includes("<AgentProposalRequest workScopeChoices={workScopeChoices} agentOptions={agentOptions} />"),
    "the panel is mounted on /approvals (AP-4B: with the work scopes a human may choose; AP-5A: and the in-service agents)",
  );
  /*
   * APPROVALS-DASHBOARD made `ApprovalsDashboard` the ONE pending-queue surface on this route. The
   * invariant is unchanged and is now checked where the queue actually lives: the page hands the
   * pending requests to that surface, the surface queues them and decides each through the released
   * request card, and the page mounts no second approval surface beside it.
   */
  assert.ok(page.includes("<ApprovalsDashboard"), "beside the queue it feeds, not instead of it");
  assert.ok(
    page.includes('requests={requests.status === "read" ? requests.items : []}'),
    "the queue surface is given the pending requests the panel's proposals land in",
  );
  assert.ok(!page.includes("<ActionAuthorizations"), "one approval surface on the route, never two");
  const queue = codeOf(read(DASHBOARD));
  assert.ok(queue.includes("buildQueue(data, requests, permits)"), "the surface queues the pending requests it was given");
  assert.ok(queue.includes("<RequestCard"), "and decides each one through the released request card");

  /*
   * Exactly one component renders the pending queue, and every asker goes through ONE action.
   *
   * WF-1 added a second, named asker on purpose: Heby's origination affordance, under a human's own
   * message. It calls the SAME released action with the message as written, after an explicit
   * confirmation — no second request writer, no second origination path (tests/wf1-origination-recommendation).
   */
  const askers = collect("src").filter((f) =>
    codeOf(read(f)).includes("originateHebyActionProposalAction("),
  );
  assert.deepEqual(
    askers.sort(),
    [PANEL, HEBY_ACTIONS, "src/components/layout/heby/heby-origination-affordance.tsx"].sort(),
    "two named surfaces ask, through one action — no other entry point",
  );

  /* No conversation UI was duplicated: the panel holds no thread, history or message list. */
  const panel = codeOf(read(PANEL));
  for (const banned of ["askHebyAction", "useHebyConversation", "conversationId", "messages"]) {
    assert.ok(!panel.includes(banned), `the panel must not become a second Heby conversation ("${banned}")`);
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 7. THE CAPABILITY IS STILL BOUNDED, AND STILL NOT MULTI-AGENT.
 * ═════════════════════════════════════════════════════════════════════════ */

function theCapabilityDidNotWiden(): void {
  /*
   * AGENT-PROPOSAL-2 ADMITTED NO ACTION KIND, and it still has not. GIA-1 admitted `record-work`,
   * which is why this value moved; the claim this file makes is about ITS OWN phase, and the
   * surface below is still the same single-kind ask control it released.
   */
  assert.deepEqual(
    [...AGENT_ORIGINABLE_ACTION_KINDS],
    ["send", "record-work", "set-work-declared-state"], /* WORK-UPDATE V1 (Director-approved 2026-10-14) admitted the third kind; the claim above is about this phase, which admitted none. */
    "the released vocabulary is `send` (AGENT-PROPOSAL-1) plus `record-work` (GIA-1) plus `set-work-declared-state` (WORK-UPDATE V1), and nothing else",
  );

  /*
   * THIS PANEL STILL DOES NOT SELECT, AND SAYS WHERE SELECTION LIVES (AP-1). Explicit selection
   * exists since AP-1 — under the human's message in Heby, not here. The ambiguity refusal is
   * still rendered as its own sentence pointing there; a surface that silently picked an agent
   * would be inventing the answer.
   */
  const panel = read(PANEL);
  assert.ok(
    /* AP-5A: the choice now lives on THIS panel too, so the sentence points to it. Still never a pick. */
    panel.includes("Choose the agent above before asking"),
    "the ambiguous-agent case tells the truth about where the choice is made",
  );
  for (const banned of ["agents[0]", "first agent", "identities[0]"]) {
    assert.ok(!panel.includes(banned), `the surface must not select an agent ("${banned}")`);
  }

  /* No literal uuid anywhere in the new surface or seam. */
  const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  for (const file of [PANEL, DISPLAY, HEBY_ACTIONS]) {
    assert.equal(UUID_RE.test(codeOf(read(file))), false, `${file} contains no literal uuid`);
  }
  /* And no hard-coded agent name in the seam that resolves one. */
  assert.equal(/["'`]Heby["'`]/.test(codeOf(read(DISPLAY))), false, "the display seam names no agent");
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 8. ZERO SCHEMA, ZERO MIGRATION.
 * ═════════════════════════════════════════════════════════════════════════ */

function schemaIsUntouched(): void {
  const sql = readdirSync(path.join(ROOT, "src/db/migrations")).filter((f) => f.endsWith(".sql"));
  /*
   * RE-PINNED BY AGENT-PROPOSAL-4B, WHICH APPENDED MIGRATION 37.
   *
   * This states "AGENT-PROPOSAL-2 adds no migration" the same way it always did — by pinning the
   * total. A filename filter for this phase's own tag was considered and rejected: no migration
   * here is named after its phase, so such a filter is empty for every possible repository state
   * and could never fail. An absolute pin can rot, but it cannot lie.
   */
  assert.equal(sql.length, 97, "AGENT-PROPOSAL-2 adds no migration"); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* L-1b: ledger 75 -> 76 (governance_domain gains 'agent-lifecycle'; additive). */ /* AP-4A: ledger 74 -> 75 (work_domains + agent_mandate_responsibilities + work_items work-scope provenance + agent_mandates (tenant_id, id) unique; additive). */ /* AP-1: ledger 73 -> 74 (agents in-service canonical-name unique index + visible-name CHECK). */ /* SCI-2B: ledger 72 -> 73 (knowledge_nodes.integrity_protected_at_insert: one nullable column + one BEFORE INSERT stamp trigger; no backfill). */ /* SCI-2A: ledger 71 -> 72 (knowledge_nodes version immutability: one trigger function + three triggers; no table, column or data change). */ /* EXTERNAL-AI-DATA-USE-1A: ledger 70 -> 71 (processor_attestations + tenant_ai_data_use_authorizations + tenant_ai_data_use_scopes, two state enums, governance_domain += 'external-ai-data-use'; additive). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: ledger 68 -> 69 (media_assets.supplied_source_integration_id: one nullable column, one composite FK, one CHECK; additive). */ /* YOUTUBE-WRITE-2: ledger 67 -> 68 (publish-youtube-video joins the recipient-less allowlist of action_execution_attempts_recipient_binding_chk; one CHECK, additive). */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* WEV-1 grew the ledger 44 -> 45; PBGA-1 45 -> 46; CGO-1 46 -> 47 (content-draft + destination). TRH-10 47 -> 48 (the `artifact-review` governance domain); TRH-19 48 -> 49 (`heby_action_requests.proposal_rationale`, one additive nullable column). TRH-21 49 -> 50 (`provider_observations`, one additive table recording what a provider reported, when, and through which connection). TRH-23 50 -> 51 (`standing_observation_authorizations`, one additive table plus the `standing-observation` governance domain: Governance's permission to observe one exact provider read scope, repeatedly, until a later revision withdraws it). TRH-24 51 -> 52 (`provider_observations` gains machine provenance: the human actor pair becomes nullable, `standing_authorization_id` and `invocation_id` arrive, and a CHECK admits exactly one provenance mode — schema EVOLUTION, not purely additive DDL). SELF-SERVICE SIGNUP 52 -> 53 (`companies_provisioning_source_chk` widened to admit `self-service-signup`, so a tenant a visitor created stays distinguishable from one an operator ceremony created). RUNG 2 PREREQUISITE 53 -> 54 (`tenant_machine_execution_authorizations`, one additive table plus the `machine-execution` governance domain: Governance's permission for ONE TENANT to participate in machine delivery of work a human already authorized — never the authorization of any act, which `action_permits` keeps owning). RUNG 2 54 -> 55 (`standing_mutation_authorizations`, one additive table plus the `standing-mutation` governance domain, plus a nullable `standing_authorization_id` on `action_permits` and `heby_action_requests` and the two decision-uniqueness indexes made PARTIAL on it: one Governance decision still backs at most one ORDINARY permit and approval, and a bounded standing envelope is the decision that it may back several.) */ /* KT-3: ledger 69 -> 70 (governance_domain += 'knowledge-public-use': one ALTER TYPE ... ADD VALUE; additive). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
  const journal = JSON.parse(read("src/db/migrations/meta/_journal.json")) as {
    entries: readonly unknown[];
  };
  assert.equal(journal.entries.length, 97, "and the ledger is unchanged by this phase"); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* L-1b: ledger 75 -> 76 (governance_domain gains 'agent-lifecycle'; additive). */ /* AP-4A: ledger 74 -> 75 (work_domains + agent_mandate_responsibilities + work_items work-scope provenance + agent_mandates (tenant_id, id) unique; additive). */ /* AP-1: ledger 73 -> 74 (agents in-service canonical-name unique index + visible-name CHECK). */ /* SCI-2B: ledger 72 -> 73 (knowledge_nodes.integrity_protected_at_insert: one nullable column + one BEFORE INSERT stamp trigger; no backfill). */ /* SCI-2A: ledger 71 -> 72 (knowledge_nodes version immutability: one trigger function + three triggers; no table, column or data change). */ /* EXTERNAL-AI-DATA-USE-1A: ledger 70 -> 71 (processor_attestations + tenant_ai_data_use_authorizations + tenant_ai_data_use_scopes, two state enums, governance_domain += 'external-ai-data-use'; additive). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: ledger 68 -> 69 (media_assets.supplied_source_integration_id: one nullable column, one composite FK, one CHECK; additive). */ /* YOUTUBE-WRITE-2: ledger 67 -> 68 (publish-youtube-video joins the recipient-less allowlist of action_execution_attempts_recipient_binding_chk; one CHECK, additive). */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* TRH-10 47 -> 48 (the `artifact-review` governance domain); TRH-19 48 -> 49 (`heby_action_requests.proposal_rationale`, one additive nullable column). TRH-21 49 -> 50 (`provider_observations`, one additive table recording what a provider reported, when, and through which connection). TRH-23 50 -> 51 (`standing_observation_authorizations`, one additive table plus the `standing-observation` governance domain: Governance's permission to observe one exact provider read scope, repeatedly, until a later revision withdraws it). TRH-24 51 -> 52 (`provider_observations` gains machine provenance: the human actor pair becomes nullable, `standing_authorization_id` and `invocation_id` arrive, and a CHECK admits exactly one provenance mode — schema EVOLUTION, not purely additive DDL). RUNG 2 PREREQUISITE 53 -> 54 (`tenant_machine_execution_authorizations`, one additive table plus the `machine-execution` governance domain: Governance's permission for ONE TENANT to participate in machine delivery of work a human already authorized — never the authorization of any act, which `action_permits` keeps owning). RUNG 2 54 -> 55 (`standing_mutation_authorizations`, one additive table plus the `standing-mutation` governance domain, plus a nullable `standing_authorization_id` on `action_permits` and `heby_action_requests` and the two decision-uniqueness indexes made PARTIAL on it: one Governance decision still backs at most one ORDINARY permit and approval, and a bounded standing envelope is the decision that it may back several.) */ /* KT-3: ledger 69 -> 70 (governance_domain += 'knowledge-public-use': one ALTER TYPE ... ADD VALUE; additive). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
  /* And the ledger still agrees with the files on disk — an integrity check that cannot rot. */
  assert.equal(journal.entries.length, sql.length, "the ledger and the migration files agree");

  for (const file of [PANEL, DISPLAY, HEBY_ACTIONS, READER]) {
    assert.equal(/pgTable\s*\(/.test(codeOf(read(file))), false, `${file} declares no table`);
  }

  /* The human-only CHECKs are still declared, untouched by a UI phase. */
  const schema = read("src/db/schema/action-authorization.ts");
  assert.ok(schema.includes("heby_action_requests_human_approver_chk"));
  assert.ok(schema.includes("action_permits_human_authorizer_chk"));
}

function main(): void {
  theBrowserSuppliesOnlyAGoal();
  theSurfaceGrantsNothing();
  theWordingStaysTruthful();
  outcomesAreDistinguishable();
  theDisplaySeamIsARead();
  noSurfaceProliferation();
  theCapabilityDidNotWiden();
  schemaIsUntouched();
  console.log("PASS agent-proposal-2 surface and firewall");
}

main();
