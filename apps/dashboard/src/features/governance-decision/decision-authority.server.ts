/*
 * governance-decision/decision-authority.server.ts — who may decide after genesis, and the
 * narrowest reusable decision writer (G2).
 *
 * THE AUTHORIZATION RULE, AND WHERE IT COMES FROM. A tenant's Governance authority is the human
 * named as `actor_id` on that tenant's `bootstrap = true` decision. That is derived from the
 * repository, not invented — see `POST_BOOTSTRAP_AUTHORITY_MODEL` in contracts.ts for the three
 * facts it rests on. It is resolved SERVER-SIDE from the durable session and the durable decision;
 * a role band, a permission row, and a membership scope are all deliberately not consulted, because
 * none of them was ever established by a Governance decision.
 *
 * RECORDING A DECISION CHANGES ONLY THE LEDGER. A `ratify` decision does NOT write
 * `knowledge_nodes.ratified_at`, `ratification_decision_id`, or `governance_session_id`. This module
 * does not import the Knowledge schema at all, so that binding is unavailable rather than merely
 * unwritten — it is the whole content of a later phase.
 *
 * NO REVERSAL. There is no update, no delete, and no "change the justification" here. Superseding a
 * decision is itself a Governance decision, and that runtime does not exist yet.
 *
 * Server-only.
 */
import { sql } from "drizzle-orm";
import { type ControlPlaneDatabase } from "@/db/client.server";
import { decisionRecords, governanceSessions } from "@/db/schema/governance";
import type { TenantContext } from "@/features/auth/tenant/tenant-context";
import { recordGovernanceEventWithin } from "@/features/governance-audit/governance-decision-audit.server";
import {
  GOVERNANCE_DECISION_TYPES,
  GOVERNANCE_SUBJECT_TYPES,
  SUBJECT_GOVERNANCE_DOMAIN,
  type DecisionRefusal,
  type DecisionResult,
  type GovernanceDecisionType,
  type GovernanceSubjectType,
} from "./contracts";
import {
  PUBLIC_USE_DOMAIN,
  PUBLIC_USE_OUTCOME,
  PUBLIC_USE_SUBJECT_TYPE,
} from "@/features/knowledge-public-use/contracts";
import {
  DELEGATION_OUTCOME,
  REVOCATION_OUTCOME,
  type AuthorityDecisionType,
  type AuthoritySubjectType,
} from "./delegation-contracts";
import {
  MEMBERSHIP_AUTHORIZATION_DECISION_TYPE,
  MEMBERSHIP_AUTHORIZATION_DOMAIN,
  MEMBERSHIP_AUTHORIZATION_OUTCOME,
  MEMBERSHIP_AUTHORIZATION_SUBJECT_TYPE,
} from "@/features/membership-authority/contracts";
import {
  STANDING_OBSERVATION_AUTHORIZED_OUTCOME,
  STANDING_OBSERVATION_DOMAIN,
  STANDING_OBSERVATION_SUBJECT_TYPE,
  STANDING_OBSERVATION_WITHDRAWN_OUTCOME,
  STANDING_OBSERVATION_WITHDRAW_DECISION_TYPE,
} from "@/features/standing-observation-authority/contracts";
import {
  STANDING_RESEARCH_AUTHORIZED_OUTCOME,
  STANDING_RESEARCH_DOMAIN,
  STANDING_RESEARCH_SUBJECT_TYPE,
  STANDING_RESEARCH_WITHDRAWN_OUTCOME,
  STANDING_RESEARCH_WITHDRAW_DECISION_TYPE,
} from "@/features/standing-research-authority/contracts";
import {
  STANDING_AGENT_TASK_AUTHORIZED_OUTCOME,
  STANDING_AGENT_TASK_DOMAIN,
  STANDING_AGENT_TASK_SUBJECT_TYPE,
  STANDING_AGENT_TASK_WITHDRAWN_OUTCOME,
  STANDING_AGENT_TASK_WITHDRAW_DECISION_TYPE,
} from "@/features/standing-agent-task/contracts";
import {
  AGENT_TASK_GRANT_AUTHORIZED_OUTCOME,
  AGENT_TASK_GRANT_DOMAIN,
  AGENT_TASK_GRANT_SUBJECT_TYPE,
  AGENT_TASK_GRANT_WITHDRAW_DECISION_TYPE,
  AGENT_TASK_GRANT_WITHDRAWN_OUTCOME,
} from "@/features/agent-task-grant/contracts";
import {
  ORGANIZATIONAL_ROLE_DOMAIN,
  ORGANIZATIONAL_ROLE_OUTCOME,
  ORGANIZATIONAL_ROLE_SUBJECT_TYPE,
} from "@/features/tenant-role-baseline/contracts";
import {
  IDENTITY_ENROLLMENT_APPROVED_OUTCOME,
  IDENTITY_ENROLLMENT_DOMAIN,
  IDENTITY_ENROLLMENT_REJECTED_OUTCOME,
  IDENTITY_ENROLLMENT_REJECT_TYPE,
  IDENTITY_ENROLLMENT_SUBJECT_TYPE,
} from "@/features/identity-enrollment/contracts";
import {
  ARTIFACT_REVIEW_ACCEPTED_OUTCOME,
  ARTIFACT_REVIEW_ACCEPT_TYPE,
  ARTIFACT_REVIEW_REJECTED_OUTCOME,
  ARTIFACT_REVIEW_SUBJECT_TYPE,
} from "@/features/work-artifact-review/contracts";
import {
  ACTION_APPROVED_OUTCOME,
  ACTION_AUTHORIZATION_DOMAIN,
  ACTION_PERMIT_REVOKED_OUTCOME,
  ACTION_PERMIT_SUBJECT_TYPE,
  ACTION_REJECTED_OUTCOME,
  ACTION_REJECTION_DECISION_TYPE,
  ACTION_REQUEST_SUBJECT_TYPE,
} from "@/features/action-authorization/contracts";
import {
  IMPROVEMENT_HYPOTHESIS_ACCEPTED_OUTCOME,
  IMPROVEMENT_HYPOTHESIS_APPROVE_TYPE,
  IMPROVEMENT_HYPOTHESIS_DECLINED_OUTCOME,
  IMPROVEMENT_HYPOTHESIS_DOMAIN,
  IMPROVEMENT_HYPOTHESIS_SUBJECT_TYPE,
} from "@/features/agent-improvement-hypothesis/contracts";
import {
  AGENT_MANDATE_BOUNDED_OUTCOME,
  AGENT_MANDATE_DOMAIN,
  AGENT_MANDATE_SUBJECT_TYPE,
} from "@/features/agent-mandate/contracts";
import {
  AGENT_LIFECYCLE_DOMAIN,
  AGENT_LIFECYCLE_SUBJECT_TYPE,
  AGENT_REGISTRATION_DOMAIN,
  AGENT_REGISTRATION_OUTCOME,
  AGENT_REGISTRATION_SUBJECT_TYPE,
  AGENT_REACTIVATED_OUTCOME,
  AGENT_REACTIVATION_DECISION_TYPE,
  AGENT_RETIRED_OUTCOME,
  AGENT_RETIREMENT_DECISION_TYPE,
  AGENT_SUSPENDED_OUTCOME,
  AGENT_SUSPENSION_DECISION_TYPE,
} from "@/features/agent-identity/contracts";
import {
  resolveGovernanceDbOrNull,
  validateJustification,
  type GovernanceDeps,
} from "./persistence.server";
/*
 * MOVED, NOT COPIED. Authority resolution and the roster read now live in `authority-read.server`,
 * a module that cannot mutate anything. This file — which CAN — imports them like any other
 * consumer, so the dependency runs writer -> read and never the reverse.
 */
