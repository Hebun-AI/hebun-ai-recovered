/*
 * TRH-19 — WHAT THE RATIONALE IS NOT ALLOWED TO BECOME.
 *
 * THE SUCCESS CONDITION THIS FILE PROVES:
 *
 *   "One rationale, one owner, one writer, one parse. The human entry points have no parameter for
 *    it, no second rationale authority was created, no raw provider output became durable, the
 *    digest input set is unchanged, no UPDATE writer can reach the column, and Governance
 *    justification is untouched."
 *
 * Pure. Reads released source, released contracts and the migration ledger. No database, no
 * provider, no network.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { MAX_ORIGINATION_REASON_LENGTH } from "../../src/features/agent-origination/contracts";

const ROOT = process.cwd();
const read = (f: string): string => readFileSync(path.join(ROOT, f), "utf8");

const WRITER = "src/features/action-authorization/record-action-request.server.ts";
const SCHEMA = "src/db/schema/action-authorization.ts";
const ORIGINATION = "src/features/agent-origination/originate-action.server.ts";
const PARSER = "src/features/agent-origination/structured-output.ts";
const RECORD_WORK_INLET = "src/features/heby-action-inlet/record-work-proposal.server.ts";
const SEND_INLET = "src/features/heby-action-inlet/send-proposal.server.ts";
const READ_SEAM = "src/features/action-authorization/read-action-authorizations.server.ts";
const SURFACE = "src/components/decision-workspace/action-authorizations.tsx";
const DECIDE = "src/features/action-authorization/decide-action-request.server.ts";
const DECLARE_PURPOSE = "src/features/action-authorization/declare-action-purpose.server.ts";
const PROVENANCE = "src/features/agent-origination/invocation-provenance.server.ts";
const CANONICAL = "src/features/action-authorization/canonical-payload.ts";
const MIGRATIONS = "src/db/migrations";

/** Source with block comments and comment lines removed, so a claim in prose proves nothing. */
function codeOf(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .filter((line) => !line.trim().startsWith("*") && !line.trim().startsWith("//"))
    .join("\n");
}

