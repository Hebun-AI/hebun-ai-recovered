"use server";

import { revalidatePath } from "next/cache";
import { resolveOwnContentGrounding } from "@/features/content-grounding/own-instagram-context.server";
import { readRevisionGenerationEvidence } from "@/features/heby-answer/revision-generation-evidence.server";
import type { RevisionGenerationEvidence } from "@/features/heby-answer/revision-generation-evidence";
import type { OwnContentGrounding } from "@/features/content-grounding/contracts";
import {
  deselectMediaForRevision,
  selectMediaForRevision,
} from "@/features/content-composition/select-media.server";
import {
  readContentPackage,
  type ContentPackageResult,
} from "@/features/content-composition/read-content-package.server";
import {
  readContentMediaPrefills,
  type ContentMediaPrefillListing,
} from "@/features/content-composition/heby-content-media-source.server";
import type { ContentSelectionResult } from "@/features/content-composition/select-media.server";
import { resolveTenantContext } from "@/features/auth-runtime/request-session.server";
import { readDurableAgentIdentityState } from "@/features/agent-identity/read-durable-agent-identity.server";
import { readContentPublicationStates } from "@/features/action-authorization/content-publication-state.server";
import type { ContentPublicationState } from "@/features/action-authorization/content-publication-state";
import { readPublicationMeasurements } from "@/features/content-publication-measurement/read-publication-measurement.server";
import type { RevisionPublicationMeasurements } from "@/features/content-publication-measurement/contracts";
import type {
  CreateWorkArtifactResult,
  ReviseWorkArtifactResult,
  RetireWorkArtifactResult,
  WorkArtifactReferenceResolution,
  WorkArtifactRevisionView,
  ContentDestination,
  WorkArtifactType,
} from "@/features/work-artifacts/contracts";
import {
  listWorkArtifacts,
  readWorkArtifactHistory,
  resolveWorkArtifactReference,
  type WorkArtifactListing,
} from "@/features/work-artifacts/read-work-artifacts.server";
import {
  createWorkArtifact,
  retireWorkArtifact,
  reviseWorkArtifact,
} from "@/features/work-artifacts/write-work-artifacts.server";
import {
  listArtifactMediaAssets,
  listRevisionMediaAssets,
  readMediaAsset,
  type ArtifactMediaAssetListing,
  type ReadMediaAssetResult,
  type RevisionMediaAssetListing,
} from "@/features/media-assets/read-media-assets.server";
import {
  listArtifactMediaVideos,
  listRevisionMediaVideos,
  readMediaVideo,
  type ArtifactMediaVideoListing,
  type ReadMediaVideoResult,
  type RevisionMediaVideoListing,
} from "@/features/media-assets/read-media-videos.server";
import {
  listArtifactVideoGenerations,
  pollAsyncMediaGeneration,
  requestAsyncVideoGeneration,
  type AsyncGenerationListing,
  type AsyncTransitionResult,
  type RequestAsyncVideoGenerationResult,
} from "@/features/media-assets/async-generation-lifecycle.server";
import {
  admitGeneratedVideo,
  type AdmitGeneratedVideoResult,
} from "@/features/media-assets/admit-generated-video.server";
import {
  acceptMediaAsset,
  declineMediaAsset,
  readMediaAssetReviewStates,
} from "@/features/media-asset-review/review-media-asset.server";
import type {
  MediaAssetReviewResult,
  MediaAssetReviewState,
} from "@/features/media-asset-review/contracts";
import { requestMediaGeneration } from "@/features/media-assets/request-media-generation.server";
import {
  admitSuppliedDriveImage,
  type AdmitSuppliedDriveImageRefusal,
  type AdmitSuppliedDriveImageResult,
} from "@/features/media-assets/admit-supplied-drive-image.server";
import {
  admitSuppliedDriveBatch,
  type AdmitSuppliedDriveBatchInput,
} from "@/features/content-intake/admit-supplied-drive-batch.server";
import type { SuppliedDriveBatchResult } from "@/features/content-intake/contracts";
import {
  authorizeMediaPickerSession,
  type PickerSessionResult,
} from "@/features/provider-content-admission/authorize-picker-session.server";
import { GOOGLE_DRIVE_IMAGE_TYPES, GOOGLE_DRIVE_VIDEO_TYPES } from "@/features/provider-google/contracts";
import {
  admitSuppliedDriveVideo,
  type AdmitSuppliedDriveVideoRefusal,
  type AdmitSuppliedDriveVideoResult,
} from "@/features/media-assets/admit-supplied-drive-video.server";
import type {
  RequestMediaGenerationInput,
  RequestMediaGenerationResult,
} from "@/features/media-assets/contracts";
import {
  prepareWorkArtifact,
  toPreparationClientResult,
  WORK_ARTIFACT_OWNER_WORKSPACE,
  type PreparationClientResult,
} from "@/features/work-artifacts/prepare-work-artifact.server";
import {
  acceptArtifactRevision,
  readArtifactRevisionReviewStates,
  readCurrentRevisionReviewStates,
  requestArtifactRevisionChanges,
} from "@/features/work-artifact-review/review-revision.server";
import { readCurrentRevisionChangeRequest } from "@/features/work-artifact-review/change-request.server";
import type { CurrentRevisionChangeRequest } from "@/features/work-artifact-review/contracts";
import type {
  ArtifactCurrentReviewStates,
  ArtifactRevisionReviewState,
  ArtifactReviewResult,
} from "@/features/work-artifact-review/contracts";
import {
  indexArtifactWorkPurpose,
  type ArtifactWorkPurposeIndex,
} from "@/features/organizational-work/artifact-work-purpose";
import { readWorkEvidenceReferences } from "@/features/organizational-work/read-work-evidence.server";
import { readWorkRegister } from "@/features/organizational-work/read-work.server";
import type {
  CreateRecipientResult,
  RecipientEndpointKind,
  RecipientListing,
  ResolveRecipientResult,
  RetireRecipientResult,
} from "@/features/external-recipients/contracts";
import {
  listActiveRecipients,
  listRetiredRecipients,
  resolveRecipientReference,
} from "@/features/external-recipients/read-external-recipients.server";
import {
  createExternalRecipient,
  retireExternalRecipient,
} from "@/features/external-recipients/write-external-recipients.server";

