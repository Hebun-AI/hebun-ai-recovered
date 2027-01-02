/*
 * task-list/read-tasks.server.ts — EXPERIENCE-2 T2a. The Tasks screen in ONE statement: the work item, its plan step, its
 * permission, its draft and its last failure, filtered, ordered and cut into pages by the database.
 *
 * It owns nothing and stores nothing. Each part is the record of the authority that wrote it, and where a task stands follows
 * the same rule as `workStandingOf`, which the tests compare it with. One statement is one snapshot: counts and rows agree.
 *
 * Every table is read by the signed-in person's own organization, in its own predicate, and every join repeats it: an id of
 * another organization answers nothing, and no name of it can appear. A person who may not decide about agents' work is refused,
 * as the package and the plan refuse them.
 *
 * ponytail: every task of the organization is placed before the page is cut, because the filter and the order need its state.
 * Measured in the test at 2,000 tasks; store the state when an organization outgrows that.
 *
 * Server-only.
 */
import { sql, type SQL } from "drizzle-orm";
import { getControlPlaneDb } from "@/db/client.server";
import { authorityOf, type TaskGrantDeps } from "@/features/agent-task-grant/agent-task-grant.server";
import type { TenantContext } from "@/features/auth/tenant/tenant-context";
import { AGENT_DRAFT_CHECKED } from "@/features/governance-audit/draft-check-audit.server";
import { EXTERNAL_AI_DISCLOSURE_AUTHORIZED } from "@/features/governance-audit/external-ai-disclosure-audit.server";
import { MODEL_CALL_USAGE_RECORDED } from "@/features/governance-audit/model-call-usage-audit.server";
import { isUuid } from "@/features/heby-coordination/contracts";
import { ARTIFACT_REVIEW_ACCEPTED_OUTCOME, ARTIFACT_REVIEW_REJECTED_OUTCOME, ARTIFACT_REVIEW_SUBJECT_TYPE } from "@/features/work-artifact-review/contracts";
import { TASK_SORTS, TASK_STATES, TASKS_PER_PAGE, type TaskListInput, type TaskListRead, type TaskRow, type TaskSort, type TaskState } from "./contracts";

const MAX_PAGE = 10_000;

interface Asked {
  readonly states: readonly TaskState[];
  readonly agentId: string | null;
  readonly planId: string | null;
  readonly sort: TaskSort;
  readonly page: number;
}

/** Null when any part is not one of the closed values: a filter nobody understands is not "no filter". */
function parse(input: TaskListInput): Asked | null {
  const { states = [], agentId = null, planId = null, sort = "attention", page = 1 } = input ?? {};
  if (!Array.isArray(states) || states.length > TASK_STATES.length || !states.every((state) => (TASK_STATES as readonly unknown[]).includes(state))) return null;
  for (const id of [agentId, planId]) if (id !== null && !isUuid(id)) return null;
  if (!(TASK_SORTS as readonly unknown[]).includes(sort)) return null;
  if (typeof page !== "number" || !Number.isInteger(page) || page < 1 || page > MAX_PAGE) return null;
  return { states: states as TaskState[], agentId: agentId as string | null, planId: planId as string | null, sort: sort as TaskSort, page };
}

const ORDER: Readonly<Record<TaskSort, SQL>> = {
  attention: sql`array_position(${sql.raw(`array['${TASK_STATES.join("','")}']`)}, state), last_activity desc, id`,
  newest: sql`created_at desc, id`,
  activity: sql`last_activity desc, id`,
};

