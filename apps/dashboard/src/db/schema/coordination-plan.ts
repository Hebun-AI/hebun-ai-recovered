/*
 * HEBY-COORDINATOR-1 — one goal a person gave Heby, and the ordered tasks they approved for it.
 *
 * A plan is written once, in the transaction that opens its work items, when a person holding Governance
 * authority approves it. Neither table is changed afterwards: the migration's trigger refuses UPDATE, DELETE
 * and TRUNCATE. Where a plan STANDS is never stored; it is read from the work items, the drafts and the task
 * permissions, which stay the only authorities on that.
 *
 * It grants nothing. Every task still needs its own permission (`agent_task_data_grants`) and acceptance.
 */
import { sql } from "drizzle-orm";
import { check, foreignKey, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { tenantColumns } from "./_base";
import { actorTypeEnum } from "./_enums";
import { agents } from "./agent";
import { workItems } from "./work-item";

export const coordinationPlans = pgTable(
  "coordination_plans",
  {
    ...tenantColumns,
    /** Minted with the proposal the person saw: approving the same proposal twice records one plan. */
    requestKey: uuid("request_key").notNull(),
    /** The person's own words. */
    goal: text("goal").notNull(),
    approvedByActorType: actorTypeEnum("approved_by_actor_type").notNull(),
    approvedByActorId: uuid("approved_by_actor_id").notNull(),
    approvedAt: timestamp("approved_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex("coordination_plans_tenant_id_uq").on(t.tenantId, t.id),
    uniqueIndex("coordination_plans_tenant_request_uq").on(t.tenantId, t.requestKey),
    index("coordination_plans_tenant_approved_idx").on(t.tenantId, t.approvedAt),
    check("coordination_plans_human_approver_chk", sql`${t.approvedByActorType} = 'human'`),
    check("coordination_plans_goal_chk", sql`char_length(${t.goal}) between 1 and 1500`),
  ],
);

export const coordinationPlanSteps = pgTable(
  "coordination_plan_steps",
  {
    ...tenantColumns,
    planId: uuid("plan_id").notNull(),
    stepNo: integer("step_no").notNull(),
    workItemId: uuid("work_item_id").notNull(),
    /** Who the person chose. Responsibility is asked again before anything is permitted or sent. */
    agentId: uuid("agent_id").notNull(),
    /**
     * What the agent is told, approved word for word. Written from the person's goal, never read from the Work
     * register: a register title may not leave as the person's conversation, these words may.
     */
    title: text("title").notNull(),
    instruction: text("instruction").notNull(),
    artifactType: text("artifact_type").notNull(),
    intendedDestination: text("intended_destination"),
    /** Earlier steps of the same plan whose accepted drafts this one is meant to read. */
    usesSteps: integer("uses_steps").array().notNull(),
  },
  (t) => [
    uniqueIndex("coordination_plan_steps_plan_step_uq").on(t.tenantId, t.planId, t.stepNo),
    uniqueIndex("coordination_plan_steps_work_item_uq").on(t.tenantId, t.workItemId),
    foreignKey({
      name: "coordination_plan_steps_tenant_plan_fk",
      columns: [t.tenantId, t.planId],
      foreignColumns: [coordinationPlans.tenantId, coordinationPlans.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "coordination_plan_steps_tenant_work_item_fk",
      columns: [t.tenantId, t.workItemId],
      foreignColumns: [workItems.tenantId, workItems.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "coordination_plan_steps_tenant_agent_fk",
      columns: [t.tenantId, t.agentId],
      foreignColumns: [agents.tenantId, agents.id],
    }).onDelete("restrict"),
    check("coordination_plan_steps_step_no_chk", sql`${t.stepNo} between 1 and 6`),
    check("coordination_plan_steps_title_chk", sql`char_length(${t.title}) between 1 and 120`),
    check("coordination_plan_steps_instruction_chk", sql`char_length(${t.instruction}) between 1 and 600`),
    check("coordination_plan_steps_artifact_type_chk", sql`${t.artifactType} in ('operational-plan', 'message-draft', 'content-draft')`),
    check(
      "coordination_plan_steps_destination_chk",
      sql`(${t.artifactType} = 'content-draft') = (${t.intendedDestination} is not null) and (${t.intendedDestination} is null or ${t.intendedDestination} in ('instagram', 'tiktok', 'youtube'))`,
    ),
    /* An order without a circle: a step reads only what comes before it. */
    check(
      "coordination_plan_steps_uses_chk",
      sql`cardinality(${t.usesSteps}) <= 5 and array_position(${t.usesSteps}, null) is null and ${t.stepNo} > all (${t.usesSteps}) and 1 <= all (${t.usesSteps})`,
    ),
  ],
);
