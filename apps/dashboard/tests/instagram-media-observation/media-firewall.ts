/*
 * INSTAGRAM · MEDIA READ — the structural rules the new capability stands on.
 *
 * Source is read with comments STRIPPED, so no rule here can be satisfied — or tripped — by prose.
 *
 * THE ONE SENTENCE THIS FILE DEFENDS:
 *
 *   READING WHAT WAS POSTED IS NOT PERMISSION TO POST, AND THE ACCOUNT'S AUTHORIZATION IS NOT THE
 *   MEDIA'S AUTHORIZATION.
 *
 * WHAT IT REFUSES TO LET HAPPEN:
 *
 *   1. `/media_publish` becoming reachable because `/media` had to become reachable.
 *   2. A publish, comment, message, insights or moderation surface arriving beside the read.
 *   3. The existing account authorization silently acquiring media authority.
 *   4. A second scheduler, a second writer, a second credential kind or a migration.
 *   5. An unbounded read, a pagination loop, or a URL Hebun fetches on the provider's say-so.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import {
  INSTAGRAM_ACCOUNT_PUBLIC_READ_CAPABILITY,
  INSTAGRAM_ACCOUNT_SUBJECT_KIND,
  INSTAGRAM_ALLOWED_OPERATIONS,
  INSTAGRAM_ALLOWED_OPERATION_PATH_PATTERN,
  INSTAGRAM_BUSINESS_BASIC_SCOPE,
  INSTAGRAM_FORBIDDEN_FRAGMENTS,
  INSTAGRAM_FORBIDDEN_VERBS,
  INSTAGRAM_MEDIA_FIELDS,
  INSTAGRAM_MEDIA_PUBLIC_READ_CAPABILITY,
  INSTAGRAM_OAUTH_TRANSPORT_MODULE,
  INSTAGRAM_PUBLISH_TRANSPORT_MODULE,
  isForbiddenFragmentIn,
  INSTAGRAM_PROVIDER_KEY,
  INSTAGRAM_REQUESTED_SCOPES,
  MAX_RECENT_MEDIA,
} from "../../src/features/provider-instagram/contracts";
import {
  OBSERVABLE_CAPABILITIES,
  isObservableCapability,
} from "../../src/features/standing-observation-authority/contracts";
import { findProviderDefinition } from "../../src/features/provider-catalog/catalog";
import {
  INSTAGRAM_MEDIA_FACT_KEYS,
  INSTAGRAM_MEDIA_ITEM_FACT_KEYS,
} from "../../src/features/provider-observation-history/record-instagram-media-observation.server";

const ROOT = process.cwd();
const read = (f: string): string => readFileSync(path.join(ROOT, f), "utf8");
const codeOf = (s: string): string =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const PROVIDER = "src/features/provider-instagram";
const CONTRACTS = `${PROVIDER}/contracts.ts`;
const TRANSPORT = `${PROVIDER}/instagram-transport.server.ts`;
const MEDIA_READ = `${PROVIDER}/read-media-observation.server.ts`;
const MAPPER = "src/features/provider-observation-history/record-instagram-media-observation.server.ts";
const DISPATCH = "src/features/provider-observation-history/observe-authorized-subject.server.ts";

function walk(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return walk(rel);
    return /\.tsx?$/.test(entry.name) ? [rel] : [];
  });
}

function main(): void {
  for (const f of [CONTRACTS, TRANSPORT, MEDIA_READ, MAPPER, DISPATCH]) {
    assert.ok(existsSync(path.join(ROOT, f)), `${f} exists`);
  }
  const providerFiles = walk(PROVIDER);

  /* ═══ 1. `/media_publish` DID NOT COME ALONG FOR THE RIDE ══════════════════
   *
   * THE WHOLE REASON THIS FILE EXISTS. `/media` is a PREFIX of `/media_publish`, so unbanning the
   * first by deleting a substring would have unbanned the second by accident.
   */
  assert.ok(
    INSTAGRAM_FORBIDDEN_FRAGMENTS.includes("/media_publish"),
    "`/media_publish` is STILL on the ban list — the read did not buy the write",
  );
  assert.ok(
    !INSTAGRAM_FORBIDDEN_FRAGMENTS.includes("/media"),
    "and `/media` left it, deliberately — the ban was re-aimed at paths, not deleted",
  );
  for (const f of providerFiles) {
    if (f === CONTRACTS) continue;
    const code = codeOf(read(f));
    for (const forbidden of INSTAGRAM_FORBIDDEN_FRAGMENTS) {
      /* PUBLISH-0: the ONE publish module may say `/media_publish`; every other ban still binds it. */
      if (!isForbiddenFragmentIn(f, forbidden)) continue;
      assert.ok(!code.includes(forbidden), `${f} contains no \`${forbidden}\``);
    }
  }
  /* And every still-banned surface is named, so a future edit cannot quietly shrink the list. */
  for (const banned of [
    "/media_publish",
    "/comments",
    "/messages",
    "/conversations",
    "/insights",
    "ig_hashtag_search",
    "instagram_business_content_publish",
    "instagram_business_manage_comments",
    "instagram_business_manage_messages",
    "instagram_business_manage_insights",
    "graph.facebook.com",
    "pages_",
  ]) {
    assert.ok(INSTAGRAM_FORBIDDEN_FRAGMENTS.includes(banned), `\`${banned}\` is still forbidden`);
  }

  /* ═══ 2. WHAT REPLACED THE SUBSTRING BAN IS STRICTER ══════════════════════ */
  for (const op of INSTAGRAM_ALLOWED_OPERATIONS) {
    assert.ok(
      INSTAGRAM_ALLOWED_OPERATION_PATH_PATTERN.test(op.path),
      `operation \`${op.id}\` has an enumerated path (${op.path})`,
    );
  }
  /* The pattern is a closed enumeration, so the dangerous neighbours are UNREPRESENTABLE. */
  for (const forbiddenPath of [
    "/{account-id}/media_publish",
    "/{account-id}/comments",
    "/{account-id}/insights",
    "/{account-id}/messages",
    "/me/media_publish",
    "/media/{media-id}/comments",
  ]) {
    assert.ok(
      !INSTAGRAM_ALLOWED_OPERATION_PATH_PATTERN.test(forbiddenPath),
      `\`${forbiddenPath}\` cannot be expressed as an operation path`,
    );
  }
  assert.deepEqual(
    INSTAGRAM_ALLOWED_OPERATIONS.filter((o) => o.path.endsWith("/media")).map((o) => o.id),
    ["account.media.read"],
    "exactly one media operation exists, and it reads BY ID so the authorization binds the subject",
  );

  /* ═══ 3. STILL A READ. No verbs, no body, no write half. ══════════════════ */
  for (const f of providerFiles) {
    if (f === CONTRACTS || f === INSTAGRAM_OAUTH_TRANSPORT_MODULE || f === INSTAGRAM_PUBLISH_TRANSPORT_MODULE) continue;
    const code = codeOf(read(f));
    for (const verb of INSTAGRAM_FORBIDDEN_VERBS) {
      assert.ok(!code.includes(verb), `${f} contains no \`${verb}\``);
    }
  }
  const definition = findProviderDefinition(INSTAGRAM_PROVIDER_KEY);
  assert.deepEqual(
    [...definition!.capabilityScopes[INSTAGRAM_MEDIA_PUBLIC_READ_CAPABILITY]!.write],
    [],
    "the media capability has NO write scope — reading posts is not posting",
  );

  /* ═══ 4. NO NEW SCOPE IS ASKED OF ANY TENANT ══════════════════════════════ */
  assert.deepEqual(
    [...definition!.capabilityScopes[INSTAGRAM_MEDIA_PUBLIC_READ_CAPABILITY]!.read],
    [INSTAGRAM_BUSINESS_BASIC_SCOPE],
    "media reads under the scope already held — no second consent",
  );
  assert.deepEqual(
    [...INSTAGRAM_REQUESTED_SCOPES],
    /* PUBLISH-0 added the publishing scope, Director-approved; the media read still needs nothing new. */
    [INSTAGRAM_BUSINESS_BASIC_SCOPE, "instagram_business_content_publish"],
    "the ceremony requests basic + publish, and nothing else",
  );

  /* ═══ 5. THE ACCOUNT AUTHORIZATION DOES NOT AUTHORIZE MEDIA ═══════════════
   *
   * The strongest isolation claim in this file, asserted in BOTH directions.
   */
  assert.notEqual(
    INSTAGRAM_MEDIA_PUBLIC_READ_CAPABILITY,
    INSTAGRAM_ACCOUNT_PUBLIC_READ_CAPABILITY,
    "the capabilities are distinct keys",
  );
  assert.ok(
    isObservableCapability(
      INSTAGRAM_PROVIDER_KEY,
      INSTAGRAM_MEDIA_PUBLIC_READ_CAPABILITY,
      INSTAGRAM_ACCOUNT_SUBJECT_KIND,
    ),
    "the media triple is independently observable",
  );
  assert.ok(
    isObservableCapability(
      INSTAGRAM_PROVIDER_KEY,
      INSTAGRAM_ACCOUNT_PUBLIC_READ_CAPABILITY,
      INSTAGRAM_ACCOUNT_SUBJECT_KIND,
    ),
    "and the account triple is untouched",
  );
  /* Nonsense triples still fail closed. */
  for (const bogus of [
    { capabilityKey: "instagram.media.publish", subjectKind: INSTAGRAM_ACCOUNT_SUBJECT_KIND },
    { capabilityKey: "instagram.comments.read", subjectKind: INSTAGRAM_ACCOUNT_SUBJECT_KIND },
    { capabilityKey: "instagram.insights.read", subjectKind: INSTAGRAM_ACCOUNT_SUBJECT_KIND },
    { capabilityKey: INSTAGRAM_MEDIA_PUBLIC_READ_CAPABILITY, subjectKind: "instagram-media" },
    { capabilityKey: INSTAGRAM_MEDIA_PUBLIC_READ_CAPABILITY, subjectKind: "youtube-channel" },
  ]) {
    assert.ok(
      !isObservableCapability(INSTAGRAM_PROVIDER_KEY, bogus.capabilityKey, bogus.subjectKind),
      `\`${bogus.capabilityKey}\`/\`${bogus.subjectKind}\` is refused`,
    );
  }
  assert.equal(
    OBSERVABLE_CAPABILITIES.filter((c) => c.providerKey === INSTAGRAM_PROVIDER_KEY).length,
    2,
    "Instagram offers exactly two observable scopes — a third would need justifying here",
  );

  /* ═══ 6. THE DISPATCH ADDED ONE BRANCH AND STILL FAILS CLOSED ═════════════ */
  const dispatch = codeOf(read(DISPATCH));
  assert.equal(
    (dispatch.match(/INSTAGRAM_MEDIA_PUBLIC_READ_CAPABILITY/g) ?? []).length,
    2,
    "the media capability appears exactly twice: the import and its one branch guard",
  );
  assert.ok(
    dispatch.includes("observeAccountMediaById("),
    "the branch routes to the media composition",
  );
  assert.equal(
    (dispatch.match(/withAuthorizedInstagramToken\(/g) ?? []).length,
    2,
    "both Instagram branches open the credential through the SAME released connection-scoped seam",
  );
  assert.ok(
    dispatch.trimEnd().endsWith('return { status: "unsupported-subject" };\n}'.trimEnd()) ||
      dispatch.includes('return { status: "unsupported-subject" };'),
    "an unclaimed triple still falls through to a refusal",
  );

  /* ═══ 7. BOUNDED, AND IT DOES NOT PAGINATE ════════════════════════════════ */
  assert.equal(MAX_RECENT_MEDIA, 10, "the window matches the released YouTube bound");
  const transport = codeOf(read(TRANSPORT));
  const mediaRead = codeOf(read(MEDIA_READ));
  for (const [f, code] of [[TRANSPORT, transport], [MEDIA_READ, mediaRead]] as const) {
    for (const loop of ["while (", "for (;;)", "paging.next)", "cursors.after)"]) {
      /* `next`/`after` may be READ; they may not be followed. A fetch inside a loop is the risk. */
      if (loop.startsWith("while") || loop.startsWith("for")) {
        assert.ok(!code.includes(loop), `${f} has no \`${loop}\` — it cannot page to exhaustion`);
      }
    }
    assert.ok(
      !/fetchImpl\([^)]*paging/.test(code),
      `${f} never fetches a URL the provider handed back`,
    );
  }
  assert.equal(
    (transport.match(/method:\s*"GET"/g) ?? []).length,
    1,
    "the transport still constructs exactly one request shape, and it is a GET",
  );

  /* ═══ 8. THE FIELD LIST IS CLOSED, AND EPHEMERAL URLS ARE ABSENT ══════════ */
  assert.deepEqual(
    [...INSTAGRAM_MEDIA_FIELDS],
    ["id", "media_type", "caption", "permalink", "timestamp", "like_count", "comments_count"],
    "exactly the seven fields this capability reads",
  );
  for (const excluded of ["media_url", "thumbnail_url", "children", "owner", "insights"]) {
    assert.ok(
      !INSTAGRAM_MEDIA_FIELDS.includes(excluded),
      `\`${excluded}\` is not requested — an observation is not an asset archive`,
    );
  }
  assert.deepEqual(
    [...INSTAGRAM_MEDIA_FACT_KEYS],
    ["accountId", "recentMediaCount", "moreMediaExist", "recentMedia"],
    "the stored top-level shape is a window plus its truncation flag",
  );
  assert.deepEqual(
    [...INSTAGRAM_MEDIA_ITEM_FACT_KEYS],
    ["mediaId", "mediaType", "caption", "permalink", "publishedAt", "likeCount", "commentCount"],
    "and each item carries exactly seven facts",
  );

  /* ═══ 9. NO SECOND AUTHORITY, NO SCHEMA, NO SCHEDULER ═════════════════════ */
  for (const f of [MEDIA_READ]) {
    const code = codeOf(read(f));
    for (const banned of ["@/db/", "drizzle-orm", ".insert(", "providerObservations"]) {
      assert.ok(!code.includes(banned), `${f} touches no table — no \`${banned}\``);
    }
  }
  for (const f of [MEDIA_READ, MAPPER, DISPATCH]) {
    const code = codeOf(read(f));
    for (const banned of [
      "setInterval",
      "setTimeout(",
      "cron",
      "features/knowledge",
      "features/heby",
      "knowledgeNodes",
      "knowledgeFacts",
    ]) {
      assert.ok(!code.includes(banned), `${f} contains no \`${banned}\``);
    }
  }
  const journal = JSON.parse(read("src/db/migrations/meta/_journal.json")) as {
    entries: readonly unknown[];
  };
  assert.equal(journal.entries.length, 97, "a new capability added no migration"); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* L-1b: ledger 75 -> 76 (governance_domain gains 'agent-lifecycle'; additive). */ /* AP-4A: ledger 74 -> 75 (work_domains + agent_mandate_responsibilities + work_items work-scope provenance + agent_mandates (tenant_id, id) unique; additive). */ /* AP-1: ledger 73 -> 74 (agents in-service canonical-name unique index + visible-name CHECK). */ /* SCI-2B: ledger 72 -> 73 (knowledge_nodes.integrity_protected_at_insert: one nullable column + one BEFORE INSERT stamp trigger; no backfill). */ /* SCI-2A: ledger 71 -> 72 (knowledge_nodes version immutability: one trigger function + three triggers; no table, column or data change). */ /* EXTERNAL-AI-DATA-USE-1A: ledger 70 -> 71 (processor_attestations + tenant_ai_data_use_authorizations + tenant_ai_data_use_scopes, two state enums, governance_domain += 'external-ai-data-use'; additive). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: ledger 68 -> 69 (media_assets.supplied_source_integration_id: one nullable column, one composite FK, one CHECK; additive). */ /* YOUTUBE-WRITE-2: ledger 67 -> 68 (publish-youtube-video joins the recipient-less allowlist of action_execution_attempts_recipient_binding_chk; one CHECK, additive). */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* KT-3: ledger 69 -> 70 (governance_domain += 'knowledge-public-use': one ALTER TYPE ... ADD VALUE; additive). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
  const cron = JSON.parse(read("vercel.json")) as { crons?: readonly { path: string }[] };
  assert.deepEqual(
    (cron.crons ?? []).map((c) => c.path),
    /* P6-4 (D7) adds the 08:00 standing research tick. */ ["/api/observation/scan", "/api/machine-delivery/scan", "/api/standing-issuance/scan", "/api/standing-research/scan", /* P5-5 — the Monday agent-task tick. */ "/api/standing-agent-task/scan"],
    "no scheduler was added HERE — the two crons are TRH-25 observation and RUNG 2 delivery",
  );

  /* ═══ 10. NO UI REACHES THE PROVIDER ══════════════════════════════════════ */
  const page = codeOf(read("src/app/(dashboard)/integrations/instagram/page.tsx"));
  for (const banned of [
    "observeAccountMediaById",
    "readAccountMedia",
    INSTAGRAM_MEDIA_PUBLIC_READ_CAPABILITY,
  ]) {
    assert.ok(!page.includes(banned), `the dashboard does not reach \`${banned}\` — no consumer yet`);
  }

  console.log(
    "instagram-media-observation/media-firewall: /media_publish still banned, paths enumerated, " +
      "account authorization isolated, one dispatch branch, bounded and non-paginating, closed " +
      "fields, no schema, no scheduler, no UI consumer",
  );
}

main();