import {
  resolveGovernanceAuthority,
  type GovernanceAuthorityResolution,
} from "./authority-read.server";
import {
  TENANT_MACHINE_EXECUTION_AUTHORIZED_OUTCOME,
  TENANT_MACHINE_EXECUTION_DOMAIN,
  TENANT_MACHINE_EXECUTION_SUBJECT_TYPE,
  TENANT_MACHINE_EXECUTION_WITHDRAWN_OUTCOME,
  TENANT_MACHINE_EXECUTION_WITHDRAW_DECISION_TYPE,
} from "@/features/tenant-machine-execution-authority/contracts";
import {
  TENANT_EXTERNAL_SEND_ARMED_OUTCOME,
  TENANT_EXTERNAL_SEND_DISARMED_OUTCOME,
  TENANT_EXTERNAL_SEND_DISARM_DECISION_TYPE,
  TENANT_EXTERNAL_SEND_DOMAIN,
  TENANT_EXTERNAL_SEND_SUBJECT_TYPE,
} from "@/features/tenant-external-send-authority/contracts";
import {
  EXTERNAL_AI_DATA_USE_DOMAIN,
  TENANT_EXTERNAL_AI_DATA_USE_AUTHORIZED_OUTCOME,
  TENANT_EXTERNAL_AI_DATA_USE_SUBJECT_TYPE,
  TENANT_EXTERNAL_AI_DATA_USE_WITHDRAWN_OUTCOME,
  TENANT_EXTERNAL_AI_DATA_USE_WITHDRAW_DECISION_TYPE,
} from "@/features/external-ai-data-use/contracts";
import {
  STANDING_MUTATION_AUTHORIZED_OUTCOME,
  STANDING_MUTATION_DOMAIN,
  STANDING_MUTATION_SUBJECT_TYPE,
  STANDING_MUTATION_WITHDRAWN_OUTCOME,
  STANDING_MUTATION_WITHDRAW_DECISION_TYPE,
} from "@/features/standing-mutation-authority/contracts";
import {
  MEDIA_ASSET_REVIEW_ACCEPTED_OUTCOME,
  MEDIA_ASSET_REVIEW_ACCEPT_TYPE,
  MEDIA_ASSET_REVIEW_DECLINED_OUTCOME,
  MEDIA_ASSET_REVIEW_DOMAIN,
  MEDIA_ASSET_REVIEW_SUBJECT_TYPE,
} from "@/features/media-asset-review/contracts";

function refused(reason: DecisionRefusal): DecisionResult {
  return { status: "refused", reason };
}

