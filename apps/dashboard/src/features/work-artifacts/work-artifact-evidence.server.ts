/*
 * work-artifacts/work-artifact-evidence.server.ts — the server seam that makes prepared work
 * retrievable (R3W).
 *
 * It produces one `SourceResolution` — the same shape Operations, Platform and Knowledge produce —
 * so an artifact enters the evidence set through the SAME deterministic path as everything else.
 * That matters more than it looks: the response validator rejects any evidence reference the
 * assembler did not build, so a model can never invent `work-artifact/<uuid>@3` and have it
 * accepted as a citation. Evidence identity comes only from a real tenant-scoped read.
 *
 * WHY THE PURE RESOLVER CANNOT DO THIS. `heby-runtime/source-resolver.ts` is pure — it holds no
 * tenant and can open no connection — so it honestly reports `work-artifacts` as unavailable. This
 * module is the server seam that supplies what it cannot. Exactly the K1 arrangement for
 * Knowledge, deliberately not a new pattern.
 *
 * ONLY CURRENT REVISIONS ARE OFFERED AS EVIDENCE. A superseded revision stays readable forever
 * through `resolveWorkArtifactReference`, but it is not surfaced as a proposable referent: an
 * action prepared today should be prepared against what the artifact says today. Retired artifacts
 * are excluded for the same reason.
 *
 * AUTHORITATIVE IS ALWAYS FALSE. Prepared work is never organizational truth, however carefully it
 * was written and whoever wrote it. That is not a hedge; it is the boundary between this domain
 * and Knowledge.
 *
 * Server-only. Reads only.
 */
import { and, desc, eq } from "drizzle-orm";
import { type ControlPlaneDatabase } from "@/db/client.server";
import { workArtifactRevisions, workArtifacts } from "@/db/schema/work-artifact";
import type { TenantContext } from "@/features/auth/tenant/tenant-context";
import type { SourceResolution } from "@/features/heby-runtime";
import { resolveGovernanceDbOrNull } from "@/features/governance-decision/persistence.server";
import { formatWorkArtifactRef } from "./artifact-ref";
import { CONTENT_DESTINATION_LABELS, type ContentDestination } from "./contracts";
import { PREPARED_WORK_EXCERPT_CHARACTERS, PREPARED_WORK_EXCERPT_COUNT, PREPARED_WORK_TITLE_COUNT } from "./selected-report";
import { holdsSensitiveText } from "./sensitive-text";

export const WORK_ARTIFACT_PROVENANCE =
  "Work artifacts — prepared work held by your organization. Durable and tenant-scoped, and never authoritative (authoritative: false).";

/** How much of a revision a grounding line may carry. Bounded so evidence never becomes storage. */
const EXCERPT_LIMIT = PREPARED_WORK_EXCERPT_CHARACTERS;

/**
 * OPERATIONS-EXCERPT-GUARD-1. Nobody chose these records, so what travels is bounded: the newest carry
 * an excerpt, older ones a title only, and past the row limit a record is not offered at all.
 */
const ROW_LIMIT = PREPARED_WORK_TITLE_COUNT;
const TITLE_WITHHELD = "Prepared work (title withheld)";

export interface WorkArtifactEvidenceDeps {
  readonly getDb?: () => ControlPlaneDatabase | null;
}

function unavailable(reason: string): SourceResolution {
  return {
    sourceClass: "work-artifacts",
    state: "unavailable",
    provenance: WORK_ARTIFACT_PROVENANCE,
    authoritative: false,
    items: [],
    unavailableReason: reason,
  };
}

/**
 * CGO-2 — WHERE A CONTENT DRAFT WAS PREPARED TO GO, AND WHAT THAT DOES NOT MEAN.
 *
 * Two segments, never one. The destination and its denial are emitted TOGETHER and adjacently so
 * that no truncation, reordering or partial quotation can carry "prepared for Instagram" without
 * the sentence that bounds it. A model reading this item cannot separate the fact from its limit,
 * because they are not separable in the text it is given.
 *
 * The denial is written as a statement about HEBUN, not about the destination: nothing here claims
 * Instagram is unreachable in the world, only that this organization has established no connection
 * to it, scheduled nothing and published nothing. That is the honest scope of what Hebun knows.
 *
 * Empty for every artifact that is not a content draft — the paired database CHECKs guarantee the
 * column is NULL there, so this returns nothing rather than inventing "destination: none", which a
 * model could read as a deliberate choice not to publish.
 */
function destinationSegments(destination: string | null): readonly string[] {
  if (!destination) return [];
  return [
    `prepared for: ${CONTENT_DESTINATION_LABELS[destination as ContentDestination] ?? destination}`,
    /*
     * HEBY-TRUTH-UX-REPAIR-1 — the limit is stated as what THIS record cannot show, never as a
     * negative fact about the organization. Written at CGO-2, when no connection or publish path
     * existed, it said "no provider connection exists … nothing was published". PUBLISH-0 and
     * YOUTUBE-WRITE-2 made that false (TRH draft 57b57106@3 was posted, bd3ab228@2 uploaded), and
     * in production Heby repeated it as "never published". Connections, publishes and deliveries
     * are other authorities' records; their absence HERE is not evidence either way.
     */
    "destination is DECLARED ONLY — this record does not show whether a provider connection exists " +
      "or whether anything was scheduled, published, delivered or seen; those are other records, " +
      "and their absence here is not evidence that they did not happen",
  ];
}

