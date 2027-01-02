/*
 * heby_action_requests + action_permits — durable authorization to act (R3A).
 *
 * ── THE TWO FACTS, AND WHY THEY ARE TWO TABLES ───────────────────────────────
 *
 *   heby_action_requests: "Heby prepared this exact consequential action, and a human has
 *                          been asked to decide about it."
 *   action_permits:       "Governance decision D authorized this exact action to become
 *                          executable once, before this instant, unless revoked first."
 *
 * They are separate because a request exists BEFORE any decision and a permit must never
 * exist before one. A single table would need a `pending` permit row — and a row in a table
 * called `permit` that nobody authorized is exactly the collapse this phase exists to prevent:
 *
 *   DECISION ≠ APPROVAL ≠ PERMIT ≠ EXECUTION ≠ SUCCESS
 *
 * The pairing is not invented here. `identity_enrollment_requests` → `membership_authorizations`
 * is the same shape, written by the same Governance authority, for the same reason.
 *
 * ── WHAT THIS IS NOT ─────────────────────────────────────────────────────────
 *
 * It is NOT a second Governance authority. Whether the actor may authorize anything is answered
 * ONLY by `resolveGovernanceAuthority` reading `decision_records`; a permit is downstream
 * evidence of that answer and never a substitute for asking it again.
 *
 * It is NOT execution. No row here causes an effect, and R3A ships no executor. Consuming a
 * permit produces an authorization handoff and nothing else — see `single-spend.server.ts`.
 *
 * It is NOT a capability grant. A permit authorizes ONE act with frozen parameters, then dies.
 * It confers no standing privilege, no role, no provider access and no execution authority.
 *
 * It carries NO secret, NO token, NO credential, NO model reasoning, NO confidence and NO
 * execution result. `canonical_payload` holds only the typed scalars the Heby argument schema
 * already validated (string | number | boolean), which is why it can be hashed and shown to a
 * human without redaction.
 *
 * ── THE STAGES, WHICH MAY NEVER COLLAPSE ─────────────────────────────────────
 *
 *   Governance authority     who may decide                     (G2 / G3)
 *          ↓
 *   action request           the frozen proposal                (HERE)
 *          ↓
 *   approve decision         the constitutional act             (decision_records)
 *          ↓
 *   action permit            the consumable authorization       (HERE)
 *          ↓
 *   consumption handoff      authorization spent, once          (R3A — no effect)
 *          ↓
 *   execution                the actual act                     (R3B — does not exist)
 *
 * ── WHY A SECOND DIGEST ──────────────────────────────────────────────────────
 *
 * `action_id` is Heby's own FNV-1a content identity. It is a 32-bit non-cryptographic hash and
 * its own source says so; it is kept because it is what Heby already computes for dedupe. It is
 * NOT the approval binding. `payload_digest` is SHA-256 over a canonical serialization, and it is
 * the only thing consumption re-verifies. Binding an approval to a 32-bit hash would let a second
 * action present the same identity — a collision an attacker can search for in seconds.
 */
