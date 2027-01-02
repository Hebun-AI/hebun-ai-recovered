/*
 * INSTAGRAM · the observation SECTION's structural rules.
 *
 * Source is read with comments STRIPPED, so no rule here can be satisfied — or tripped — by prose.
 *
 * THE ONE SENTENCE THIS FILE DEFENDS:
 *
 *   A HUMAN OPENING A PAGE READS STORED HISTORY. IT IS NOT AN EVENT THAT MAY REACH A PROVIDER.
 *
 * WHAT IT REFUSES TO LET HAPPEN:
 *
 *   1. A SECOND READ AUTHORITY. The page goes through the released observation seam or not at all.
 *   2. A DIRECT QUERY. No table, no schema, no drizzle in a surface.
 *   3. A CAUSED READ. No provider transport, no observation runtime, no trigger, no scheduler.
 *   4. A CREDENTIAL. No key, no token, no decryption — a surface may not even see one.
 *   5. AN UNBOUNDED READ, or a tenant that came from anywhere but the session.
 *   6. A RENDERED PROVENANCE IDENTIFIER.
 *   7. A DERIVED METRIC, or a freshness verdict nobody owns.
 *   8. A REGRESSION IN THE CONNECTION STATE THIS PAGE ALREADY RENDERED.
 *   9. A NEW AUTHORITY, A NEW PAGE, A NEW NAVIGATION ENTRY, A MIGRATION.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { INSTAGRAM_PROVIDER_KEY } from "../../src/features/provider-instagram/contracts";
import { MAX_OBSERVATIONS_PER_READ } from "../../src/features/provider-observation-history/read-provider-observations.server";

const ROOT = process.cwd();
const read = (f: string): string => readFileSync(path.join(ROOT, f), "utf8");
const codeOf = (s: string): string =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const PAGE = "src/app/(dashboard)/integrations/instagram/page.tsx";
const PROJECTION = "src/features/instagram-connection-surface/latest-observation.ts";
const SURFACE = "src/features/instagram-connection-surface/model.ts";
const READER = "src/features/provider-observation-history/read-provider-observations.server.ts";

function main(): void {
  for (const f of [PAGE, PROJECTION, SURFACE, READER]) {
    assert.ok(existsSync(path.join(ROOT, f)), `${f} exists`);
  }
  const page = codeOf(read(PAGE));
  const projection = codeOf(read(PROJECTION));
  const consumer = `${page}\n${projection}`;

  /* ═══ 1. ONE READ AUTHORITY, REUSED ═══════════════════════════════════════ */
  assert.ok(
    page.includes(
      'from "@/features/provider-observation-history/read-provider-observations.server"',
    ),
    "the page reads observations through the RELEASED authority",
  );
  /*
   * TWO CALL SITES NOW — one per capability the page understands — and the rule that matters got
   * STRICTER rather than looser: every call must name a capability. The single-call-site pin was a
   * proxy for "one contract"; when Instagram gained a second capability the proxy stopped tracking
   * the thing it protected, and an unscoped read silently returned the wrong capability's row.
   */
  const observationCalls = page.match(/readProviderObservations\(tenant, \{[\s\S]*?\}\)/g) ?? [];
  assert.equal(observationCalls.length, 2, "one read per capability the page renders");
  for (const call of observationCalls) {
    assert.ok(
      call.includes("capabilityKey:"),
      "every stored-observation read names its capability — none may be unscoped",
    );
  }
  /* AND IT DEFINED NO SEAM OF ITS OWN. */
  for (const f of [PAGE, PROJECTION]) {
    const code = codeOf(read(f));
    for (const minted of ["export async function read", "getControlPlaneDb", "db.select(", "db\n"]) {
      assert.ok(!code.includes(minted), `${f} mints no read seam — no \`${minted}\``);
    }
  }

  /* ═══ 2. NO DIRECT QUERY, NO TABLE, NO SCHEMA ═════════════════════════════ */
  for (const banned of [
    "providerObservations",
    "provider_observations",
    "@/db/schema",
    "@/db/client",
    "drizzle-orm",
    ".insert(",
    ".update(",
    ".delete(",
  ]) {
    assert.ok(!consumer.includes(banned), `the consumer contains no \`${banned}\``);
  }

  /* ═══ 3. NOTHING HERE CAN CAUSE A READ ════════════════════════════════════ */
  for (const banned of [
    "provider-instagram/instagram-transport",
    "provider-instagram/instagram-oauth-transport",
    "provider-instagram/read-account-observation",
    "verify-instagram-connection",
    "observe-once-under-authorization",
    "observe-authorized-subject",
    "observation-trigger",
    "scan-due-observations",
    "standing-observation",
    "write-provider-observation",
    "ObservationPrincipal",
    "fetch(",
    "graph.instagram.com",
    "graph.facebook.com",
    "api.instagram.com",
    "revalidate",
  ]) {
    assert.ok(!consumer.includes(banned), `the consumer cannot reach \`${banned}\``);
  }
  /*
   * THE PAGE'S ONLY REMAINING PROVIDER IMPORT IS THE VOCABULARY — a constant, not a transport.
   * `isInstagramOAuthConfigured` predates this phase and answers with a boolean.
   */
  const providerImports = page.match(/from "@\/features\/provider-instagram\/[a-z.-]+"/g) ?? [];
  assert.deepEqual(
    [...new Set(providerImports)].sort(),
    [
      'from "@/features/provider-instagram/contracts"',
      'from "@/features/provider-instagram/instagram-environment.server"',
    ],
    "the page reaches the provider only for its vocabulary and its configured boolean",
  );

  /* ═══ 4. NO CREDENTIAL, EVER ══════════════════════════════════════════════ */
  for (const banned of [
    "credential-repository",
    "integration-credentials",
    "resolveInstagramOAuthEnvironment",
    "clientSecret",
    "stateSecret",
    "accessToken",
    "decrypt",
    "openSecret",
    "sealSecret",
  ]) {
    assert.ok(!consumer.includes(banned), `the consumer cannot see \`${banned}\``);
  }

  /* ═══ 5. THE QUERY CONTRACT: TENANT FROM THE SESSION, ONE PROVIDER, ONE ROW ═ */
  assert.ok(
    page.includes("resolveTenantContext()"),
    "the tenant comes from the authenticated session",
  );
  assert.ok(
    observationCalls.some(
      (call) =>
        call.includes("providerKey: INSTAGRAM_PROVIDER_KEY") &&
        call.includes("capabilityKey: INSTAGRAM_ACCOUNT_PUBLIC_READ_CAPABILITY") &&
        call.includes("limit: 1"),
    ),
    "the account query is exactly: this session's tenant, provider `instagram`, the ACCOUNT capability, one row",
  );
  assert.equal(INSTAGRAM_PROVIDER_KEY, "instagram", "and the provider key is `instagram`");
  /* NO TENANT MAY BE INFERRED FROM THE ACCOUNT, THE URL OR THE CONNECTION. */
  for (const spoof of [
    'get("tenant")',
    'get("tenantId")',
    'get("organization")',
    'get("account")',
    'get("username")',
    "params.tenant",
    "subjectRef:",
    "tenantId:",
  ]) {
    assert.ok(!page.includes(spoof), `the page never derives a tenant or a subject from \`${spoof}\``);
  }
  /* AND THE READ IS BOUNDED BELOW THE SEAM'S OWN CEILING, not merely by it. */
  assert.ok(MAX_OBSERVATIONS_PER_READ > 1, "the seam's ceiling is a page, not a row");
  assert.ok(
    !page.includes(`limit: ${MAX_OBSERVATIONS_PER_READ}`),
    "the page does not pull a page of history it has no way to show",
  );

  /* ═══ 6. NO PROVENANCE IDENTIFIER IS RENDERED ═════════════════════════════ */
  for (const provenance of [
    "observationId",
    "standingAuthorizationId",
    "invocationId",
    "integrationId",
    "subjectKind",
    "observedByActorType",
    "recordedAt",
    "accountId",
  ]) {
    assert.ok(
      !page.includes(provenance),
      `the page cannot render \`${provenance}\` — it never names it`,
    );
  }
  /*
   * `capabilityKey` LEFT THE LIST ABOVE, AND THE RULE IT SERVED IS NOW STATED DIRECTLY.
   *
   * The ban existed so provenance could not be RENDERED. Scoping a query is a different act, and
   * the page must now do it — so instead of forbidding the word, this forbids the word anywhere
   * except inside a query object. Every occurrence must sit in a `readProviderObservations` call.
   */
  const capabilityMentions = (page.match(/capabilityKey/g) ?? []).length;
  const capabilityInQueries = observationCalls.join("\n").match(/capabilityKey/g)?.length ?? 0;
  assert.ok(capabilityMentions > 0, "the page scopes its reads by capability");
  assert.equal(
    capabilityMentions,
    capabilityInQueries,
    "and `capabilityKey` appears ONLY inside those queries — never in anything rendered",
  );

  /* The projection may NAME a fact key it reads, but must not carry an id into the view. */
  const viewShape = projection.slice(
    projection.indexOf("export interface InstagramObservationView"),
    projection.indexOf("export type InstagramLatestObservation"),
  );
  assert.ok(viewShape.length > 0, "the view shape was located");
  for (const provenance of [
    "observationId",
    "standingAuthorizationId",
    "invocationId",
    "integrationId",
    "accountId",
  ]) {
    assert.ok(!viewShape.includes(provenance), `the view has no \`${provenance}\` field`);
  }

  /* ═══ 7. NOTHING IS DERIVED, AND NO FRESHNESS VERDICT IS INVENTED ═════════ */
  const derived = [
    "trend",
    "growth",
    "delta",
    "rate",
    "score",
    "average",
    "percent",
    "analytics",
    "insight",
    "recommend",
    "stale",
    "fresh",
    "outdated",
    "currently has",
    "now has",
  ];
  const sectionAt = page.indexOf("{INSTAGRAM_OBSERVATION_HEADING}");
  assert.ok(sectionAt > 0, "the rendered observation section was located");
  const section = page.slice(sectionAt);
  const observationProse = `${projection}\n${section}`;
  for (const word of derived) {
    assert.ok(
      !new RegExp(word, "i").test(observationProse),
      `the observation section never says \`${word}\``,
    );
  }
  /* THE INSTANT IS SHOWN AS AN INSTANT. No relative time, no clock arithmetic. */
  for (const clock of ["Date.now(", "new Date(", "toLocale", "ago", "Intl."]) {
    assert.ok(!consumer.includes(clock), `the consumer performs no time arithmetic — no \`${clock}\``);
  }
  assert.ok(
    page.includes("latestObservation.observation.observedAt"),
    "the stored instant itself is what is rendered",
  );
  /* AND THE MEANING IS SAID NEXT TO THE VALUES, not somewhere else on the page. */
  const meaningAt = page.indexOf("{INSTAGRAM_OBSERVATION_MEANING}");
  const valuesAt = page.indexOf("describeInstagramObservation(");
  assert.ok(meaningAt > 0 && valuesAt > meaningAt, "the denial precedes the numbers it qualifies");

  /* ═══ 8. THE CONNECTION THIS PAGE ALREADY RENDERED IS INTACT ══════════════ */
  for (const kept of [
    "buildInstagramConnectionModel(",
    "INSTAGRAM_STATE_SENTENCES[model.state]",
    "model.accountLabel",
    "model.lastVerifiedAt",
    "model.grantedScopes",
    "model.failureReason",
    "model.connectable",
    "isInstagramOAuthConfigured()",
    "listConnections(",
    "/api/integrations/instagram/start",
  ]) {
    assert.ok(page.includes(kept), `the page still renders \`${kept}\``);
  }
  /*
   * AND THE HISTORY IS NOT GATED ON THE CONNECTION. A grant that ended does not un-say what
   * Instagram said: the section is rendered from its own read, never from `model.state`.
   */
  for (const gate of ["model.state", "model.connectable", "connections.length"]) {
    assert.ok(!section.includes(gate), `the observation section is not gated on \`${gate}\``);
  }
  /* Every branch of the read has a sentence, and the two absences are never the same one. */
  for (const branch of [
    'latestObservation.status === "observed"',
    'latestObservation.status === "none"',
    "INSTAGRAM_OBSERVATION_ABSENCE.none",
    "INSTAGRAM_OBSERVATION_ABSENCE[latestObservation.reason]",
  ]) {
    assert.ok(page.includes(branch), `the page answers \`${branch}\``);
  }

  /* ═══ 9. NO NEW PAGE, NO NAVIGATION ENTRY, NO MIGRATION ═══════════════════ */
  const integrationPages = readdirSync(path.join(ROOT, "src/app/(dashboard)/integrations"), {
    withFileTypes: true,
  })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  assert.deepEqual(
    integrationPages,
    /* P5 BYOK slice 1 added `anthropic` (customer key entry) — not an Instagram observation page. */
    ["anthropic", "github", "google", "instagram"],
    "no observation, analytics or history page was created — the existing surface was used",
  );
  const journal = JSON.parse(read("src/db/migrations/meta/_journal.json")) as {
    entries: readonly unknown[];
  };
  assert.equal(journal.entries.length, 97, "a consumer adds no migration"); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* L-1b: ledger 75 -> 76 (governance_domain gains 'agent-lifecycle'; additive). */ /* AP-4A: ledger 74 -> 75 (work_domains + agent_mandate_responsibilities + work_items work-scope provenance + agent_mandates (tenant_id, id) unique; additive). */ /* AP-1: ledger 73 -> 74 (agents in-service canonical-name unique index + visible-name CHECK). */ /* SCI-2B: ledger 72 -> 73 (knowledge_nodes.integrity_protected_at_insert: one nullable column + one BEFORE INSERT stamp trigger; no backfill). */ /* SCI-2A: ledger 71 -> 72 (knowledge_nodes version immutability: one trigger function + three triggers; no table, column or data change). */ /* EXTERNAL-AI-DATA-USE-1A: ledger 70 -> 71 (processor_attestations + tenant_ai_data_use_authorizations + tenant_ai_data_use_scopes, two state enums, governance_domain += 'external-ai-data-use'; additive). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: ledger 68 -> 69 (media_assets.supplied_source_integration_id: one nullable column, one composite FK, one CHECK; additive). */ /* YOUTUBE-WRITE-2: ledger 67 -> 68 (publish-youtube-video joins the recipient-less allowlist of action_execution_attempts_recipient_binding_chk; one CHECK, additive). */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* KT-3: ledger 69 -> 70 (governance_domain += 'knowledge-public-use': one ALTER TYPE ... ADD VALUE; additive). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */

  console.log(
    "instagram-observation-surface/surface-firewall: released seam reused, no query, no provider " +
      "contact, no credential, tenant from session, one row, no provenance rendered, nothing " +
      "derived, connection intact, no new page and no migration",
  );
}

main();
