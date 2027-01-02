/*
 * AGENT-REVOCATION-1 — what a suspended agent would regain by coming back.
 *
 * Suspension blocks a task permission and a standing schedule at USE without ending them, exactly as it does a
 * permit and an envelope. So reactivation asks here first: while one a person gave before still stands, the
 * agent stays suspended, and a person ends it or lets it expire. Read INSIDE the reactivating transaction,
 * which holds the agent row `FOR UPDATE`; the writers of these authorities hold it `FOR SHARE`, so none can
 * appear unseen. Reads only.
 */
import { and, eq, sql, type SQLWrapper } from "drizzle-orm";
import { agents } from "@/db/schema/agent";
import type { ControlPlaneDatabase } from "@/db/client.server";
import { AGENT_LIFECYCLE_SUBJECT_TYPE, AGENT_SUSPENSION_DECISION_TYPE } from "./contracts";
import { readDurableAgentLivenessForShareWithin } from "./read-durable-agent-identity.server";

const found = async (tx: ControlPlaneDatabase, query: ReturnType<typeof sql>): Promise<boolean> =>
  (await tx.execute(query)).rows.length > 0;

/**
 * Did a person stop this agent at or after `since`? The suspension's own Governance decision answers, so work
 * that only carries the time it was asked for is still bound to the service it was asked for in.
 */
export const agentStoppedSince = (tenantId: SQLWrapper | string, agentId: SQLWrapper | string, since: SQLWrapper) =>
  sql`exists (select 1 from decision_records stop
        where stop.tenant_id = ${tenantId} and stop.subject_type = ${AGENT_LIFECYCLE_SUBJECT_TYPE} and stop.subject_id = ${agentId}
          and stop.decision_type = ${AGENT_SUSPENSION_DECISION_TYPE} and stop.decided_at >= ${since})`;

/** Was this agent given another mandate, or none, after `since`? Work from before it is not worked out under it. */
export const agentMandateChangedSince = (tenantId: SQLWrapper | string, agentId: SQLWrapper | string, since: SQLWrapper) =>
  sql`exists (select 1 from agent_mandates later
        where later.tenant_id = ${tenantId} and later.agent_id = ${agentId} and later.created_at > ${since})`;

/** Was the agent stopped, or given another mandate, after a permit issued to it at `issuedAt`? */
export const permitOutlivedAgent = (tenantId: SQLWrapper, agentId: SQLWrapper, issuedAt: SQLWrapper) =>
  sql`(${agentStoppedSince(tenantId, agentId, issuedAt)} or ${agentMandateChangedSince(tenantId, agentId, issuedAt)})`;

/**
 * Was the agent behind this request stopped, or given another mandate, after its permit was issued? The permit was
 * given for the agent as it stood then, and nothing revives it: the act needs a new proposal and a new decision.
 */
export function permitOutlivedItsAgentWithin(tx: ControlPlaneDatabase, tenantId: string, actionRequestId: string): Promise<boolean> {
  return found(
    tx,
    sql`select 1 from action_permits p join heby_action_requests r on r.tenant_id = p.tenant_id and r.id = p.action_request_id
          where r.tenant_id = ${tenantId} and r.id = ${actionRequestId} and r.proposed_by_actor_type = 'agent'
            and ${permitOutlivedAgent(sql`r.tenant_id`, sql`r.proposed_by_actor_id`, sql`p.issued_at`)}`,
  );
}

/** The service version and mandate an agent has now, as one value to compare later. `null`: no such agent. */
export async function agentAuthorityMark(db: ControlPlaneDatabase, tenantId: string, agentId: string): Promise<string | null> {
  const [now] = await db
    .select({ version: agents.version, mandate: sql<number>`coalesce((select max(m.mandate_revision) from agent_mandates m where m.tenant_id = ${tenantId} and m.agent_id = ${agentId}), 0)` })
    .from(agents)
    .where(and(eq(agents.tenantId, tenantId), eq(agents.id, agentId)));
  return now ? `${now.version}:${now.mandate}` : null;
}

/**
 * May the agent named by a recorded media attempt still have it sent or filed? In service, held under share
 * lock, and not stopped since the attempt was asked for.
 */
export async function mediaAttemptStillServedWithin(tx: ControlPlaneDatabase, tenantId: string, agentId: string, invocationId: string): Promise<boolean> {
  return (
    (await readDurableAgentLivenessForShareWithin(tx, tenantId, agentId)) === "in-service" &&
    !(await found(
      tx,
      sql`select 1 from media_generation_invocations m where m.tenant_id = ${tenantId} and m.id = ${invocationId}
            and ${agentStoppedSince(sql`m.tenant_id`, sql`m.agent_id`, sql`m.requested_at`)}`,
    ))
  );
}

/** A permission not withdrawn and not yet over. One that has not STARTED counts: it would start by itself. */
export function hasOpenTaskPermissionWithin(tx: ControlPlaneDatabase, tenantId: string, agentId: string): Promise<boolean> {
  return found(
    tx,
    sql`select 1 from (
          select distinct on (work_item_id) state, not_after from agent_task_data_grants
          where tenant_id = ${tenantId} and agent_id = ${agentId}
          order by work_item_id, grant_revision desc
        ) latest where state = 'active' and not_after > now() limit 1`,
  );
}

/** The agent named by a weekly task or a standing research authorization that is in force. */
export function hasStandingWorkWithin(tx: ControlPlaneDatabase, tenantId: string, agentId: string): Promise<boolean> {
  return found(
    tx,
    sql`select 1 from (
          (select distinct on (template) agent_id, state::text as state from standing_agent_task_authorizations
            where tenant_id = ${tenantId} order by template, authorization_revision desc)
          union all
          (select agent_id, state::text as state from standing_research_authorizations
            where tenant_id = ${tenantId} order by authorization_revision desc limit 1)
        ) effective where state = 'active' and agent_id = ${agentId} limit 1`,
  );
}