function main(): void {
  /* ═══════════════════════════════════════════════════════════════════════
   * 1. ONE PARSE, ONE VALUE, ONE OWNER.
   *
   * The rationale that is filed must be the one the released parser admitted. A second validator,
   * a regeneration, a summarizer or a fallback string would each be a second authority on what the
   * agent said — and the record would no longer be the agent's words.
   * ═════════════════════════════════════════════════════════════════════ */
  {
    const origination = codeOf(read(ORIGINATION));
    /*
     * FOUR SINCE THE RUNG 2 ACT PATH: three filings — send, department/organization-level
     * record-work, and observation-evidenced record-work — plus the returned result. The property
     * this count protects is unchanged and is the reason it is a COUNT and not a permission: every
     * use must be `chosen.reason` VERBATIM, so a second validator, a regeneration, a summarizer or
     * a fallback string would each show up here as a use that is not this expression.
     */
    assert.equal(
      (origination.match(/chosen\.reason/g) ?? []).length,
      4,
      "the selection's reason is used exactly four times: three filings and the returned result",
    );
    for (const banned of ["summariz", "rationaleFrom", "buildRationale", "defaultRationale"]) {
      assert.ok(!origination.includes(banned), `the origination contains no ${banned}`);
    }
    /* The raw response is not retained past the generator seam. */
    assert.ok(
      !origination.includes("proposalRationale: text") && !origination.includes("rationale: text"),
      "THE RAW MODEL TEXT IS NEVER WHAT IS FILED — only the parsed selection's reason is",
    );

    const writer = codeOf(read(WRITER));
    assert.ok(
      !writer.includes("MAX_ORIGINATION_REASON_LENGTH") && !writer.includes("trim("),
      "the writer does not re-validate or repair the rationale — the parser is its only bound",
    );
    assert.ok(
      MAX_ORIGINATION_REASON_LENGTH > 0 && codeOf(read(PARSER)).includes("MAX_ORIGINATION_REASON_LENGTH"),
      "and that bound still lives in the parser, where the value is admitted",
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 2. THE HUMAN PATH HAS NO PARAMETER FOR IT.
   *
   * The firewall is the SHAPE OF THE CALL, exactly as PBGA-1 made the agent path unable to declare
   * a purpose. A human cannot say "Heby said this because…" by supplying a field, because no field
   * exists to supply.
   * ═════════════════════════════════════════════════════════════════════ */
  {
    const writer = read(WRITER);
    const humanEntry = writer.slice(
      writer.indexOf("export function recordActionRequest("),
      writer.indexOf("export async function recordAgentOriginatedActionRequest("),
    );
    assert.ok(humanEntry.length > 0, "the human entry point is still where this test reads it");
    assert.ok(
      !humanEntry.includes("proposalRationale"),
      "THE HUMAN WRITER ENTRY POINT HAS NO RATIONALE PARAMETER",
    );

    /* And the value is gated on the RESOLVED pair, not on the argument being absent. */
    assert.ok(
      codeOf(writer).includes('proposer.actorType === "agent" ? (proposalRationale ?? null) : null'),
      "the insert writes a rationale only for an agent-resolved proposer",
    );

    for (const inlet of [RECORD_WORK_INLET, SEND_INLET]) {
      const source = read(inlet);
      const humanFn =
        inlet === RECORD_WORK_INLET
          ? "export function proposeRecordWorkAction("
          : "export function proposeSendAction(";
      const start = source.indexOf(humanFn);
      assert.ok(start > 0, `${inlet} still exposes its human entry point`);
      const body = source.slice(start, source.indexOf("}", source.indexOf("return", start)) + 1);
      assert.ok(
        !body.includes("proposalRationale"),
        `${inlet}'s HUMAN entry point has no rationale parameter`,
      );
      assert.ok(
        source.includes("proposalRationale?: string,"),
        `${inlet}'s AGENT entry point threads it`,
      );
    }

    /*
     * NO CLIENT-CROSSING INPUT CARRIES IT. The inlet input types are what a caller supplies; the
     * rationale is a positional server-side value, so it can never arrive from a browser.
     */
    const inletContracts = read("src/features/heby-action-inlet/contracts.ts");
    assert.ok(
      !inletContracts.includes("proposalRationale") && !inletContracts.includes("rationale"),
      "no proposal INPUT type gained a rationale field — it is not client-suppliable",
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 3. IT IS NOT PART OF THE ACT.
   *
   * The digest input set is `{actionKind, toolId, targetKind, targetRef, payload}`. If a rationale
   * ever appeared in it, approving a proposal would bind a human's authorization to model prose.
   * ═════════════════════════════════════════════════════════════════════ */
  {
    const canonical = read(CANONICAL);
    assert.ok(
      !canonical.includes("rationale"),
      "the canonical payload module knows nothing about a rationale",
    );
    assert.ok(
      canonical.includes("or free model prose is"),
      "and its released claim about model prose is still standing, unweakened",
    );

    const writer = codeOf(read(WRITER));
    const digestCall = writer.slice(
      writer.indexOf("const payloadDigest = digestCanonicalAction({"),
      writer.indexOf("});", writer.indexOf("const payloadDigest = digestCanonicalAction({")),
    );
    assert.ok(digestCall.length > 0, "the digest call is still where this test reads it");
    assert.ok(
      !digestCall.includes("proposalRationale"),
      "THE DIGEST INPUT SET DOES NOT INCLUDE THE RATIONALE",
    );

    /* And it is not smuggled in through the payload either. */
    const insertBlock = writer.slice(writer.indexOf(".values({"), writer.indexOf(".returning("));
    assert.ok(
      insertBlock.includes("canonicalPayload: payload"),
      "the payload written is the prepared payload and nothing else",
    );
    assert.ok(
      !insertBlock.includes("...payload") && !insertBlock.includes("rationale, ...")  ,
      "nothing is spread into the payload on the way to storage",
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 4. IMMUTABLE BY CONSTRUCTION — every UPDATE writer inspected.
   * ═════════════════════════════════════════════════════════════════════ */
  {
    const mutators = readdirSync(path.join(ROOT, "src/features/action-authorization"))
      .filter((f) => f.endsWith(".ts"))
      .filter((f) => codeOf(read(`src/features/action-authorization/${f}`)).includes("update(hebyActionRequests)"));
    assert.deepEqual(
      mutators.sort(),
      ["decide-action-request.server.ts", "declare-action-purpose.server.ts", "record-action-request.server.ts"],
      "the UPDATE writers on the proposal table are exactly these",
    );
    /* AR1-PLAN-STEP-1: the request writer updates one column, the plan step of an approval nobody can use. */
    assert.deepEqual(
      codeOf(read("src/features/action-authorization/record-action-request.server.ts")).match(/update\(hebyActionRequests\)\.set\([^)]*\)/g),
      ["update(hebyActionRequests).set({ planStepRef: null })"],
      "the request writer only ever clears the plan step",
    );
    for (const file of [DECIDE, DECLARE_PURPOSE]) {
      assert.ok(
        !codeOf(read(file)).includes("proposalRationale"),
        `${file} cannot write a rationale — no later-rationale seam exists`,
      );
    }
    /* Exactly one INSERT, and it is the one that writes the rationale. */
    const inserters = readdirSync(path.join(ROOT, "src/features/action-authorization"))
      .filter((f) => f.endsWith(".ts"))
      .filter((f) => codeOf(read(`src/features/action-authorization/${f}`)).includes("insert(hebyActionRequests)"));
    assert.deepEqual(inserters, ["record-action-request.server.ts"], "one writer, one place");
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 5. GOVERNANCE IS UNTOUCHED.
   *
   * RATIONALE != AUTHORIZATION. This is the load-bearing separation: an agent's explanation must
   * never become, seed or prefill the human's justification for deciding.
   * ═════════════════════════════════════════════════════════════════════ */
  {
    for (const file of [DECIDE, "src/app/(dashboard)/approvals/actions.ts"]) {
      const source = codeOf(read(file));
      assert.ok(
        !source.includes("proposalRationale"),
        `${file} never reads the agent's rationale`,
      );
    }
    const decide = read(DECIDE);
    assert.ok(
      decide.includes("justification"),
      "the Governance justification is still supplied on the decision path",
    );
    /* No decision predicate consults it. */
    const surface = read(SURFACE);
    assert.ok(
      !/defaultValue=\{[^}]*proposalRationale/.test(codeOf(surface)) &&
        !/value=\{[^}]*proposalRationale/.test(codeOf(surface)),
      "THE RATIONALE DOES NOT PREFILL OR POPULATE ANY INPUT — it is displayed, never proposed as an answer",
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 6. NO SECOND RATIONALE AUTHORITY. No raw provider output became durable.
   * ═════════════════════════════════════════════════════════════════════ */
  {
    const provenance = read(PROVENANCE);
    assert.ok(
      !codeOf(provenance).includes("rationale"),
      "the invocation provenance authority did NOT also start holding a rationale — one truth, one owner",
    );
    assert.ok(
      provenance.includes("NO PROMPT, NO RESPONSE, NO SECRET"),
      "and its released no-response rule is unweakened",
    );

    const schema = read(SCHEMA);
    assert.equal(
      (schema.match(/text\("proposal_rationale"\)/g) ?? []).length,
      1,
      "exactly ONE column holds this truth",
    );
    assert.ok(
      !schema.includes("record_work_rationale") && !schema.includes("send_rationale"),
      "and it is action-kind-independent — no per-kind rationale column exists",
    );
    assert.ok(
      !schema.includes('index("heby_action_requests_proposal_rationale'),
      "NO INDEX was added — nothing queries by a rationale",
    );
    assert.ok(
      schema.includes("heby_action_requests_agent_rationale_chk") &&
        schema.includes("heby_action_requests_proposal_rationale_chk"),
      "both storage rules are declared in the schema this repository reads",
    );
    assert.ok(
      !/char_length\([^)]*proposalRationale[^)]*\)\s*<=/.test(schema),
      "and NO maximum-length CHECK duplicates the parser's bound in SQL",
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 7. THE MIGRATION IS ADDITIVE, AND THE LEDGER MOVED BY EXACTLY ONE.
   * ═════════════════════════════════════════════════════════════════════ */
  {
    const files = readdirSync(path.join(ROOT, MIGRATIONS)).filter((f) => f.endsWith(".sql")).sort();
    /*
     * "TRH-19 authored migration 49" is a FACT ABOUT HISTORY and stays true forever. The COUNT is
     * a live measurement and moves whenever any later phase authors one, so the two are stated
     * separately rather than folded into a sentence that would become false the first time the
     * ledger grew.
     */
    assert.ok(
      files.some((f) => f.includes("trh19_agent_proposal_rationale")),
      "TRH-19 authored migration 49, and it is still on disk",
    );
    assert.equal(files.length, 97, "the ledger is at 51 — 48 at TRH-18, +1 for TRH-19, +1 for TRH-21, +1 for TRH-23"); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* L-1b: ledger 75 -> 76 (governance_domain gains 'agent-lifecycle'; additive). */ /* AP-4A: ledger 74 -> 75 (work_domains + agent_mandate_responsibilities + work_items work-scope provenance + agent_mandates (tenant_id, id) unique; additive). */ /* AP-1: ledger 73 -> 74 (agents in-service canonical-name unique index + visible-name CHECK). */ /* SCI-2B: ledger 72 -> 73 (knowledge_nodes.integrity_protected_at_insert: one nullable column + one BEFORE INSERT stamp trigger; no backfill). */ /* SCI-2A: ledger 71 -> 72 (knowledge_nodes version immutability: one trigger function + three triggers; no table, column or data change). */ /* EXTERNAL-AI-DATA-USE-1A: ledger 70 -> 71 (processor_attestations + tenant_ai_data_use_authorizations + tenant_ai_data_use_scopes, two state enums, governance_domain += 'external-ai-data-use'; additive). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: ledger 68 -> 69 (media_assets.supplied_source_integration_id: one nullable column, one composite FK, one CHECK; additive). */ /* YOUTUBE-WRITE-2: ledger 67 -> 68 (publish-youtube-video joins the recipient-less allowlist of action_execution_attempts_recipient_binding_chk; one CHECK, additive). */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* TRH-23 50 -> 51 (`standing_observation_authorizations`, one additive table plus the `standing-observation` governance domain: Governance's permission to observe one exact provider read scope, repeatedly, until a later revision withdraws it). TRH-24 51 -> 52 (`provider_observations` gains machine provenance: the human actor pair becomes nullable, `standing_authorization_id` and `invocation_id` arrive, and a CHECK admits exactly one provenance mode — schema EVOLUTION, not purely additive DDL). SELF-SERVICE SIGNUP 52 -> 53 (`companies_provisioning_source_chk` widened to admit `self-service-signup`, so a tenant a visitor created stays distinguishable from one an operator ceremony created). RUNG 2 PREREQUISITE 53 -> 54 (`tenant_machine_execution_authorizations`, one additive table plus the `machine-execution` governance domain: Governance's permission for ONE TENANT to participate in machine delivery of work a human already authorized — never the authorization of any act, which `action_permits` keeps owning). RUNG 2 54 -> 55 (`standing_mutation_authorizations`, one additive table plus the `standing-mutation` governance domain, plus a nullable `standing_authorization_id` on `action_permits` and `heby_action_requests` and the two decision-uniqueness indexes made PARTIAL on it: one Governance decision still backs at most one ORDINARY permit and approval, and a bounded standing envelope is the decision that it may back several.) */ /* KT-3: ledger 69 -> 70 (governance_domain += 'knowledge-public-use': one ALTER TYPE ... ADD VALUE; additive). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
    const journal = JSON.parse(read(`${MIGRATIONS}/meta/_journal.json`)) as {
      entries: readonly { tag: string }[];
    };
    assert.equal(journal.entries.length, 97, "and the journal agrees with the files"); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* L-1b: ledger 75 -> 76 (governance_domain gains 'agent-lifecycle'; additive). */ /* AP-4A: ledger 74 -> 75 (work_domains + agent_mandate_responsibilities + work_items work-scope provenance + agent_mandates (tenant_id, id) unique; additive). */ /* AP-1: ledger 73 -> 74 (agents in-service canonical-name unique index + visible-name CHECK). */ /* SCI-2B: ledger 72 -> 73 (knowledge_nodes.integrity_protected_at_insert: one nullable column + one BEFORE INSERT stamp trigger; no backfill). */ /* SCI-2A: ledger 71 -> 72 (knowledge_nodes version immutability: one trigger function + three triggers; no table, column or data change). */ /* EXTERNAL-AI-DATA-USE-1A: ledger 70 -> 71 (processor_attestations + tenant_ai_data_use_authorizations + tenant_ai_data_use_scopes, two state enums, governance_domain += 'external-ai-data-use'; additive). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: ledger 68 -> 69 (media_assets.supplied_source_integration_id: one nullable column, one composite FK, one CHECK; additive). */ /* YOUTUBE-WRITE-2: ledger 67 -> 68 (publish-youtube-video joins the recipient-less allowlist of action_execution_attempts_recipient_binding_chk; one CHECK, additive). */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* TRH-23 50 -> 51 (`standing_observation_authorizations`, one additive table plus the `standing-observation` governance domain: Governance's permission to observe one exact provider read scope, repeatedly, until a later revision withdraws it). TRH-24 51 -> 52 (`provider_observations` gains machine provenance: the human actor pair becomes nullable, `standing_authorization_id` and `invocation_id` arrive, and a CHECK admits exactly one provenance mode — schema EVOLUTION, not purely additive DDL). RUNG 2 PREREQUISITE 53 -> 54 (`tenant_machine_execution_authorizations`, one additive table plus the `machine-execution` governance domain: Governance's permission for ONE TENANT to participate in machine delivery of work a human already authorized — never the authorization of any act, which `action_permits` keeps owning). RUNG 2 54 -> 55 (`standing_mutation_authorizations`, one additive table plus the `standing-mutation` governance domain, plus a nullable `standing_authorization_id` on `action_permits` and `heby_action_requests` and the two decision-uniqueness indexes made PARTIAL on it: one Governance decision still backs at most one ORDINARY permit and approval, and a bounded standing envelope is the decision that it may back several.) */ /* KT-3: ledger 69 -> 70 (governance_domain += 'knowledge-public-use': one ALTER TYPE ... ADD VALUE; additive). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
    /*
     * IT IS IN THE JOURNAL — which is what TRH-19 owns. Being LAST was only ever true until the
     * next phase authored one, and pinning it there would make every later migration fail a test
     * about a released phase that did nothing wrong.
     */
    assert.ok(
      journal.entries.some((entry) => entry.tag.includes("trh19_agent_proposal_rationale")),
      "TRH-19's migration is in the journal",
    );
    assert.equal(
      journal.entries.at(-1)!.tag,
      /* MEDIA-2A — the live image transport's provenance (`transport` CHECK widened to fake|live,
       * `provider_failure`, provider token usage), so this is now the newest canonical migration. */
      /* P5-5 holds the newest line now; P5-2 held it before. */ /* P5-2 holds the newest line now; P1 COMMERCIAL-ACTIVATION held it before. */ /* P6-2 holds the newest line now; P5-BYOK-2 held it before. */ /* P5-BYOK-2 holds the newest line now; P4-OPERATOR-MFA held it before. */ /* P4-OPERATOR-MFA holds the newest line now; V1-STAGE-5 held it before. */ /* V1-STAGE-5 holds the newest line now; V1-STAGE-2 held it before. */ /* SCI-2B holds the newest line now; SCI-2A, EXTERNAL-AI-DATA-USE-1A, KT-3, SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1, YOUTUBE-WRITE-2, MV-6, MV-5 and MV-4 held it before. */ /* AP-1 holds the newest line now (agents in-service name invariant); SCI-2B held it before. */ /* AP-4A holds the newest line now (work domains + mandate responsibility); AP-1 held it before. */ /* L-1b holds the newest line now (governance_domain gains agent-lifecycle); AP-4A held it before. */ /* D1 work-planning holds the newest line now; L-1b held it before. */ /* WORK-UPDATE V1 holds the newest line now; D1 work-planning held it before. */ /* WORK-UPDATE V1 held it before. */ /* PLAN-FOLLOW-UP-REFERENCE-V1 holds the newest line now. */ /* PLAN-STEP-IDEMPOTENCY-1 holds the newest line now; PLAN-FOLLOW-UP-REFERENCE-V1 held it before. */ /* AUTH-EMAIL-OWNERSHIP-1 holds the tail now; PLAN-STEP-IDEMPOTENCY-1 held it before. */ /* RA-AUTH-1 holds the newest line now; AUTH-EMAIL-OWNERSHIP-1 held it before. */ /* RA-EAI-1 holds the newest line now; RA-AUTH-1 held it before. */ /* V1-STAGE-2 holds the newest line now; RA-EAI-1 held it before. */ /* P6-3 holds the newest line now; P6-2 held it before. */ /* P6-4 holds the newest line now; P6-3 held it before. */ /* HEBY-COORDINATOR-1 holds the newest line now; AGENT-TASK-GRANT-1 held it before. */ /* AGENT-TASK-GRANT-1 holds the newest line now; ACTIVATION-1 held it before. */ /* ACTIVATION-1 holds the newest line now; P5-5 held it before. */ /* P1 COMMERCIAL-ACTIVATION holds the newest line now; P6-4 held it before. */ /* T2A-RESUME-1 holds the newest line now; HEBY-COORDINATOR-1 held it before. */ "20270102105742_t2a_resume_1",
      "and the live image transport holds the newest line — the Media Asset authority held it before, RUNG 2's standing mutation authority before that, and TRH-19 before those",
    );

    /* TRH-19's OWN sql, found by name — not "the newest file", which is now another phase's. */
    const sql = read(`${MIGRATIONS}/${files.find((f) => f.includes("trh19_agent_proposal_rationale"))}`);
    assert.ok(sql.includes('ADD COLUMN "proposal_rationale" text'), "one nullable text column");
    assert.ok(!/\bNOT NULL\b/i.test(sql), "nullable — every historical row stays valid, unbackfilled");
    for (const destructive of ["DROP ", "ALTER COLUMN", "UPDATE ", "DELETE ", "CREATE INDEX"]) {
      assert.ok(!sql.includes(destructive), `the migration is additive only — it contains no ${destructive.trim()}`);
    }
    assert.ok(sql.includes("heby_action_requests_agent_rationale_chk"), "with the agent-only rule");
    assert.ok(sql.includes("heby_action_requests_proposal_rationale_chk"), "and the non-blank rule");
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 8. THE SURFACE SAYS UNAVAILABLE, NEVER "NO REASON GIVEN".
   * ═════════════════════════════════════════════════════════════════════ */
  {
    const surface = read(SURFACE);
    /* Comments are stripped: what a component RENDERS is what a Director reads. */
    const rendered = codeOf(surface);
    assert.ok(
      rendered.includes("Proposal rationale unavailable"),
      "a null rationale renders as UNAVAILABLE",
    );
    for (const forbidden of ["No reason", "no rationale given", "Heby did not explain"]) {
      assert.ok(
        !rendered.includes(forbidden),
        `the surface never claims "${forbidden}" — the record cannot support it`,
      );
    }
    /*
     * "gave no reason" IS present, and it must be — the caption DENIES that reading beside the
     * unavailable state, which is the repository's rule that a denial belongs adjacent to the fact
     * it corrects. So the assertion is not that the phrase is absent; it is that every occurrence
     * of it is negated. An affirmative one would slip past a bare-substring ban either way.
     */
    for (const at of [...rendered.matchAll(/gave no reason/g)].map((m) => m.index ?? 0)) {
      assert.ok(
        rendered.slice(Math.max(0, at - 60), at).includes("not that the agent"),
        "every mention of the agent giving no reason is a DENIAL, never a claim",
      );
    }
    assert.ok(
      rendered.includes("not that the agent gave no reason"),
      "and the denial is actually on the surface, adjacent to the unavailable state",
    );
    assert.ok(
      rendered.includes('item.proposedByActorType === "agent" ?'),
      "and the block renders only for an agent proposal, so a human one shows no empty slot",
    );
    assert.ok(
      !rendered.includes("dangerouslySetInnerHTML"),
      "MODEL-AUTHORED TEXT IS ESCAPED, NEVER INTERPRETED",
    );
    assert.ok(
      !/<(input|textarea)[^>]*proposalRationale/.test(rendered),
      "and it is not editable",
    );

    /* The read seam exposes the admitted value and nothing adjacent to it. */
    const seam = codeOf(read(READ_SEAM));
    assert.ok(
      seam.includes("proposalRationale: row.proposalRationale"),
      "the seam returns the stored value, unsubstituted",
    );
    for (const leak of ["providerRequestId", "systemInstructions", "userPrompt", "rawResponse"]) {
      assert.ok(!seam.includes(leak), `the pending view carries no ${leak}`);
    }
  }

  console.log("PASS trh19-agent-proposal-rationale firewall");
}

main();