/**
 * The R3W boundary for durable prepared work. It lives in the Operations workspace because both
 * action tools that could ever name an artifact as a `record-ref` —
 * `heby.operations.prepare-plan` and `heby.operations.send-communication` — declare
 * `ownerWorkspace: "operations"`. No eighth workspace is created and no new navigation appears.
 *
 * Every action here is thin and resolves the tenant SERVER-SIDE from the R1 session. The client
 * input is CONTENT AND CLASSIFICATION ONLY: it carries no tenant, no identity, no actor, no
 * lifecycle, no revision number, no digest and no authority, and the types make those
 * unrepresentable rather than merely discouraged.
 *
 * NOTHING HERE APPROVES ANYTHING. Preparing work asks nothing of Governance — anyone with a tenant
 * session may prepare, exactly as anyone may propose an action. The cost is paid at the approval
 * boundary, where a human and a Governance decision are both mandatory.
 */

/** Author prepared work directly, with no model involved. */
export async function createWorkArtifactAction(input: {
  artifactType: WorkArtifactType;
  title: string;
  content: string;
  sourceMessageId?: string;
  /*
   * CGO-1. Passed straight through to the domain writer, which refuses it on every type but
   * `content-draft` and requires it on that one. This action decides nothing about it — a second
   * copy of the rule here is a second place it could drift.
   */
  intendedDestination?: ContentDestination;
}): Promise<CreateWorkArtifactResult> {
  const tenant = await resolveTenantContext();
  const result = await createWorkArtifact(tenant, input, WORK_ARTIFACT_OWNER_WORKSPACE);
  if (result.status === "created") revalidatePath("/operations");
  return result;
}

/**
 * Append a new revision. The previous revision is untouched and stays byte-identical — there is no
 * server action, and no writer anywhere, that can edit revision content in place.
 */
export async function reviseWorkArtifactAction(input: {
  artifactId: string;
  content: string;
  sourceMessageId?: string;
}): Promise<ReviseWorkArtifactResult> {
  const tenant = await resolveTenantContext();
  const result = await reviseWorkArtifact(tenant, input);
  if (result.status === "revised") revalidatePath("/operations");
  return result;
}

/**
 * Close an artifact to further revisions. NOT a Governance act: it implies no approval, no
 * rejection and no judgement about the work, and it deletes nothing — every revision stays
 * readable forever.
 */
export async function retireWorkArtifactAction(input: {
  artifactId: string;
}): Promise<RetireWorkArtifactResult> {
  const tenant = await resolveTenantContext();
  const result = await retireWorkArtifact(tenant, input);
  if (result.status === "retired") revalidatePath("/operations");
  return result;
}

/** This tenant's prepared work. Never another tenant's, never a global list. */
export async function listWorkArtifactsAction(): Promise<WorkArtifactListing> {
  const tenant = await resolveTenantContext();
  return listWorkArtifacts(tenant);
}

/**
 * AP-5A — the in-service agents a human may NAME on this surface, read from the Agent Identity
 * Authority's own seam. A display list for the chooser, never a permission: every seam that acts
 * re-resolves the named id through `resolveAgentAuthorship`. Unreadable is `null`, never empty —
 * "no agents" and "could not read the agents" are different truths.
 */
export async function listInServiceAgentsAction(): Promise<readonly { agentId: string; name: string }[] | null> {
  const state = await readDurableAgentIdentityState(await resolveTenantContext());
  if (state.status !== "known") return null;
  return state.identities
    .filter((identity) => identity.inService)
    .map((identity) => ({ agentId: identity.agentId, name: identity.name }));
}

