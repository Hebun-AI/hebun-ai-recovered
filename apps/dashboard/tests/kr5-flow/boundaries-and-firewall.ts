/*
 * KR5 — what historical answer evidence is NOT allowed to become.
 *
 * The PostgreSQL suites prove the record is correct. This one proves it stayed in its lane: a
 * historical relationship, owned by the assistant message, that never turns into a second Knowledge
 * authority, a Governance record, a memory, a search index, or a claim about what the model
 * actually used.
 *
 * Source-level, no database, no LLM.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(process.cwd(), "src");
const MIGRATIONS = join(ROOT, "db", "migrations");

const read = (...parts: string[]): string => readFileSync(join(...parts), "utf8");
/** Source with comments removed — these files DISCUSS what they refuse to do, at length. */
const codeOf = (source: string): string =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const SCHEMA = read(ROOT, "db", "schema", "heby-answer-evidence.ts");
const PROJECTION = read(ROOT, "features", "heby-conversation", "answer-evidence.ts");
const REPOSITORY = read(
  ROOT,
  "features",
  "heby-conversation",
  "durable-conversation-repository.server.ts",
);
const ANSWER = read(ROOT, "features", "heby-answer", "model-answer.server.ts");
const LOADER = read(ROOT, "features", "heby-answer", "load-conversation.server.ts");
const PANEL = read(ROOT, "components", "layout", "heby", "heby-evidence.tsx");
const THREAD = read(ROOT, "components", "layout", "heby", "heby-thread.ts");
const MIGRATION = read(MIGRATIONS, "20260815202736_heby_answer_evidence.sql");

