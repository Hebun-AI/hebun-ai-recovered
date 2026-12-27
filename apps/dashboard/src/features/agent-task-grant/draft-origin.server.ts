/*
 * agent-task-grant/draft-origin.server.ts — AGENT-TASK-GRANT-1. Where a stored draft's text came from.
 *
 * A draft carries whatever its model call was shown. One written outside a grant may hold text from the
 * organization's wider context, so under a grant a draft travels only when its origin is on record: a person
 * wrote it, or one model call wrote it and that call ran under a task data grant. Everything else, including
 * every draft older than grants, is unverified. Read-only; a failed read throws. Server-only.
 */
import { and, eq, lt, or, sql, type SQLWrapper } from "drizzle-orm";
import type { ControlPlaneDatabase } from "@/db/client.server";
import { messages } from "@/db/schema/conversation";
import { workArtifactRevisions } from "@/db/schema/work-artifact";
import { readTaskGrantOfMessage } from "@/features/governance-audit/task-grant-charges.server";
import type { WorkArtifactRevisionView } from "@/features/work-artifacts/contracts";
import type { TaskGrantRecord } from "./contracts";
import { readTaskGrantById } from "./read-task-grant.server";

/** "person": a person's own text. A record: the grant its model call ran under. Null: not verified. */
export type DraftOrigin = "person" | TaskGrantRecord | null;

type Reader = Pick<ControlPlaneDatabase, "select">;
type Revision = Pick<
  WorkArtifactRevisionView,
  "artifactId" | "revisionNo" | "authoredByActorType" | "authoredByActorId" | "sourceMessageId" | "content"
>;

/** What this one revision's own record says. */
async function recordedOrigin(db: Reader, tenantId: string, revision: Revision): Promise<DraftOrigin> {
  const byPerson = revision.authoredByActorType === "human";
  if (!revision.sourceMessageId) return byPerson ? "person" : null;
  const call = await readTaskGrantOfMessage(db, tenantId, revision.sourceMessageId);
  if (!call) return null;
  const grant = await readTaskGrantById(db, tenantId, call.grantId);
  if (!grant) return null;
  /* An agent's revision is that agent's call and exactly what the call returned. A person may have edited theirs. */
  if (!byPerson && (revision.authoredByActorType !== "agent" || grant.agentId !== revision.authoredByActorId || call.content !== revision.content)) return null;
  return grant;
}

const bare = (text: SQLWrapper) => sql`regexp_replace(${text}, '\\s+', '', 'g')`;

const COMPARISON_LIMIT_MS = 10_000;

/**
 * One comparison at a time in this process: several slow ones together would take every database connection. Each
 * has a time limit, so a stuck one cannot hold the others back; past it the origin is unread and this throws.
 */
let turn: Promise<unknown> = Promise.resolve();
export function readDraftOrigin(
  db: Pick<ControlPlaneDatabase, "transaction">,
  tenantId: string,
  revision: Revision,
  limitMs = COMPARISON_LIMIT_MS,
): Promise<DraftOrigin> {
  const mine = turn.then(async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    /* The database ends a slow statement itself; the timer is for a connection that no longer answers. */
    const silent = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("The draft comparison did not answer.")), limitMs * 2 + 1_000);
    });
    const traced = db.transaction(async (tx) => {
      await tx.execute(sql.raw(`set local statement_timeout = ${Math.trunc(limitMs)}`));
      return traceOrigin(tx, tenantId, revision, Date.now() + limitMs);
    });
    return Promise.race([traced, silent]).finally(() => clearTimeout(timer));
  });
  turn = mine.catch(() => undefined);
  return mine;
}

async function traceOrigin(db: Reader, tenantId: string, revision: Revision, deadline: number): Promise<DraftOrigin> {
  /*
   * Filing a text does not make it a person's. Every earlier revision a person's text may have been edited from,
   * and every stored text it repeats (spacing aside), must be verified too, and so must whatever THOSE rest on.
   * A model text nobody filed counts as well.
   * ponytail: compares against the tenant's stored texts one draft at a time; store a normalized digest when that is slow.
   */
  const inTime = () => {
    if (Date.now() > deadline) throw new Error("The draft comparison took too long.");
  };
  const pending: Revision[] = [revision];
  const seen = new Set<string>();
  for (let next = pending.pop(); next; next = pending.pop()) {
    const key = `${next.artifactId}/${next.revisionNo}`;
    if (seen.has(key)) continue;
    seen.add(key);
    inTime();
    if ((await recordedOrigin(db, tenantId, next)) === null) return null;
    if (next.authoredByActorType !== "human") continue;
    const same = bare(sql`${next.content}::text`);
    pending.push(
      ...(await db
        .select()
        .from(workArtifactRevisions)
        .where(
          and(
            eq(workArtifactRevisions.tenantId, tenantId),
            or(
              and(eq(workArtifactRevisions.artifactId, next.artifactId), lt(workArtifactRevisions.revisionNo, next.revisionNo)),
              sql`${bare(workArtifactRevisions.content)} = ${same}`,
            ),
          ),
        )),
    );
    const repeated = await db
      .select({ id: messages.id })
      .from(messages)
      .where(and(eq(messages.tenantId, tenantId), eq(messages.origin, "model"), sql`${bare(messages.content)} = ${same}`));
    for (const { id } of repeated) {
      inTime();
      if ((await readTaskGrantOfMessage(db, tenantId, id)) === null) return null;
    }
  }
  return recordedOrigin(db, tenantId, revision);
}

/**
 * Whether a draft may be handed back for revision under this grant: written under a grant for the same work
 * item and agent that named nothing this one does not. The grant's records were just resolved again, so what
 * the draft was written from may still be sent.
 */
export function originWithinGrant(
  origin: DraftOrigin,
  current: Pick<TaskGrantRecord, "workItemId" | "agentId" | "roleMandateId" | "inputRefs">,
): boolean {
  if (origin === null || origin === "person") return false;
  return (
    origin.workItemId === current.workItemId &&
    origin.agentId === current.agentId &&
    (origin.roleMandateId === null || origin.roleMandateId === current.roleMandateId) &&
    origin.inputRefs.every((ref) => current.inputRefs.includes(ref))
  );
}