/** Every revision of one artifact, oldest first. History in full. */
export async function readWorkArtifactHistoryAction(input: {
  artifactId: string;
}): Promise<readonly WorkArtifactRevisionView[]> {
  const tenant = await resolveTenantContext();
  return readWorkArtifactHistory(tenant, input.artifactId);
}

/*
 * KT-2 — the Knowledge evidence supplied to generation of ONE EXACT revision, for its reviewer.
 *
 * A read. The client names the artifact and the revision it is looking at; the tenant comes from the
 * session, and the message whose evidence is shown is read from the revision row, never supplied.
 */
export async function readRevisionGenerationEvidenceAction(input: {
  artifactId: string;
  revisionId: string;
}): Promise<RevisionGenerationEvidence> {
  const tenant = await resolveTenantContext();
  return readRevisionGenerationEvidence(tenant, {
    artifactId: input?.artifactId,
    revisionId: input?.revisionId,
  });
}

/*
 * ── TRH-10 — GOVERNANCE-OWNED REVIEW OF ONE EXACT REVISION ───────────────────
 *
 * These live beside the artifact surface because that surface OWNS PRESENTATION of the bytes a
 * human must read before deciding. They own no authority: the decision belongs to Governance, the
 * existence check and the transaction belong to `work-artifact-review`, and this file only carries
 * the request. Neither action can reach an artifact writer — no revision is created, no byte is
 * edited, and `current_revision` is not touched by either path.
 *
 * The tenant and the human come from the session; the client supplies the artifact, the revision it
 * was SHOWN, and a justification, and nothing else.
 */
export async function acceptArtifactRevisionAction(input: {
  artifactId: string;
  revisionId: string;
  justification: string;
  insufficientAccepted?: boolean;
}): Promise<ArtifactReviewResult> {
  const tenant = await resolveTenantContext();
  const result = await acceptArtifactRevision(tenant, input);
  if (result.status === "reviewed") {
    revalidatePath("/operations");
    revalidatePath("/approvals");
  }
  return result;
}

/** Records that Governance did not accept this revision. Creates no replacement revision. */
export async function requestArtifactRevisionChangesAction(input: {
  artifactId: string;
  revisionId: string;
  justification: string;
}): Promise<ArtifactReviewResult> {
  const tenant = await resolveTenantContext();
  const result = await requestArtifactRevisionChanges(tenant, input);
  if (result.status === "reviewed") {
    revalidatePath("/operations");
    revalidatePath("/approvals");
  }
  return result;
}

/** The DERIVED review state of each revision, read from the Governance ledger. */
export async function readArtifactRevisionReviewStatesAction(input: {
  artifactId: string;
}): Promise<readonly ArtifactRevisionReviewState[]> {
  const tenant = await resolveTenantContext();
  return readArtifactRevisionReviewStates(tenant, input.artifactId);
}

/**
 * CONTENT-AGENT-2. The change request standing on a draft's CURRENT revision, with its reason, for a
 * human who may hand it to Heby as their own instruction. A read: tenant from the session, nothing
 * written, nothing authorized.
 */
export async function readRevisionChangeRequestAction(input: {
  artifactId: string;
  revisionNo: number;
}): Promise<CurrentRevisionChangeRequest> {
  return readCurrentRevisionChangeRequest(await resolveTenantContext(), input);
}

/**
 * CGO-8. The derived review state of the CURRENT revision of each named artifact, read from the
 * Governance ledger in one batch. A read: it decides nothing, writes nothing and names no writer.
 */
export async function readCurrentRevisionReviewStatesAction(input: {
  artifacts: readonly { artifactId: string; revisionNo: number }[];
}): Promise<ArtifactCurrentReviewStates> {
  const tenant = await resolveTenantContext();
  return readCurrentRevisionReviewStates(tenant, input.artifacts);
}

/**
 * Resolve one `work-artifact/<uuid>@<n>` reference to its exact bytes and standing.
 *
 * A superseded reference returns the bytes it actually names, marked superseded. It is never
 * silently upgraded to the current revision — that substitution is how an approval granted for one
 * draft comes to authorize a different one.
 */
export async function resolveWorkArtifactReferenceAction(input: {
  ref: string;
}): Promise<WorkArtifactReferenceResolution> {
  const tenant = await resolveTenantContext();
  return resolveWorkArtifactReference(tenant, input.ref);
}

/**
 * Ask Heby to prepare work and durably keep what it produced.
 *
 * DELIBERATELY NOT IN `heby/actions.ts`. `askHebyAction` answers questions and its whole path
 * imports no artifact writer, so an ordinary Heby answer has no representation in which it could
 * become prepared work. This action is the only route to a Heby-authored artifact, and it is
 * reached only when a human explicitly asked for one.
 */
