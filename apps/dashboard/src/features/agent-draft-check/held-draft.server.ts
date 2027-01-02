/*
 * agent-draft-check/held-draft.server.ts — T2A-RESUME-1. Keeps a paid draft while its check is open.
 *
 * WHY. A draft lived only in memory until its check answered. A server that stopped in between, or a check that gave no
 * answer, lost it, and asking again paid for a new one. It is now kept, sealed, from right before the check until the
 * draft is filed or refused, at most 24 hours.
 *
 * WHO MAY READ IT. The preparation seam alone, to check it. No screen, source, memory, publication or other agent reads
 * this table, and nothing here returns the text to a caller outside that seam.
 *
 * WHEN IT IS USED AGAIN. Only when everything it was written from is the same: person, agent, its service and mandate,
 * permission, the organization's data-use decision, model, instructions, task words, records, work item and the revision
 * being revised. All of it is the additional authenticated data of the cipher, so a draft whose basis changed does not
 * open. It is then deleted, never repaired.
 *
 * THE KEY is derived per organization from the key the deployment already holds for provider credentials, so a row moved
 * to another organization does not open there, and this needs no new secret. Without a key nothing is kept.
 *
 * Server-only.
 */
import { createHash, hkdfSync, randomUUID } from "node:crypto";
import { and, eq, isNull, lte, sql } from "drizzle-orm";
import { getControlPlaneDb, type ControlPlaneDatabase } from "@/db/client.server";
import { uncheckedAgentDrafts } from "@/db/schema/unchecked-agent-draft";
import { workItems } from "@/db/schema/work-item";
import type { TaskGrantRef } from "@/features/agent-task-grant/contracts";
import { grantStillStandsWithin } from "@/features/agent-task-grant/read-task-grant.server";
import { authorizeExternalAiDisclosure, type ExternalAiDisclosureDeclaration } from "@/features/external-ai-data-use/authorize-external-ai-disclosure.server";
import { resolveModelConnectivityConfig } from "@/features/heby-model/model-connectivity-environment.server";
import type { ModelGenerationRequest, ModelGenerationResult } from "@/features/heby-runtime/contracts";
import { createEncryptionKey, openSecret, sealSecret, SECRET_KEY_BYTES, type EncryptionKey, type SealedSecret } from "@/features/secret-encryption/authenticated-encryption.server";
import { resolveIntegrationEncryptionKeys } from "@/features/secret-encryption/key-registry.server";

const PURPOSE = "hebun/unchecked-agent-draft/v1";

type Env = Readonly<Record<string, string | undefined>>;
type Writer = Pick<ControlPlaneDatabase, "delete">;

/** What the draft is for. Named by the server seam; `facts` is what else the draft was written from. */
export interface DraftSlot {
  readonly tenantId: string;
  readonly grant: TaskGrantRef;
  readonly artifactId: string | null;
  readonly facts: unknown;
  /** Calls the permission has left, as read before this run. */
  readonly callsLeft: number;
}

/** The request the draft answers, as the answer flow built it. */
export interface DraftBasis {
  readonly request: ModelGenerationRequest;
  readonly disclosure: ExternalAiDisclosureDeclaration;
  /** The tenant's own provider account when its key sends; absent for the platform's. */
  readonly accountRef?: string;
}

export type HeldDraftRead =
  | { readonly status: "held"; readonly result: ModelGenerationResult }
  /** Nothing usable is kept: a new draft may be paid for. */
  | { readonly status: "none" }
  /** Nothing usable is kept, and the permission cannot pay for a draft AND its check. Nothing is asked. */
  | { readonly status: "check-not-affordable" }
  /** What is kept could not be read, so paying again might be paying twice. Nothing is asked. */
  | { readonly status: "unavailable" };

export interface HeldDraft {
  take(basis: DraftBasis): Promise<HeldDraftRead>;
  /** Right before the check is asked. `refused`: another run holds this slot or the permission ended, so this one stops. */
  keep(result: ModelGenerationResult): Promise<"kept" | "not-kept" | "refused">;
  /** Inside the filing transaction. False: this run's draft is no longer there, so nothing may be filed from it. */
  useWithin(tx: Writer): Promise<boolean>;
  erase(): Promise<void>;
}

function tenantKey(key: EncryptionKey, tenantId: string): EncryptionKey {
  return createEncryptionKey(key.keyId, Buffer.from(hkdfSync("sha256", key.material, tenantId, PURPOSE, SECRET_KEY_BYTES)));
}

const aadOf = (tenantId: string, rowId: string, basis: string) => Buffer.from(JSON.stringify([PURPOSE, tenantId, rowId, basis]), "utf8");

/** Deletes every draft whose time is over, in every organization. How many, or null when it could not. Never throws. */
export async function eraseExpiredDrafts(deps: { readonly getDb?: () => ControlPlaneDatabase | null } = {}): Promise<number | null> {
  if (typeof window !== "undefined") throw new Error("Held drafts are server-only.");
  try {
    const db = (deps.getDb ?? getControlPlaneDb)()!;
    return (await db.delete(uncheckedAgentDrafts).where(lte(uncheckedAgentDrafts.expiresAt, sql`now()`)).returning({ id: uncheckedAgentDrafts.id })).length;
  } catch {
    return null;
  }
}

export function warnDraftsNotErased(): void {
  console.warn(JSON.stringify({ event: "expired-drafts-not-erased" }));
}

/** A permission that changed takes every draft written under it along, in the transaction that records the change. */
export async function eraseDraftsOfPermissionWithin(tx: Writer, tenantId: string, workItemId: string, agentId: string): Promise<void> {
  await tx
    .delete(uncheckedAgentDrafts)
    .where(and(eq(uncheckedAgentDrafts.tenantId, tenantId), eq(uncheckedAgentDrafts.workItemId, workItemId), eq(uncheckedAgentDrafts.agentId, agentId)));
}