import { sql } from "drizzle-orm";
import {
  char,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { tenantColumns } from "./_base";
import {
  actionPermitStatusEnum,
  actorTypeEnum,
  hebyActionRequestStatusEnum,
} from "./_enums";
import { decisionRecords, governanceSessions } from "./governance";
import { standingMutationAuthorizations } from "./standing-mutation-authorization";
import { workItems } from "./work-item";

/**
 * The proposal, frozen at preparation time.
 *
 * Every column here is copied from a `HebyPreparedAction` the deterministic Heby lifecycle already
 * produced and validated. Nothing is re-derived at write time and nothing is accepted from a
 * client: the tenant comes from the session, the actor pair from the resolved principal, and the
 * payload from arguments that already passed the tool's typed schema.
 */
export const hebyActionRequests = pgTable(
  "heby_action_requests",
  {
    ...tenantColumns,

    /* ── Action identity (see the header on why there are two) ── */
    /** Heby's FNV-1a content identity. Dedupe and correlation only — never the approval binding. */
    actionId: varchar("action_id", { length: 64 }).notNull(),
    /**
     * SHA-256 (lowercase hex) over the canonical serialization of what is being approved. THE
     * approval binding: consumption re-verifies against this and refuses on mismatch.
     */
    payloadDigest: char("payload_digest", { length: 64 }).notNull(),

    /** The declared action kind from the Heby action registry. Text, as KR5 stored its vocabularies. */
    actionKind: text("action_kind").notNull(),
    toolId: text("tool_id").notNull(),
    /** `READ_ONLY` | `PREPARATION_ONLY` | `REVERSIBLE_MUTATION` | `CONSEQUENTIAL_MUTATION` | `DEVICE_ACTION`. */
    sideEffect: text("side_effect").notNull(),
    /** `none` | `deterministic-inverse` | `irreversible`. A real property, never a hope. */
    reversibility: text("reversibility").notNull(),

    /* ── Target: the concrete thing the action would affect. Naming it grants nothing. ── */
    targetKind: text("target_kind"),
    targetRef: text("target_ref"),
    targetLabel: text("target_label"),

    /** The workspace that OWNS the capability, and the one that asked. Both recorded; both checked. */
    ownerWorkspace: text("owner_workspace").notNull(),
    requestingWorkspace: text("requesting_workspace").notNull(),

    /**
     * The validated typed arguments, exactly as approved. Scalars only — the Heby argument schema
     * admits `string | number | boolean` and rejects unknown keys, so this is hashable, reviewable
     * and structurally incapable of carrying a credential.
     */
    canonicalPayload: jsonb("canonical_payload").notNull(),
    /** What a human is told would happen. Never a claim that it happened. */
    expectedEffect: text("expected_effect").notNull(),
    /** Consequences stated before confirmation — the Heby Core Phase 6 requirement. */
    consequences: jsonb("consequences").notNull(),
    /** The evidence references the proposal rested on, for review. Identity from retrieval only. */
    evidence: jsonb("evidence"),

    /* ── Who proposed. An agent MAY propose; the CHECK below is deliberately absent here. ── */
    proposedByActorType: actorTypeEnum("proposed_by_actor_type").notNull(),
    proposedByActorId: uuid("proposed_by_actor_id").notNull(),

    /*
     * AGENT-PROPOSAL-4B — WHICH MODEL INVOCATION CAUSED THIS PROPOSAL.
     *
     * A recorded reference, of exactly the same kind as `proposed_by_actor_id` above: a value
     * written at creation, naming something this table does not own. It adds NO authority here —
     * nothing reads it to decide anything, and no behaviour keys off it.
     *
     * NULL FOR EVERY HUMAN-TYPED PROPOSAL, and that is the honest reading: a human dictated the
     * act, so no model invocation caused it. Null on an agent proposal means the cause was not
     * recorded, never that none existed.
     *
     * DELIBERATELY NO FOREIGN KEY. An FK would make the existence of a provenance row a
     * database-level precondition for a proposal insert — provenance would acquire a veto over
     * proposal existence through referential integrity, which is precisely the authority this
     * design refuses it. The same veto must not be recreated in code either: the proposal writer
     * never looks the id up, and a firewall test asserts it cannot. The cost is stated plainly —
     * referential integrity is unenforced, so a dangling value is possible in principle, and the
     * diagnostic reader must join on tenant equality rather than trust the id alone.
     *
     * `heby_origination_invocations` carries no `action_request_id` back: one fact, one place.
     */
    originationInvocationId: uuid("origination_invocation_id"),

    /*
     * TRH-19 — WHY THE AGENT PROPOSED THIS ACT, IN ITS OWN WORDS.
     *
     * ── THE ONE TRUTH THIS COLUMN HOLDS ────────────────────────────────────
     *
     *   "THE AGENT THAT PROPOSED THIS ACT STATED THIS REASON FOR PROPOSING IT."
     *
     * Not what the act does — `expected_effect` says that, from the tool descriptor. Not what the
     * act is for — the purpose columns below say that, and only a human may declare one. Not why
     * anybody approved it — `decision_records.justification` says that, is NOT NULL, is typed by a
     * person at decision time, and must never be seeded from here.
     *
     *     MODEL INVOCATION != AGENT PROPOSAL != PROPOSAL RATIONALE
     *       != GOVERNANCE JUSTIFICATION != EXECUTION
     *
     * ── WHY IT IS HERE AND NOT ON THE INVOCATION ───────────────────────────
     *
     * `heby_origination_invocations` owns one sentence about one model CALL — that it was
     * registered, how far it got, what the provider returned — and its contract forbids storing
     * what the model said. This is a property of the PROPOSAL: it explains this act, it is read
     * beside this act, and it outlives the call. One truth, one owner.
     *
     * ── WHAT IT IS NOT ALLOWED TO BE ───────────────────────────────────────
     *
     * NOT part of `canonical_payload`, and therefore NOT part of `payload_digest`. The digest binds
     * WHAT WAS APPROVED to WHAT MAY BE EXECUTED, and a rationale is not an executable parameter:
     * folding it in would make two proposals of the identical act non-identical, break
     * `one_pending_per_digest`, and bind a human's approval to model prose.
     *
     * NOT raw provider output. The value stored is the NORMALIZED `reason` that already crossed the
     * structured-output admission boundary — non-blank, bounded, and a field of a closed envelope.
     * No transcript, no prompt, no provider error body has a path to this column.
     *
     * NOT AUTHORITY. Nothing reads it to decide anything, exactly as with the invocation reference
     * above.
     *
     * ── NULL, AND WHAT NULL MEANS ──────────────────────────────────────────
     *
     * "A rationale was not durably recorded." Every row written before this column existed carries
     * NULL for ever — there is no backfill and none is possible without inventing history. NULL does
     * NOT mean the agent gave no reason, that the reason was blank, or that a human filed it.
     *
     * ── WRITTEN ONCE, AT FILING ────────────────────────────────────────────
     *
     * It states the rationale AS FILED. The UPDATE writers on this table set decision columns,
     * purpose columns or the plan step and touch nothing else, so this value is immutable by construction rather
     * than by policy. No later-rationale seam exists, and a firewall asserts the absence.
     */
    proposalRationale: text("proposal_rationale"),

    /*
     * PLAN-STEP-IDEMPOTENCY-1 — WHICH AI PLAN STEP THIS PROPOSAL FOLLOWS UP, as `<planRef>#<step>`.
     *
     * Written at filing, and cleared only when the approval can no longer be used and the same step is
     * proposed again (AR1-PLAN-STEP-1). Always by the request writer and only from a plan binding the server
     * verified (signature, tenant, user, session, expiry). Never from the client and never from the
     * model. Only the agent entry point can supply it: the human writer has no such parameter, and no
     * CHECK names the proposer column (A1a keeps that column open). It is outside the canonical
     * payload and its digest, decides nothing about the act, and
     * exists for one invariant below: one OPEN proposal per plan step per tenant. Null for every
     * proposal that is not a plan follow-up.
     */
    planStepRef: text("plan_step_ref"),

    /* ═══════════════════════════════════════════════════════════════════════
     * PURPOSE-BOUND GOVERNED ACT — WHICH WORK THIS ACT IS DECLARED TO SERVE.
     *
     * ── THE EXACT TRUTH THESE FOUR COLUMNS HOLD ────────────────────────────
     *
     *   "A HUMAN DECLARED THAT THIS ACTION REQUEST SERVES THAT WORK ITEM."
     *
     * Not "this work needs this action". Not "this action advances this work". Not "this work is
     * about this action". A person said what organizational purpose they were filing the act for,
     * and an approver reads it before deciding. Nothing here is derived, inferred, scored or
     * matched, and no model may write it.
     *
     * ── PURPOSE != EVIDENCE, AND THAT IS WHY IT IS NOT IN `evidence` ────────
     *
     * `evidence` is load-bearing: `action-preparer.ts` gates `evidenceSufficient` on the lifecycle
     * of what it names, so a `superseded` referent makes a proposal insufficient. Purpose must
     * never do that. A work item moving to `blocked`, being retitled, or changing accountable human
     * cannot invalidate an authorization a person already granted — the purpose is a statement
     * about intent at filing time, not a live dependency. Two meanings, two places.
     *
     * ── DIRECTION, AND WHY IT IS NOT A WEV REFERENT ────────────────────────
     *
     * WEV-1 answers "what is this work ABOUT" and its referents are things work concerns. An act is
     * not what work is about; it is something done in its service. So the column lives HERE, on the
     * request, owned by Action Authorization — which continues to own the request and gains no
     * authority over Work by naming one.
     *
     * ── WHY FOUR COLUMNS AND NOT ONE ───────────────────────────────────────
     *
     * The truth is "a HUMAN declared", and one nullable id cannot say who or when. The actor pair
     * plus the instant make the sentence provable from the row, and the human-only CHECK below
     * makes the agent firewall a database property rather than a code review finding — exactly as
     * `heby_action_requests_human_approver_chk` already does for approval, three columns above.
     *
     * ── ONE REQUEST, ZERO OR ONE WORK ──────────────────────────────────────
     *
     * No `purpose_type`, no `purpose_ref`, no polymorphic subject, no join table. V1 supports Work
     * and nothing else, because a generic organizational-purpose ontology invented ahead of its
     * surfaces would be Hebun asserting what kinds of purpose an organization has.
     * ═════════════════════════════════════════════════════════════════════ */

    /**
     * The work item a human declared this request serves. NULL means NO PURPOSE WAS DECLARED IN
     * THIS RECORD — never that the act is purposeless, unrelated to work, or incomplete. Every
     * request that existed before this column is NULL, and none was backfilled.
     */
    purposeWorkItemId: uuid("purpose_work_item_id"),
    /** Constrained to `human` by CHECK. An agent cannot declare organizational purpose. */
    purposeDeclaredByActorType: actorTypeEnum("purpose_declared_by_actor_type"),
    purposeDeclaredByActorId: uuid("purpose_declared_by_actor_id"),
    purposeDeclaredAt: timestamp("purpose_declared_at", { withTimezone: true }),

    status: hebyActionRequestStatusEnum("status").notNull().default("pending"),

    /* ── Approval. All four move together or none do (CHECK below). ── */
    /** The `approve` decision. RESTRICT: an approved request's legitimacy is not deletable. */
    approvalDecisionId: uuid("approval_decision_id").references(() => decisionRecords.id, {
      onDelete: "restrict",
    }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    /**
     * THE STANDING ENVELOPE THIS REQUEST WAS APPROVED UNDER, OR NULL (RUNG 2).
     *
     * NULL is the ordinary case: a human read this proposal and clicked Approve. NON-NULL means a
     * bounded standing authorization covered it, so `approval_decision_id` names that STANDING
     * decision and the approver columns name the human who signed it.
     *
     * It exists for the same reason its twin on `action_permits` does — to carry the predicate that
     * keeps the ordinary one-decision-one-approval invariant intact for every permit and request a
     * human actually decided.
     */
    standingAuthorizationId: uuid("standing_authorization_id"),

    approvedByActorType: actorTypeEnum("approved_by_actor_type"),
    approvedByActorId: uuid("approved_by_actor_id"),

    /* ── Rejection. A refusal is a decision too, and it must say why. ── */
    rejectionDecisionId: uuid("rejection_decision_id").references(() => decisionRecords.id, {
      onDelete: "restrict",
    }),
    rejectedAt: timestamp("rejected_at", { withTimezone: true }),
    rejectionReason: varchar("rejection_reason", { length: 256 }),
  },
  (t) => [
    /*
     * THE DUPLICATE-PROPOSAL INVARIANT. At most one LIVE request may exist per exact action per
     * tenant. Partial, so decided requests accumulate as history and free the slot — the same
     * shape as `membership_authorizations_one_active_per_email_uq`. Keyed on the SHA-256 digest,
     * not on `action_id`, because the digest is what "the same action" actually means here.
     */
    uniqueIndex("heby_action_requests_one_pending_per_digest_uq")
      .on(t.tenantId, t.payloadDigest)
      .where(sql`${t.status} = 'pending'`),

    /*
     * PLAN-STEP-IDEMPOTENCY-1 — ONE OPEN PROPOSAL PER AI PLAN STEP PER TENANT. The digest invariant
     * above cannot see a repeat of the same step, because the agent writes the title and the title
     * is in the digest. `pending` and `approved` hold the slot; a rejected or withdrawn proposal
     * frees it. The index sees status only; the request writer clears the step of an approval whose
     * permit died unspent before it files the next one.
     */
    uniqueIndex("heby_action_requests_open_plan_step_uq")
      .on(t.tenantId, t.planStepRef)
      .where(sql`${t.planStepRef} is not null and ${t.status} in ('pending', 'approved')`),

    /**
     * ONE GOVERNANCE DECISION APPROVES AT MOST ONE REQUEST — FOR ORDINARY APPROVALS.
     *
     * PARTIAL for exactly the reason its twin on `action_permits` is, and discovered the same way:
     * a standing envelope is ONE decision that covers SEVERAL acts, so the unconditional form makes
     * the second act structurally impossible. Every request a human actually decided still has
     * `standing_authorization_id IS NULL` and is still covered by the original invariant — which is
     * every request that has ever existed.
     */
    uniqueIndex("heby_action_requests_approval_decision_uq")
      .on(t.approvalDecisionId)
      .where(sql`${t.approvalDecisionId} is not null and ${t.standingAuthorizationId} is null`),
    /**
     * Structural tenant binding to the standing envelope. "Approved under another tenant's
     * envelope" is a database error, not an application `where` clause somebody can forget.
     */
    foreignKey({
      name: "heby_action_requests_tenant_standing_authorization_fk",
      columns: [t.tenantId, t.standingAuthorizationId],
      foreignColumns: [standingMutationAuthorizations.tenantId, standingMutationAuthorizations.id],
    }).onDelete("restrict"),

    /** One Governance decision rejects at most one request. */
    uniqueIndex("heby_action_requests_rejection_decision_uq")
      .on(t.rejectionDecisionId)
      .where(sql`${t.rejectionDecisionId} is not null`),

    /**
     * Tenant-safe parent key. `action_permits` binds with a COMPOSITE foreign key, so a permit
     * built on another tenant's request is a database error rather than a check somebody forgot.
     */
    uniqueIndex("heby_action_requests_tenant_id_uq").on(t.tenantId, t.id),

    index("heby_action_requests_tenant_status_idx").on(t.tenantId, t.status),
    index("heby_action_requests_digest_idx").on(t.tenantId, t.payloadDigest),

    /*
     * APPROVAL IS ALL-OR-NOTHING, IN BOTH DIRECTIONS. "approved, but we do not know by which
     * decision" and "has a decision but the status still says pending" are both unrepresentable.
     */
    check(
      "heby_action_requests_approved_chk",
      sql`(${t.status} = 'approved') = (${t.approvedAt} is not null and ${t.approvalDecisionId} is not null and ${t.approvedByActorType} is not null and ${t.approvedByActorId} is not null)`,
    ),
    /* A rejected request must say when, by which decision, and why. */
    check(
      "heby_action_requests_rejected_chk",
      sql`(${t.status} = 'rejected') = (${t.rejectedAt} is not null and ${t.rejectionDecisionId} is not null and ${t.rejectionReason} is not null and char_length(btrim(${t.rejectionReason})) > 0)`,
    ),

    /*
     * HUMAN SUPREMACY AT THE APPROVAL BOUNDARY. An agent may PROPOSE — that is the whole point of
     * Heby preparing work — but the approver is constrained to `human` here, at the storage layer,
     * so a model approving its own proposal is a database error and not a code review finding.
     */
    check(
      "heby_action_requests_human_approver_chk",
      sql`${t.approvedByActorType} is null or ${t.approvedByActorType} = 'human'`,
    ),

    /* A SHA-256 hex digest, lowercase, exactly 64 characters. */
    check(
      "heby_action_requests_payload_digest_chk",
      sql`${t.payloadDigest} ~ '^[0-9a-f]{64}$'`,
    ),

    /*
     * DEVICE ACTIONS ARE NOT AUTHORIZABLE HERE. Computer Use is Platform-owned and stays
     * RESTRICTED in the Heby lifecycle; R3A must not become the back door that authorizes it.
     */
    check(
      "heby_action_requests_no_device_action_chk",
      sql`${t.sideEffect} <> 'DEVICE_ACTION'`,
    ),

    /* A target is all-or-nothing: a ref without a kind is not a resolvable thing. */
    check(
      "heby_action_requests_target_chk",
      sql`(${t.targetKind} is null) = (${t.targetRef} is null)`,
    ),

    /*
     * ── PURPOSE-BOUND GOVERNED ACT ─────────────────────────────────────────
     *
     * A DECLARED PURPOSE MAY ONLY NAME A WORK ITEM OF ITS OWN TENANT. Composite on `tenant_id`
     * against `work_items_tenant_id_uq`, so a request serving another organization's work is a
     * database error rather than a check somebody forgot — the arrangement WEV-1 already uses for
     * its referents, and `action_permits` for its parent request.
     *
     * RESTRICT, deliberately. A work item that has been named by an authorization cannot be
     * deleted out from under it: a cascade would let removing a work row silently rewrite what a
     * human is recorded as having authorized, and authorization history is not editable by a
     * deletion elsewhere.
     */
    foreignKey({
      name: "heby_action_requests_tenant_purpose_work_fk",
      columns: [t.tenantId, t.purposeWorkItemId],
      foreignColumns: [workItems.tenantId, workItems.id],
    }).onDelete("restrict"),

    /**
     * A DECLARATION IS ALL FOUR VALUES OR NONE. "serves work W, but we do not know who said so or
     * when" is unrepresentable, and so is a declarer with nothing declared.
     */
    check(
      "heby_action_requests_purpose_chk",
      sql`(${t.purposeWorkItemId} is null) = (${t.purposeDeclaredByActorType} is null and ${t.purposeDeclaredByActorId} is null and ${t.purposeDeclaredAt} is null)`,
    ),

    /*
     * HUMAN SUPREMACY AT THE PURPOSE BOUNDARY — the same move the approver CHECK makes above.
     *
     * Organizational purpose is a human statement about why the organization is acting. An agent
     * may PROPOSE an act; it may not say what that act is for. Enforced at the storage layer, so a
     * model writing purpose is a database error and not a code review finding.
     */
    check(
      "heby_action_requests_human_purpose_declarer_chk",
      sql`${t.purposeDeclaredByActorType} is null or ${t.purposeDeclaredByActorType} = 'human'`,
    ),

    /*
     * TRH-19 — A RECORDED RATIONALE IS A REAL SENTENCE.
     *
     * Blank-when-present is unrepresentable, so "" and "   " cannot masquerade as a recorded
     * rationale that a surface would then render as an empty explanation. The repository's own
     * convention for exactly this — `char_length(btrim(x)) > 0` — is reused rather than reinvented.
     *
     * THERE IS DELIBERATELY NO MAXIMUM-LENGTH CHECK. The bound lives in the parser
     * (`MAX_ORIGINATION_REASON_LENGTH`), which is the authority that admits the value, and no
     * maximum-length CHECK exists anywhere in this schema — measured, not assumed. A second numeric
     * bound in SQL would be a copy of a number this table does not own, migrated on a different
     * schedule from the module that does.
     */
    check(
      "heby_action_requests_proposal_rationale_chk",
      sql`${t.proposalRationale} is null or char_length(btrim(${t.proposalRationale})) > 0`,
    ),

    /*
     * TRH-19 — ONLY AN AGENT'S PROPOSAL MAY CARRY AN AGENT'S RATIONALE.
     *
     * The mirror of the purpose declarer CHECK above, pointing the other way. A human proposal
     * carrying a "rationale" would be a person putting words in the agent's mouth — "Heby said this
     * because…" — recorded as durable organizational truth. Enforced at the storage layer, so it is
     * a database error rather than a code review finding, and it holds even if a future caller
     * reaches the writer by a path nobody has written yet.
     */
    check(
      "heby_action_requests_agent_rationale_chk",
      sql`${t.proposalRationale} is null or ${t.proposedByActorType} = 'agent'`,
    ),

    /* PLAN-STEP-IDEMPOTENCY-1 — the shape `mintPlanRef` issues and a plan step (1..10) it can name. */
    check(
      "heby_action_requests_plan_step_ref_chk",
      sql`${t.planStepRef} is null or ${t.planStepRef} ~ '^P-[0-9a-f]{12}#([1-9]|10)$'`,
    ),

    /** The inverse read: which governed acts were declared for one work item. */
    index("heby_action_requests_tenant_purpose_work_idx").on(t.tenantId, t.purposeWorkItemId),
  ],
);

/**
 * The authorization itself. A row exists here ONLY because a Governance decision approved it.
 *
 * Both governance columns are NOT NULL: a permit with no decision behind it is not a state this
 * table can hold. That single constraint is the whole "no permit without legitimacy" invariant,
 * and it is enforced by PostgreSQL rather than remembered by a caller.
 */
export const actionPermits = pgTable(
  "action_permits",
  {
    ...tenantColumns,

    /** The frozen proposal this authorizes. RESTRICT: what was approved is not deletable. */
    actionRequestId: uuid("action_request_id").notNull(),

    /* ── Governance provenance. Both NOT NULL. ── */
    /** The `approve` decision that authorized this action. */
    governanceDecisionId: uuid("governance_decision_id")
      .notNull()
      .references(() => decisionRecords.id, { onDelete: "restrict" }),
    /** The session that decision was recorded in. */
    governanceSessionId: uuid("governance_session_id")
      .notNull()
      .references(() => governanceSessions.id, { onDelete: "restrict" }),

    /**
     * The accountable authorizing human, as the canonical polymorphic pair. Constrained to
     * `human` by CHECK below — an agent may never authorize a consequential act, and that is a
     * database fact here rather than a server-side hope.
     */
    authorizedByActorType: actorTypeEnum("authorized_by_actor_type").notNull(),
    authorizedByActorId: uuid("authorized_by_actor_id").notNull(),

    /**
     * The digest copied from the request at issuance. Consumption re-verifies BOTH this and the
     * request's own digest, so a permit whose request was somehow altered cannot be spent.
     */
    boundPayloadDigest: char("bound_payload_digest", { length: 64 }).notNull(),

    status: actionPermitStatusEnum("status").notNull().default("active"),
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
    /**
     * Mandatory, server-bounded. There is no such thing as a permit that authorizes forever;
     * `expires_at <= now()` is the entire expiry mechanism and needs no scheduler.
     */
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    /** The bounded lifetime actually granted, recorded so a review can see what was chosen. */
    ttlSeconds: integer("ttl_seconds").notNull(),

    /**
     * THE STANDING ENVELOPE THIS PERMIT WAS ISSUED UNDER, OR NULL (RUNG 2).
     *
     * NULL is the ordinary case and the released one: a human decided this exact act, and the
     * decision-uniqueness index below still holds for every such permit, unchanged.
     *
     * NON-NULL means the permit was issued under a bounded standing authorization instead of a
     * per-act human click. `governance_decision_id` then names the STANDING decision, and
     * `authorized_by_actor_id` names the human who signed it — both TRUE statements: that person
     * did authorize this act, in advance, inside bounds they chose.
     *
     * The composite FK binds `(tenant_id, standing_authorization_id)`, so a permit issued under
     * ANOTHER tenant's envelope is a database error rather than an application `where` clause.
     */
    standingAuthorizationId: uuid("standing_authorization_id"),

    /* ── Consumption. Written by R3A's handoff seam; the EFFECT belongs to R3B. ── */
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    /**
     * The durable handoff identity minted at the instant the permit was spent. Deliberately NOT a
     * foreign key: the execution attempt it will belong to is R3B's table and does not exist. R3B
     * references this id; R3A never invents a row in a table it does not own.
     */
    handoffId: uuid("handoff_id"),

    /* ── Revocation. WRITTEN in R3A, not declared and left empty. ── */
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    /** The `revoke` decision. Revocation is a Governance act, not a field somebody flipped. */
    revocationDecisionId: uuid("revocation_decision_id").references(() => decisionRecords.id, {
      onDelete: "restrict",
    }),
    revocationReason: varchar("revocation_reason", { length: 256 }),
  },
  (t) => [
    /**
     * ONE GOVERNANCE DECISION AUTHORIZES AT MOST ONE PERMIT — FOR ORDINARY PERMITS.
     *
     * ── WHY THIS INDEX IS NOW PARTIAL, AND WHAT THAT DELIBERATELY MEANS ──────
     *
     * Until RUNG 2 this was unconditional, and it said something true of every permit that could
     * exist: a human decides one act, and that decision backs exactly one authorization to perform
     * it. That sentence is the whole of RUNG 0 and RUNG 1, and it is UNCHANGED — every permit with
     * `standing_authorization_id IS NULL` is still covered by it, which is every permit that has
     * ever existed and every permit any released path still mints.
     *
     * A STANDING ENVELOPE IS PRECISELY THE DECISION THAT ONE DECISION MAY BACK SEVERAL ACTS. That
     * is what "standing" means, and expressing it required saying so somewhere. The honest place is
     * here, as a visible, reviewed narrowing of the predicate — not by relaxing the invariant for
     * everyone, and not by fabricating a per-act human Governance decision so the old index could
     * be satisfied by a row that records a decision nobody made.
     *
     * WHAT BOUNDS A STANDING-ISSUED PERMIT INSTEAD: the envelope's own window, quota, cadence,
     * agent and action kind, enforced under a row lock by the issuing seam. The bound moved; it did
     * not disappear. Everything downstream of issuance — the digest binding, the expiry, the single
     * conditional spend, revocation, the audit row — is byte-unchanged and still applies in full.
     */
    uniqueIndex("action_permits_decision_uq")
      .on(t.governanceDecisionId)
      .where(sql`${t.standingAuthorizationId} is null`),
    /** One approved request yields at most one permit. */
    uniqueIndex("action_permits_request_uq").on(t.actionRequestId),

    /**
     * THE COMPOSITE-FK ANCHOR (added at R3B).
     *
     * Every sibling in this chain already carried one — `heby_action_requests_tenant_id_uq`,
     * `work_artifacts_tenant_id_uq`, `external_recipients_tenant_id_uq`. `action_permits` did not,
     * because until R3B nothing pointed AT a permit. `action_execution_attempts` does, and it must
     * bind by `(tenant_id, permit_id)` rather than by `permit_id` alone: an attempt that could name
     * another tenant's permit would make tenant safety an application `where` clause somebody can
     * forget, instead of a fact the database refuses to violate.
     *
     * Additive and non-breaking: `id` is already the primary key, so no existing row can conflict.
     */
    uniqueIndex("action_permits_tenant_id_uq").on(t.tenantId, t.id),

    /**
     * THE SINGLE-SPEND INVARIANT. One handoff may spend at most one permit. Partial because the
     * column is null until the permit is consumed — the same shape as
     * `membership_authorizations_consumed_invitation_uq`.
     */
    uniqueIndex("action_permits_handoff_uq")
      .on(t.handoffId)
      .where(sql`${t.handoffId} is not null`),

    /**
     * Structural tenant binding to the approved proposal. Reuses
     * `heby_action_requests_tenant_id_uq` — "a permit for another tenant's action" is a database
     * error. Same pattern as `membership_authorizations_tenant_role_fk`.
     */
    foreignKey({
      name: "action_permits_tenant_request_fk",
      columns: [t.tenantId, t.actionRequestId],
      foreignColumns: [hebyActionRequests.tenantId, hebyActionRequests.id],
    }).onDelete("restrict"),

    /**
     * Structural tenant binding to the standing envelope (RUNG 2). Reuses
     * `standing_mutation_authorizations_id_tenant_uq` — "a permit issued under another tenant's
     * envelope" is a database error, the same pattern `action_permits_tenant_request_fk` uses.
     */
    foreignKey({
      name: "action_permits_tenant_standing_authorization_fk",
      columns: [t.tenantId, t.standingAuthorizationId],
      foreignColumns: [standingMutationAuthorizations.tenantId, standingMutationAuthorizations.id],
    }).onDelete("restrict"),

    /** The quota and cadence reads: every permit issued under one envelope, newest first. */
    index("action_permits_standing_authorization_idx")
      .on(t.standingAuthorizationId, t.issuedAt)
      .where(sql`${t.standingAuthorizationId} is not null`),

    index("action_permits_tenant_status_idx").on(t.tenantId, t.status),
    index("action_permits_expiry_idx").on(t.tenantId, t.expiresAt),

    /* HUMAN SUPREMACY. Spec 49 §4 — an agent may never authorize a consequential act. */
    check("action_permits_human_authorizer_chk", sql`${t.authorizedByActorType} = 'human'`),

    /*
     * CONSUMPTION IS ALL-OR-NOTHING. "consumed, but we do not know under which handoff" is not a
     * representable state, and the status cannot drift from the evidence in either direction.
     */
    check(
      "action_permits_consumed_chk",
      sql`(${t.consumedAt} is null) = (${t.handoffId} is null)`,
    ),
    check(
      "action_permits_consumed_status_chk",
      sql`(${t.status} = 'consumed') = (${t.consumedAt} is not null)`,
    ),

    /* A revoked permit must say when, by which decision, and why. */
    check(
      "action_permits_revoked_chk",
      sql`(${t.status} = 'revoked') = (${t.revokedAt} is not null and ${t.revocationDecisionId} is not null and ${t.revocationReason} is not null and char_length(btrim(${t.revocationReason})) > 0)`,
    ),

    /* A permit can never be both spent and cancelled. */
    check(
      "action_permits_terminal_exclusive_chk",
      sql`${t.consumedAt} is null or ${t.revokedAt} is null`,
    ),

    /* Expiry is mandatory and must be in the future at issuance. */
    check("action_permits_expiry_after_issue_chk", sql`${t.expiresAt} > ${t.issuedAt}`),
    /* The granted lifetime is bounded on both sides; the server clamps, the row proves it. */
    check(
      "action_permits_ttl_bounds_chk",
      sql`${t.ttlSeconds} > 0 and ${t.ttlSeconds} <= 86400`,
    ),

    /* The bound digest is a SHA-256 hex digest, lowercase, exactly 64 characters. */
    check(
      "action_permits_bound_digest_chk",
      sql`${t.boundPayloadDigest} ~ '^[0-9a-f]{64}$'`,
    ),
  ],
);
