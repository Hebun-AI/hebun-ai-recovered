/*
 * work-artifact-review/contracts.ts — the typed vocabulary of Governance-backed artifact review
 * (TRH-10).
 *
 * THE CHAIN TRH-10 COMPLETES:
 *
 *   agent-authored revision      work_artifact_revisions, immutable bytes   (R3W, CGO-*, TRH-8)
 *          ↓
 *   human review                 a human holding G2 authority reads THOSE bytes
 *          ↓
 *   G2 approve / reject decision decision_records, subject = work_artifact_revision
 *          ↓
 *   derived review state         the latest decision for that exact revision   (HERE)
 *
 * WHAT "ACCEPTED" MEANS, EXACTLY: a human holding this organization's Governance authority judged
 * THIS EXACT REVISION fit for the next internal step. It does NOT mean the bytes are true, accurate,
 * safe, on-brand, or approved for publication — and nothing in Hebun may translate it into any of
 * those. It is an organizational judgement about prepared work, not a claim about the world and not
 * a permission to act.
 *
 * ── WHY THERE IS NO ROW TO MUTATE ────────────────────────────────────────────
 *
 * Review writes NOTHING to `work_artifacts` and NOTHING to `work_artifact_revisions`. No
 * `approved` column, no `accepted_revision` pointer, no lifecycle transition. The artifact
 * lifecycle stays `draft | retired` exactly as its enum declares, and the current review state is
 * DERIVED from the Governance ledger.
 *
 * That is not a shortcut, it is the only honest shape: a decision is a historical fact about bytes
 * a human read at a moment. A pointer on the artifact would have to be updated when a new revision
 * appears, and would then answer "is the artifact approved?" — a question nobody can ask
 * truthfully, because approval was never about the artifact.
 *
 *   CURRENT REVISION  != ACCEPTED REVISION
 *   REVIEW ACCEPTED   != PUBLICATION AUTHORIZED
 *   REVIEW REJECTED   != REVISION DELETED
 *
 * Pure types and frozen values. No React, no I/O, no database, no authority.
 */

/**
 * The G2 subject type an artifact-review decision must carry. A REVISION, never an artifact.
 *
 * `work_artifacts.id` is deliberately unusable here: it names a timeless identity whose current
 * revision changes, so a decision bound to it would silently mean "whatever bytes are current when
 * someone reads this". `work_artifact_revisions` carries its own uuid primary key, so the exact
 * immutable bytes a human read are nameable without a composite id. Same lesson K4 learned when
 * `knowledge_fact` was removed in favour of `knowledge_node`.
 */
export const ARTIFACT_REVIEW_SUBJECT_TYPE = "work_artifact_revision" as const;

/** The `governance_domain` an artifact-review decision belongs to. */
export const ARTIFACT_REVIEW_DOMAIN = "artifact-review" as const;

/**
 * The two decision types, both already in the released `governance_decision_type` enum.
 *
 * NO NEW DECISION WORDS. `approve` and `reject` exist and mean what is needed; inventing
 * `accept-for-internal-step` would add a word to a constitutional vocabulary to make one surface
 * read better, which is exactly what the enum's own discipline refuses.
 */
export const ARTIFACT_REVIEW_ACCEPT_TYPE = "approve" as const;
export const ARTIFACT_REVIEW_REJECT_TYPE = "reject" as const;

/**
 * The ledger words.
 *
 * `artifact-revision-accepted` and NOT `approved`, for the reason SIA-3 chose `-accepted` over
 * `approved` for a hypothesis: a row read years from now must not suggest that anything was
 * published, executed or made true. What a human accepted is A REVISION, for A NEXT INTERNAL STEP.
 */
export const ARTIFACT_REVIEW_ACCEPTED_OUTCOME = "artifact-revision-accepted" as const;
export const ARTIFACT_REVIEW_REJECTED_OUTCOME = "artifact-revision-changes-requested" as const;