/*
 * ── MEDIA-3: SEEING, AND DECIDING ABOUT, WHAT WAS GENERATED ──────────────────
 *
 * Four actions, each a pass-through to a released authority. None of them owns state, and together
 * they add no authority at all: the listing and the review states are DERIVED reads, the preview is
 * the released verified read, and the two decisions are the released Governance writers.
 *
 * WHY LISTING AND PREVIEW ARE SEPARATE ACTIONS. Listing must be cheap: it answers "what exists for
 * this revision" from the database alone, touching no store and minting no signed URL. Preview is
 * deliberately expensive: it re-verifies byte size and SHA-256 against the store before granting a
 * URL that lives ~60 s. Fusing them would either make a list of N assets do N store round-trips, or
 * hand out N grants that expire before anyone clicks one.
 */

/** Every admitted asset of one content-draft revision. A database read: no bytes, no access. */
export async function listRevisionMediaAssetsAction(input: {
  artifactId: string;
  revisionNo: number;
}): Promise<RevisionMediaAssetListing> {
  const tenant = await resolveTenantContext();
  return listRevisionMediaAssets(tenant, input);
}

/**
 * MEDIA-4A — every admitted asset of several drafts, across ALL of their revisions, in one read.
 *
 * The same pass-through discipline as the per-revision listing, one predicate wider. It answers
 * "which images exist for this draft, and which revision did each come from"; it does NOT decide
 * which revision is current, does not order revisions into a history, and records nothing.
 *
 * A DATABASE READ: no store, no bytes, no access, no signed URL.
 */
export async function listArtifactMediaAssetsAction(input: {
  artifactIds: readonly string[];
}): Promise<ArtifactMediaAssetListing> {
  const tenant = await resolveTenantContext();
  return listArtifactMediaAssets(tenant, input);
}

/**
 * The derived Governance review state of several assets, in one read.
 *
 * Returned as an array because a Map does not survive the server-action boundary. `null` decision
 * means NO DECISION HAS BEEN RECORDED — it is not, and must never be rendered as, an approval.
 */
export async function readMediaAssetReviewStatesAction(input: {
  assetIds: readonly string[];
}): Promise<readonly { assetId: string; state: MediaAssetReviewState }[]> {
  const tenant = await resolveTenantContext();
  const states = await readMediaAssetReviewStates(tenant, input.assetIds);
  return [...states].map(([assetId, state]) => ({ assetId, state }));
}

/**
 * A short-lived private read grant for ONE asset, requested when a human opens it.
 *
 * Reuses the released `readMediaAsset`, so size and SHA-256 are re-verified against the store
 * before any URL exists. The grant is minted per call, never persisted and never logged, and the
 * TTL is the released one — this action does not widen it.
 */
export async function readMediaAssetAction(input: { assetId: string }): Promise<ReadMediaAssetResult> {
  const tenant = await resolveTenantContext();
  return readMediaAsset(tenant, input.assetId);
}

/**
 * Governance accepts or declines one asset, bound to the digest the reviewer was shown.
 *
 * THE ONLY WRITERS ARE THE RELEASED ONES. This file does not touch `decision_records`, does not
 * touch `media_assets`, and cannot: accepting changes no byte, no lifecycle and no custody, and
 * grants no publication, no action request, no permit and no execution. A decision is a record of
 * judgement, not an effect.
 */
/**
 * CONTENT-COMPOSE-1 — put an image into this draft revision, or take it out.
 *
 * Adds no authority. The tenant comes from the trusted session and is never an input; the writer
 * owns validation, custody gating and idempotency. Selecting is not approving and not publishing —
 * there is no publishing path in this repository for it to reach.
 */
export async function setMediaSelectionAction(input: {
  artifactId: string;
  revisionNo: number;
  mediaAssetId: string;
  selected: boolean;
}): Promise<ContentSelectionResult> {
  const tenant = await resolveTenantContext();
  const payload = {
    artifactId: input.artifactId,
    revisionNo: input.revisionNo,
    mediaAssetId: input.mediaAssetId,
  };
  const result = input.selected
    ? await selectMediaForRevision(tenant, payload)
    : await deselectMediaForRevision(tenant, payload);
  if (result.status !== "refused") revalidatePath("/operations");
  return result;
}

/** CONTENT-COMPOSE-1 — the composed package for one revision. A read; it writes nothing. */
export async function readContentPackageAction(input: {
  artifactId: string;
  revisionNo: number;
}): Promise<ContentPackageResult> {
  const tenant = await resolveTenantContext();
  return readContentPackage(tenant, input);
}

/**
 * CONTENT-PUBLICATION-STATE-1 — what Action Authorization's ledger records about publishing each
 * given revision, keyed by canonical reference. A READ: the session tenant is the only tenant, the
 * revisions only choose which of that tenant's records are asked about, and nothing is written.
 */
export async function readContentPublicationStatesAction(input: {
  revisions: readonly { artifactId: string; revisionNo: number }[];
}): Promise<Record<string, ContentPublicationState>> {
  const tenant = await resolveTenantContext();
  const revisions = Array.isArray(input?.revisions) ? input.revisions : [];
  return Object.fromEntries(await readContentPublicationStates(tenant, revisions));
}