/**
 * Confirm the subject exists AND belongs to the caller's tenant.
 *
 * The subject vocabulary is closed to one entry, so this is a real existence check against a real
 * table rather than a shape test on a client string. A subject id belonging to another tenant
 * resolves to nothing — indistinguishable from one that never existed.
 *
 * The table name is NOT interpolated from input: it is chosen by a `switch` over a union type, so
 * there is no path by which a caller's value becomes part of a query.
 */
async function subjectExistsInTenant(
  db: SubjectReader,
  tenantId: string,
  subjectType: GovernanceSubjectType,
  subjectId: string,
): Promise<boolean> {
  switch (subjectType) {
    case "knowledge_node": {
      const rows = await db.execute(
        sql`select 1 from public.knowledge_nodes where id = ${subjectId}::uuid and tenant_id = ${tenantId}::uuid limit 1`,
      );
      return rows.rows.length > 0;
    }
    default:
      return false;
  }
}

/** Anything that can run the subject existence check — the database, or an open transaction. */
type SubjectReader = Pick<ControlPlaneDatabase, "execute">;

/** A drizzle handle that can write a decision: the database, or an open transaction on it. */
export type DecisionWriter = Pick<ControlPlaneDatabase, "insert" | "execute">;

/**
 * Write one Governance decision INSIDE a caller's transaction.
 *
 * This exists so a phase that must change something else atomically with the decision — K4 binding
 * a ratification to an exact Knowledge version — can join this transaction rather than opening a
 * second one. "Decision committed but the Knowledge binding failed" is not a state a second
 * transaction could have prevented.
 *
 * The caller supplies the transaction and the already-resolved authority; it cannot supply the
 * tenant, the actor, the bootstrap flag, or the timestamp.
 */