/** What accepting a revision does, and what it cannot. Values, not prose, so a test can assert them. */
export const ARTIFACT_REVIEW_ACCEPT_EFFECT =
  "records that this organization's Governance authority judged this exact revision fit for the next internal step";

export const ARTIFACT_REVIEW_ACCEPT_NON_EFFECTS: readonly string[] = Object.freeze([
  "does not authorize publication, sending, or any external act",
  "does not mint a permit or make anything executable",
  "does not make the content true, accurate, or verified",
  "does not apply to any other revision of this artifact",
  "does not change the artifact, its bytes, or which revision is current",
  "does not become organizational Knowledge",
]);

/**
 * Rejection, stated so nobody expects a deletion or an automatic rewrite.
 *
 * A reject decision records that Governance did not accept THIS revision. It does NOT delete it,
 * alter its bytes, mark it false, or create a replacement — the revision stays exactly as authored
 * and fully readable in history. **Nothing in this feature creates a revision**, so "request
 * changes" is a judgement, never a trigger: a new revision appears only when a human runs the
 * preparation act again.
 */
export const ARTIFACT_REVIEW_REJECT_EFFECT =
  "records that Governance did not accept this revision and asks for changes. The revision is unchanged and remains readable";

export const ARTIFACT_REVIEW_REJECT_NON_EFFECTS: readonly string[] = Object.freeze([
  "does not delete the revision or any revision of this artifact",
  "does not change the bytes",
  "does not create a new revision",
  "does not retire the artifact",
]);

/**
 * The sentence the surface must show before either decision, and a test asserts is present.
 *
 * The confusion this exists to prevent is the expensive one: a human clicking a button labelled
 * only "Approve" on a draft addressed to Instagram would reasonably believe they had approved it
 * for Instagram.
 */
export const ARTIFACT_REVIEW_PUBLICATION_NOTICE =
  "Content acceptance is not publication authorization. Accepting this revision authorizes no " +
  "external act: publishing it would need its own action request, its own Governance decision and " +
  "its own permit, and it can happen only where this organization's provider is connected and its publishing is armed.";

/**
 * The version-scoping notice, mirroring K4's. A reviewer must not believe they blessed the artifact.
 */
export const ARTIFACT_REVIEW_REVISION_SCOPE_NOTICE =
  "This decision applies only to the displayed revision. A later revision is unreviewed and will " +
  "require its own decision; this one stays in the ledger as what was decided about these bytes.";

/**
 * APPEND-ONLY, AND REVERSAL IS A NEW DECISION.
 *
 * Nothing here updates or deletes a prior decision. Accepting a revision that was rejected, or
 * rejecting one that was accepted, records a SECOND decision — both stay in the ledger, and the
 * derived current state is simply the latest one. A mutable approval row would have destroyed the
 * evidence that an organization changed its mind, which is often the useful part.
 */
export const ARTIFACT_REVIEW_HISTORY_IS_APPEND_ONLY = Object.freeze({
  priorDecisionsMutated: false as const,
  priorDecisionsDeleted: false as const,
  reversalRecordedAsNewDecision: true as const,
  currentStateDerivedFromLatest: true as const,
});

/** Why a review attempt ended the way it did. A closed set — no free-text excuses. */
export type ArtifactReviewRefusal =
  /** No authenticated session, so there is no tenant and no actor. */
  | "unauthenticated"
  /** The tenant has no bootstrap decision, so no Governance authority exists yet. */
  | "no-governance-authority"
  /** Authenticated — possibly the artifact's own author — but not the Governance authority. */
  | "not-the-governance-authority"
  /**
   * The artifact, or the named revision, does not exist inside this tenant, or the revision does
   * not belong to the named artifact. ONE reason for all three: a caller must not be able to use
   * refusals to discover what exists in another organization.
   */
  | "revision-unresolvable"
  | "justification-required"
  /** TASK-OUTPUT-1 — the check found the draft insufficient for its task, and the person has not said they accept it anyway. */
  | "draft-insufficient"
  | "persistence-unavailable";