function statement(tenantId: string, asked: Asked): SQL {
  const t = sql`${tenantId}::uuid`;
  const grantId = sql`(a.metadata->'taskGrant'->>'grantId')`;
  return sql`
    with permits as (
      select distinct on (g.work_item_id, g.agent_id) g.id, g.work_item_id, g.agent_id, g.not_after, g.max_calls, g.max_cost_micro_usd, g.authorized_at,
        case when g.state <> 'active' then 'withdrawn' when now() < g.not_before then 'not-started' when now() >= g.not_after then 'expired' else 'in-force' end as standing
      from agent_task_data_grants g where g.tenant_id = ${t}
      order by g.work_item_id, g.agent_id, g.grant_revision desc
    ), written as (
      select distinct ${grantId} as grant_id, a.metadata->'taskGrant'->>'workItemId' as work_item_id, r.artifact_id
      from audit_log a
      join messages m on m.tenant_id = ${t} and m.correlation_id = a.correlation_id and m.origin = 'model'
      join work_artifact_revisions r on r.tenant_id = ${t} and r.source_message_id = m.id
      where a.tenant_id = ${t} and a.action = ${EXTERNAL_AI_DISCLOSURE_AUTHORIZED} and ${grantId} is not null
    ), linked as (
      select e.work_item_id, e.work_artifact_id as artifact_id from work_evidence_references e
      where e.tenant_id = ${t} and e.withdrawn_at is null and e.work_artifact_id is not null
      union select w.work_item_id::uuid, w.artifact_id from written w
    ), drafts as (
      select l.work_item_id, f.id, f.title, f.artifact_type, r.revision_no, r.authored_by_actor_type as author, r.authored_by_actor_id as author_id, r.created_at,
        case when review.outcome is null then 'awaiting-review' when review.outcome = ${ARTIFACT_REVIEW_ACCEPTED_OUTCOME} then 'accepted'
          when review.outcome = ${ARTIFACT_REVIEW_REJECTED_OUTCOME} then 'changes-requested' else 'unknown' end as review
      from linked l
      join work_artifacts f on f.tenant_id = ${t} and f.id = l.artifact_id and f.artifact_lifecycle_status <> 'retired'
      join work_artifact_revisions r on r.tenant_id = ${t} and r.artifact_id = f.id and r.revision_no = f.current_revision
      left join lateral (
        select d.outcome from decision_records d
        where d.tenant_id = ${t} and d.subject_type = ${ARTIFACT_REVIEW_SUBJECT_TYPE} and d.subject_id = r.id
        order by d.decided_at desc limit 1
      ) review on true
    ), last_event as (
      select distinct on (${grantId}) ${grantId} as grant_id, a.occurred_at, a.metadata->'codes' as codes,
        case when a.action = ${MODEL_CALL_USAGE_RECORDED} then case when a.metadata->>'outcome' = 'answered' then null else 'call-failed' end
          when a.metadata->>'outcome' = 'filed' then null
          when a.metadata->'codes' ? 'check-unanswered' then 'check-unanswered' else 'draft-refused' end as failure
      from audit_log a
      where a.tenant_id = ${t} and a.action in (${MODEL_CALL_USAGE_RECORDED}, ${AGENT_DRAFT_CHECKED}) and ${grantId} is not null
      order by ${grantId}, a.occurred_at desc, (a.action = ${AGENT_DRAFT_CHECKED}) desc
    ), placed as (
      select w.id, w.title, w.declared_state, w.created_at, step.plan_id, step.step_no, step.agent_id as step_agent,
        greatest(w.updated_at, permit.latest, draft.latest) as last_activity,
        case
          when w.lifecycle_status <> 'active' or w.declared_state = 'complete' then 'closed'
          when draft.waiting then 'needs-you'
          when permit.failed then 'failed'
          when permit.running then 'started'
          when draft.latest is not null then 'done'
          when permit.latest is not null then 'stopped'
          else 'not-started'
        end as state
      from work_items w
      left join coordination_plan_steps step on step.tenant_id = ${t} and step.work_item_id = w.id
      left join lateral (
        select bool_or(d.review <> 'accepted') as waiting, max(d.created_at) as latest from drafts d where d.work_item_id = w.id
      ) draft on true
      left join lateral (
        select max(p.authorized_at) as latest, bool_or(open.it) as running, bool_or(open.it and e.failure is not null) as failed
        from permits p
        left join last_event e on e.grant_id = p.id::text
        cross join lateral (
          select p.standing = 'in-force' and not exists (
            select 1 from written made join drafts d on d.id = made.artifact_id and d.work_item_id = w.id where made.grant_id = p.id::text
          ) as it
        ) open
        where p.work_item_id = w.id
      ) permit on true
      where w.tenant_id = ${t}
        and (${asked.planId}::uuid is null or step.plan_id = ${asked.planId}::uuid)
        and (${asked.agentId}::uuid is null or step.agent_id = ${asked.agentId}::uuid
          or exists (select 1 from permits p where p.work_item_id = w.id and p.agent_id = ${asked.agentId}::uuid)
          or exists (select 1 from drafts d where d.work_item_id = w.id and d.author = 'agent' and d.author_id = ${asked.agentId}::uuid))
    ), page as (
      select *, row_number() over (order by ${ORDER[asked.sort]}) as place from placed
      where ${asked.states.length === 0 ? sql`true` : sql`state in ${asked.states}`}
      order by place limit ${TASKS_PER_PAGE} offset ${(asked.page - 1) * TASKS_PER_PAGE}
    )
    select
      (select coalesce(jsonb_object_agg(c.state, c.n), '{}') from (select state, count(*)::int as n from placed group by state) c) as counts,
      (select coalesce(jsonb_agg(jsonb_build_object(
        'workItemId', p.id, 'title', p.title, 'state', p.state, 'declaredState', p.declared_state, 'recordedAt', p.created_at, 'lastActivityAt', p.last_activity,
        'agent', (select jsonb_build_object('agentId', who.id, 'name', ag.name)
          from (select coalesce(p.step_agent, permission.agent_id, case when draft.author = 'agent' then draft.author_id end) as id) who
          left join agents ag on ag.tenant_id = ${t} and ag.id = who.id where who.id is not null),
        'step', (select jsonb_build_object('planId', c.id, 'goal', c.goal, 'stepNo', p.step_no,
            'steps', (select count(*) from coordination_plan_steps s where s.tenant_id = ${t} and s.plan_id = c.id))
          from coordination_plans c where c.tenant_id = ${t} and c.id = p.plan_id),
        'permission', case when permission.id is not null then jsonb_build_object('agentId', permission.agent_id, 'standing', permission.standing, 'notAfter', permission.not_after,
            'calls', spent.calls, 'maxCalls', permission.max_calls, 'reservedMicroUsd', spent.reserved, 'maxCostMicroUsd', permission.max_cost_micro_usd) end,
        'draft', case when draft.id is not null then jsonb_build_object('artifactId', draft.id, 'title', draft.title, 'artifactType', draft.artifact_type, 'revisionNo', draft.revision_no,
            'author', case when draft.author = 'agent' then 'agent' else 'human' end, 'review', draft.review,
            'delivers', (select a.metadata->>'delivers' from audit_log a where a.tenant_id = ${t} and a.action = ${AGENT_DRAFT_CHECKED}
              and a.metadata->>'artifactId' = draft.id::text and a.metadata->>'revisionNo' = draft.revision_no::text order by a.occurred_at desc limit 1)) end,
        'error', case when event.failure is not null then jsonb_build_object('kind', event.failure, 'codes', coalesce(event.codes, '[]'), 'at', event.occurred_at) end
      ) order by p.place), '[]')
      from page p
      left join lateral (select * from permits g where g.work_item_id = p.id order by (g.standing = 'in-force') desc, g.authorized_at desc limit 1) permission on true
      left join lateral (select * from drafts d where d.work_item_id = p.id order by (d.review <> 'accepted') desc, d.created_at desc limit 1) draft on true
      left join last_event event on event.grant_id = permission.id::text
      left join lateral (
        select count(*)::int as calls, coalesce(sum((a.metadata->'taskGrant'->>'reservedCostMicroUsd')::bigint), 0) as reserved
        from audit_log a where a.tenant_id = ${t} and a.action = ${EXTERNAL_AI_DISCLOSURE_AUTHORIZED} and ${grantId} = permission.id::text
      ) spent on true
      ) as tasks`;
}