export function heldDraftFor(slot: DraftSlot, deps: { readonly getDb?: () => ControlPlaneDatabase | null; readonly env?: Env } = {}): HeldDraft {
  if (typeof window !== "undefined") throw new Error("Held drafts are server-only.");
  const { tenantId, grant, artifactId } = slot;
  const env = deps.env ?? process.env;
  const database = (): ControlPlaneDatabase => {
    const db = (deps.getDb ?? getControlPlaneDb)();
    if (!db) throw new Error("The held drafts could not be reached.");
    return db;
  };
  const here = and(
    eq(uncheckedAgentDrafts.tenantId, tenantId),
    eq(uncheckedAgentDrafts.workItemId, grant.workItemId),
    eq(uncheckedAgentDrafts.agentId, grant.agentId),
    artifactId === null ? isNull(uncheckedAgentDrafts.artifactId) : eq(uncheckedAgentDrafts.artifactId, artifactId),
  );
  let rowId: string | null = null;
  let basisDigest: string | null = null;
  const mine = (id: string) => and(eq(uncheckedAgentDrafts.tenantId, tenantId), eq(uncheckedAgentDrafts.id, id));

  const digestOf = async (db: ControlPlaneDatabase, { request, disclosure, accountRef }: DraftBasis): Promise<string | null> => {
    const config = resolveModelConnectivityConfig(env);
    const [work] = await db.select().from(workItems).where(and(eq(workItems.tenantId, tenantId), eq(workItems.id, grant.workItemId))).limit(1);
    const decision = await authorizeExternalAiDisclosure(disclosure, true, config.modelId ?? "", { getDb: () => db }, accountRef);
    if (!work || decision.disposition !== "authorized") return null;
    const { correlationId, ...asked } = request;
    void correlationId;
    const { attestationId, attestationRevision, authorizationId, authorizationRevision, authorizedDataClasses } = decision;
    return createHash("sha256")
      .update(
        JSON.stringify({
          asked,
          disclosure,
          accountRef: accountRef ?? null,
          model: [config.provider, config.modelId, config.maxOutputTokens],
          dataUse: [attestationId, attestationRevision, authorizationId, authorizationRevision, [...authorizedDataClasses].sort()],
          work,
          grant,
          artifactId,
          facts: slot.facts,
        }),
      )
      .digest("hex");
  };

  const open = (row: typeof uncheckedAgentDrafts.$inferSelect, basis: string): ModelGenerationResult | null => {
    const registry = resolveIntegrationEncryptionKeys(env);
    const key = registry.status === "configured" ? registry.keys.get(row.keyId) : undefined;
    if (!key) return null;
    const opened = openSecret(row as SealedSecret, tenantKey(key, tenantId), aadOf(tenantId, row.id, basis));
    return opened.ok ? (JSON.parse(opened.plaintext) as ModelGenerationResult) : null;
  };

  return {
    async take(basis) {
      try {
        const db = database();
        basisDigest = await digestOf(db, basis);
        const [row] = await db.select().from(uncheckedAgentDrafts).where(and(here, sql`${uncheckedAgentDrafts.expiresAt} > now()`)).limit(1);
        const result = row && basisDigest ? open(row, basisDigest) : null;
        if (result) {
          rowId = row!.id;
          return { status: "held", result };
        }
        /* Expired, or written from something that is no longer so. */
        await db.delete(uncheckedAgentDrafts).where(here);
        return slot.callsLeft >= 2 ? { status: "none" } : { status: "check-not-affordable" };
      } catch {
        return { status: "unavailable" };
      }
    },

    async keep(result) {
      if (rowId) return "kept";
      const registry = resolveIntegrationEncryptionKeys(env);
      if (basisDigest === null || registry.status !== "configured") {
        console.warn(JSON.stringify({ event: "unchecked-draft-not-kept", reason: basisDigest === null ? "basis-unread" : "no-encryption-key" }));
        return "not-kept";
      }
      const id = randomUUID();
      const sealed = sealSecret(JSON.stringify(result), tenantKey(registry.keys.get(registry.activeKeyId)!, tenantId), aadOf(tenantId, id, basisDigest));
      try {
        const written = await database().transaction(async (rawTx) => {
          const tx = rawTx as unknown as ControlPlaneDatabase;
          if (!(await grantStillStandsWithin(tx, tenantId, grant))) return [];
          return tx
            .insert(uncheckedAgentDrafts)
            .values({ id, tenantId, workItemId: grant.workItemId, agentId: grant.agentId, artifactId, ...sealed, expiresAt: sql`now() + interval '24 hours'` })
            .onConflictDoNothing()
            .returning({ id: uncheckedAgentDrafts.id });
        });
        if (written.length !== 1) return "refused";
        rowId = id;
        return "kept";
      } catch {
        console.warn(JSON.stringify({ event: "unchecked-draft-not-kept", reason: "persistence-unavailable" }));
        return "not-kept";
      }
    },

    async useWithin(tx) {
      if (!rowId) return true;
      return (await tx.delete(uncheckedAgentDrafts).where(and(mine(rowId), sql`${uncheckedAgentDrafts.expiresAt} > now()`)).returning({ id: uncheckedAgentDrafts.id })).length === 1;
    },

    async erase() {
      if (!rowId) return;
      try {
        await database().delete(uncheckedAgentDrafts).where(mine(rowId));
      } catch {
        /* Its basis or its time still ends it: it can be opened for no other request and the hourly sweep removes it. */
      }
    },
  };
}