/**
 * CONTENT-PUBLICATION-MEASUREMENT-LINK-1 — for each given revision, what this tenant's stored
 * Instagram observations say about the ids its accepted publications returned. A READ over two
 * released readers: the session tenant is the only tenant, the revisions only choose which records
 * are asked about, and nothing is written, fetched from a provider or decrypted.
 */
export async function readContentPublicationMeasurementsAction(input: {
  revisions: readonly { artifactId: string; revisionNo: number }[];
}): Promise<Record<string, RevisionPublicationMeasurements>> {
  const tenant = await resolveTenantContext();
  const revisions = Array.isArray(input?.revisions) ? input.revisions : [];
  return Object.fromEntries(await readPublicationMeasurements(tenant, revisions));
}

/**
 * HEBY-MEDIA-3 — Heby's typed media prefill for each open content draft, derived from the same
 * content-media read and deterministic recommendation Heby is grounded on. A READ: it takes no
 * input, uses the session tenant only, and writes nothing. Acting on a prefill is a separate,
 * explicit human call to an existing action (e.g. `setMediaSelectionAction`), whose writer
 * revalidates against current state.
 */
export async function readHebyMediaPrefillsAction(): Promise<ContentMediaPrefillListing> {
  return readContentMediaPrefills(await resolveTenantContext());
}

export async function reviewMediaAssetAction(input: {
  assetId: string;
  byteDigest: string;
  justification: string;
  decision: "accept" | "decline";
}): Promise<MediaAssetReviewResult> {
  const tenant = await resolveTenantContext();
  const payload = {
    assetId: input.assetId,
    byteDigest: input.byteDigest,
    justification: input.justification,
  };
  const result =
    input.decision === "accept"
      ? await acceptMediaAsset(tenant, payload)
      : await declineMediaAsset(tenant, payload);
  if (result.status === "reviewed") {
    revalidatePath("/operations");
    revalidatePath("/approvals");
  }
  return result;
}

/**
 * MEDIA-2B — THE ONLY HUMAN DOOR TO A REAL IMAGE GENERATION.
 *
 * This is the narrowest seam that makes the released MEDIA-1 authority reachable. It adds no
 * authority of its own: it resolves the tenant from the trusted session and hands the human's four
 * fields to `requestMediaGeneration`, which owns validation, idempotency, dispatch, admission,
 * storage and the asset row. There is no second generation path, no retry, and no way to reach the
 * transport from anywhere else in `src/app` or `src/components`.
 *
 * WHAT THIS DELIBERATELY CANNOT DO.
 *   - It cannot be reached by an agent. `resolveTenantContext` yields a human session or null, and
 *     the invocation row carries a `requested_by_actor_type = 'human'` CHECK underneath.
 *   - It cannot name a tenant. The tenant is never an input; a client-supplied one is impossible.
 *   - It cannot publish. Admission produces a `media_assets` row and a Governance review subject —
 *     never an action request, a permit or an execution. A generated asset is not an approved one.
 *   - It cannot edit, mask, or supply a reference image. Text-to-image only, by the transport's
 *     pinned parameters.
 *
 * `requestKey` is minted by the CLIENT once per form and resent verbatim on a retry of the same
 * submission, so a double submit collides on `(tenant_id, request_key)` and returns
 * `duplicate-request` without a second paid call. A genuinely new request needs a new key.
 */
export async function requestMediaGenerationAction(
  input: RequestMediaGenerationInput,
): Promise<RequestMediaGenerationResult> {
  const tenant = await resolveTenantContext();
  const result = await requestMediaGeneration(tenant, input);
  if (result.status === "admitted") revalidatePath("/operations");
  return result;
}

/**
 * MEDIA-SUPPLIED — open the Google Picker for ONE image a human will supply for a draft.
 *
 * The released Picker ceremony's Media entry: tenant from the trusted session, the PER-FILE
 * capability by name, one scoped access token for Google's own chooser. The image MIME types are
 * decided HERE, on the server, from the Drive image transport's own closed list — so the chooser
 * cannot offer a format admission would refuse. Opening a chooser admits nothing.
 */
export async function authorizeMediaPickerSessionAction(): Promise<
  PickerSessionResult & { readonly mimeTypes: readonly string[] }
> {
  const session = await authorizeMediaPickerSession(await resolveTenantContext());
  return { ...session, mimeTypes: GOOGLE_DRIVE_IMAGE_TYPES };
}

/**
 * MEDIA-SUPPLIED — admit the ONE image the human selected in the Google Picker, for one exact
 * content-draft revision.
 *
 * The tenant and the supplying human come from the trusted session, never from input. The file id is
 * the Picker's; the read runs under the per-file capability, fixed inside the Media authority — no
 * field here can ask for a wider grant. Supplying is custody, not approval, and not publishing.
 */