export async function readTasks(tenant: TenantContext | null, input: TaskListInput = {}, deps: Pick<TaskGrantDeps, "getDb" | "resolveAuthority"> = {}): Promise<TaskListRead> {
  if (typeof window !== "undefined") throw new Error("The task list is server-only.");
  if (!tenant?.tenantId || !tenant.userId) return { status: "refused", reason: "unauthenticated" };
  const asked = parse(input);
  if (!asked) return { status: "refused", reason: "invalid-request" };
  try {
    if (!(await authorityOf(tenant, deps)).authorized) return { status: "refused", reason: "not-authorized" };
    const db = (deps.getDb ?? getControlPlaneDb)();
    if (!db) return { status: "unavailable" };
    const { rows } = (await db.execute(statement(tenant.tenantId, asked))) as unknown as { rows: readonly { readonly counts: Partial<Record<TaskState, number>>; readonly tasks: readonly TaskRow[] }[] };
    const counts = Object.fromEntries(TASK_STATES.map((state) => [state, rows[0]!.counts[state] ?? 0])) as Record<TaskState, number>;
    const total = TASK_STATES.filter((state) => asked.states.length === 0 || asked.states.includes(state)).reduce((sum, state) => sum + counts[state], 0);
    return { status: "read", tasks: rows[0]!.tasks, counts, total, page: asked.page, pages: Math.max(1, Math.ceil(total / TASKS_PER_PAGE)) };
  } catch {
    return { status: "unavailable" };
  }
}
