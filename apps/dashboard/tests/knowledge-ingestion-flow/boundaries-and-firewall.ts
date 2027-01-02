/*
 * Knowledge ingestion — boundaries and firewall.
 *
 * The PostgreSQL flow proves what ingestion DOES. This file proves what it is not allowed to become,
 * by reading the released source rather than by trusting a description of it. Every assertion here
 * is a promise made in the Gate A architecture, locked so that breaking it fails a test rather than
 * quietly shipping.
 *
 * Pure source assertions — no database, no clock, no network.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  CHUNK_TARGET_CHARACTERS,
  MAX_CHUNKS_PER_SOURCE,
  MAX_SOURCE_CHARACTERS,
  chunkFactKey,
  chunkSource,
  digestSource,
  normalizeSourceText,
} from "../../src/features/knowledge/ingestion-contracts";

const ORCHESTRATOR = "src/features/knowledge/knowledge-ingest.server.ts";
const CONTRACTS = "src/features/knowledge/ingestion-contracts.ts";
const WRITER = "src/features/knowledge/durable-knowledge-writer.server.ts";
const CARD = "src/components/knowledge-workspace/knowledge-ingestion-card.tsx";
const ACTIONS = "src/app/(dashboard)/knowledge/actions.ts";

const read = (path: string) => readFileSync(path, "utf8");
/** Strip block and line comments, so prose about a thing is never mistaken for the thing. */
const codeOf = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

function collect(dir: string): readonly string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return collect(path);
    return entry.isFile() && /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