export type ArtifactReviewDecision = "accepted" | "changes-requested";

export type ArtifactReviewResult =
  | {
      readonly status: "reviewed";
      readonly decision: ArtifactReviewDecision;
      readonly artifactId: string;
      readonly revisionId: string;
      readonly revisionNo: number;
      readonly decisionId: string;
      readonly governanceSessionId: string;
      readonly decidedAt: string;
    }
  | { readonly status: "refused"; readonly reason: ArtifactReviewRefusal };

/**
 * The derived review state of one revision, for reads.
 *
 * Deliberately ABSENT: score, confidence, quality, readiness percentage, "publishable". None of
 * those exists, and an accepted revision is not a verified one.
 */
export interface ArtifactRevisionReviewState {
  readonly revisionId: string;
  readonly revisionNo: number;
  /** `null` when no decision has ever been recorded for this exact revision. */
  readonly decision: ArtifactReviewDecision | null;
  readonly decidedAt: string | null;
  readonly decisionId: string | null;
  /** How many decisions this revision has accumulated. Append-only history is visible, not hidden. */
  readonly decisionCount: number;
}

/**
 * CONTENT-AGENT-2 — the change request standing on one draft's CURRENT revision, for a human who may
 * ask Heby to revise from it.
 *
 * `requested` carries the reason only while ALL hold: the asked revision is the draft's current one,
 * and its LATEST decision (the same derivation every review read uses) is `changes-requested`. Any
 * other truth is its own answer, so a reason that no longer stands can never be offered:
 *
 *   superseded   the asked revision is no longer current
 *   accepted     the latest decision accepted it
 *   none         no decision, or no such draft in this tenant (indistinguishable on purpose)
 *   unavailable  the ledger could not be read — unknown, not "none"
 *   not-authorized  the reader is not a Governance authority of this tenant (bootstrap or active
 *                delegation). Asked FIRST, before any draft is read, so it reveals nothing about
 *                the draft. Membership, a role, or access to /operations is not this permission.
 *
 * A REASON IS CONTEXT, NEVER AUTHORITY. It authorizes no revision, no publication, no permit and no
 * execution; it is text a human may choose to hand Heby as their own instruction.
 */
export type CurrentRevisionChangeRequest =
  | {
      readonly status: "requested";
      readonly artifactId: string;
      readonly revisionId: string;
      readonly revisionNo: number;
      readonly decisionId: string;
      readonly decidedAt: string | null;
      readonly justification: string;
    }
  | { readonly status: "superseded" | "accepted" | "none" | "unavailable" | "not-authorized" };

/**
 * CGO-8 — the batched current-revision read. `unavailable` is its own answer: a ledger that could
 * not be read must never be rendered as a revision nobody has decided about.
 */
export type ArtifactCurrentReviewStates =
  | { readonly status: "read"; readonly states: Readonly<Record<string, ArtifactRevisionReviewState>> }
  | { readonly status: "unavailable" };

/** The four things a Prepared Work row may say about its current revision. Closed. */
export type ArtifactRowReviewStatus =
  | "awaiting-review"
  | "changes-requested"
  | "accepted"
  | "unknown";

export const ARTIFACT_ROW_REVIEW_LABELS: Readonly<Record<ArtifactRowReviewStatus, string>> =
  Object.freeze({
    "awaiting-review": "Awaiting review",
    "changes-requested": "Changes requested",
    accepted: "Accepted for next internal step",
    unknown: "Review state unknown",
  });

/**
 * PURE. What a row says about the current revision of one artifact.
 *
 * *Awaiting review* is claimed only when the ledger WAS read and holds no decision for that exact
 * revision. An unreadable ledger, an unresolved revision, or a decision whose outcome this
 * vocabulary does not recognise are all `unknown` — never quietly "awaiting", and never "accepted".
 */