function main(): void {
  /* ── 1. THE MIGRATION IS PURELY ADDITIVE ──────────────────────────────── */
  {
    for (const forbidden of [
      /\bDROP\s+TABLE\b/i,
      /\bDROP\s+COLUMN\b/i,
      /\bTRUNCATE\b/i,
      /\bDELETE\s+FROM\b/i,
      /\bUPDATE\s+"/i,
      /\bALTER\s+COLUMN\b/i,
      /\bCREATE\s+EXTENSION\b/i,
      /\bCREATE\s+TYPE\b/i,
    ]) {
      assert.ok(!forbidden.test(MIGRATION), `the migration must not contain ${forbidden}`);
    }

    /* It touches exactly three tables, and only one of those already existed. */
    const created = [...MIGRATION.matchAll(/CREATE TABLE "([^"]+)"/g)].map((m) => m[1]).sort();
    assert.deepEqual(created, ["heby_answer_evidence_item", "heby_answer_evidence_set"]);
    const altered = new Set([...MIGRATION.matchAll(/ALTER TABLE "([^"]+)"/g)].map((m) => m[1]));
    assert.deepEqual(
      [...altered].sort(),
      ["heby_answer_evidence_item", "heby_answer_evidence_set"],
      "no pre-existing table is altered — `messages` only gains an index",
    );

    /* No Knowledge, Governance or Memory object is created or modified anywhere in it. */
    for (const table of [
      "knowledge_nodes",
      "knowledge_facts",
      "knowledge_edges",
      "decision_records",
      "governance_sessions",
      "audit_log",
      "memories",
      "working_memories",
      "learning_sessions",
    ]) {
      assert.ok(!MIGRATION.includes(table), `the migration must not touch ${table}`);
    }

    /*
     * STATEMENT ORDER. The composite foreign key can only be created against an EXISTING unique
     * constraint, so the index on messages(id, tenant_id) must come first. drizzle-kit generated
     * them the other way round and the migration failed to apply; this pins the repair.
     */
    assert.ok(
      MIGRATION.indexOf('CREATE UNIQUE INDEX "messages_id_tenant_uidx"') <
        MIGRATION.indexOf("heby_answer_evidence_set_tenant_message_fk"),
      "the messages unique index must be created before the FK that references it",
    );
  }

  /* ── 2. THE MIGRATION IS THE ONLY ONE THIS PHASE ADDED ─────────────────── */
  {
    const files = readdirSync(MIGRATIONS).filter((name) => name.endsWith(".sql"));
    const PHASE_BOUNDARY = "20260813090642_membership_role_tenant_integrity.sql";
    assert.deepEqual(
      files.filter((name) => name > PHASE_BOUNDARY).sort(),
      ["20260815202736_heby_answer_evidence.sql", "20260816063156_r3a_action_authorization.sql", "20260816085245_r3w_durable_work_artifacts.sql", "20260816105458_r3r_durable_recipient_authority.sql", "20260816194116_r3b_action_execution_attempts.sql", "20260817195446_r4a_tenant_provisioning_source.sql", "20260818172455_production_provenance_vocabulary.sql", "20260819133901_g6d_answer_source_evidence.sql", "20260822140116_i1_integration_connection_authority.sql", "20260822195716_int2_integration_credential_authority.sql",
      /* R2H — control_source: the column R5.1 designed and deferred. */
      "20260825080110_provider_control_source.sql",
      /* KR-EXT1 — the Knowledge-owned external-system reference table. Additive: one CREATE TABLE,
       * two foreign keys and three indexes, zero DROP, and `knowledge_nodes` untouched. */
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
      "20260903093716_cgo1_content_draft_destination.sql",
      "20260905212157_trh10_artifact_review_domain.sql",
      "20260906195534_trh19_agent_proposal_rationale.sql",
      /* TRH-21 — the `provider_observations` table. A declared later phase, not this one's. */
      "20260907124912_trh21_provider_observation_history.sql",
      /* TRH-23 — the `standing_observation_authorizations` table and the `standing-observation` governance domain. A declared later phase, not this one's. */
      "20260907202659_trh23_standing_observation_authorization.sql",
      /* TRH-24 — machine observation provenance on `provider_observations`. A declared later phase, not this one's. */
      "20260908072926_trh24_machine_observation_provenance.sql",
      /* SELF-SERVICE SIGNUP — the third provisioning root. A declared later phase, not this one's. */
      "20260911200000_self_service_signup_provenance.sql",
      /* RUNG 2 PREREQUISITE — `tenant_machine_execution_authorizations`, one additive table plus the
         `machine-execution` governance domain. A declared later phase, */
      "20260914120405_rung2_tenant_machine_execution_authorization.sql", "20260915100638_rung2_standing_mutation_authorization.sql", "20260917001519_media1_media_asset_authority.sql", "20260917135027_media2a_live_image_transport.sql", /* MV-0: declared later phases — MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 (two), MEDIA-SUPPLIED. */ "20260918105811_media5_reference_edit_lineage.sql", "20260922181241_contentcompose1_selected_media.sql", "20260923071401_tenantarm1_tenant_external_send_authorization.sql", "20260924133417_publish0_recipientless_attempts.sql", "20260924173451_publish0_derived_media.sql", "20260925055841_media_supplied_origin.sql", "20260926083521_mv2_media_video_kind.sql", "20260926140423_mv4_async_generation_lifecycle.sql", "20260926145724_mv5_video_derivation.sql", /* MV-6 */ "20260927064103_mv6_higgsfield_failure_codes.sql", /* SUITE-RECOVERY-1 B3: migrations 68–78, each a declared later phase — YOUTUBE-WRITE-2, SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1, KT-3, EXTERNAL-AI-DATA-USE-1A, SCI-2A, SCI-2B, AP-1, AP-4A, L-1b, D1 work-planning, WORK-UPDATE V1. */ "20260928084834_youtube_write2_recipientless_kind.sql", "20260929134334_supplied_media_account_provenance.sql", "20261003074659_knowledge_public_use_domain.sql", "20261004073713_external_ai_data_use_authority.sql", "20261006111812_sci2a_knowledge_version_immutability.sql", "20261006175909_sci2b_knowledge_integrity_at_insert.sql", "20261007064348_ap1_agent_name_in_service_uniqueness.sql", "20261007175237_ap4a_work_domain_foundation.sql", "20261008143657_l1b_agent_lifecycle_domain.sql", "20261013113340_eai_work_planning_purpose.sql", "20261014042643_work_update_v1_mandate_scope.sql", /* PLAN-FOLLOW-UP-REFERENCE-V1 — a declared later phase. */ "20261020170430_plan_follow_up_source_work.sql", /* PLAN-STEP-IDEMPOTENCY-1 — one open proposal per AI plan step on action requests. A declared later phase. */ "20261022003246_plan_step_idempotency.sql", /* AUTH-EMAIL-OWNERSHIP-1 — the email ownership challenge table and the two identity proof columns. A declared later phase. */ "20261024105301_auth_email_ownership.sql", /* RA-AUTH-1 — the `prepare-research` preparation kind joins the mandate scope CHECK and `research-report` joins `work_artifact_type`; additive. A declared later phase. */ "20261028183456_ra_auth_1_research_preparation.sql", /* RA-EAI-1 — `tenant_ai_data_use_scopes_purpose_chk` gains `research`; additive. A declared later phase. */ "20261029090953_ra_eai_1_research_purpose.sql", /* V1-STAGE-2 — content publication schedules (one additive table). A declared later phase. */ "20261109131304_v1_content_publication_intent.sql", "20261109142723_v1_support_tickets.sql", "20261110151557_p4_operator_mfa.sql", "20261111140821_p5_byok_attribution_and_attestation.sql", "20261115064039_p6_2_standing_research_authorization.sql", "20261115142234_p6_3_web_search_data_class.sql", "20261115183900_p6_4_scheduled_research_runs.sql", /* P1 COMMERCIAL-ACTIVATION — billing tables and the plan CHECK; a declared later phase. */ "20261116135716_commercial_billing.sql", "20261123113927_p5_2_agent_mandate_data_class.sql", "20261124092543_p5_5_standing_agent_task.sql", /* ACTIVATION-1 — the password-reset challenge purpose; a declared later phase. */ "20261124191852_activation_1_password_reset.sql", /* AGENT-TASK-GRANT-1 — a person's data permission for one agent on one work item; a declared later phase. */ "20261227101623_agent_task_grant_1.sql", /* HEBY-COORDINATOR-1 — approved plans and their steps. A declared later phase. */ "20261228110834_heby_coordinator_1.sql", /* T2A-RESUME-1 — one table of sealed, temporary drafts. A declared later phase. */ "20270102105742_t2a_resume_1.sql"],
      "KR5 adds exactly one migration",
    );
    const journal = JSON.parse(read(MIGRATIONS, "meta", "_journal.json")) as {
      entries: { tag: string }[];
    };
    assert.equal(journal.entries.length, files.length, "journal and directory agree");
    assert.equal(
      journal.entries.filter((e) => e.tag === "20260815202736_heby_answer_evidence").length,
      1,
      "registered exactly once",
    );
  }

  /* ── 3. NO SCORE, CONFIDENCE, TRUST OR TRUTH FIGURE IS DECLARED ────────── */
  {
    for (const [label, source] of [
      ["the schema", SCHEMA],
      ["the projection", PROJECTION],
    ] as const) {
      const code = codeOf(source);
      for (const banned of [
        "lexical",
        "trigram",
        "combined",
        "sourceDigest",
        "confidence",
        "trustScore",
        "truthScore",
        "certainty",
        "reasoning",
      ]) {
        assert.ok(!code.includes(banned), `${label} must not carry "${banned}"`);
      }
      /* `rank` and `score` only as whole words — `ordinal` is order, not a rating. */
      assert.ok(!/\brank\b/i.test(code), `${label} must not carry a rank`);
      assert.ok(!/\bscore\b/i.test(code), `${label} must not carry a score`);
    }
  }

  /* ── 4. THE FULL KNOWLEDGE STATEMENT IS NEVER COPIED ───────────────────── */
  {
    /*
     * The bounded excerpt travels; `statement` does not. Storing the statement would make these
     * tables a second Knowledge content store, which is the one thing this design refuses.
     */
    assert.ok(!/statement/i.test(codeOf(SCHEMA)), "no statement column exists");
    assert.ok(
      !/\bstatement\b/.test(codeOf(PROJECTION)),
      "and the projection never reads one — only `excerpt`, already bounded by the KR4 contract",
    );
    assert.ok(codeOf(PROJECTION).includes("excerpt"), "the excerpt is what travels");
  }

  /* ── 5. HISTORY NEVER WRITES KNOWLEDGE, GOVERNANCE, MEMORY OR AUDIT ────── */
  {
    const writers = codeOf(REPOSITORY);
    for (const table of [
      "knowledgeNodes",
      "knowledgeFacts",
      "knowledgeEdges",
      "decisionRecords",
      "governanceSessions",
      "auditLog",
      "memories",
      "workingMemories",
      "learningSessions",
    ]) {
      assert.ok(!writers.includes(table), `the conversation repository must not reach ${table}`);
    }

    /* The projection is pure: it holds no database handle at all. */
    for (const banned of [
      ".insert(",
      ".update(",
      ".delete(",
      "db.transaction(",
      "getControlPlaneDb",
      "drizzle",
    ]) {
      assert.ok(!codeOf(PROJECTION).includes(banned), `the projection must not contain "${banned}"`);
    }
  }

  /* ── 6. ONE WRITER, ONE TRANSACTION ───────────────────────────────────── */
  {
    const code = codeOf(REPOSITORY);
    assert.equal(
      (code.match(/db\.transaction\(/g) ?? []).length,
      1,
      "exactly one transaction — a second writer following the first is the defect this closes",
    );
    /* And every write in the exchange happens on the transaction handle, never the pool. */
    const body = code.slice(code.indexOf("db.transaction("), code.indexOf("async listAnswerEvidence"));
    assert.ok(!/\bdb\s*\.?\s*insert\(/.test(body), "no insert escapes onto the pooled handle");
    for (const table of [
      "conversations",
      "messages",
      "hebyAnswerEvidenceSets",
      "hebyAnswerEvidenceItems",
    ]) {
      assert.match(
        body,
        new RegExp(`\\btx\\s*\\.?\\s*insert\\(${table}\\)`),
        `${table} is written on the transaction handle`,
      );
    }

    /* The answer layer delegates rather than orchestrating a second sequence of writes. */
    const answer = codeOf(ANSWER);
    assert.ok(answer.includes("repo.persistExchange("), "the answer layer calls the one writer");
    assert.ok(
      !answer.includes("repo.appendMessage("),
      "and no longer appends messages itself — that was the non-atomic path",
    );
  }

  /* ── 7. EVIDENCE COMES FROM THE RUNTIME, NEVER FROM THE MODEL ──────────── */
  {
    const answer = codeOf(ANSWER);
    assert.ok(
      answer.includes("toStoredEvidence(args.knowledgeEvidence)"),
      "what is stored is the server-produced retrieval evidence for this answer",
    );
    /*
     * Nothing anywhere parses the assistant's text to decide what it cited. A model-invented
     * citation therefore has no code path to a row — not a check that could be forgotten, an
     * absence of the mechanism entirely.
     */
    for (const banned of ["citation", "extractRefs", "parseEvidence", "recordRefFrom"]) {
      assert.ok(!answer.includes(banned), `nothing may derive evidence identity from text (${banned})`);
    }
    /* And the client cannot supply evidence: the only client input is a conversation id. */
    assert.ok(
      !/input\.(knowledgeEvidence|evidence|recordRef)/.test(answer),
      "the client cannot hand in evidence",
    );
  }

  /* ── 8. NO STANDALONE EVIDENCE ENDPOINT ───────────────────────────────── */
  {
    /* The conversation boundary is the only gate; a raw evidence id has nowhere to be spent. */
    const actions = readdirSync(join(ROOT, "app", "(dashboard)", "heby"));
    for (const file of actions) {
      const source = read(ROOT, "app", "(dashboard)", "heby", file);
      assert.ok(
        !/evidenceSetId|loadEvidence|getEvidence/i.test(source),
        `${file} must not expose an evidence read of its own`,
      );
    }
    assert.ok(
      codeOf(LOADER).includes("repo.listAnswerEvidence("),
      "evidence is read inside the authorized conversation load",
    );
    const loader = codeOf(LOADER);
    assert.ok(
      loader.indexOf("getConversation") < loader.indexOf("listAnswerEvidence"),
      "and only AFTER conversation ownership has been proven",
    );
  }

  /* ── 9. RELOAD DOES NOT RE-RUN RETRIEVAL OR RE-READ KNOWLEDGE ──────────── */
  {
    const loader = codeOf(LOADER);
    for (const banned of [
      "searchKnowledge",
      "resolveKnowledgeEvidence",
      "buildRetrievalEvidence",
      "knowledge-read.server",
      "durable-knowledge-repository",
    ]) {
      assert.ok(
        !loader.includes(banned),
        `the reload path must not ${banned} — that would substitute today's Knowledge`,
      );
    }
    assert.ok(
      codeOf(PROJECTION).split("\n").every((line) => !line.includes("knowledge-read")),
      "and neither does the projection",
    );
  }

  /* ── 10. IMMUTABLE: NO UPDATE, REGENERATE OR REPAIR PATH ───────────────── */
  {
    const code = codeOf(REPOSITORY);
    for (const banned of [
      "updateAnswerEvidence",
      "regenerateEvidence",
      "refreshEvidence",
      "repairEvidence",
    ]) {
      assert.ok(!code.includes(banned), `historical evidence must have no ${banned}`);
    }
    /* No UPDATE or DELETE is ever issued against either evidence table. */
    assert.ok(
      !/\.update\(hebyAnswerEvidence/.test(code),
      "no update path against the evidence tables",
    );
    assert.ok(
      !/\.delete\(hebyAnswerEvidence/.test(code),
      "and no independent delete — removal follows the parent message by cascade",
    );

    /* The schema declines the mutable-row columns on purpose. */
    for (const mutable of ["updatedAt", "updatedBy", "deletedAt", "version:", "tenantColumns"]) {
      assert.ok(!codeOf(SCHEMA).includes(mutable), `the evidence schema must not carry ${mutable}`);
    }
  }

  /* ── 11. NO SEARCH, VECTOR OR EMBEDDING EXPANSION ──────────────────────── */
  {
    for (const [label, source] of [
      ["the migration", MIGRATION],
      ["the schema", SCHEMA],
      ["the projection", PROJECTION],
      ["the repository", REPOSITORY],
    ] as const) {
      for (const banned of ["pg_trgm", "unaccent", "vector", "embedding", "tsvector", "USING gin", "USING gist"]) {
        assert.ok(
          !source.toLowerCase().includes(banned.toLowerCase()),
          `${label} must not introduce ${banned}`,
        );
      }
    }
  }

  /* ── 12. NO GUIDED LEARNING OR DIRECTOR TWIN INTEGRATION ───────────────── */
  {
    for (const [label, source] of [
      ["the repository", REPOSITORY],
      ["the projection", PROJECTION],
      ["the loader", LOADER],
    ] as const) {
      for (const banned of [
        "guided-learning",
        "director-twin",
        "digital-twin",
        "lessonState",
        "progressState",
        "preference",
      ]) {
        assert.ok(!codeOf(source).includes(banned), `${label} must not reach ${banned}`);
      }
    }
  }

  /* ── 13. THE HISTORICAL FRAME IS PRESENT AND SAYS THE RIGHT THING ──────── */
  {
    /*
     * A preserved snapshot without a frame is a current-state claim. The notice must say both
     * halves: this is what was recorded THEN, and Knowledge may have moved since.
     */
    assert.ok(PANEL.includes("data-heby-evidence-historical-notice"), "the notice is renderable");
    assert.match(
      PANEL,
      /Evidence recorded with this answer, as it stood at the time/,
      "it states that the evidence is the answer's own record",
    );
    assert.match(
      PANEL,
      /current\s*\n?\s*knowledge may have changed since/i,
      "and warns that current Knowledge may differ",
    );

    /* Comparison and deep links stay out — both would re-introduce current state. */
    for (const banned of ["compareCurrent", "currentKnowledge", "href=", "<Link", "viewCurrent"]) {
      assert.ok(!PANEL.includes(banned), `the evidence panel must not add ${banned}`);
    }

    /* A restored turn is historical, and only this session's latest answer is not. */
    const thread = codeOf(THREAD);
    assert.ok(thread.includes("historical: isHeby ? true : undefined"), "restored turns start historical");
    assert.ok(thread.includes("historical: false"), "and only the live latest answer is cleared");
  }

  /* ── 14. NO CAUSAL-USE CLAIM ANYWHERE IN THE COPY ──────────────────────── */
  {
    /*
     * The record says this evidence was admitted and shown. It cannot say the model used any
     * particular item, because that is unobservable — and a record asserting it would be inventing
     * proof of something Hebun never measured.
     */
    for (const banned of [
      "used by the model",
      "the model used",
      "based on this evidence",
      "derived from this record",
    ]) {
      assert.ok(
        !PANEL.toLowerCase().includes(banned.toLowerCase()),
        `the panel must not claim causal model use ("${banned}")`,
      );
    }
  }

  console.log("PASS kr5 boundaries and firewall");
}

main();