function main(): void {
  const orchestrator = read(ORCHESTRATOR);
  const orchestratorCode = codeOf(orchestrator);
  const contracts = read(CONTRACTS);
  const card = read(CARD);

  /* ── 1. THERE IS STILL EXACTLY ONE KNOWLEDGE WRITER ────────────────────── */
  {
    const writers = collect("src/features")
      .concat(collect("src/app"))
      .filter((file) => /\.insert\(knowledgeNodes\)|\.insert\(knowledgeFacts\)/.test(read(file)));
    assert.deepEqual(
      writers.sort(),
      [WRITER],
      "ingestion added a producer, NOT a second writer — canonical rows have one author",
    );
    assert.match(
      orchestratorCode,
      /createDurableKnowledgeWriter/,
      "and the orchestrator delegates to it",
    );
    assert.ok(
      !/\.insert\(|\.update\(|\.delete\(/.test(orchestratorCode),
      "the orchestrator itself writes nothing directly",
    );
  }

  /* ── 2. NOTHING FORBIDDEN IS REACHABLE FROM INGESTION ──────────────────── */
  {
    for (const forbidden of [
      "embedding",
      "pgvector",
      "vector",
      "similarity",
      "rerank",
      "openai",
      "anthropic",
      "provider-framework",
      "provider-invocation",
      "live-dispatch",
      "execution",
      "permit",
      "agent-runtime",
      "computer-use",
      "documents",
      "storage_path",
      "fetch(",
      "readFile",
    ]) {
      assert.ok(
        !orchestratorCode.includes(forbidden),
        `ingestion must not reach ${forbidden}`,
      );
      assert.ok(!codeOf(contracts).includes(forbidden), `the contract must not reach ${forbidden}`);
    }
    /* No ratification, by absence rather than by intent. */
    for (const forbidden of ["ratify", "ratification", "knowledge-ratification", "K4"]) {
      assert.ok(
        !orchestratorCode.includes(forbidden),
        `ingestion must not call ${forbidden} — ingested is not ratified`,
      );
    }
    /*
     * ── REPAIRED BY R4C.1 ─────────────────────────────────────────────────
     *
     * This assertion used to read "no upload path exists", and that was true when it was written.
     * It is not true any more: `knowledge-file-ingest.server.ts` bounds a selected `.txt`/`.md`
     * file, decodes it strictly, and calls this orchestrator with the resulting TEXT.
     *
     * So the claim is narrowed to the part that is still true and still worth locking — the
     * producer for canonical Knowledge takes text and nothing else, whatever the operator chose.
     * A file is decoded BEFORE it, never inside it, which is what keeps every gate below this line
     * indifferent to how the text arrived. Deleting the assertion because a phase outgrew its
     * wording would have removed the property along with the sentence.
     */
    assert.ok(
      !/multipart|formData|File\b|Blob\b|arrayBuffer|TextDecoder/.test(orchestratorCode),
      "the producer still takes text only — bytes are decoded upstream of it, never within it",
    );
    /*
     * And the boundaries that read BYTES are enumerated, named here so this file cannot be read as
     * a denial that any upload exists. What each is allowed to be is proven in its own suite.
     *
     * ── EXTENDED BY KID-1, AND THE TWO ARE NOT THE SAME THING ────────────────
     *
     * `knowledge-file-ingest` reads A SELECTED FILE'S bytes — a human's upload, on its way to the
     * Knowledge authority. That is the module this census was written about, and its meaning is
     * unchanged (`tests/r4c-flow/file-boundary-and-firewall.ts`).
     *
     * `google-transport` reads AN HTTP RESPONSE BODY from a provider. It is not a file boundary, it
     * reaches no Knowledge module at any depth, and it hands its result to a server-side caller and
     * stops (`tests/kid1-drive-content-read/boundaries-and-firewall.ts`).
     *
     *     A SELECTED FILE != A PROVIDER RESPONSE
     *
     * Both are listed rather than the assertion being relaxed to a count, so a THIRD byte reader
     * still cannot appear without somebody naming it here and saying which kind it is.
     */
    const byteReaders = collect("src/features")
      .concat(collect("src/app"))
      .filter((file) => /\.arrayBuffer\(\)/.test(codeOf(read(file))));
    assert.deepEqual(
      byteReaders.sort(),
      [
        "src/features/knowledge/knowledge-file-ingest.server.ts",
        /* MEDIA-VPS: the storage acceptance run reads back its OWN synthetic fixture through a signed
           grant to prove byte equality. Neither a selected file nor Knowledge-bound; reaches no
           Knowledge module (tests/media-storage-acceptance). */
        "src/features/media-storage-acceptance/run-storage-acceptance.server.ts",
        "src/features/provider-google/google-transport.server.ts",
      ],
      "exactly three modules read bytes: one selected file, one provider response, one storage acceptance fixture — and none writes Knowledge",
    );
  }

  /* ── 3. THE WRITER'S DEFAULT BEHAVIOUR IS UNCHANGED ────────────────────── */
  {
    const writerCode = codeOf(read(WRITER));
    assert.match(
      writerCode,
      /if \(tx\) \{[\s\S]{0,120}await writeWithin\(tx\);[\s\S]{0,80}\} else \{[\s\S]{0,80}await db\.transaction\(writeWithin\);/,
      "an omitted transaction still opens its own, exactly as before",
    );
    assert.match(
      writerCode,
      /if \(tx\) throw error;/,
      "and inside a caller's transaction a failure throws rather than returning a status, because " +
        "the transaction is already aborted",
    );
    /* The standing K2 writes is still the only standing it can write. */
    assert.match(writerCode, /knowledgeLifecycleStatus: "draft"/);
    assert.match(writerCode, /knowledgeAuthority: "provisional"/);
    assert.ok(
      !/knowledgeAuthority: "(ratified|authoritative)"/.test(writerCode),
      "there is still no path that writes a stronger standing",
    );
    assert.match(
      writerCode,
      /textOriginUnverified: true/,
      "and an ingested chunk claims no more verified an origin than an authored one",
    );
  }

  /* ── 4. ONE TRANSACTION FOR THE WHOLE SOURCE ───────────────────────────── */
  {
    assert.match(
      orchestratorCode,
      /await db\.transaction\(async \(tx\) => \{[\s\S]*?for \(const chunk of chunks\)/,
      "every chunk is written inside ONE transaction the orchestrator opens",
    );
    assert.equal(
      (orchestratorCode.match(/db\.transaction\(/g) ?? []).length,
      1,
      "and there is exactly one — never one per chunk",
    );
  }

  /* ── 5. THE TTL OF THIS PHASE'S HONESTY: ONE CHUNKER, SHARED ───────────── */
  {
    assert.match(
      codeOf(card),
      /import \{[\s\S]*?chunkSource[\s\S]*?normalizeSourceText[\s\S]*?\} from "@\/features\/knowledge\/ingestion-contracts"/,
      "the card previews with the SERVER'S chunker, so the count shown is the count written",
    );
    assert.ok(
      !/function chunk|split\("\\n\\n"\)/.test(codeOf(card)),
      "and it does not carry a second implementation that could disagree",
    );
    /* The standing is stated before the action, not after it. */
    const prose = card.replace(/\s+/g, " ");
    assert.match(prose, /Ingested knowledge is <strong>provisional<\/strong>/);
    assert.match(prose, /not ratified organizational truth/);
    /*
     * Checked against the RENDERED code, not the file: the header comment explains at length that
     * this is not search, and scanning comments would flag that explanation as the very claim it
     * exists to deny.
     */
    assert.ok(
      !/search|semantic|findable/i.test(codeOf(card)),
      "and no rendered copy implies this made anything searchable",
    );
  }

  /* ── 6. THE ACTION IS THE ONLY CLIENT-CROSSABLE ENTRY ──────────────────── */
  {
    const actionsCode = codeOf(read(ACTIONS));
    assert.match(actionsCode, /export async function ingestKnowledgeAction/);
    assert.match(
      actionsCode,
      /const tenant = await resolveTenantContext\(\);[\s\S]{0,200}ingestKnowledgeSource\(tenant/,
      "the tenant is resolved server-side and never accepted from the client",
    );
    assert.ok(
      !/tenantId|roleId|userId|authority/.test(
        actionsCode.slice(actionsCode.indexOf("ingestKnowledgeAction"), actionsCode.indexOf("ingestKnowledgeAction") + 700),
      ),
      "and the client input carries no tenant, actor, role or authority",
    );
    /* Heby cannot reach it: Heby's own actions live elsewhere and do not import this module. */
    const hebyImporters = collect("src/features")
      .filter((file) => /heby/.test(file))
      .filter((file) => read(file).includes("knowledge-ingest.server"));
    assert.deepEqual(hebyImporters, [], "no Heby module can reach the ingestion producer");
  }

  /* ── 7. DETERMINISM, PROVEN RATHER THAN PROMISED ───────────────────────── */
  {
    const source = "Alpha one.\n\n\n\nBeta two.   \r\n\r\nGamma three.";
    const a = normalizeSourceText(source);
    const b = normalizeSourceText(source.replace(/\n/g, "\r\n"));
    assert.equal(a, b, "line endings do not change the normalized form");
    assert.equal(digestSource(a), digestSource(b), "so they cannot change the identity");

    assert.deepEqual(
      chunkSource(a).map((chunk) => chunk.index),
      chunkSource(a).map((chunk) => chunk.index),
      "chunking is stable across runs",
    );
    assert.deepEqual(
      chunkSource(a).map((chunk) => chunk.text),
      ["Alpha one.\n\nBeta two.\n\nGamma three."],
      "short paragraphs pack together in source order",
    );

    /* Identity separates content, not just titles. */
    const first = chunkFactKey("Policy", digestSource("one"), 0);
    const second = chunkFactKey("Policy", digestSource("two"), 0);
    assert.notEqual(
      first,
      second,
      "the same title with different content yields a DIFFERENT identity — a corrected document " +
        "is not refused as a duplicate of the one it corrects",
    );
    assert.equal(
      chunkFactKey("Policy", digestSource("one"), 0),
      first,
      "and the same content always yields the same identity",
    );
    assert.ok(first.startsWith("ingest:"), "an ingested key says so");

    /* Empty in, empty out — never a silent success. */
    assert.deepEqual(chunkSource(normalizeSourceText("\n\n   \n")), []);
  }

  /* ── 8. THE BOUNDS ARE THE ONES THE READ SEAM CAN HONOUR ───────────────── */
  {
    const repo = read("src/features/knowledge/durable-knowledge-repository.server.ts");
    const limit = Number(/KNOWLEDGE_LISTING_LIMIT = (\d+)/.exec(repo)?.[1]);
    assert.ok(Number.isFinite(limit), "the listing limit is a real constant");
    assert.ok(
      MAX_CHUNKS_PER_SOURCE < limit,
      `one ingestion (${MAX_CHUNKS_PER_SOURCE}) must stay under the evidence view's ${limit}, or a ` +
        "successful ingestion would be partly invisible to Heby",
    );
    assert.ok(
      MAX_SOURCE_CHARACTERS > CHUNK_TARGET_CHARACTERS,
      "the size ceiling is larger than one chunk",
    );
  }

  /* ── 9. NO SHIPPED STRING STILL DENIES THAT INGESTION EXISTS ───────────── */
  {
    /*
     * THE PRODUCT MUST NOT SAY BOTH "Ingest a source" AND "no ingestion path exists".
     *
     * This phase's first commit gate failed on exactly that: the capability map reported ingestion
     * as not-connected on the same page as the ingestion card, and Heby appended "No ingestion
     * path exists" to every Knowledge read — including reads of records just ingested. Three
     * assertions held it green. A green suite that is green BECAUSE a stale claim survived is the
     * failure this block exists to make impossible a second time.
     *
     * Scanned over CODE, not comments: the sites repaired above legitimately explain in prose what
     * they used to say, and that explanation is not the claim.
     */
    const DENIALS = [
      /no ingestion path/i,
      /nothing can add knowledge/i,
      /nothing to ingest (?:them )?with/i,
      /no knowledge can enter/i,
    ];
    for (const file of collect("src")) {
      const code = codeOf(read(file));
      for (const denial of DENIALS) {
        assert.ok(
          !denial.test(code),
          `${file} still tells the operator ${denial} — ingestion exists, so that is now false`,
        );
      }
    }
    /* And the capability map reports it positively rather than merely stopping the denial. */
    const map = read("src/features/knowledge/capability-map.ts");
    assert.match(
      map,
      /capability: "ingestion" as const,\s*\n\s*label: "Knowledge ingestion",\s*\n\s*state: "connected" as const,/,
      "the capability map states ingestion as connected",
    );
    /*
     * Connected is not a licence: semantic retrieval and embeddings stay absent. `search` left this
     * list with KNOWLEDGE-SEARCH-V1 (lexical, Heby's /search), not because ingestion widened.
     */
    assert.match(map, /capability: "search" as const,[\s\S]{0,120}state: "connected" as const/);
    for (const stillAbsent of ["semantic-retrieval", "embeddings"]) {
      assert.match(
        map,
        new RegExp(`capability: "${stillAbsent}" as const,[\\s\\S]{0,120}state: "not-connected" as const`),
        `${stillAbsent} is still reported as not connected`,
      );
    }
  }

  /* ── 10. NO SCHEMA, NO MIGRATION ───────────────────────────────────────── */
  {
    /*
     * INGESTION ADDED NO MIGRATION — scoped to this phase, not to the repository forever.
     *
     * The global count and the "nothing sorts after my boundary" check were both claims about the
     * future, and a later Gate-B phase broke them by doing exactly what it was approved to do.
     * Scoping to this phase's own window keeps the real guarantee while naming what legitimately
     * followed, so silent schema still cannot slip past.
     */
    const migrations = readdirSync("src/db/migrations").filter((name) => name.endsWith(".sql"));
    const PHASE_BOUNDARY = "20260813090642_membership_role_tenant_integrity.sql";
    assert.ok(migrations.includes(PHASE_BOUNDARY), "the migration ingestion inherited is intact");
    assert.deepEqual(
      migrations.filter((name) => name > PHASE_BOUNDARY).sort(),
      [
        /* KR5 historical answer evidence — a later Gate-B phase, declared rather than silent. */
        "20260815202736_heby_answer_evidence.sql",
        "20260816063156_r3a_action_authorization.sql",
        "20260816085245_r3w_durable_work_artifacts.sql", "20260816105458_r3r_durable_recipient_authority.sql", "20260816194116_r3b_action_execution_attempts.sql",
        /* R4A tenant bootstrap ceremony — a later Gate-B phase, declared rather than silent. */
        "20260817195446_r4a_tenant_provisioning_source.sql",
        "20260818172455_production_provenance_vocabulary.sql",
        /* G6D generic answer-source evidence — a declared later phase, not this one's. */
        "20260819133901_g6d_answer_source_evidence.sql", "20260822140116_i1_integration_connection_authority.sql", "20260822195716_int2_integration_credential_authority.sql",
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
      /* CGO-1 — the `content-draft` type and its declared destination. A later phase, not this one's. */
      "20260903093716_cgo1_content_draft_destination.sql",
      /* TRH-10 — the `artifact-review` governance domain. A later phase, not this one's. */
      "20260905212157_trh10_artifact_review_domain.sql",
      "20260906195534_trh19_agent_proposal_rationale.sql",
      /* TRH-21 — the `provider_observations` table. A declared later phase, not this one's. */
      "20260907124912_trh21_provider_observation_history.sql",
      /* TRH-23 — the `standing_observation_authorizations` table and the `standing-observation` governance domain. A declared later phase, not this one's. */
      "20260907202659_trh23_standing_observation_authorization.sql",
      /* TRH-24 — machine observation provenance on `provider_observations`. A declared later phase, not this one's. */
      "20260908072926_trh24_machine_observation_provenance.sql",
      /* SELF-SERVICE SIGNUP — `companies_provisioning_source_chk` widened to admit a THIRD root, `self-service-signup`. A declared later phase, not this one's. */
      "20260911200000_self_service_signup_provenance.sql",
      /* RUNG 2 PREREQUISITE — `tenant_machine_execution_authorizations`, one additive table plus the
      `machine-execution` governance domain: tenant Governance's permission for ONE organization to
      participate in machine delivery of work a human already authorized. A declared later phase, */
      "20260914120405_rung2_tenant_machine_execution_authorization.sql",
      /* RUNG 2 — `standing_mutation_authorizations` plus the `standing-mutation` governance domain. */
      "20260915100638_rung2_standing_mutation_authorization.sql",
      /* MEDIA-1 — `media_generation_invocations`, `media_assets` and the `media-asset-review` governance domain. */
      "20260917001519_media1_media_asset_authority.sql",
      "20260917135027_media2a_live_image_transport.sql", /* MV-0: declared later phases — MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 (two), MEDIA-SUPPLIED. */ "20260918105811_media5_reference_edit_lineage.sql", "20260922181241_contentcompose1_selected_media.sql", "20260923071401_tenantarm1_tenant_external_send_authorization.sql", "20260924133417_publish0_recipientless_attempts.sql", "20260924173451_publish0_derived_media.sql", "20260925055841_media_supplied_origin.sql", "20260926083521_mv2_media_video_kind.sql", "20260926140423_mv4_async_generation_lifecycle.sql", "20260926145724_mv5_video_derivation.sql", /* MV-6 */ "20260927064103_mv6_higgsfield_failure_codes.sql", /* SUITE-RECOVERY-1 B3: migrations 68–78, each a declared later phase — YOUTUBE-WRITE-2, SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1, KT-3, EXTERNAL-AI-DATA-USE-1A, SCI-2A, SCI-2B, AP-1, AP-4A, L-1b, D1 work-planning, WORK-UPDATE V1. */ "20260928084834_youtube_write2_recipientless_kind.sql", "20260929134334_supplied_media_account_provenance.sql", "20261003074659_knowledge_public_use_domain.sql", "20261004073713_external_ai_data_use_authority.sql", "20261006111812_sci2a_knowledge_version_immutability.sql", "20261006175909_sci2b_knowledge_integrity_at_insert.sql", "20261007064348_ap1_agent_name_in_service_uniqueness.sql", "20261007175237_ap4a_work_domain_foundation.sql", "20261008143657_l1b_agent_lifecycle_domain.sql", "20261013113340_eai_work_planning_purpose.sql", "20261014042643_work_update_v1_mandate_scope.sql", /* PLAN-FOLLOW-UP-REFERENCE-V1 — a declared later phase. */ "20261020170430_plan_follow_up_source_work.sql", /* PLAN-STEP-IDEMPOTENCY-1 — one open proposal per AI plan step on action requests. A declared later phase. */ "20261022003246_plan_step_idempotency.sql", /* AUTH-EMAIL-OWNERSHIP-1 — the email ownership challenge table and the two identity proof columns. A declared later phase. */ "20261024105301_auth_email_ownership.sql", /* RA-AUTH-1 — the `prepare-research` preparation kind joins the mandate scope CHECK and `research-report` joins `work_artifact_type`; additive. A declared later phase. */ "20261028183456_ra_auth_1_research_preparation.sql", /* RA-EAI-1 — `tenant_ai_data_use_scopes_purpose_chk` gains `research`; additive. A declared later phase. */ "20261029090953_ra_eai_1_research_purpose.sql", /* V1-STAGE-2 — content publication schedules (one additive table). A declared later phase. */ "20261109131304_v1_content_publication_intent.sql", "20261109142723_v1_support_tickets.sql", "20261110151557_p4_operator_mfa.sql", "20261111140821_p5_byok_attribution_and_attestation.sql", "20261115064039_p6_2_standing_research_authorization.sql", "20261115142234_p6_3_web_search_data_class.sql", "20261115183900_p6_4_scheduled_research_runs.sql", /* P1 COMMERCIAL-ACTIVATION — billing tables and the plan CHECK; a declared later phase. */ "20261116135716_commercial_billing.sql", "20261123113927_p5_2_agent_mandate_data_class.sql", "20261124092543_p5_5_standing_agent_task.sql", /* ACTIVATION-1 — the password-reset challenge purpose; a declared later phase. */ "20261124191852_activation_1_password_reset.sql", /* AGENT-TASK-GRANT-1 — a person's data permission for one agent on one work item; a declared later phase. */ "20261227101623_agent_task_grant_1.sql", /* HEBY-COORDINATOR-1 — approved plans and their steps. A declared later phase. */ "20261228110834_heby_coordinator_1.sql", /* T2A-RESUME-1 — one table of sealed, temporary drafts. A declared later phase. */ "20270102105742_t2a_resume_1.sql",
      ],
      "ingestion added no migration; everything after its boundary belongs to a declared later phase",
    );
    /* The columns ingestion uses all pre-date this phase. */
    const schema = read("src/db/schema/knowledge.ts");
    for (const column of ["provenance", "source_attribution"]) {
      assert.match(schema, new RegExp(column), `${column} pre-existed this phase`);
    }
    assert.ok(
      statSync("src/db/schema/knowledge.ts").isFile(),
      "and the schema module was not replaced",
    );
  }

  console.log("PASS knowledge ingestion boundaries and firewall");
}

main();
