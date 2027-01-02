/*
 * Invitation revocation — structural boundaries.
 *
 * Every assertion here is a claim about what does NOT exist:
 *
 *   - no second invitation authority, and no second Governance resolver
 *   - no token rotation, no digest exposure, no invitation DELETE
 *   - no authorization resurrection — a consumed authorization stays consumed
 *   - no Governance decision, no new audit sink
 *   - no schema change and no dependency change
 *   - no mail, provider, execution or Computer Use reach
 *   - no surface wording that claims deletion, recovery, reset or resend
 *
 * Runtime behaviour lives in `revocation-postgres.ts`.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import {
  INVITATION_REVOCATION_EFFECT,
  INVITATION_REVOCATION_NON_EFFECTS,
  INVITATION_REVOKED_ACTION,
  REVOCATION_REASON_COLUMN_LENGTH,
  REVOCATION_SEMANTICS,
} from "../../src/features/human-onboarding/contracts";
import { ONBOARDING_AUDIT_BOUNDARY } from "../../src/features/governance-audit/human-onboarding-audit.server";
import { JUSTIFICATION_LIMITS } from "../../src/features/governance-decision/contracts";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(path.join(ROOT, p), "utf8");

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

const REVOKE = "src/features/human-onboarding/revoke-invitation.server.ts";
const READ_SEAM = "src/features/human-onboarding/read-revocable-invitations.server.ts";
const CONTRACTS = "src/features/human-onboarding/contracts.ts";
const AUDIT = "src/features/governance-audit/human-onboarding-audit.server.ts";
const CARD = "src/components/governance-authority/membership-authorization-card.tsx";
const ACTIONS = "src/app/(dashboard)/governance/authority/actions.ts";

function main(): void {
  const revoke = read(REVOKE);
  const revokeCode = codeOf(revoke);
  const readSeam = read(READ_SEAM);
  const card = read(CARD);
  const actions = read(ACTIONS);

  /* ── 1. ONE INVITATION AUTHORITY, AND THIS IS INSIDE IT ─────────────────── */
  {
    const writers = collect("src/features")
      .concat(collect("src/app"))
      .filter((f) => /\.(insert|update|delete)\(invitations\)/.test(read(f)));
    assert.deepEqual(
      writers.sort(),
      [
        "src/features/human-onboarding/accept-invitation.server.ts",
        "src/features/human-onboarding/issue-invitation.server.ts",
        "src/features/human-onboarding/revoke-invitation.server.ts",
      ],
      "invitations are written by Human Onboarding and nowhere else",
    );
    /*
     * REVOCATION DID NOT BECOME A MEMBERSHIP WRITER — which is what this block is about, and is
     * unchanged. The second entry is tenant birth, which writes the bootstrap membership because the
     * invitation chain structurally cannot run inside a tenant that does not exist yet; it was
     * always that writer, and lived under `scripts/` until self-service signup moved it into `src/`.
     *
     * Neither invitation module is in this list, and that is the property being protected.
     */
    const membershipWriters = collect("src/features")
      .concat(collect("src/app"))
      .filter((f) => /\.insert\(memberships\)/.test(read(f)));
    assert.deepEqual(membershipWriters.slice().sort(), [
      "src/features/human-onboarding/accept-invitation.server.ts",
      "src/features/tenant-provisioning/provision-tenant.server.ts",
    ]);
  }

  /* ── 2. NO INVITATION IS EVER DELETED ───────────────────────────────────── */
  {
    const deleters = collect("src/features")
      .concat(collect("src/app"))
      .filter((f) => /\.delete\(invitations\)/.test(codeOf(read(f))));
    assert.deepEqual(deleters, [], "a revoked invitation is not a deleted one");
    assert.match(REVOCATION_SEMANTICS.revokedIsNotDeleted, /remain/);
  }

  /* ── 3. NO TOKEN ROTATION, NO DIGEST EXPOSURE ───────────────────────────── */
  {
    for (const forbidden of ["tokenHash", "token_hash", "digestInvitationToken", "randomBytes"]) {
      assert.ok(
        !revokeCode.includes(forbidden),
        `revocation must not touch ${forbidden} — the digest is left exactly as issued`,
      );
    }
    assert.ok(
      !codeOf(readSeam).includes("tokenHash"),
      "the read seam must not surface the digest",
    );
    assert.match(REVOCATION_SEMANTICS.capabilityBecomes, /permanently unusable/);
  }

  /* ── 4. THE AUTHORIZATION IS NEVER RESURRECTED ──────────────────────────── */
  {
    /*
     * The single most important structural claim of this phase. Revocation READS the authorization
     * for provenance and must never write it: un-consuming it would erase the fact that a capability
     * really was issued, and would let one Governance decision produce two.
     */
    assert.ok(
      !/\.(update|insert|delete)\(membershipAuthorizations\)/.test(revokeCode),
      "revocation must not write membership_authorizations",
    );
    assert.match(
      revokeCode,
      /\.select\([\s\S]*?\)\s*\.from\(membershipAuthorizations\)/,
      "it reads the authorization for provenance only",
    );
    assert.match(REVOCATION_SEMANTICS.authorizationRemains, /consumed/);
    assert.match(REVOCATION_SEMANTICS.replacementRequires, /NEW Governance membership authorization/);
  }

  /* ── 5. ONE GOVERNANCE RESOLVER, AND NO GOVERNANCE DECISION ─────────────── */
  {
    assert.match(
      revoke,
      /resolveGovernanceAuthority/,
      "authority comes from the same G2/G3 resolver issuance uses",
    );
    for (const forbidden of [
      "writeGovernanceDecisionWithin",
      "recordGovernanceEventWithin",
      "decisionRecords",
      "governanceSessions",
      "roles.type",
      "authorityRank",
      "authorityScope",
      "permissions",
    ]) {
      assert.ok(
        !revokeCode.includes(forbidden),
        `revocation is not a Governance decision — found ${forbidden}`,
      );
    }
  }

  /* ── 6. THE SHARED AUDIT SINK IS REUSED, NOT DUPLICATED ─────────────────── */
  {
    assert.equal(ONBOARDING_AUDIT_BOUNDARY.recordsInvitationRevocation, true);
    assert.equal(ONBOARDING_AUDIT_BOUNDARY.entityType, "invitation");
    assert.equal(INVITATION_REVOKED_ACTION, "onboarding.invitation.revoked");
    assert.match(revoke, /recordInvitationRevokedWithin/);
    assert.ok(
      !revokeCode.includes("auditLog"),
      "an ordinary feature module may not reach the audit table directly",
    );
    /* The reason is NOT copied into history — the row owns it. */
    const audit = read(AUDIT);
    const revokedWriter = audit.slice(audit.indexOf("recordInvitationRevokedWithin"));
    assert.ok(
      !/reason/.test(codeOf(revokedWriter).split("export async function")[0] ?? ""),
      "the audit writer does not duplicate the human-authored reason",
    );
  }

  /* ── 7. TRANSACTION AND CONCURRENCY SHAPE ───────────────────────────────── */
  {
    assert.match(revokeCode, /db\.transaction\(/, "the transition and its audit commit together");
    assert.match(
      revokeCode,
      /eq\(invitations\.status, "pending"\)/,
      "the update is predicated on the row still being pending",
    );
    assert.match(revokeCode, /RevocationRaceLost/, "and a zero-row update aborts the transaction");
  }

  /* ── 8. A LAPSED INVITATION IS REVOCABLE, BY DESIGN ─────────────────────── */
  {
    /*
     * Eligibility must NOT consult `expires_at`. A lapsed invitation is exactly the case that
     * stranded the tenant/address slot in the incident, so gating on expiry would leave the original
     * defect open.
     */
    const eligibility = revokeCode.slice(0, revokeCode.indexOf("db.transaction"));
    assert.ok(
      !/expiresAt[\s\S]{0,40}return refused/.test(eligibility),
      "expiry must never be an eligibility gate",
    );
    assert.match(revokeCode, /wasAlreadyExpiredByClock/, "it is reported, not enforced");
    assert.match(REVOCATION_SEMANTICS.expiryStillNotMaterialized, /reads pending until revoked/);
  }

  /* ── 9. INPUT SURFACE: TWO THINGS, AND NOTHING AUTHORITATIVE ────────────── */
  {
    assert.match(
      revoke,
      /input: \{ readonly invitationId: string; readonly reason: string \}/,
      "the client supplies which invitation, and why",
    );
    for (const forbidden of ["input.tenantId", "input.email", "input.roleId", "input.actorId", "input.status"]) {
      assert.ok(!revokeCode.includes(forbidden), `a forged ${forbidden} has nowhere to arrive`);
    }
    assert.match(revokeCode, /tenant\.userId/, "the actor is resolved from the session");
    assert.match(revokeCode, /validateJustification/, "the reason uses the shared primitive");
    assert.equal(REVOCATION_REASON_COLUMN_LENGTH, 128);
    assert.ok(
      JUSTIFICATION_LIMITS.minimumLength <= REVOCATION_REASON_COLUMN_LENGTH,
      "a valid reason always has something to store",
    );
  }

  /* ── 10. SERVER-ONLY, AND OUT OF THE CLIENT BUNDLE ──────────────────────── */
  {
    for (const file of [REVOKE, READ_SEAM]) {
      assert.ok(file.endsWith(".server.ts"), `${file} must be a server module by name`);
      assert.match(read(file), /typeof window !== "undefined"/, `${file} must refuse a browser runtime`);
    }
    const clientFiles = [...collect("src/components"), ...collect("src/app")].filter((f) =>
      /^\s*["']use client["']/m.test(read(f)),
    );
    for (const file of clientFiles) {
      assert.ok(
        !read(file).includes("human-onboarding/revoke-invitation.server"),
        `${file}: a client component must not import the revocation authority`,
      );
    }
    /* The card reaches it only through the action. */
    assert.match(card, /revokeInvitationAction/);
    assert.match(actions, /revokeInvitation\(/);
  }

  /* ── 11. NO CAPABILITY, NO MAIL, NO PROVIDER, NO EXECUTION ──────────────── */
  {
    for (const file of [revokeCode, codeOf(readSeam)]) {
      for (const forbidden of [
        "nodemailer",
        "sendMail",
        "fetch(",
        "anthropic",
        "computer-use",
        "execution",
        "provider",
      ]) {
        assert.ok(!file.includes(forbidden), `revocation must not reach ${forbidden}`);
      }
    }
  }

  /* ── 12. THE SURFACE CLAIMS ONLY WHAT IS TRUE ───────────────────────────── */
  {
    assert.match(card, /Revoke onboarding capability/, "the verb describes what actually happens");
    /*
     * RENDERED WORDING, not prose. The card's own header NAMES "Delete", "Reset", "Recover token"
     * and "Resend" in order to say none of them is true, and a scan that treated an honest denial as
     * a violation would push the surface toward hiding what it deliberately is not.
     */
    const rendered = codeOf(card);
    for (const forbidden of [
      /delete (the )?invitation/i,
      /reset (the )?capability/i,
      /recover (the )?(token|capability)/i,
      /resend/i,
      /re-?issue automatically/i,
      /email(ed)? sent/i,
    ]) {
      assert.ok(!forbidden.test(rendered), `the surface must not claim ${forbidden}`);
    }
    /* The four things an operator must understand, rendered from frozen values. */
    assert.match(card, /REVOCATION_SEMANTICS\.revokedIsNotDeleted/);
    assert.match(card, /REVOCATION_SEMANTICS\.authorizationRemains/);
    assert.match(card, /REVOCATION_SEMANTICS\.replacementRequires/);
    assert.match(card, /stops working immediately/i);
  }

  /* ── 13. CONTRACTS STAY PURE ────────────────────────────────────────────── */
  {
    const contracts = codeOf(read(CONTRACTS));
    for (const forbidden of ["drizzle-orm", "@/db/", "node:crypto", "process.env", "async function"]) {
      assert.ok(!contracts.includes(forbidden), `contracts.ts must stay pure — found ${forbidden}`);
    }
    assert.ok(INVITATION_REVOCATION_EFFECT.length > 0);
    for (const claim of ["does not delete", "does not un-consume", "does not create a Governance decision"]) {
      assert.ok(
        INVITATION_REVOCATION_NON_EFFECTS.some((entry) => entry.includes(claim)),
        `the non-effects must state: ${claim}`,
      );
    }
  }

  /* ── 14. NO SCHEMA CHANGE — PHASE-SCOPED, NEVER A GLOBAL COUNT ──────────── */
  {
    /*
     * Stated as this phase's own claim rather than a repository-wide total, so a later authorized
     * migration cannot falsify it. Filenames are timestamp-prefixed, so a lexical comparison is
     * chronological.
     */
    const PHASE_BOUNDARY = "20260813090642_membership_role_tenant_integrity.sql";
    const migrations = readdirSync(path.join(ROOT, "src/db/migrations"))
      .filter((f) => f.endsWith(".sql"))
      .sort();
    assert.ok(
      migrations.includes(PHASE_BOUNDARY),
      "the migration that existed when this phase opened is intact",
    );
    /*
     * "Nothing sorts after my boundary" was still a claim about the future, and a later Gate-B
     * phase falsified it by doing what it was approved to do. What follows is named instead, so
     * this phase's own claim holds while an undeclared migration still fails here.
     */
    const after = migrations.filter((f) => f > PHASE_BOUNDARY);
    assert.deepEqual(
      after,
      [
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
      "invitation revocation added no migration; what follows is a declared later phase",
    );
    for (const file of migrations) {
      assert.ok(
        !/revocation|revoke/i.test(file),
        `no migration bears this phase's name — found ${file}`,
      );
    }
    /* And the revocation columns it uses were already there. */
    const invitationSchema = read("src/db/schema/invitation.ts");
    for (const column of ["revokedAt", "revokedByType", "revokedById", "revocationReason"]) {
      assert.match(invitationSchema, new RegExp(column), `${column} pre-existed this phase`);
    }
  }

  console.log("PASS invitation revocation boundaries and firewall");
}

main();