export async function writeGovernanceDecisionWithin(
  tx: DecisionWriter,
  tenant: TenantContext,
  authority: GovernanceAuthorityResolution,
  input: {
    readonly decisionType:
      | GovernanceDecisionType
      | AuthorityDecisionType
      | typeof MEMBERSHIP_AUTHORIZATION_DECISION_TYPE
      | typeof ARTIFACT_REVIEW_ACCEPT_TYPE
      | typeof STANDING_OBSERVATION_WITHDRAW_DECISION_TYPE
      /* L-2b — suspending an agent (`approve`, reactivation, is already in the union). */
      | typeof AGENT_SUSPENSION_DECISION_TYPE;
    readonly subjectType:
      | GovernanceSubjectType
      | AuthoritySubjectType
      | typeof MEMBERSHIP_AUTHORIZATION_SUBJECT_TYPE
      | typeof ORGANIZATIONAL_ROLE_SUBJECT_TYPE
      | typeof IDENTITY_ENROLLMENT_SUBJECT_TYPE
      | typeof ACTION_REQUEST_SUBJECT_TYPE
      | typeof ACTION_PERMIT_SUBJECT_TYPE
      | typeof IMPROVEMENT_HYPOTHESIS_SUBJECT_TYPE
      | typeof AGENT_MANDATE_SUBJECT_TYPE
      /* AP-1 — one durable agent identity coming into existence. */
      | typeof AGENT_REGISTRATION_SUBJECT_TYPE
      /* L-1b — one durable agent withdrawn from service (retirement). */
      | typeof AGENT_LIFECYCLE_SUBJECT_TYPE
      | typeof ARTIFACT_REVIEW_SUBJECT_TYPE
      | typeof STANDING_OBSERVATION_SUBJECT_TYPE
      /* P6-2 — the standing research revision a decision authorizes or withdraws. */
      | typeof STANDING_RESEARCH_SUBJECT_TYPE
      /* P5-5 — the standing agent task revision a decision authorizes or withdraws. */
      | typeof STANDING_AGENT_TASK_SUBJECT_TYPE
      /* AGENT-TASK-GRANT-1 — the task data grant revision a decision records or withdraws. */
      | typeof AGENT_TASK_GRANT_SUBJECT_TYPE
      | typeof TENANT_MACHINE_EXECUTION_SUBJECT_TYPE
      /* TENANT-ARM-1 — the external-send arming revision a decision arms or disarms. */
      | typeof TENANT_EXTERNAL_SEND_SUBJECT_TYPE
      /* RUNG 2 — the standing envelope revision a decision authorizes or withdraws. */
      | typeof STANDING_MUTATION_SUBJECT_TYPE
      /* MEDIA-1 — one exact admitted image. */
      | typeof MEDIA_ASSET_REVIEW_SUBJECT_TYPE
      /* KT-3 — whether one exact Knowledge version may be public factual grounding. */
      | typeof PUBLIC_USE_SUBJECT_TYPE
      /* EXTERNAL-AI-DATA-USE-1A — the data-use revision a decision authorizes or withdraws. */
      | typeof TENANT_EXTERNAL_AI_DATA_USE_SUBJECT_TYPE;
    readonly subjectId: string;
    readonly justification: string;
    readonly evidence?: Record<string, unknown>;
  },
  now: Date,
): Promise<{ readonly decisionId: string; readonly sessionId: string }> {
  /*
   * G3: an authority decision belongs to the `authority-delegation` domain — the domain the schema
   * declares owns who holds authority, and the same one the genesis session already uses.
   *
   * I1: admitting a human is NOT moving authority, so it gets its own domain rather than borrowing
   * that one. Ordinary subjects keep their own mapping.
   */
  /*
   * L-1b / L-2b — the agent-lifecycle subject admits exactly three decision types, each with its own
   * outcome: `revoke` (retired), `suspend` (suspended), `approve` (reactivated). Anything else has no
   * outcome, so it is refused here rather than filed under a word that does not describe it.
   */
  const agentLifecycleOutcome =
    input.subjectType !== AGENT_LIFECYCLE_SUBJECT_TYPE
      ? null
      : input.decisionType === AGENT_RETIREMENT_DECISION_TYPE
        ? AGENT_RETIRED_OUTCOME
        : input.decisionType === AGENT_SUSPENSION_DECISION_TYPE
          ? AGENT_SUSPENDED_OUTCOME
          : input.decisionType === AGENT_REACTIVATION_DECISION_TYPE
            ? AGENT_REACTIVATED_OUTCOME
            : null;
  if (input.subjectType === AGENT_LIFECYCLE_SUBJECT_TYPE && agentLifecycleOutcome === null) {
    throw new Error("agent-lifecycle-decision-type-unsupported");
  }

  const domain =
    input.subjectType === MEMBERSHIP_AUTHORIZATION_SUBJECT_TYPE
      ? MEMBERSHIP_AUTHORIZATION_DOMAIN
      : input.subjectType === ORGANIZATIONAL_ROLE_SUBJECT_TYPE
        ? ORGANIZATIONAL_ROLE_DOMAIN
        : /*
           * I1.2 — approving or refusing that a prospective human may become an authenticable Hebun
           * identity. Its own domain, because it is the only decision whose effect is global rather
           * than tenant-scoped: after it the human exists everywhere and belongs nowhere.
           */
          input.subjectType === IDENTITY_ENROLLMENT_SUBJECT_TYPE
          ? IDENTITY_ENROLLMENT_DOMAIN
          : /*
             * R3A — authorizing, refusing, or revoking ONE consequential act. Its own domain, and
             * the first about DOING rather than about who may do. `provider-tool` says a
             * capability exists rather than that one use of it is permitted; `authority-delegation`
             * would assert that authorizing an act moves Governance authority, which a permit
             * never does. Both the request and the permit subject map here, because approving an
             * action and revoking that approval belong to one ledger question.
             */
            input.subjectType === ACTION_REQUEST_SUBJECT_TYPE ||
              input.subjectType === ACTION_PERMIT_SUBJECT_TYPE
            ? ACTION_AUTHORIZATION_DOMAIN
            : /*
               * SIA-3 — deciding whether an evidence-backed hypothesis about an agent's SELECTION
               * BEHAVIOUR is worth pursuing. `learning` is an existing enum value with no prior
               * usage, and it is the honest fit: no authority moves (so not
               * `authority-delegation`), no agent is created or retired (so not
               * `agent-registration`), and nothing becomes executable (so not
               * `action-authorization`). A decision here authorizes an INVESTIGATION, never a
               * change — nothing in this repository can apply a hypothesis.
               */
              input.subjectType === IMPROVEMENT_HYPOTHESIS_SUBJECT_TYPE
              ? IMPROVEMENT_HYPOTHESIS_DOMAIN
              : /*
                 * AMA-1 — deciding the bounded organizational purpose one durable agent serves.
                 *
                 * Its own domain, and the enum's own comment records why `agent-registration` was
                 * refused despite existing unused since the foundation baseline: registration is
                 * an agent COMING INTO EXISTENCE, which `features/agent-identity` owns and this
                 * decision never performs. Not `action-authorization` — nothing becomes executable
                 * and no act is authorized. Not `authority-delegation` — a mandate grants nothing
                 * and moves no authority. Not `learning` — nothing is hypothesised or measured.
                 */
                /*
                 * TRH-23 — Governance authorizing that ONE exact provider read scope may recur.
                 *
                 * Its own domain, and the enum's own comment records why every neighbour was
                 * refused. The one that matters here is `action-authorization`: that domain's
                 * decisions authorize ONE act and mint a permit that expires and is consumed. A
                 * standing authorization mints nothing, expires never, is consumed by no runtime,
                 * and makes no act executable. Filing it there would make the ledger unable to tell
                 * "this tenant authorized an act" from "this tenant authorized looking".
                 */
                /*
                 * RUNG 2 PREREQUISITE — Governance agreeing that THIS ORGANIZATION may have its
                 * already-authorized acts delivered by machine.
                 *
                 * Its own domain, for the reason the enum records. The neighbour that matters is
                 * `action-authorization` again: that domain's decisions authorize ONE act and mint
                 * a permit. This one authorizes no act, mints nothing and makes nothing executable
                 * — it widens WHO MAY TRIGGER acts whose authority already exists. Filing it there
                 * would make the ledger unable to tell "this tenant authorized an act" from "this
                 * tenant agreed to unattended delivery".
                 */
                /*
                 * RUNG 2 — Governance agreeing that a named agent's evidenced `record-work`
                 * proposals need not be decided one at a time, inside a bounded envelope.
                 *
                 * Its own domain, and `action-authorization` is again the neighbour that matters:
                 * that domain's decisions authorize ONE act and mint ONE permit that expires and is
                 * consumed. This one authorizes no act and mints nothing at the moment it is taken
                 * — it decides that a CLASS of acts may later be authorized without a human
                 * present. Filing it there would make the ledger unable to tell "a human decided
                 * this act" from "a human decided these acts need not be decided".
                 *
                 * It is also NOT `machine-execution`: that asks whether the organization accepts
                 * unattended DELIVERY of acts a human already decided individually.
                 */
                /*
                 * MEDIA-1 — Governance judging one exact admitted image. Its own domain rather than
                 * `artifact-review`, so the ledger can say whether prose or an image was judged.
                 */
                /*
                 * KT-3 — Governance deciding whether one exact Knowledge version may be used as
                 * PUBLIC factual grounding. Its own domain, not `knowledge-ratification`: that
                 * domain's decisions say whether a statement is the organization's settled truth.
                 * Filing use there would make the ledger unable to tell "this is true" from "this
                 * may be said in public" — two answers that are independent in both directions.
                 */
                input.subjectType === PUBLIC_USE_SUBJECT_TYPE
                ? PUBLIC_USE_DOMAIN
                : input.subjectType === MEDIA_ASSET_REVIEW_SUBJECT_TYPE
                ? MEDIA_ASSET_REVIEW_DOMAIN
                : input.subjectType === STANDING_MUTATION_SUBJECT_TYPE
                ? STANDING_MUTATION_DOMAIN
                : input.subjectType === TENANT_MACHINE_EXECUTION_SUBJECT_TYPE
                ? TENANT_MACHINE_EXECUTION_DOMAIN
                : /*
                   * TENANT-ARM-1 — Governance arming THIS ORGANIZATION to reach the outside world.
                   *
                   * Its own domain, for the reason the enum records. `action-authorization` is the
                   * neighbour that matters: that domain's decisions authorize ONE act and mint a
                   * permit that expires and is consumed. This one authorizes no send, mints
                   * nothing, and leaves every permit requirement exactly where it was.
                   */
                  input.subjectType === TENANT_EXTERNAL_SEND_SUBJECT_TYPE
                ? TENANT_EXTERNAL_SEND_DOMAIN
                : /*
                   * EXTERNAL-AI-DATA-USE-1A — whether this organization's information may cross to an
                   * external AI processor. Its own domain: it arms no send (`external-send`) and
                   * authorizes no act (`action-authorization`).
                   */
                  input.subjectType === TENANT_EXTERNAL_AI_DATA_USE_SUBJECT_TYPE
                ? EXTERNAL_AI_DATA_USE_DOMAIN
                : input.subjectType === STANDING_OBSERVATION_SUBJECT_TYPE
                ? STANDING_OBSERVATION_DOMAIN
                : input.subjectType === STANDING_RESEARCH_SUBJECT_TYPE
                ? STANDING_RESEARCH_DOMAIN
                : input.subjectType === STANDING_AGENT_TASK_SUBJECT_TYPE
                ? STANDING_AGENT_TASK_DOMAIN
                : input.subjectType === AGENT_TASK_GRANT_SUBJECT_TYPE
                ? AGENT_TASK_GRANT_DOMAIN
                : input.subjectType === AGENT_MANDATE_SUBJECT_TYPE
                ? AGENT_MANDATE_DOMAIN
                : /*
                   * AP-1 — an agent identity COMING INTO EXISTENCE: exactly what the reserved
                   * `agent-registration` value names, and what AMA-1 and SIA-3 declined to borrow it
                   * for. Nothing else ever maps here.
                   */
                  input.subjectType === AGENT_REGISTRATION_SUBJECT_TYPE
                ? AGENT_REGISTRATION_DOMAIN
                : /*
                   * L-1b — an existing agent withdrawn from service. Its own domain: registration's
                   * decisions mean "came into existence" and must keep meaning only that.
                   */
                  input.subjectType === AGENT_LIFECYCLE_SUBJECT_TYPE
                ? AGENT_LIFECYCLE_DOMAIN
                : input.subjectType === "user" || input.subjectType === "governance_decision"
                  ? ("authority-delegation" as const)
                  : SUBJECT_GOVERNANCE_DOMAIN[input.subjectType];

  const outcome =
    /*
     * TRH-23 IS CHECKED FIRST, AND IT IS THE SHARPEST CASE OF THE RULE EVERY BRANCH BELOW OBEYS.
     *
     * A standing observation authorization uses `approve`, which is ALSO
     * `MEMBERSHIP_AUTHORIZATION_DECISION_TYPE` — so without a subject check it would record
     * `membership-authorized` in the permanent ledger: a decision about looking at a public channel,
     * filed as a human being admitted to the organization.
     *
     * Its WITHDRAWAL is worse. It uses `revoke`, the same word G3 uses to end a Governance
     * DELEGATION, and would therefore have recorded `REVOCATION_OUTCOME` — "Governance authority was
     * revoked". Withdrawing permission to observe a channel takes nobody's authority away, and the
     * ledger must never say it did.
     *
     * Both are unreachable because the subject is matched before either generic branch.
     */
    /*
     * THE SAME TRAP, AND THE SAME DEFENCE. `approve` would otherwise record `membership-authorized`
     * — an organization agreeing to machine delivery, filed as a person joining it — and `revoke`
     * would record that Governance AUTHORITY was revoked, which withdrawing delivery never does.
     */
    /* THE SAME TRAP AGAIN, AND THE SAME DEFENCE — see the contracts module for the two words. */
    /*
     * KT-3 IS CHECKED ON ITS SUBJECT, FIRST. A use decision records `approve`, `reject` or `revoke`:
     * `approve` would reach the membership branch, `revoke` would record that Governance AUTHORITY
     * was revoked, and `reject` would fall through to "rejected" — a word a reader would take as a
     * judgement on the statement's truth. None of them is what was decided.
     */
    /*
     * L-1b IS CHECKED ON ITS SUBJECT, FIRST, FOR THE SAME REASON. A retirement records `revoke`, and
     * the generic branch would file it as "Governance authority was revoked" — retiring an agent
     * takes nobody's authority away.
     */
    agentLifecycleOutcome !== null ? agentLifecycleOutcome
      : input.subjectType === PUBLIC_USE_SUBJECT_TYPE ? (input.decisionType === "approve" ? PUBLIC_USE_OUTCOME.allow : input.decisionType === "revoke" ? PUBLIC_USE_OUTCOME.revoke : PUBLIC_USE_OUTCOME.deny)
      : input.subjectType === STANDING_MUTATION_SUBJECT_TYPE
      ? input.decisionType === STANDING_MUTATION_WITHDRAW_DECISION_TYPE
        ? STANDING_MUTATION_WITHDRAWN_OUTCOME
        : STANDING_MUTATION_AUTHORIZED_OUTCOME
      : input.subjectType === TENANT_MACHINE_EXECUTION_SUBJECT_TYPE
      ? input.decisionType === TENANT_MACHINE_EXECUTION_WITHDRAW_DECISION_TYPE
        ? TENANT_MACHINE_EXECUTION_WITHDRAWN_OUTCOME
        : TENANT_MACHINE_EXECUTION_AUTHORIZED_OUTCOME
      /*
       * THE SAME TRAP AGAIN, AND THE SAME DEFENCE. `approve` would otherwise record
       * `membership-authorized` — an organization being armed to send outside, filed as a person
       * joining it — and `revoke` would record that Governance AUTHORITY was revoked, which
       * disarming outbound sending never does.
       */
      : input.subjectType === TENANT_EXTERNAL_SEND_SUBJECT_TYPE
      ? input.decisionType === TENANT_EXTERNAL_SEND_DISARM_DECISION_TYPE
        ? TENANT_EXTERNAL_SEND_DISARMED_OUTCOME
        : TENANT_EXTERNAL_SEND_ARMED_OUTCOME
      /*
       * THE SAME TRAP, AND THE SAME DEFENCE. `approve` would otherwise be filed as a person joining
       * the organization, and `revoke` as Governance AUTHORITY being taken away. Withdrawing external
       * processing does neither.
       */
      : input.subjectType === TENANT_EXTERNAL_AI_DATA_USE_SUBJECT_TYPE
      ? input.decisionType === TENANT_EXTERNAL_AI_DATA_USE_WITHDRAW_DECISION_TYPE
        ? TENANT_EXTERNAL_AI_DATA_USE_WITHDRAWN_OUTCOME
        : TENANT_EXTERNAL_AI_DATA_USE_AUTHORIZED_OUTCOME
      : input.subjectType === STANDING_OBSERVATION_SUBJECT_TYPE
      ? input.decisionType === STANDING_OBSERVATION_WITHDRAW_DECISION_TYPE
        ? STANDING_OBSERVATION_WITHDRAWN_OUTCOME
        : STANDING_OBSERVATION_AUTHORIZED_OUTCOME
      /* P6-2 — THE SAME TRAP, AND THE SAME DEFENCE: never `membership-authorized`, never "authority revoked". */
      : input.subjectType === STANDING_RESEARCH_SUBJECT_TYPE
      ? input.decisionType === STANDING_RESEARCH_WITHDRAW_DECISION_TYPE
        ? STANDING_RESEARCH_WITHDRAWN_OUTCOME
        : STANDING_RESEARCH_AUTHORIZED_OUTCOME
      /* P5-5 — the same defence: never `membership-authorized`, never "authority revoked". */
      : input.subjectType === STANDING_AGENT_TASK_SUBJECT_TYPE
      ? input.decisionType === STANDING_AGENT_TASK_WITHDRAW_DECISION_TYPE
        ? STANDING_AGENT_TASK_WITHDRAWN_OUTCOME
        : STANDING_AGENT_TASK_AUTHORIZED_OUTCOME
      /* AGENT-TASK-GRANT-1 — the same defence: never `membership-authorized`, never "authority revoked". */
      : input.subjectType === AGENT_TASK_GRANT_SUBJECT_TYPE
      ? input.decisionType === AGENT_TASK_GRANT_WITHDRAW_DECISION_TYPE
        ? AGENT_TASK_GRANT_WITHDRAWN_OUTCOME
        : AGENT_TASK_GRANT_AUTHORIZED_OUTCOME
      : /*
     * TRH-10 IS CHECKED FIRST, FOR THE SHARPEST FORM OF THE REASON SIA-3 AND AMA-1 BOTH GIVE.
     *
     * An artifact review uses `approve` and `reject`. `reject` matches NO branch below and would
     * fall through to the final `: "rejected"` — which is accidentally right for a rejection and
     * catastrophically wrong for the acceptance, because `approve` would ALSO reach that same
     * fallthrough and record an ACCEPTED revision as `rejected` in the permanent ledger. The
     * subject check is what makes both unreachable.
     *
     * The outcome words are `artifact-revision-accepted` / `-changes-requested` rather than
     * `approved` / `rejected`: a ledger row read years later must not suggest that a draft was
     * published or that anything was authorized. What a human accepted is A REVISION, for A NEXT
     * INTERNAL STEP.
     */
    input.subjectType === ARTIFACT_REVIEW_SUBJECT_TYPE
      ? input.decisionType === ARTIFACT_REVIEW_ACCEPT_TYPE
        ? ARTIFACT_REVIEW_ACCEPTED_OUTCOME
        : ARTIFACT_REVIEW_REJECTED_OUTCOME
      : /*
         * MEDIA-1, checked on its subject for the same reason as TRH-10 above: `approve` would
         * otherwise reach the membership branch, and `reject` the final fallthrough.
         */
        input.subjectType === MEDIA_ASSET_REVIEW_SUBJECT_TYPE
      ? input.decisionType === MEDIA_ASSET_REVIEW_ACCEPT_TYPE
        ? MEDIA_ASSET_REVIEW_ACCEPTED_OUTCOME
        : MEDIA_ASSET_REVIEW_DECLINED_OUTCOME
      : /*
         * R3A IS CHECKED NEXT, AND THAT ORDER IS LOAD-BEARING. A permit revocation uses the same
         * `revoke` decision type G3 uses to end a delegation, so the generic `revoke` branch below
         * would label it `REVOCATION_OUTCOME` — "Governance authority was revoked". Ending one
         * action's authorization is not ending anyone's authority, and the ledger must not say it was.
         */
        input.subjectType === ACTION_REQUEST_SUBJECT_TYPE
      ? input.decisionType === ACTION_REJECTION_DECISION_TYPE
        ? ACTION_REJECTED_OUTCOME
        : ACTION_APPROVED_OUTCOME
      : input.subjectType === ACTION_PERMIT_SUBJECT_TYPE
        ? ACTION_PERMIT_REVOKED_OUTCOME
        : /*
           * SIA-3 IS CHECKED ON ITS SUBJECT, AND BEFORE EVERY GENERIC BRANCH — the same reason
           * R3A's comment above gives, and a sharper one.
           *
           * A hypothesis decision uses `approve`, which NO branch below matches: it is not
           * `delegate-authority`, not `revoke`, not the membership type and not `ratify`. It would
           * therefore have fallen through to the final `: "rejected"` and recorded an ACCEPTANCE
           * as a REJECTION in the permanent ledger. The subject check is what makes that
           * unreachable.
           *
           * The outcome words are `-accepted` / `-declined` rather than `approved`: what a human
           * accepted is a HYPOTHESIS, and a ledger row read years later must not suggest that an
           * improvement was made.
           */
          input.subjectType === IMPROVEMENT_HYPOTHESIS_SUBJECT_TYPE
          ? input.decisionType === IMPROVEMENT_HYPOTHESIS_APPROVE_TYPE
            ? IMPROVEMENT_HYPOTHESIS_ACCEPTED_OUTCOME
            : IMPROVEMENT_HYPOTHESIS_DECLINED_OUTCOME
          : /*
             * AMA-1 IS CHECKED ON ITS SUBJECT, AND BEFORE EVERY GENERIC BRANCH — for the sharper
             * of the two reasons SIA-3's comment gives.
             *
             * A mandate decision uses `approve`, which is ALSO
             * `MEMBERSHIP_AUTHORIZATION_DECISION_TYPE`. Without this branch a mandate decision
             * would fall into the membership branch below and record `membership-authorized` in
             * the permanent ledger — a decision about an agent's purpose, filed as a human being
             * admitted to the organization. Only the subject distinguishes them.
             */
            input.subjectType === AGENT_MANDATE_SUBJECT_TYPE
          ? AGENT_MANDATE_BOUNDED_OUTCOME
          : /*
             * AP-1 — registration uses `approve` too, so it is checked on its SUBJECT before the
             * membership branch, for the same reason as AMA-1: otherwise an agent coming into
             * existence would be filed as `membership-authorized`.
             */
            input.subjectType === AGENT_REGISTRATION_SUBJECT_TYPE
          ? AGENT_REGISTRATION_OUTCOME
          : input.decisionType === "delegate-authority"
          ? DELEGATION_OUTCOME
          : input.decisionType === "revoke"
            ? REVOCATION_OUTCOME
            : /*
           * I1.2's subject is checked BEFORE the shared `approve` branch, because both I1 and I1.2
           * use `approve` and only the subject distinguishes what was approved. A refusal keeps the
           * same subject and flips to the reject outcome.
           */
          input.subjectType === IDENTITY_ENROLLMENT_SUBJECT_TYPE
          ? input.decisionType === IDENTITY_ENROLLMENT_REJECT_TYPE
            ? IDENTITY_ENROLLMENT_REJECTED_OUTCOME
            : IDENTITY_ENROLLMENT_APPROVED_OUTCOME
          : input.decisionType === MEMBERSHIP_AUTHORIZATION_DECISION_TYPE
            ? input.subjectType === ORGANIZATIONAL_ROLE_SUBJECT_TYPE
              ? ORGANIZATIONAL_ROLE_OUTCOME
              : MEMBERSHIP_AUTHORIZATION_OUTCOME
            : input.decisionType === "ratify"
              ? "ratified"
              : "rejected";

  const sessionRows = await tx
    .insert(governanceSessions)
    .values({
      tenantId: tenant.tenantId,
      governanceDomain: domain,
      decisionType: input.decisionType,
      subjectType: input.subjectType,
      subjectId: input.subjectId,
      proposerActorType: "human",
      proposerActorId: tenant.userId,
      riskClass: "medium",
      /* Unlike the genesis, an ordinary decision HAS a prior authority, and names it. */
      authoritySourceActorType: "human",
      authoritySourceActorId: authority.authorityActorId,
      governanceLifecycleStatus: "recorded",
      createdBy: tenant.userId,
      createdByType: "human",
    })
    .returning({ id: governanceSessions.id });
  const sessionId = sessionRows[0]!.id;

  const decisionRows = await tx
    .insert(decisionRecords)
    .values({
      tenantId: tenant.tenantId,
      sessionId,
      decisionType: input.decisionType,
      subjectType: input.subjectType,
      subjectId: input.subjectId,
      actorType: "human",
      actorId: tenant.userId,
      authoritySourceActorType: "human",
      authoritySourceActorId: authority.authorityActorId,
      // Never a genesis. The database CHECK and unique index guard this independently.
      bootstrap: false,
      outcome,
      justification: input.justification,
      evidence: {
        authorityFromBootstrapDecisionId: authority.bootstrapDecisionId,
        ...(input.evidence ?? {}),
      },
      decidedAt: now,
      createdBy: tenant.userId,
      createdByType: "human",
    })
    .returning({ id: decisionRecords.id });

  return { decisionId: decisionRows[0]!.id, sessionId };
}