function excerpt(content: string): { text: string; truncated: boolean } {
  const characters = [...content];
  if (characters.length <= EXCERPT_LIMIT) return { text: content, truncated: false };
  return { text: `${characters.slice(0, EXCERPT_LIMIT).join("")}...`, truncated: true };
}

/**
 * Resolve this tenant's current-revision artifacts into one source resolution.
 *
 * An empty organization resolves to `unavailable`, not to an empty `resolved` — the same
 * distinction `toKnowledgeResolution` draws, and for the same reason: an empty "resolved" source
 * would read as "we searched and found nothing" rather than "there is nothing here yet", and those
 * are different statements about the organization.
 */
export async function resolveWorkArtifactSource(
  tenant: TenantContext | null,
  deps: WorkArtifactEvidenceDeps = {},
): Promise<SourceResolution> {
  if (typeof window !== "undefined") {
    throw new Error("Work artifact evidence is server-only.");
  }
  if (!tenant?.tenantId) return unavailable("No authorized tenant context was supplied.");

  const db = (deps.getDb ?? resolveGovernanceDbOrNull)();
  if (!db) return unavailable("Durable persistence is not configured, so nothing was read.");

  try {
    /*
     * The join is on (tenant_id, artifact_id, revision_no = current_revision), so exactly one
     * revision per artifact comes back and it is always the current one. Doing this in SQL rather
     * than by filtering in memory is what keeps a superseded revision from ever entering the
     * candidate set in the first place.
     */
    const rows = await db
      .select({
        artifactId: workArtifacts.id,
        title: workArtifacts.title,
        artifactType: workArtifacts.artifactType,
        /*
         * CGO-2. The DURABLE field, and the only source of this fact. It is never inferred from a
         * title or from content — a caption mentioning Instagram is not a caption prepared for it,
         * and guessing would put a fact into evidence that no human ever declared.
         */
        intendedDestination: workArtifacts.intendedDestination,
        currentRevision: workArtifacts.currentRevision,
        content: workArtifactRevisions.content,
        contentDigest: workArtifactRevisions.contentDigest,
        authoredByActorType: workArtifactRevisions.authoredByActorType,
        createdAt: workArtifactRevisions.createdAt,
      })
      .from(workArtifacts)
      .innerJoin(
        workArtifactRevisions,
        and(
          eq(workArtifactRevisions.tenantId, workArtifacts.tenantId),
          eq(workArtifactRevisions.artifactId, workArtifacts.id),
          eq(workArtifactRevisions.revisionNo, workArtifacts.currentRevision),
        ),
      )
      .where(
        and(
          eq(workArtifacts.tenantId, tenant.tenantId),
          eq(workArtifacts.artifactLifecycleStatus, "draft"),
        ),
      )
      .orderBy(desc(workArtifacts.createdAt), desc(workArtifacts.id))
      .limit(ROW_LIMIT + 1);

    if (rows.length === 0) {
      return unavailable(
        "Your organization holds no prepared work. Work artifacts are created through Heby's preparation seam or authored directly; none has been yet.",
      );
    }

    const items = rows.slice(0, ROW_LIMIT).map((row, index) => {
      /* The whole revision is judged, as for a selected report: the excerpt of a refused one stays here too. */
      const titleWithheld = holdsSensitiveText(row.title);
      const older = index >= PREPARED_WORK_EXCERPT_COUNT;
      const withheld = !older && (titleWithheld || holdsSensitiveText(row.content));
      const body = older || withheld ? null : excerpt(row.content);
      return {
        recordRef: formatWorkArtifactRef(row.artifactId, row.currentRevision),
        label: titleWithheld ? TITLE_WITHHELD : row.title,
        detail: [
          `type: ${row.artifactType}`,
          `revision: ${row.currentRevision}`,
          ...destinationSegments(row.intendedDestination),
          `authored by: ${row.authoredByActorType}`,
          `digest: ${row.contentDigest.slice(0, 12)}…`,
          body
            ? body.truncated ? "excerpt: truncated" : "excerpt: complete"
            : withheld
              ? "excerpt: withheld, the text may hold contact details or a credential"
              : "excerpt: not included, only the newest records carry one",
        ].join(" · "),
        /*
         * A current revision of a live artifact is `settled` in the evidence vocabulary: it is
         * the standing form of this work. It is NOT a claim that the content is true — lifecycle
         * describes the record's standing, and `authoritative: false` below describes its weight.
         */
        lifecycle: "settled" as const,
        ...(body ? { content: body.text } : {}),
      };
    });

    return {
      sourceClass: "work-artifacts",
      state: "resolved",
      provenance:
        rows.length > ROW_LIMIT
          ? `${WORK_ARTIFACT_PROVENANCE} Only the newest ${ROW_LIMIT} records are listed; there are more.`
          : WORK_ARTIFACT_PROVENANCE,
      /* Never true. Prepared work is not organizational truth, and no row can make it so. */
      authoritative: false,
      items,
      unavailableReason: undefined,
    };
  } catch {
    return unavailable("Prepared work could not be read.");
  }
}
