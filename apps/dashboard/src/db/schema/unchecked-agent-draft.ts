/*
 * T2A-RESUME-1 — an agent's draft that was paid for and not yet checked, kept for at most 24 hours so that asking
 * again checks it instead of paying for a new one.
 *
 * It is not a draft anybody can read: the text is ciphertext, and the row names only the work, the agent and, for a
 * revision, the draft being revised. One row per slot, so two requests can never hold two. It is DELETED when the
 * draft is filed, when its check finds a claimed act, when what it was written from changed and when its time is over.
 */
import { sql } from "drizzle-orm";
import { check, foreignKey, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { agents } from "./agent";
import { companies } from "./company";
import { workArtifacts } from "./work-artifact";
import { workItems } from "./work-item";

export const uncheckedAgentDrafts = pgTable(
  "unchecked_agent_drafts",
  {
    /** Chosen by the writer: the ciphertext is bound to it. */
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    workItemId: uuid("work_item_id").notNull(),
    agentId: uuid("agent_id").notNull(),
    /** The draft being revised; null for a new one. */
    artifactId: uuid("artifact_id"),
    ciphertext: text("ciphertext").notNull(),
    iv: text("iv").notNull(),
    authTag: text("auth_tag").notNull(),
    keyId: text("key_id").notNull(),
    algorithm: text("algorithm").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex("unchecked_agent_drafts_new_uq").on(t.tenantId, t.workItemId, t.agentId).where(sql`${t.artifactId} is null`),
    uniqueIndex("unchecked_agent_drafts_revision_uq").on(t.tenantId, t.workItemId, t.agentId, t.artifactId).where(sql`${t.artifactId} is not null`),
    index("unchecked_agent_drafts_expires_idx").on(t.expiresAt),
    /* A temporary copy never stands in the way of removing what it belongs to. */
    foreignKey({
      name: "unchecked_agent_drafts_tenant_work_item_fk",
      columns: [t.tenantId, t.workItemId],
      foreignColumns: [workItems.tenantId, workItems.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "unchecked_agent_drafts_tenant_agent_fk",
      columns: [t.tenantId, t.agentId],
      foreignColumns: [agents.tenantId, agents.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "unchecked_agent_drafts_tenant_artifact_fk",
      columns: [t.tenantId, t.artifactId],
      foreignColumns: [workArtifacts.tenantId, workArtifacts.id],
    }).onDelete("cascade"),
    check("unchecked_agent_drafts_algorithm_chk", sql`${t.algorithm} = 'aes-256-gcm'`),
    check("unchecked_agent_drafts_lifetime_chk", sql`${t.expiresAt} > ${t.createdAt} and ${t.expiresAt} <= ${t.createdAt} + interval '24 hours'`),
  ],
);
