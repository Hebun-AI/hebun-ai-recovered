/*
 * AGENT-TASK-GRANT-1 — a person's permission for ONE agent to have the external model read NAMED records
 * for ONE work item, for hours, within a call and a cost limit.
 *
 * An append-only lineage of Governance revisions per (tenant, work item, agent), shaped like
 * `standing_agent_task_authorizations`. The highest revision is the one in force; a withdrawal is a new
 * revision. A row is never changed: the migration's trigger refuses UPDATE and DELETE.
 *
 * It names exact versions and holds no text: `input_refs` are `work-artifact/<id>@<revision>` or
 * `knowledge/<version row id>`, and the role is one exact mandate revision. It grants no act.
 */
import { sql } from "drizzle-orm";
import { boolean, check, foreignKey, integer, pgTable, text, timestamp, uniqueIndex, uuid, type AnyPgColumn } from "drizzle-orm/pg-core";
import { tenantColumns } from "./_base";
import { actorTypeEnum } from "./_enums";
import { agents } from "./agent";
import { agentMandates } from "./agent-mandate";
import { decisionRecords, governanceSessions } from "./governance";
import { workItems } from "./work-item";

export const agentTaskDataGrants = pgTable(
  "agent_task_data_grants",
  {
    ...tenantColumns,
    workItemId: uuid("work_item_id").notNull(),
    agentId: uuid("agent_id").notNull(),
    grantRevision: integer("grant_revision").notNull(),
    state: text("state").notNull(),
    includeRole: boolean("include_role").notNull(),
    /** The exact mandate revision whose purpose may be sent. Present exactly when the role is included. */
    roleMandateId: uuid("role_mandate_id"),
    inputRefs: text("input_refs").array().notNull(),
    notBefore: timestamp("not_before", { withTimezone: true }).notNull(),
    notAfter: timestamp("not_after", { withTimezone: true }).notNull(),
    maxCalls: integer("max_calls").notNull(),
    /** Millionths of a US dollar, against each call's worst case. An estimate from list prices, not a bill. */
    maxCostMicroUsd: integer("max_cost_micro_usd").notNull(),
    governanceDecisionId: uuid("governance_decision_id")
      .notNull()
      .references(() => decisionRecords.id, { onDelete: "restrict" }),
    governanceSessionId: uuid("governance_session_id")
      .notNull()
      .references(() => governanceSessions.id, { onDelete: "restrict" }),
    authorizedByActorType: actorTypeEnum("authorized_by_actor_type").notNull(),
    authorizedByActorId: uuid("authorized_by_actor_id").notNull(),
    authorizedAt: timestamp("authorized_at", { withTimezone: true }).notNull(),
    supersedesGrantId: uuid("supersedes_grant_id").references((): AnyPgColumn => agentTaskDataGrants.id),
  },
  (t) => [
    uniqueIndex("agent_task_data_grants_lineage_revision_uq").on(t.tenantId, t.workItemId, t.agentId, t.grantRevision),
    uniqueIndex("agent_task_data_grants_decision_uq").on(t.governanceDecisionId),
    uniqueIndex("agent_task_data_grants_supersedes_uq").on(t.supersedesGrantId).where(sql`${t.supersedesGrantId} is not null`),
    foreignKey({
      name: "agent_task_data_grants_tenant_work_item_fk",
      columns: [t.tenantId, t.workItemId],
      foreignColumns: [workItems.tenantId, workItems.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "agent_task_data_grants_tenant_agent_fk",
      columns: [t.tenantId, t.agentId],
      foreignColumns: [agents.tenantId, agents.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "agent_task_data_grants_tenant_role_mandate_fk",
      columns: [t.tenantId, t.roleMandateId],
      foreignColumns: [agentMandates.tenantId, agentMandates.id],
    }).onDelete("restrict"),
    check("agent_task_data_grants_state_chk", sql`${t.state} in ('active', 'withdrawn')`),
    check("agent_task_data_grants_human_authorizer_chk", sql`${t.authorizedByActorType} = 'human'`),
    check("agent_task_data_grants_revision_chk", sql`${t.grantRevision} >= 1`),
    check("agent_task_data_grants_lineage_chk", sql`(${t.grantRevision} = 1) = (${t.supersedesGrantId} is null)`),
    check("agent_task_data_grants_supersedes_not_self_chk", sql`${t.supersedesGrantId} is null or ${t.supersedesGrantId} <> ${t.id}`),
    check("agent_task_data_grants_first_revision_active_chk", sql`${t.grantRevision} > 1 or ${t.state} = 'active'`),
    check("agent_task_data_grants_role_chk", sql`${t.includeRole} = (${t.roleMandateId} is not null)`),
    check("agent_task_data_grants_inputs_chk", sql`cardinality(${t.inputRefs}) <= 5 and array_position(${t.inputRefs}, null) is null`),
    check("agent_task_data_grants_window_chk", sql`${t.notAfter} > ${t.notBefore} and ${t.notAfter} <= ${t.notBefore} + interval '24 hours'`),
    check("agent_task_data_grants_limits_chk", sql`${t.maxCalls} between 1 and 10 and ${t.maxCostMicroUsd} between 1 and 1000000`),
  ],
);
