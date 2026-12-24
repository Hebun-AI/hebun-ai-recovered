/*
 * work-artifacts/selected-report.server.ts — HEBY-REPORT-CONTEXT-1.
 *
 * The one report a person chose for a Heby message, read fresh for the session's organization.
 *
 * It resolves to the existing `work-artifacts` source class, so everything that already guards that
 * class guards the report: the external-AI permission for `work-artifact` (required, read per call),
 * the member-address guard, the prompt fence and the usage record. This module adds the choice of
 * the record, its bound, and three refusals. It never edits the text: a report that may not be sent
 * as it stands is not sent at all.
 *
 * Server-only. Reads only.
 */
import type { TenantContext } from "@/features/auth/tenant/tenant-context";
import type { SourceResolution } from "@/features/heby-runtime";
import { resolveWorkArtifactReference, type WorkArtifactReadDeps } from "./read-work-artifacts.server";
import { SELECTED_REPORT_CHARACTER_LIMIT, type SelectedReportRefusal, type SelectedReportView } from "./selected-report";
import { holdsSensitiveText } from "./sensitive-text";
import { WORK_ARTIFACT_PROVENANCE } from "./work-artifact-evidence.server";

/**
 * Opens the detail of the citation, and is stored with the answer. It is how a later message knows
 * that an earlier answer was written from a selected report, and from which one.
 */
export const SELECTED_REPORT_MARK = "selected report";

export type SelectedReport =
  | { readonly status: "selected"; readonly view: SelectedReportView; readonly resolution: SourceResolution }
  | { readonly status: "refused"; readonly reason: SelectedReportRefusal };

export async function resolveSelectedReport(
  tenant: TenantContext | null,
  ref: unknown,
  deps: WorkArtifactReadDeps = {},
): Promise<SelectedReport> {
  const { standing, artifact, revision, ref: exactRef } = await resolveWorkArtifactReference(tenant, ref, deps);
  /* Malformed, foreign, unknown and unreadable are one answer: which one it was is not disclosed. */
  if (!artifact || !revision) return { status: "refused", reason: "report-not-found" };
  if (standing === "retired") return { status: "refused", reason: "report-retired" };
  /* The whole revision is judged, not only the part that would travel. */
  if (holdsSensitiveText(artifact.title) || holdsSensitiveText(revision.content)) {
    return { status: "refused", reason: "report-sensitive" };
  }

  const characters = [...revision.content];
  const truncated = characters.length > SELECTED_REPORT_CHARACTER_LIMIT;
  return {
    status: "selected",
    view: {
      ref: exactRef,
      title: artifact.title,
      revisionNo: revision.revisionNo,
      currentRevision: artifact.currentRevision,
      characters: characters.length,
    },
    resolution: {
      sourceClass: "work-artifacts",
      state: "resolved",
      provenance: WORK_ARTIFACT_PROVENANCE,
      authoritative: false,
      items: [
        {
          recordRef: exactRef,
          label: artifact.title,
          detail: [
            SELECTED_REPORT_MARK,
            `type: ${artifact.artifactType}`,
            standing === "current"
              ? `revision: ${revision.revisionNo} (current)`
              : `revision: ${revision.revisionNo} (OLD: revision ${artifact.currentRevision} is current)`,
            `authored by: ${revision.authoredByActorType}`,
            truncated
              ? `text: only the first ${SELECTED_REPORT_CHARACTER_LIMIT} of ${characters.length} characters`
              : "text: complete",
          ].join(" · "),
          lifecycle: "settled",
          content: truncated ? characters.slice(0, SELECTED_REPORT_CHARACTER_LIMIT).join("") : revision.content,
        },
      ],
      unavailableReason: undefined,
    },
  };
}

/** The report an earlier answer was written from, or null when it was written from none. */
export function selectedReportOf(row: {
  readonly sourceClass: string;
  readonly recordRef: string;
  readonly detail: string;
}): string | null {
  return row.sourceClass === "work-artifacts" && row.detail.startsWith(`${SELECTED_REPORT_MARK} ·`) ? row.recordRef : null;
}