export async function admitSuppliedDriveImageAction(input: {
  artifactId: string;
  revisionNo: number;
  driveFileId: string;
  /** The signed binding from the Picker session — a claim the Media authority verifies, never trusts. */
  pickerBinding: string;
}): Promise<AdmitSuppliedDriveImageResult> {
  const tenant = await resolveTenantContext();
  const result = await admitSuppliedDriveImage(tenant, {
    artifactId: input?.artifactId,
    revisionNo: input?.revisionNo,
    driveFileId: typeof input?.driveFileId === "string" ? input.driveFileId : "",
    pickerBinding: typeof input?.pickerBinding === "string" ? input.pickerBinding : "",
  });
  if (result.status === "admitted") revalidatePath("/operations");
  return result;
}

/*
 * MV-3 — the video siblings. Same Picker session (the per-file `drive.file` grant), offering only
 * `video/mp4`; admission streams Drive → VPS and admits from probed facts. Playback is a verified,
 * short-lived signed read the browser fetches with single Range requests.
 */
export async function authorizeMediaVideoPickerSessionAction(): Promise<
  PickerSessionResult & { readonly mimeTypes: readonly string[] }
> {
  const session = await authorizeMediaPickerSession(await resolveTenantContext());
  return { ...session, mimeTypes: GOOGLE_DRIVE_VIDEO_TYPES };
}

export async function admitSuppliedDriveVideoAction(input: {
  artifactId: string;
  revisionNo: number;
  driveFileId: string;
  /** The signed binding from the Picker session — a claim the Media authority verifies, never trusts. */
  pickerBinding: string;
}): Promise<AdmitSuppliedDriveVideoResult> {
  const tenant = await resolveTenantContext();
  const result = await admitSuppliedDriveVideo(tenant, {
    artifactId: input?.artifactId,
    revisionNo: input?.revisionNo,
    driveFileId: typeof input?.driveFileId === "string" ? input.driveFileId : "",
    pickerBinding: typeof input?.pickerBinding === "string" ? input.pickerBinding : "",
  });
  if (result.status === "admitted") revalidatePath("/operations");
  return result;
}

/*
 * CONTENT-INTAKE-1 — the files ONE Picker ceremony returned, admitted one by one by the same Media
 * admission as above. The KIND is this action's, not the browser's: the image door calls the image
 * batch, the video door the video batch, and a MIME type from the chooser decides nothing. The tenant
 * and the supplying human come from the trusted session; no field here names a connection or account.
 * The server bounds the batch before anything is read. Supplying is custody, not approval.
 */
export async function admitSuppliedDriveImageBatchAction(input: {
  artifactId: string;
  revisionNo: number;
  driveFileIds: string[];
  pickerBinding: string;
}): Promise<SuppliedDriveBatchResult<AdmitSuppliedDriveImageRefusal>> {
  const result = await admitSuppliedDriveBatch("image", await resolveTenantContext(), batchInput(input));
  if (result.status === "processed" && result.summary.admitted > 0) revalidatePath("/operations");
  return result;
}

export async function admitSuppliedDriveVideoBatchAction(input: {
  artifactId: string;
  revisionNo: number;
  driveFileIds: string[];
  pickerBinding: string;
}): Promise<SuppliedDriveBatchResult<AdmitSuppliedDriveVideoRefusal>> {
  const result = await admitSuppliedDriveBatch("video", await resolveTenantContext(), batchInput(input));
  if (result.status === "processed" && result.summary.admitted > 0) revalidatePath("/operations");
  return result;
}

/** Only the four named fields cross; anything else a caller sends is dropped here. */
function batchInput(input: unknown): AdmitSuppliedDriveBatchInput | null {
  if (!input || typeof input !== "object") return null;
  const i = input as Record<string, unknown>;
  if (!Array.isArray(i.driveFileIds)) return null;
  return {
    artifactId: typeof i.artifactId === "string" ? i.artifactId : "",
    revisionNo: typeof i.revisionNo === "number" ? i.revisionNo : Number.NaN,
    driveFileIds: i.driveFileIds as readonly string[],
    pickerBinding: typeof i.pickerBinding === "string" ? i.pickerBinding : "",
  };
}

export async function listRevisionMediaVideosAction(input: {
  artifactId: string;
  revisionNo: number;
}): Promise<RevisionMediaVideoListing> {
  return listRevisionMediaVideos(await resolveTenantContext(), input);
}

export async function readMediaVideoAction(input: { assetId: string }): Promise<ReadMediaVideoResult> {
  return readMediaVideo(await resolveTenantContext(), input?.assetId);
}