export function artifactRowReviewStatus(
  read: ArtifactCurrentReviewStates,
  artifactId: string,
): ArtifactRowReviewStatus {
  if (read.status !== "read") return "unknown";
  const state = read.states[artifactId];
  if (!state) return "unknown";
  if (state.decision === "accepted") return "accepted";
  if (state.decision === "changes-requested") return "changes-requested";
  return state.decisionCount === 0 ? "awaiting-review" : "unknown";
}

/**
 * GOVERNANCE-DECISION-EVIDENCE-READ-1 — what a Governance authority may read back about the review
 * decisions recorded on ONE revision: the stored decision row, the evidence it bound, and the audit
 * events filed under that decision's id.
 *
 * Every field is a stored value or an explicitly named comparison of stored values. Nothing absent
 * is filled in: an evidence field that was never recorded is `absent`, one that was recorded in a
 * shape the writer never produces is `malformed`, and neither is ever replaced with the revision's
 * own value.
 *
 *   not-authorized  the reader holds no Governance authority in this tenant. Asked FIRST, so the
 *                   answer reveals nothing about any draft or decision.
 *   not-found       no such artifact or revision in this tenant (foreign and unknown look alike).
 *   unavailable     the store could not be read — unknown, never "no decisions".
 *
 * READING IS NOT DECIDING. Nothing here authorizes, revises, publishes or executes anything.
 */
export type ReviewEvidenceField<T> =
  | { readonly status: "recorded"; readonly value: T }
  | { readonly status: "absent" }
  | { readonly status: "malformed" };

/** Recorded digest vs the revision's stored `content_digest`. Never computed from a guess. */
export type ReviewDigestComparison = "match" | "mismatch" | "not-recorded";

export interface ReviewAuditEventRecord {
  readonly auditId: string;
  readonly action: string;
  readonly outcome: string;
  readonly entityId: string;
  readonly actorType: string;
  readonly actorId: string;
  readonly occurredAt: string;
}

/**
 * How the audit events filed under one decision id relate to it. Linkage is by tenant, entity type
 * and entity id — never by timestamp.
 *
 *   linked              exactly one event, with the expected action
 *   missing             no event is filed under this decision id
 *   multiple            more than one event; all are returned, none is preferred
 *   unexpected-action   events exist but none carries the expected action
 */
export type ReviewAuditLinkage = "linked" | "missing" | "multiple" | "unexpected-action";

export type ReviewDecisionAudit =
  | {
      readonly status: "read";
      readonly linkage: ReviewAuditLinkage;
      readonly expectedAction: string;
      readonly records: readonly ReviewAuditEventRecord[];
    }
  | { readonly status: "unavailable" };

export interface ReviewDecisionEvidence {
  readonly decisionId: string;
  readonly decisionType: string;
  readonly outcome: string;
  /** The same mapping the review-state derivation uses; `null` for an outcome it does not name. */
  readonly decision: ArtifactReviewDecision | null;
  readonly decidedAt: string;
  readonly actorType: string;
  /* The stored actor id. No display label is resolved here: the human-label read has a closed
   * consumer census (HLR-1), and this reader does not join it. */
  readonly actorId: string;
  readonly authoritySourceActorType: string | null;
  readonly authoritySourceActorId: string | null;
  /** Verbatim from `decision_records.justification`. */
  readonly justification: string;
  readonly recordedArtifactId: ReviewEvidenceField<string>;
  readonly recordedRevisionNo: ReviewEvidenceField<number>;
  readonly recordedContentDigest: ReviewEvidenceField<string>;
  readonly digestComparison: ReviewDigestComparison;
  readonly audit: ReviewDecisionAudit;
}

export type RevisionReviewEvidence =
  | {
      readonly status: "read";
      readonly artifactId: string;
      readonly revisionId: string;
      readonly revisionNo: number;
      /** The revision row's stored `content_digest`. */
      readonly storedContentDigest: string;
      /** Every decision on this exact revision, newest first. Empty when none was recorded. */
      readonly decisions: readonly ReviewDecisionEvidence[];
    }
  | { readonly status: "not-authorized" | "not-found" | "unavailable" };
