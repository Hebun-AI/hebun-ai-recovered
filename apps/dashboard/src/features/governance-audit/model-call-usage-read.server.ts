/*
 * governance-audit/model-call-usage-read.server.ts — THE ONE DEFINITION of "a recorded model call" (TD-11).
 *
 * SQL fragments only: it opens no database, executes nothing and writes nothing. The tenant usage
 * seam and the platform admin reader both select from these, so there is one computation.
 *
 * A call is recorded in up to two places, and is counted once:
 *   1. its usage row in the audit sink — every live call since TD-11;
 *   2. for calls older than that, the assistant message or the origination invocation that kept its
 *      tokens. Either is used ONLY when no usage row carries the same tenant and correlation.
 *
 * An authorized call with neither is not guessed at. `unrecordedModelCalls` counts it, so a surface
 * can say "not measured" instead of a silent zero.
 */
import { sql, type SQL } from "drizzle-orm";
import { auditLog } from "@/db/schema/audit-log";
import { REAL_PROVIDER_TRANSPORT } from "@/features/heby-provider-ops/usage-contracts";
import { EXTERNAL_AI_DISCLOSURE_AUTHORIZED } from "./external-ai-disclosure-audit.server";
import { MODEL_CALL_USAGE_RECORDED } from "./model-call-usage-audit.server";

const scoped = (table: "u" | "m" | "o" | "a", tenantId: string | null): SQL =>
  tenantId === null ? sql`true` : sql`${sql.identifier(table)}."tenant_id" = ${tenantId}`;

type CountKey = "inputTokens" | "outputTokens" | "cacheWriteTokens" | "cacheReadTokens" | "webSearches";
const meta = (key: CountKey): SQL => sql.raw(`(u."metadata"->>'${key}')::bigint`);

/** Every recorded call, `not-sent` included. `entity_id` is the call's own identity. */
function allRecordedCalls(tenantId: string | null): SQL {
  const noUsageRow = (table: "m" | "o", correlation: SQL) => sql`not exists (
    select 1 from ${auditLog} u
    where u."tenant_id" = ${sql.identifier(table)}."tenant_id"
      and u."action" = ${MODEL_CALL_USAGE_RECORDED}
      and u."correlation_id" = ${correlation})`;
  return sql`
    select distinct on (u."entity_id")
      u."tenant_id", u."correlation_id", u."occurred_at" as "created_at",
      u."metadata"->>'provider' as "provider", u."metadata"->>'modelId' as "model",
      u."metadata"->>'purpose' as "purpose", u."metadata"->>'outcome' as "outcome",
      ${meta("inputTokens")} as "input_tokens", ${meta("outputTokens")} as "output_tokens",
      ${meta("cacheWriteTokens")} as "cache_write_tokens", ${meta("cacheReadTokens")} as "cache_read_tokens",
      ${meta("webSearches")} as "searches"
    from ${auditLog} u
    where u."action" = ${MODEL_CALL_USAGE_RECORDED} and ${scoped("u", tenantId)}
    union all
    /* T2A-RESUME-1 — a kept draft that is checked again answers twice with the one call it cost. */
    (select distinct on (m."tenant_id", coalesce(m."correlation_id", m."id"::text)) m."tenant_id", m."correlation_id", m."created_at", m."provider", m."model",
      'assistance', 'answered', m."input_tokens"::bigint, m."output_tokens"::bigint, null::bigint, null::bigint, null::bigint
    from "messages" m
    where m."transport" = ${REAL_PROVIDER_TRANSPORT} and ${scoped("m", tenantId)}
      and ${noUsageRow("m", sql`m."correlation_id"`)}
    order by m."tenant_id", coalesce(m."correlation_id", m."id"::text), m."created_at")
    union all
    select o."tenant_id", o."id"::text, o."created_at", o."provider", o."model",
      'agent-origination', 'answered', o."input_tokens"::bigint, o."output_tokens"::bigint, null::bigint, null::bigint, null::bigint
    from "heby_origination_invocations" o
    where o."transport" = ${REAL_PROVIDER_TRANSPORT} and o."provider" is not null and ${scoped("o", tenantId)}
      and ${noUsageRow("o", sql`o."id"::text`)}`;
}

/** The calls that may have reached the provider. `null` is every tenant: the platform admin reader only. */
export function recordedModelCalls(tenantId: string | null): SQL {
  return sql`(select * from (${allRecordedCalls(tenantId)}) every_call where "outcome" <> 'not-sent') "calls"`;
}

/** One row, one column `"unrecordedCalls"`: calls this tenant's records allowed out that left no usage. */
export function unrecordedModelCalls(tenantId: string): SQL {
  return sql`
    select coalesce(sum(greatest(0, allowed."n" - coalesce(kept."n", 0))), 0) as "unrecordedCalls"
    from (
      select a."correlation_id", count(*) as "n" from ${auditLog} a
      where a."action" = ${EXTERNAL_AI_DISCLOSURE_AUTHORIZED} and ${scoped("a", tenantId)}
      group by a."correlation_id"
    ) allowed
    left join (
      select "correlation_id", count(*) as "n" from (${allRecordedCalls(tenantId)}) every_call group by "correlation_id"
    ) kept on kept."correlation_id" = allowed."correlation_id"`;
}