/*
 * ── VIDEO CONTENT CHAIN — THE HUMAN DOOR TO TEXT-TO-VIDEO ───────────────────
 *
 * Four pass-throughs, and no authority of their own. The tenant and the requesting human come from
 * the trusted session and are never inputs. Each calls exactly one released function:
 *
 *   request   requestAsyncVideoGeneration   MV-4 register → ONE dispatch (MV-6 transport underneath:
 *                                           provider selection, Director connectivity control, live
 *                                           spend budget — all enforced there, none here)
 *   observe   pollAsyncMediaGeneration      ONE status read, only for a provider-pending job
 *   admit     admitGeneratedVideo           MV-7: exact-host stream → Storage V2 → policy → asset
 *   list      listArtifactVideoGenerations  a read
 *
 * WHAT THESE CANNOT DO: name a tenant; reach a provider except through the lifecycle's own transport
 * resolution; retry or resubmit — a new attempt is a new human request with a new `requestKey`, and
 * a repeated key registers nothing; turn `dispatch-unknown` or an unreadable observation into success
 * or failure; review, select or publish. Completion observation is an explicit human refresh; there
 * is no scheduler. An agent cannot reach them: `resolveTenantContext` yields a human session or null.
 */
export async function requestVideoGenerationAction(input: {
  artifactId: string;
  revisionNo: number;
  promptText: string;
  requestKey: string;
  /**
   * IMAGE → VIDEO: an admitted Media image id, or nothing for text-to-video. An ID — never a URL.
   * The server resolves it against the session tenant and verifies its bytes; no client value can
   * name a provider or storage location.
   */
  sourceAssetId?: string | null;
  /** AP-5A — the in-service agent the human names, when several are in service. A lookup key. */
  agentId?: string | null;
}): Promise<RequestAsyncVideoGenerationResult> {
  const tenant = await resolveTenantContext();
  const result = await requestAsyncVideoGeneration(tenant, {
    artifactId: input?.artifactId,
    revisionNo: input?.revisionNo,
    promptText: input?.promptText,
    requestKey: input?.requestKey,
    sourceAssetId: typeof input?.sourceAssetId === "string" ? input.sourceAssetId : null,
    agentId: input?.agentId ?? null,
  });
  if (result.status !== "refused") revalidatePath("/operations");
  return result;
}

export async function observeVideoGenerationAction(input: {
  invocationId: string;
}): Promise<AsyncTransitionResult> {
  const result = await pollAsyncMediaGeneration(await resolveTenantContext(), input?.invocationId);
  if (result.status !== "refused") revalidatePath("/operations");
  return result;
}

export async function admitGeneratedVideoAction(input: {
  invocationId: string;
}): Promise<AdmitGeneratedVideoResult> {
  const result = await admitGeneratedVideo(await resolveTenantContext(), { invocationId: input?.invocationId });
  if (result.status !== "refused") revalidatePath("/operations");
  return result;
}

export async function listArtifactVideoGenerationsAction(input: {
  artifactIds: readonly string[];
}): Promise<AsyncGenerationListing | { readonly status: "unavailable" }> {
  return listArtifactVideoGenerations(await resolveTenantContext(), input);
}

/** VIDEO CONTENT CHAIN — every admitted video (supplied and generated) of several drafts. A read. */
export async function listArtifactMediaVideosAction(input: {
  artifactIds: readonly string[];
}): Promise<ArtifactMediaVideoListing> {
  return listArtifactMediaVideos(await resolveTenantContext(), input);
}

export async function prepareWorkArtifactAction(input: {
  prompt: string;
  route: string;
  artifactType: WorkArtifactType;
  /*
   * CGO-3. The human's declaration of where the prepared content is meant to go, carried to the
   * released validator unchanged. Required for a content draft, refused on every other type.
   */
  intendedDestination?: ContentDestination;
  title: string;
  conversationId?: string;
  artifactId?: string;
  /*
   * CONTENT-GROUND-1 — a BOOLEAN, and deliberately never a string.
   *
   * The human asks for their organization's own observed Instagram captions to be shown to the
   * model as voice examples. What the model actually reads is resolved server-side from THIS
   * tenant's authoritative observations. A `supplement?: string` here would be one convenient field
   * and an open channel from any client straight into the model's brief.
   */
  useOwnContentGrounding?: boolean;
  /**
   * AP-5A — the in-service agent the human names as author, when several are in service. Carried
   * to the preparation seam unchanged; the authorship resolver verifies it, never this action.
   */
  agentId?: string;
  /** CONTENT-AGENT-2 — staleness keys, re-checked by the seam and its writer; never authority. */
  expectedRevisionNo?: number;
  reviewBasisDecisionId?: string;
}): Promise<PreparationClientResult & { grounding?: OwnContentGrounding }> {
  const tenant = await resolveTenantContext();

  /*
   * The destination the grounding is gated on is the DRAFT'S, read from the Work Artifact
   * authority — never the client's restatement of it, and never the model's opinion.
   */
  let destination: ContentDestination | null | undefined = input.intendedDestination;
  if (input.artifactId) {
    const listing = await listWorkArtifacts(tenant);
    destination =
      listing.status === "read"
        ? listing.artifacts.find((a) => a.id === input.artifactId)?.intendedDestination
        : undefined;
  }

  const grounding = await resolveOwnContentGrounding(tenant, {
    requested: input.useOwnContentGrounding === true,
    destination,
  });

  /*
   * The released call, unchanged in its authority: the preparation seam resolves the tenant session
   * itself, exactly as before. The only addition is a supplement this server derived — never a
   * field a client supplied.
   */
  const result = await prepareWorkArtifact(
    { ...input, observationSupplement: grounding.supplement },
    { resolveTenant: resolveTenantContext },
  );
  if (result.status === "prepared") revalidatePath("/operations");
  /* The disposition travels beside the result, never folded into it. Carries no caption text. */
  const { supplement: _supplement, ...disposition } = grounding;
  void _supplement;
  /* The answer stays on the server; the surface gets the outcome and, on a fallback, its closed reason. */
  return { ...toPreparationClientResult(result), grounding: disposition };
}

