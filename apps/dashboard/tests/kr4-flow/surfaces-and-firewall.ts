/*
 * KR4 — what the reader actually sees, and what KR4 was not allowed to change.
 *
 * The rendering assertions run through `renderToStaticMarkup`, which is the strongest UI proof this
 * repository has: there is no browser and no e2e harness here, so a claim about the rendered page is
 * only as good as the markup a test can read. Anything beyond this markup remains unproven.
 *
 * The firewall assertions exist because the failure mode of an evidence UX is not a crash — it is a
 * card that quietly looks more authoritative than the runtime can justify.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HebyEvidenceNotRetained, HebyEvidencePanel } from "../../src/components/layout/heby/heby-evidence";
import { buildTurns } from "../../src/components/layout/heby/heby-thread";
import { buildRetrievalEvidence, type RetrievalEvidenceSet } from "../../src/features/knowledge-retrieval";
import { findKnowledgeCapability } from "../../src/features/knowledge/capability-map";
import type { HebyRuntimeResponse } from "../../src/features/heby-runtime";
import type { KnowledgeSourceRecord } from "../../src/features/knowledge/contracts";

const ROOT = join(process.cwd(), "src");
const MIGRATIONS = join(process.cwd(), "src", "db", "migrations");

function read(path: string): string {
  return readFileSync(path, "utf8");
}

function record(overrides: Partial<KnowledgeSourceRecord> = {}): KnowledgeSourceRecord {
  return {
    factId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    factVersion: 1,
    factKey: "ingest:hr-el-kitabi:abc123abc123:2",
    domainKey: "izin",
    scope: "company-wide",
    title: "Yıllık izin hakkı",
    statement: "Çalışanlar yılda 20 gün ücretli izin kullanır.",
    lifecycleStatus: "draft",
    authorityClass: "provisional",
    health: "unknown",
    ratified: false,
    ratifiedAt: null,
    ratificationDecisionId: null,
    governanceSessionId: null,
    ratifiedByActorId: null,
    activeKnowledgeNodeId: "nnnnnnnn-nnnn-4nnn-8nnn-nnnnnnnnnnnn",
    effectiveFrom: null,
    effectiveUntil: null,
    nextReviewAt: null,
    knowledgeVersion: 1,
    freshness: "unknown",
    provenance: {
      origin: "human-ingested",
      authoredThrough: "hebun-knowledge-workspace",
      submittedAt: "2026-07-01T00:00:00.000Z",
      textOriginUnverified: true,
      sourceType: "policy",
      chunkIndex: 2,
      chunkCount: 7,
    },
    sourceAttribution: {
      sourceTitle: "İnsan Kaynakları El Kitabı",
      sourceType: "policy",
      ingestedByActorType: "human",
      ingestedByActorId: "uuuuuuuu-uuuu-4uuu-8uuu-uuuuuuuuuuuu",
      ingestedAt: "2026-07-01T00:00:00.000Z",
    },
    ...overrides,
  };
}

function matchedSet(overrides: Partial<KnowledgeSourceRecord> = {}): RetrievalEvidenceSet {
  return buildRetrievalEvidence(
    {
      status: "matched",
      candidates: [{ record: record(overrides), score: { lexical: 0.4, trigram: null, combined: 0.24 }, sourceDigest: "abc123abc123" }],
      excluded: [],
      diversityPruned: 0,
      truncated: false,
      capability: { lexical: true, trigram: false, degradedReason: null },
    },
    "izin hakkı",
  );
}

function markupOf(set: RetrievalEvidenceSet = matchedSet()): string {
  return renderToStaticMarkup(createElement(HebyEvidencePanel, { set }));
}

const PANEL = join(ROOT, "components", "layout", "heby", "heby-evidence.tsx");

export function run(): void {
  /* ── 1. THE CARD SHOWS STANDING, PROVENANCE AND A REASON ───────────────── */
  {
    const markup = markupOf();

    for (const expected of [
      "Yıllık izin hakkı",                 // title
      "Çalışanlar yılda 20 gün",           // excerpt
      "izin",                              // domain
      "provisional",                       // authority, verbatim from the canonical vocabulary
      "draft",                             // lifecycle
      "no ratification recorded",          // ratification, stated as recorded-or-not
      "freshness: unknown",
      "Matched terms:",                    // the deterministic reason
      "İnsan Kaynakları El Kitabı",        // source attribution
      "Part 2 of 7",                       // chunk position
      "Text origin not verified",          // the most honest line on the card
    ]) {
      assert.ok(markup.includes(expected), `the evidence card must show "${expected}"`);
    }

    /*
     * Standing is THREE separate claims. A merged badge would let a provisional draft borrow the
     * look of an approved policy, which is the entire reason K1 refuses to default these fields.
     */
    assert.ok(markup.includes("provisional") && markup.includes("draft") && markup.includes("no ratification recorded"));
  }

  /* ── 2. NO SCORE, NO CONFIDENCE, NO RATING REACHES THE MARKUP ──────────── */
  {
    const markup = markupOf().toLowerCase();
    for (const banned of [
      "confidence", "trust", "certainty", "quality score", "accuracy",
      "relevance score", "0.24", "combined", "lexical", "trigram",
      "abc123abc123", // sourceDigest — a fingerprint, not an explanation
    ]) {
      assert.ok(!markup.includes(banned), `"${banned}" must never appear beside organizational evidence`);
    }
    // And the ordering caveat is stated rather than left for the reader to infer.
    assert.ok(markupOf().includes("not a measure of truth"), "ordering must disclaim itself");
  }

  /* ── 3. THE FIVE RETRIEVAL STATES RENDER FIVE DIFFERENT SENTENCES ──────── */
  {
    const capability = { lexical: true, trigram: false, degradedReason: null } as const;
    const states: Record<string, string> = {
      "empty-corpus": markupOf(buildRetrievalEvidence({ status: "empty-corpus", capability }, "x")),
      "no-match": markupOf(buildRetrievalEvidence({ status: "no-match", excluded: [], capability }, "x")),
      "empty-query": markupOf(buildRetrievalEvidence({ status: "empty-query", capability }, "???")),
      unavailable: markupOf(
        buildRetrievalEvidence({ status: "unavailable", reason: "read-failed", detail: "boom" }, "x"),
      ),
      matched: markupOf(),
    };

    assert.equal(new Set(Object.values(states)).size, 5, "five states, five distinguishable renders");
    assert.ok(states["empty-corpus"]!.includes("holds no Knowledge records"));
    assert.ok(states["no-match"]!.includes("nothing in it matched this question"));
    assert.ok(states["empty-query"]!.includes("No searchable term"));
    assert.ok(states.unavailable!.includes("could not be read"));

    /*
     * The one substitution this codebase has had to repair three times: telling a person their
     * organization knows nothing because ONE question missed.
     */
    assert.ok(
      !states["no-match"]!.includes("holds no Knowledge records"),
      "a missed question must never be reported as an empty organization",
    );
    for (const markup of Object.values(states)) {
      assert.ok(!markup.toLowerCase().includes("no data"), "no state collapses into a generic empty");
    }
  }

  /* ── 4. TRUNCATION / DIVERSITY / EXCLUSION / DEGRADATION ARE ALL SHOWN ─── */
  {
    const markup = markupOf(
      buildRetrievalEvidence(
        {
          status: "matched",
          candidates: [{ record: record(), score: { lexical: 0.4, trigram: null, combined: 0.24 }, sourceDigest: "abc123abc123" }],
          excluded: [{ factKey: "eski", domainKey: "izin", reason: "expired" }],
          diversityPruned: 2,
          truncated: true,
          capability: { lexical: true, trigram: false, degradedReason: "pg_trgm is not installed." },
        },
        "izin",
      ),
    );
    assert.ok(markup.includes("More eligible Knowledge exists"), "a partial sweep says so");
    assert.ok(markup.includes("2 further passage(s)"), "the diversity cap reports its count");
    assert.ok(markup.includes("1 record(s) matched"), "withheld records are never silent");
    assert.ok(markup.includes("pg_trgm is not installed."), "a component that could not run says so");
  }

  /* ── 5. MULTIPLE SOURCES IS CAUTIOUS, AND NEVER A CONTRADICTION CLAIM ──── */
  {
    const twoSources = buildRetrievalEvidence(
      {
        status: "matched",
        candidates: [
          { record: record({ factKey: "ingest:a:aaa111aaa111:1" }), score: { lexical: 0.4, trigram: null, combined: 0.24 }, sourceDigest: "aaa111aaa111" },
          { record: record({ factKey: "ingest:b:bbb222bbb222:1" }), score: { lexical: 0.3, trigram: null, combined: 0.18 }, sourceDigest: "bbb222bbb222" },
        ],
        excluded: [],
        diversityPruned: 0,
        truncated: false,
        capability: { lexical: true, trigram: false, degradedReason: null },
      },
      "izin",
    );
    const markup = markupOf(twoSources);
    assert.ok(markup.includes("Multiple relevant organizational sources were found"));
    assert.ok(markup.includes("Hebun does not check whether they agree"), "the limit is stated, not implied");

    /*
     * KNOWLEDGE-EVIDENCE-STANDING-1 (Director, 2026-10-19) requires the card to state that conflicts
     * were NOT evaluated. That exact disclaimer is the one permitted use of the word; it is removed
     * before the scan, and every judgement word is still banned everywhere else on the card.
     */
    assert.ok(markup.includes("Conflicts have not been evaluated."), "the card says conflicts were not evaluated");
    const judged = markup.split("Conflicts have not been evaluated.").join("").toLowerCase();
    for (const banned of ["contradict", "conflict", "disagree with", "is wrong", "correct one", "which is true"]) {
      assert.ok(!judged.includes(banned), `"${banned}" claims a judgement nothing computes`);
    }
    // No winner is picked: BOTH sources are rendered, neither is demoted or merged away.
    assert.equal(twoSources.items.length, 2, "both sources survive — the set never resolves a winner");
    assert.equal((markup.match(/data-heby-evidence-card/g) ?? []).length, 2, "and both are rendered");

    /* The raw fact key is an internal handle, not something a reader needs under an answer. */
    for (const key of ["ingest:a:aaa111aaa111:1", "ingest:b:bbb222bbb222:1"]) {
      assert.ok(!markup.includes(key), "fact keys stay out of the card body");
    }
  }

  /* ── 6. RELOAD HONESTY: A PAST ANSWER SAYS ITS EVIDENCE IS GONE ────────── */
  {
    const response = {
      kind: "EXPLANATION",
      origin: "model",
      title: "t",
      body: ["answer"],
      evidence: [{ sourceClass: "knowledge", recordRef: "izin/izin-hakki", lifecycle: "unknown" }],
      knowledgeEvidence: matchedSet(),
      provenance: [],
      provenanceCovered: [],
      uncertainty: "supported",
      limitations: [],
      authority: "advisory-only",
      modelUsed: true,
    } as unknown as HebyRuntimeResponse;

    const turns = buildTurns(
      [
        { id: "m1", role: "user", content: "eski soru" },
        { id: "m2", role: "assistant", content: "eski cevap" },
        { id: "m3", role: "user", content: "yeni soru" },
        { id: "m4", role: "assistant", content: "yeni cevap" },
      ],
      { userText: "yeni soru", response, durable: true },
    );

    const older = turns.find((turn) => turn.key === "m2")!;
    const latest = turns.find((turn) => turn.key === "m4")!;

    assert.equal(older.historical, true, "a reloaded answer is historical");
    assert.equal(older.knowledgeEvidence, undefined, "and carries no evidence, because none was stored");
    assert.equal(latest.historical, false);
    assert.ok(latest.knowledgeEvidence, "the live answer carries its evidence");

    /*
     * THE POINT. Retrieval is not re-run for the older turn. Re-running it would return TODAY's
     * records — after supersessions, ratifications and expiries the original answer never saw — and
     * presenting those as "the evidence behind this answer" would be a fabricated history.
     */
    const notRetained = renderToStaticMarkup(createElement(HebyEvidenceNotRetained));
    assert.ok(notRetained.includes("not retained"), "the asymmetry is stated, never hidden");
  }

  /* ── 7. THE MODEL STILL CANNOT INVENT EVIDENCE ─────────────────────────── */
  {
    const assembler = read(join(ROOT, "features", "heby-runtime", "evidence-assembler.ts"));
    assert.ok(
      assembler.includes("export function isSupportedEvidence"),
      "the validator that rejects invented references must still exist",
    );
    assert.ok(
      assembler.includes("candidate.recordRef === reference.recordRef"),
      "and must still compare the reference against the RUNTIME-produced set",
    );
    /* KR4 added a presentation field; it must not have become a second identity source. */
    assert.ok(
      !assembler.includes("knowledgeEvidence"),
      "the evidence identity path must not consult the presentation set",
    );
  }

  /* ── 8. THE MESSAGE ROW ITSELF STILL STORES NO EVIDENCE ────────────────── */
  {
    /*
     * KR5 SUPERSEDED HALF OF THIS ASSERTION, BY DIRECTOR DECISION.
     *
     * KR4 stored nothing, and proved it structurally: the explanation was attached to the response
     * only AFTER `persistExchange` had returned, so no writer could reach it even by accident. KR5
     * stores it on purpose — historical evidence is now written inside the same transaction as the
     * assistant message, because a reloaded answer that cannot say what it was given is a worse
     * failure than one that can.
     *
     * WHAT SURVIVES UNCHANGED is the part that was never about storage: the `messages` row gains no
     * evidence column. Evidence lives in its own tables, keyed by message id, so the transcript
     * table stays a transcript and does not become a place to put things.
     */
    const columns = read(join(ROOT, "db", "schema", "conversation.ts"))
      .slice(read(join(ROOT, "db", "schema", "conversation.ts")).indexOf("export const messages"));
    for (const banned of ["jsonb(", "evidence:", "knowledgeEvidence", "retrieval:"]) {
      assert.ok(
        !columns.includes(banned),
        `the messages table must not gain "${banned}" — evidence has its own tables`,
      );
    }

    /* And the evidence that IS written comes from the runtime, never from the model's text. */
    const answer = read(join(ROOT, "features", "heby-answer", "model-answer.server.ts"));
    assert.ok(
      answer.includes("evidence: args.knowledgeEvidence ? toStoredEvidence(args.knowledgeEvidence)"),
      "the persisted set is the server-produced retrieval evidence for this answer",
    );
    assert.ok(
      !/persistExchange[\s\S]{0,2000}response\.body[\s\S]{0,200}(citation|parse|match\()/i.test(answer),
      "nothing parses the response text to decide what evidence was used",
    );
  }

  /* ── 9. KR4 ADDED NO MIGRATION, AND THE EVIDENCE LAYER STILL WRITES NOTHING ─ */
  {
    /*
     * Phase-scoped, not a global count. KR4 genuinely added no migration; KR5 later added one
     * through Gate B, which cannot be allowed to falsify a claim that was never about it.
     */
    const files = readdirSync(MIGRATIONS).filter((name) => name.endsWith(".sql"));
    const PHASE_BOUNDARY = "20260813090642_membership_role_tenant_integrity.sql";
    assert.ok(files.includes(PHASE_BOUNDARY), "the migration KR4 inherited is intact");
    assert.deepEqual(
      files.filter((name) => name > PHASE_BOUNDARY).sort(),
      ["20260815202736_heby_answer_evidence.sql", "20260816063156_r3a_action_authorization.sql", "20260816085245_r3w_durable_work_artifacts.sql", "20260816105458_r3r_durable_recipient_authority.sql", "20260816194116_r3b_action_execution_attempts.sql", "20260817195446_r4a_tenant_provisioning_source.sql", "20260818172455_production_provenance_vocabulary.sql", "20260819133901_g6d_answer_source_evidence.sql", "20260822140116_i1_integration_connection_authority.sql", "20260822195716_int2_integration_credential_authority.sql",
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
      "KR4 adds no migration; what follows is a declared later phase",
    );
    const journal = JSON.parse(read(join(MIGRATIONS, "meta", "_journal.json"))) as { entries: unknown[] };
    assert.equal(
      journal.entries.length,
      files.length,
      "the journal and the directory agree — a mismatch is a half-applied phase",
    );

    /* The evidence layer reads nothing and writes nothing: it is a projection of a result. */
    const evidence = read(join(ROOT, "features", "knowledge-retrieval", "evidence.ts"));
    for (const banned of [".insert(", ".update(", ".delete(", "db.transaction(", "getControlPlaneDb", "drizzle"]) {
      assert.ok(!evidence.includes(banned), `evidence.ts must not contain "${banned}"`);
    }
    for (const banned of ["durable-knowledge-writer", "knowledge-ingest.server", "governance", "decision_records"]) {
      assert.ok(!evidence.includes(banned), `evidence.ts must not reach ${banned}`);
    }
    /* And it must not declare the figures Hebun does not compute. */
    for (const banned of ["confidence", "truthScore", "trustScore", "knowledgeQualityScore", "certainty"]) {
      assert.ok(
        !new RegExp(`readonly ${banned}`).test(evidence),
        `the evidence contract must not declare "${banned}"`,
      );
    }
  }

  /* ── 10. SEMANTIC RETRIEVAL AND EMBEDDINGS STAY UNAVAILABLE ─────────────
   * `search` left this list with KNOWLEDGE-SEARCH-V1: lexical search is Heby's `/search` command,
   * not this evidence panel, and the panel below is still pinned as no search surface.
   */
  {
    assert.equal(findKnowledgeCapability("search").state, "connected", "KNOWLEDGE-SEARCH-V1 — Heby's /search");
    for (const capability of ["semantic-retrieval", "embeddings"] as const) {
      assert.equal(
        findKnowledgeCapability(capability).state,
        "not-connected",
        `${capability} must remain not-connected — KR4 explains evidence, it is not enterprise search`,
      );
    }
    /* No search route was created. */
    assert.ok(!existsSync(join(process.cwd(), "src", "app", "(dashboard)", "search")));

    /* And the evidence UI is not a search surface: no query input, no result navigation. */
    const panel = read(PANEL);
    for (const banned of ["<input", "onSubmit", "useState", "fetch(", "href="]) {
      assert.ok(!panel.includes(banned), `the evidence panel must not contain "${banned}" — it renders, it does not search`);
    }
  }

  /* ── 11. GUIDED LEARNING AND DIRECTOR TWIN REMAIN DEFERRED ─────────────── */
  {
    const panel = read(PANEL);
    for (const banned of ["lesson", "curriculum", "progress", "spotlight", "highlight(", "twin", "prediction"]) {
      assert.ok(
        !panel.toLowerCase().includes(banned),
        `KR4 must not import the deferred "${banned}" model`,
      );
    }
    /*
     * Stable data attributes exist so a FUTURE guided surface has something meaningful to target.
     * This is a rendering convention (the same one `data-heby-role` already uses), NOT the semantic
     * anchor contract — defining that remains Guided Learning's own prerequisite.
     */
    assert.ok(panel.includes("data-heby-evidence-card"), "cards carry a stable, meaningful identity");
  }
}

run();