/**
 * Record one ordinary Governance decision under an established authority.
 *
 * The client supplies exactly three things: the decision type (a closed union), the subject (a
 * closed type plus an id that must resolve inside its own tenant), and the human-authored
 * justification. It cannot supply the tenant, the actor, the authority source, the bootstrap flag,
 * the session, the timestamp, or the outcome.
 *
 * The decision, its session and its audit row commit together.
 */
export async function recordGovernanceDecision(
  tenant: TenantContext | null,
  input: {
    readonly decisionType: string;
    readonly subjectType: string;
    readonly subjectId: string;
    readonly justification: string;
  },
  deps: GovernanceDeps = {},
): Promise<DecisionResult> {
  if (typeof window !== "undefined") {
    throw new Error("Governance decisions are server-only.");
  }
  if (!tenant?.tenantId || !tenant.userId) return refused("unauthenticated");
  const db = (deps.getDb ?? resolveGovernanceDbOrNull)();
  if (!db) return refused("persistence-unavailable");
  const now = (deps.now ?? (() => new Date()))();

  if (!GOVERNANCE_DECISION_TYPES.includes(input?.decisionType as GovernanceDecisionType)) {
    return refused("invalid-decision-type");
  }
  if (!GOVERNANCE_SUBJECT_TYPES.includes(input?.subjectType as GovernanceSubjectType)) {
    return refused("subject-unresolvable");
  }
  const decisionType = input.decisionType as GovernanceDecisionType;
  const subjectType = input.subjectType as GovernanceSubjectType;

  const justification = validateJustification(input?.justification);
  if (!justification) return refused("justification-required");

  const authority = await resolveGovernanceAuthority(tenant, deps);
  if (!authority.bootstrapDecisionId) return refused("no-governance-authority");
  if (!authority.authorized) return refused("not-the-governance-authority");

  try {
    if (!(await subjectExistsInTenant(db, tenant.tenantId, subjectType, input.subjectId))) {
      return refused("subject-unresolvable");
    }

    let recorded: { decisionId: string; sessionId: string } | null = null;

    await db.transaction(async (tx) => {
      const { decisionId, sessionId } = await writeGovernanceDecisionWithin(
        tx,
        tenant,
        authority,
        { decisionType, subjectType, subjectId: input.subjectId, justification },
        now,
      );

      await recordGovernanceEventWithin(
        tx,
        {
          tenantId: tenant.tenantId,
          userId: tenant.userId,
          requestId: tenant.requestId,
          sessionContextId: tenant.sessionContextId,
        },
        {
          action: "governance.decision.recorded",
          outcome: "committed",
          entityId: decisionId,
          metadata: {
            governanceSessionId: sessionId,
            decisionType,
            subjectType,
            subjectId: input.subjectId,
            bootstrap: false,
          },
        },
        now,
      );

      recorded = { decisionId, sessionId };
    });

    if (!recorded) return refused("persistence-unavailable");
    const outcome = recorded as { decisionId: string; sessionId: string };
    return {
      status: "recorded",
      decisionId: outcome.decisionId,
      sessionId: outcome.sessionId,
      decidedAt: now.toISOString(),
    };
  } catch {
    return refused("persistence-unavailable");
  }
}