/**
 * REV-3 — WHICH RECORDED WORK DECLARES EACH PREPARED ARTIFACT AS EVIDENCE.
 *
 * READS, GROUPS, AND OWNS NOTHING. The relationship belongs to the Work Authority and is read
 * through WEV-1's released seam — the one that already serves both directions. This action adds no
 * reader, no table and no write path: there is no way to declare, withdraw or edit a relationship
 * from anywhere in this file, and the artifact authority gains no say over it.
 *
 * The two reads are independent, so they run together. `listArtifacts` is injected with the listing
 * this surface has ALREADY fetched, so resolving referent labels costs no second artifact query —
 * the released seam's own injection point, used for its intended purpose.
 */
export async function readArtifactWorkPurposeAction(): Promise<ArtifactWorkPurposeIndex> {
  const tenant = await resolveTenantContext();
  const listing = await listWorkArtifacts(tenant);
  const [evidence, register] = await Promise.all([
    readWorkEvidenceReferences(tenant, { listArtifacts: async () => listing }),
    readWorkRegister(tenant),
  ]);
  return indexArtifactWorkPurpose(evidence, register);
}

/*
 * ═══════════════════════════════════════════════════════════════════════════
 * R3R — RECORDED RECIPIENTS
 *
 * Same workspace, same reason. `heby.operations.send-communication` declares
 * `ownerWorkspace: "operations"` and names both `draftRef` and `recipientRef`, so the two
 * referents that action needs live under one owner. No new workspace, no new navigation, and
 * emphatically no CRM surface: list, add, retire, and nothing else.
 *
 * CREATION IS HUMAN ONLY. There is no Heby entry point below and none anywhere else — the writer
 * hard-codes `createdByType: "human"`. A model that infers "Jane at jane@example.com" from prose
 * cannot record her; the action that names an unrecorded recipient fails instead, which is the
 * behaviour R3W's record-ref repair already established for referents that do not exist.
 *
 * RECORDING AN ADDRESS IS NOT APPROVING A SEND. Nothing here consults Governance, issues a permit,
 * or causes an effect.
 * ═══════════════════════════════════════════════════════════════════════════
 */

/** Record one addressable recipient. Human-authored, always. */
export async function createExternalRecipientAction(input: {
  displayName: string;
  endpointKind: RecipientEndpointKind;
  endpointValue: string;
}): Promise<CreateRecipientResult> {
  const tenant = await resolveTenantContext();
  const result = await createExternalRecipient(tenant, input);
  if (result.status === "created") revalidatePath("/operations");
  return result;
}

/**
 * Retire one recipient. The stored address is left exactly as it was — this is not a delete and
 * not an erasure, so a permit or audit entry naming it still resolves to the same bytes.
 */
export async function retireExternalRecipientAction(input: {
  recipientRef: string;
}): Promise<RetireRecipientResult> {
  const tenant = await resolveTenantContext();
  const result = await retireExternalRecipient(tenant, input);
  if (result.status === "retired") revalidatePath("/operations");
  return result;
}

/** This tenant's live recipients — the only set an action may name. */
export async function listActiveRecipientsAction(): Promise<RecipientListing> {
  const tenant = await resolveTenantContext();
  return listActiveRecipients(tenant);
}

/** What this tenant used to hold. Readable, and deliberately not proposable. */
export async function listRetiredRecipientsAction(): Promise<RecipientListing> {
  const tenant = await resolveTenantContext();
  return listRetiredRecipients(tenant);
}

/**
 * Resolve one exact reference, whatever its status.
 *
 * This is where the human approving a send gets the address from — a server-side read at the
 * approval surface, rather than the model's context window. Never substitutes: an unresolvable
 * reference is refused, not repaired to a similar one.
 */
export async function resolveRecipientReferenceAction(input: {
  recordRef: string;
}): Promise<ResolveRecipientResult> {
  const tenant = await resolveTenantContext();
  return resolveRecipientReference(tenant, input.recordRef);
}
