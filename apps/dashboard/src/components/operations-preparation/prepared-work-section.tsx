"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  createWorkArtifactAction,
  readWorkArtifactHistoryAction,
  retireWorkArtifactAction,
  reviseWorkArtifactAction,
} from "@/app/(dashboard)/operations/actions";
import {
  CONTENT_DESTINATION_LABELS,
  CONTENT_DESTINATION_NON_CLAIMS,
  CONTENT_DESTINATIONS,
  CONTENT_DRAFT_TYPE,
  CONTENT_PREPARATION_DISTINCTIONS,
  WORK_ARTIFACT_AUTHORSHIP_NON_CLAIMS,
  WORK_ARTIFACT_LIST_AUTHORSHIP_NON_CLAIM,
  workArtifactAuthorLabel,
} from "@/features/work-artifacts/contracts";
import type {
  ContentDestination,
  WorkArtifactRevisionView,
  WorkArtifactType,
  WorkArtifactValidationProblem,
  WorkArtifactView,
} from "@/features/work-artifacts/contracts";
import type { WorkArtifactListing } from "@/features/work-artifacts/read-work-artifacts.server";
import {
  ARTIFACT_WORK_PURPOSE_NON_CLAIMS,
  NO_DECLARED_WORK_PURPOSE,
  WORK_PURPOSE_UNAVAILABLE,
  type ArtifactWorkPurposeIndex,
  type ArtifactWorkPurposeItem,
} from "@/features/organizational-work/artifact-work-purpose";
import { ReferenceChip } from "./reference-chip";
import { ArtifactRevisionReview } from "./artifact-revision-review";
import { PrepareDraftWithHebun, PrepareRevisionWithHebun } from "./prepare-with-hebun";
import type { AgentOption } from "@/components/agents/agent-choice-select";
import {
  readArtifactRevisionReviewStatesAction,
  readCurrentRevisionReviewStatesAction,
} from "@/app/(dashboard)/operations/actions";
import {
  ARTIFACT_ROW_REVIEW_LABELS,
  artifactRowReviewStatus,
  type ArtifactCurrentReviewStates,
  type ArtifactRevisionReviewState,
} from "@/features/work-artifact-review/contracts";

/*
 * prepared-work-section.tsx — what exact draft could eventually be proposed (OPS-P1).
 *
 * ── A REFERENCE NAMES ONE EXACT REVISION ─────────────────────────────────────
 *
 * `work-artifact/<uuid>@<n>` carries the revision inside it, and that is the whole point: an
 * artifact-only reference would be a moving target, so approving "draft X", revising X, and sending
 * would deliver bytes nobody approved. Revising here APPENDS — the previous revision stays
 * byte-identical, and no writer anywhere can edit revision content in place. A proposal already
 * bound to `@n` therefore cannot be changed by creating `@n+1`.
 *
 * The chip shows `currentRef`, the reference for the CURRENT revision, taken from the authoritative
 * view. This component never assembles one.
 *
 * ── WHAT IS NOT SHOWN ────────────────────────────────────────────────────────
 *
 * `WorkArtifactView` carries `tenantId` and a raw `id`; neither is rendered. `contentDigest`,
 * `authoredByActorId` and `sourceMessageId` on a revision are integrity and audit internals and are
 * not rendered either. What a human needs to choose a draft is its title, its kind, which revision
 * is current, the text itself — and, since REV-1, WHO WROTE IT.
 *
 * ── REV-1 · AUTHORSHIP IS A CLASSIFICATION, NOT AN IDENTIFIER ────────────────
 *
 * `authoredByActorType` left the withheld set and `authoredByActorId` did not, which is the whole
 * shape of this change. OPS-P1 withheld both as audit internals, and for the type that was correct
 * at the time: every revision then in existence was written by a person, so the field distinguished
 * nothing. AGENT-RUNTIME-0, CGO-3, CGO-4 and CGO-7 falsified that — in production four revisions
 * are human-authored and three are agent-authored, and this surface rendered all seven identically.
 *
 * A reviewer needs to know a MODEL wrote the text. They do not need the row id of the writer, so
 * the identifier stays withheld and the firewall still proves it.
 *
 * Nothing about the artifact changes by being looked at. This component reads and renders the
 * artifact; it writes no artifact state. A Governance review decision about a revision is a
 * separate act (TRH-10), recorded in the decision ledger through `ArtifactRevisionReview`, and the
 * artifact authority holds no review state of its own.
 *
 * ── CGO-8 · EACH ROW SAYS WHERE ITS CURRENT REVISION STANDS ──────────────────
 *
 * The review state of the current revision is shown on the row itself, derived by the review
 * authority from the ledger, so a reviewer can see what awaits a decision without opening every
 * History. It is one of four closed answers, and a ledger that could not be read is *Review state
 * unknown*, never *Awaiting review*. It authorizes nothing: an accepted revision is accepted for a
 * next internal step, not for publishing, sending or execution.
 *
 * ── CGO-9 · A HUMAN MAY ASK HEBUN TO PREPARE ─────────────────────────────────
 *
 * Beside writing by hand, a person may ask Hebun to prepare a content draft or a new revision of
 * one (`prepare-with-hebun.tsx`). The result is an agent-authored revision in this same list, and it
 * reaches review the same way every other revision does.
 *
 * NOTHING HERE PROPOSES. Authoring prepared work asks nothing of Governance and creates no action
 * request; `/send` in Heby remains the only way a proposal is filed.
 */

const REFUSAL_WORDING: Record<string, string> = {
  unauthenticated: "Your session could not be resolved, so nothing was written.",
  "invalid-input": "That draft was not written — see the problems listed.",
  "persistence-unavailable": "Durable storage is not reachable, so nothing was written.",
  "artifact-not-found": "That draft could not be found for your organization.",
  "artifact-retired": "That draft is retired and takes no further revisions.",
  "source-message-not-found": "The named source message could not be found.",
};

/*
 * REV-3 — the declared work relationship for ONE artifact, rendered secondary to the draft itself.
 *
 * Three states, and they are three different facts. `undefined` here means the index could not be
 * read at all and says so; an empty list means this organization has declared nothing, which is a
 * real answer; a non-empty list names every work item that declares it, because one artifact may
 * legitimately be evidence for several.
 *
 * A work item the register could not name is shown as unresolved rather than dropped — the entry is
 * the Work Authority's, and only its label is missing.
 */
function DeclaredWorkPurpose({ items }: { items: readonly ArtifactWorkPurposeItem[] | undefined }) {
  if (items === undefined) {
    return <p className="text-xs text-fg-muted">{WORK_PURPOSE_UNAVAILABLE}</p>;
  }
  if (items.length === 0) {
    return <p className="text-xs text-fg-muted">{NO_DECLARED_WORK_PURPOSE}</p>;
  }
  return (
    <ul>
      {items.map((item) => (
        <li key={item.workItemId} className="text-xs text-fg-muted">
          {item.title === null
            ? "Declared evidence for recorded work Hebun could not name here."
            : `Declared evidence for: ${item.title} · declared ${item.declaredState}`}
        </li>
      ))}
    </ul>
  );
}

function ArtifactRow({
  artifact,
  workPurpose,
  initialReview,
  agents,
}: {
  artifact: WorkArtifactView;
  workPurpose: readonly ArtifactWorkPurposeItem[] | undefined;
  initialReview: ArtifactCurrentReviewStates;
  agents: readonly AgentOption[];
}) {
  const [revisionText, setRevisionText] = useState("");
  const [reviewStates, setReviewStates] = useState<readonly ArtifactRevisionReviewState[] | null>(null);
  const [history, setHistory] = useState<readonly WorkArtifactRevisionView[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const retired = artifact.lifecycleStatus === "retired";
  /* CGO-8. The row's own copy of the ledger answer, replaced whenever a decision or revision lands. */
  const [rowReview, setRowReview] = useState<ArtifactCurrentReviewStates>(initialReview);
  const rowState = rowReview.status === "read" ? rowReview.states[artifact.id] : undefined;
  /*
   * A state read for an EARLIER revision says nothing about the current one. If the row's copy is
   * about a different revision than the one this row now names, it is unknown until re-read.
   */
  const rowStatus =
    rowState && rowState.revisionNo !== artifact.currentRevision
      ? "unknown"
      : artifactRowReviewStatus(rowReview, artifact.id);

  /* Re-read the authoritative derived state. Never computed here, never assumed from the click. */
  async function rereadReview(currentRevision: number) {
    setRowReview(
      await readCurrentRevisionReviewStatesAction({
        artifacts: [{ artifactId: artifact.id, revisionNo: currentRevision }],
      }),
    );
    if (history) {
      setReviewStates(await readArtifactRevisionReviewStatesAction({ artifactId: artifact.id }));
    }
  }

  return (
    /*
     * OPS-VIS-3. AN OPERATIONAL ROW, not a document block. Every fact the row carried is still
     * carried, and each is still worded "revision N" so it cannot be read as a property of the
     * artifact — what changed is that the five stacked paragraphs became a title line, one wrapped
     * meta line, and a disclosure for the two facts a reader consults rather than scans.
     */
    <li className="border-b border-border-subtle py-2 last:border-b-0">
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <p className="truncate text-sm font-medium text-fg-primary">{artifact.title}</p>
          <p className="text-xs text-fg-secondary">
            {artifact.artifactType} · revision {artifact.currentRevision}
            {/*
              * CGO-1. Rendered as "prepared for", never as "publishes to" or "connected to" — the
              * row records an intention, and the wording is the only thing stopping a reader from
              * upgrading it into a capability.
              */}
            {artifact.intendedDestination
              ? ` · prepared for ${CONTENT_DESTINATION_LABELS[artifact.intendedDestination]}`
              : ""}
            {retired ? " · retired" : ""}
          </p>
          {/*
            * REV-2. The author of the CURRENT revision — the same revision the line above names, and
            * the one `currentRef` points at. Rendered as its own line rather than appended to that
            * one so it cannot be read as a property of the artifact, and worded "revision N" for the
            * same reason. REV-1's vocabulary resolves it; an unrecognised actor type says it is
            * unknown rather than defaulting to a person.
            */}
          <p className="text-[0.7rem] leading-4 text-fg-muted">
            revision {artifact.currentRevision}:{" "}
            {workArtifactAuthorLabel(artifact.currentRevisionAuthoredByActorType)}
          </p>
          {/*
            * CGO-8. Its own line, worded "revision N" like the author line above, so it cannot be
            * read as a property of the artifact or of any other revision.
            */}
          <p className="text-[0.7rem] leading-4 text-fg-muted" data-review-status={rowStatus}>
            Governance review of revision {artifact.currentRevision}:{" "}
            <span className="font-medium text-fg-secondary">{ARTIFACT_ROW_REVIEW_LABELS[rowStatus]}</span>
          </p>
          {/*
            The declared work purpose and the canonical reference are CONSULTED, not scanned: one
            answers "what recorded work is this evidence for", the other is copied into `/send`.
            Both stay one click away and neither lost a word — including the sentence that says an
            unreadable relationship is unknown rather than "serves no work".
          */}
          <details className="min-w-0 pt-0.5">
            <summary className="cursor-pointer select-none text-[0.7rem] text-fg-muted">
              Reference and declared purpose
            </summary>
            <div className="space-y-1 pt-1">
              <DeclaredWorkPurpose items={workPurpose} />
              <ReferenceChip reference={artifact.currentRef} />
            </div>
          </details>
        </div>
        <div className="flex shrink-0 gap-2 self-start">
          {/* HEBY-REPORT-CONTEXT-1. Opens the chat with this exact revision selected. It sends nothing by itself. */}
          {retired ? null : (
            <Link
              href={`/heby?report=${encodeURIComponent(artifact.currentRef)}`}
              aria-label={`Talk to Heby about ${artifact.title}`}
              className="rounded border border-border-subtle px-2 py-1 text-xs text-fg-secondary transition-colors hover:border-border hover:text-fg-primary"
            >
              Talk to Heby
            </Link>
          )}
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const revisions = await readWorkArtifactHistoryAction({ artifactId: artifact.id });
                /*
                 * The history seam returns the revisions directly, with no unavailable branch. An
                 * artifact always holds at least revision 1, so an EMPTY array cannot mean "no
                 * revisions" — it means the read did not resolve. Rendering nothing would state the
                 * opposite of what is known, so it says so instead.
                 */
                if (revisions.length === 0) {
                  setMessage("The revision history did not resolve. This is unknown, not empty.");
                  return;
                }
                setHistory(revisions);
                /* The DERIVED review state, read from the Governance ledger in the same click. */
                setReviewStates(await readArtifactRevisionReviewStatesAction({ artifactId: artifact.id }));
              })
            }
            className="rounded border border-border-subtle px-2 py-1 text-xs text-fg-secondary transition-colors hover:border-border hover:text-fg-primary disabled:opacity-50"
          >
            History
          </button>
          {retired ? null : (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await retireWorkArtifactAction({ artifactId: artifact.id });
                  setMessage(
                    result.status === "retired"
                      ? "Retired. Every revision stays readable."
                      : (REFUSAL_WORDING[result.reason] ?? `Not retired: ${result.reason}.`),
                  );
                })
              }
              className="rounded border border-border-subtle px-2 py-1 text-xs text-fg-secondary transition-colors hover:border-border hover:text-fg-primary disabled:opacity-50"
            >
              Retire
            </button>
          )}
        </div>
      </div>

      {/*
        OPS-VIS-2. The two revision controls REST CLOSED.
        Every non-retired row rendered both of them open, so a listing of five drafts was five
        textareas, two buttons each, before a single word of the work could be read. Collapsing
        them changes neither control: the manual form is the same form, with the same marker, the
        same labels, the same single action and the same disclaimer, and the Hebun control is
        untouched inside its own file. What changed is that a human now opens the one they mean —
        which is the same defect OPS-UI-CLARITY closed, one level further out.
      */}
      {retired ? null : (
        <details className="mt-3 min-w-0">
          <summary className="cursor-pointer select-none text-xs font-medium text-fg-secondary">
            Revise this draft
          </summary>
      {retired ? null : (
        <form
          data-manual-revision="section"
          className="mt-3 space-y-2 rounded border border-border-subtle px-3 py-3"
          onSubmit={(event) => {
            event.preventDefault();
            startTransition(async () => {
              setMessage(null);
              const result = await reviseWorkArtifactAction({
                artifactId: artifact.id,
                content: revisionText,
              });
              if (result.status === "revised") {
                setRevisionText("");
                await rereadReview(result.revisionNo);
                setMessage(
                  `Manual revision ${result.revisionNo} saved, authored by you. Earlier revisions are unchanged.`,
                );
                return;
              }
              if (result.status === "invalid") {
                setMessage(result.problems.map((problem) => problem.message).join(" "));
                return;
              }
              setMessage(REFUSAL_WORDING[result.reason] ?? `Not revised: ${result.reason}.`);
            });
          }}
        >
          {/*
            * NAMED, AND NAMED AS THE HUMAN ONE. This control and the Hebun one below it were two
            * adjacent bare textareas telling a reader apart only by placeholder text, and a real
            * production revision was written into the wrong one. The heading says whose hand this
            * is, the helper sentence says what saving does, and the button says it again — because
            * the label a person reads last is the one on the thing they click.
            */}
          <p className="text-xs font-medium text-fg-primary">Manual revision</p>
          <p className="text-xs text-fg-muted">
            Saving here creates a new revision authored by you, not by Hebun. Earlier revisions stay
            byte-identical, and the new one still awaits Governance review.
          </p>
          <label className="block space-y-1">
            <span className="block text-xs text-fg-secondary">Revision text</span>
            <textarea
              value={revisionText}
              onChange={(event) => setRevisionText(event.target.value)}
              rows={3}
              placeholder="Write the new revision text"
              className="w-full rounded border border-border-subtle bg-surface px-2 py-1.5 text-xs text-fg-primary placeholder:text-fg-muted"
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="rounded border border-border-subtle px-3 py-1.5 text-xs text-fg-secondary transition-colors hover:border-border hover:text-fg-primary disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save manual revision"}
          </button>
        </form>
      )}

      {/*
        * CGO-9. Only a content draft that still takes revisions. The seam re-checks both facts
        * against the tenant, so this condition is a courtesy, not the boundary.
        */}
      {!retired && artifact.artifactType === CONTENT_DRAFT_TYPE ? (
        <PrepareRevisionWithHebun
          artifactId={artifact.id}
          title={artifact.title}
          onPrepared={rereadReview}
          agents={agents}
          /*
            * CONTENT-AGENT-2 — offered only when the row's ledger read is about THIS revision and its
            * latest decision is a change request. The seam and its writer re-check both server-side.
            */
          changeRequest={
            rowState &&
            rowState.revisionNo === artifact.currentRevision &&
            rowState.decision === "changes-requested" &&
            rowState.decisionId
              ? { revisionNo: rowState.revisionNo, decisionId: rowState.decisionId }
              : undefined
          }
        />
      ) : null}
        </details>
      )}

      {message ? <p className="mt-2 text-xs text-fg-secondary">{message}</p> : null}

      {history ? (
        <ol className="mt-2 space-y-1 border-l border-border-subtle pl-3">
          {history.map((revision) => (
            <li key={revision.revisionNo} className="text-xs text-fg-secondary">
              <span className="font-mono text-fg-muted">@{revision.revisionNo}</span>
              {revision.current ? " · current" : ""} — {revision.content}
              {/*
                * REV-1. Adjacent to the bytes, deliberately: this is the moment a reader is
                * deciding what to make of the text, and it is the moment "a model wrote this"
                * matters. Resolved from the authoritative revision view through a pure vocabulary
                * that names an unrecognised actor type as unknown rather than defaulting it.
                */}
              <span className="mt-0.5 block text-fg-muted">
                {workArtifactAuthorLabel(revision.authoredByActorType)}
              </span>
              {/*
                * TRH-10. The review control sits WITH the bytes it decides about, for the same
                * reason the author label does: the judgement is made at the moment of reading, and
                * a control placed anywhere else would be deciding about something the reader is not
                * looking at. It is per revision because a decision binds to one exact revision.
                */}
              <ArtifactRevisionReview
                artifactId={artifact.id}
                revisionId={revision.id}
                revisionNo={revision.revisionNo}
                state={reviewStates?.find((s) => s.revisionId === revision.id)}
                reviewable={!retired}
                workPurpose={workPurpose}
                onDecided={() => rereadReview(artifact.currentRevision)}
              />
            </li>
          ))}
        </ol>
      ) : null}

      {/*
        * WHAT SEEING THE AUTHOR DOES NOT MEAN. Shown with the history rather than in a footnote,
        * for the reason CGO-1 gives about the destination caption: the collapse happens at the
        * moment of reading, so the denial belongs there.
        */}
      {history ? (
        <ul className="mt-2 space-y-0.5">
          {WORK_ARTIFACT_AUTHORSHIP_NON_CLAIMS.map((claim) => (
            <li key={claim} className="text-xs text-fg-muted">
              {claim}
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}


export function PreparedWorkSection({
  listing,
  workPurpose,
  reviewStates,
  agents = [],
}: {
  readonly listing: WorkArtifactListing;
  readonly workPurpose: ArtifactWorkPurposeIndex;
  readonly reviewStates: ArtifactCurrentReviewStates;
  /** AP-5A — the in-service agents, from the identity read, for naming who prepares. */
  readonly agents?: readonly AgentOption[];
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [artifactType, setArtifactType] = useState<WorkArtifactType>("message-draft");
  /*
   * CGO-1. Held even while another type is selected so switching away and back does not silently
   * lose the operator's choice. It is only SENT for a content draft — see the submit handler.
   */
  const [intendedDestination, setIntendedDestination] = useState<ContentDestination>("instagram");
  const [problems, setProblems] = useState<readonly WorkArtifactValidationProblem[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  /* Rendered ONLY when the listing was actually read. An unreadable listing has no count. */
  const preparedCount = listing.status === "unavailable" ? null : listing.artifacts.length;

  return (
    /*
     * OPS-VIS-3. The primary workspace, read in the order a workspace is read: what is in flight,
     * then the control that adds to it. The sentence describing what writing a draft does NOT do
     * moved inside the authoring form — it is a statement about an act, and it belongs where the
     * act happens rather than in the panel's resting state. It is unchanged, and so is every
     * non-claim rendered around the listing below.
     */
    <section className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-surface p-3">
      <header className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-sm font-semibold text-fg-primary">Work in flight</h2>
        <span className="text-xs tabular-nums text-fg-muted">
          {preparedCount === null ? "count unknown" : `${preparedCount} prepared`}
        </span>
      </header>


      {/*
        The list leads. Height-capped and scrolling inside its own card, so a long backlog does not
        push the act boundary below the first screen.
      */}
      <div className="min-w-0 max-h-[32rem] overflow-y-auto">
        {listing.status === "unavailable" ? (
          /* UNAVAILABLE IS NOT EMPTY. */
          <p className="text-xs text-warning">
            Your prepared work could not be read ({listing.reason}), so this list is unknown rather
            than empty.
          </p>
        ) : listing.artifacts.length === 0 ? (
          /*
             A DELIBERATE empty state, and a TRUE one: the listing resolved and holds nothing. It
             says which of the two it is, because "nothing here" and "we could not look" are the
             two facts this panel must never blur.
          */
          <div className="flex min-w-0 flex-col items-start gap-1 rounded-lg border border-dashed border-border-subtle px-3 py-6">
            <p className="text-sm font-medium text-fg-secondary">Nothing is in flight.</p>
            <p className="text-xs text-fg-muted">
              No prepared work yet. The list was read successfully — this is the real state.
            </p>
          </div>
        ) : (
          <>
            {/*
              * REV-2. Said ONCE, above the list, and adjacent to the labels it bounds. A listing row
              * stands for an artifact that may have several revisions by different authors, so the
              * reader is told the label is about the current revision before reading any of them.
              */}
            <p className="mb-2 text-xs text-fg-muted">{WORK_ARTIFACT_LIST_AUTHORSHIP_NON_CLAIM}</p>
            {/*
              * REV-3. Said once, above the rows, adjacent to the relationships it bounds — the same
              * placement REV-2 used, and for the same reason: a reader must know what a declaration
              * is not before reading one.
              */}
            <ul className="mb-2">
              {ARTIFACT_WORK_PURPOSE_NON_CLAIMS.map((claim) => (
                <li key={claim} className="text-xs text-fg-muted">
                  {claim}
                </li>
              ))}
            </ul>
            <ul>
              {listing.artifacts.map((artifact) => (
                <ArtifactRow
                key={artifact.currentRef}
                artifact={artifact}
                agents={agents}
                /*
                 * REV-3. `undefined` ONLY when the relationship could not be read. When it WAS
                 * read, an artifact nobody declared gets an empty list — a real answer — so a read
                 * failure can never be rendered as "serves no work".
                 */
                workPurpose={
                  workPurpose.status === "available"
                    ? (workPurpose.byArtifactId[artifact.id] ?? [])
                    : undefined
                }
                initialReview={reviewStates}
              />
              ))}
            </ul>
          </>
        )}
      </div>
      {/*
        Authoring is SECONDARY: a native <details>, collapsed by default, needing no new
        interaction framework and working before hydration.
      */}
      <details className="min-w-0 rounded-lg border border-border-subtle bg-surface-sunken">
        <summary className="cursor-pointer select-none px-3 py-2 text-xs font-medium text-fg-secondary">
          + Write a new draft
        </summary>
        <div className="border-t border-border-subtle px-3 pb-3 pt-3">
      <p className="mb-2 text-xs leading-5 text-fg-secondary">
        What exact draft could eventually be proposed. Writing a draft here proposes nothing and
        sends nothing.
      </p>
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(async () => {
            setProblems([]);
            setMessage(null);
            const result = await createWorkArtifactAction({
              artifactType,
              title,
              content,
              /*
               * ONLY for a content draft. Sending it on any other type is refused by the domain
               * validator, and rightly — an operational plan has no destination.
               */
              ...(artifactType === CONTENT_DRAFT_TYPE ? { intendedDestination } : {}),
            });
            if (result.status === "created") {
              setTitle("");
              setContent("");
              setMessage(`Written as revision ${result.revisionNo}.`);
              return;
            }
            if (result.status === "invalid") {
              setProblems(result.problems);
              return;
            }
            setMessage(REFUSAL_WORDING[result.reason] ?? `Not written: ${result.reason}.`);
          });
        }}
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Title"
            className="min-w-0 flex-1 rounded border border-border-subtle bg-surface-2 px-2 py-1.5 text-sm text-fg-primary placeholder:text-fg-muted"
          />
          <select
            value={artifactType}
            onChange={(event) => setArtifactType(event.target.value as WorkArtifactType)}
            className="shrink-0 rounded border border-border-subtle bg-surface-2 px-2 py-1.5 text-sm text-fg-primary"
          >
            <option value="message-draft">message-draft</option>
            <option value="operational-plan">operational-plan</option>
            <option value={CONTENT_DRAFT_TYPE}>content-draft</option>
          </select>
        </div>

        {/*
          * CGO-1 — the destination picker, shown ONLY for a content draft because only that type
          * may carry one. A closed list, so an operator cannot type a destination Hebun has never
          * reasoned about, and the caption underneath states what choosing one does NOT do.
          */}
        {artifactType === CONTENT_DRAFT_TYPE ? (
          <div className="space-y-1 rounded border border-border-subtle bg-surface-2 px-2 py-2">
            <label className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
              <span className="text-xs text-fg-secondary">Prepared for</span>
              <select
                value={intendedDestination}
                onChange={(event) =>
                  setIntendedDestination(event.target.value as ContentDestination)
                }
                className="shrink-0 rounded border border-border-subtle bg-surface-1 px-2 py-1 text-sm text-fg-primary"
              >
                {CONTENT_DESTINATIONS.map((destination) => (
                  <option key={destination} value={destination}>
                    {CONTENT_DESTINATION_LABELS[destination]}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-xs text-fg-muted">
              A declared preparation target. {CONTENT_DESTINATION_NON_CLAIMS.join(" ")}
            </p>
            {/*
              * The four collapses, rendered in order. They are here rather than in a footnote
              * because this is the moment an operator declares a destination — the one point where
              * "prepared for Instagram" is most likely to be read as "will be posted to Instagram".
              */}
            <p className="text-xs text-fg-muted">
              {CONTENT_PREPARATION_DISTINCTIONS.join(" · ")}
            </p>
          </div>
        ) : null}
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          rows={3}
          placeholder="Draft text"
          className="w-full rounded border border-border-subtle bg-surface-2 px-2 py-1.5 text-sm text-fg-primary placeholder:text-fg-muted"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded border border-border-subtle px-3 py-1.5 text-sm text-fg-secondary transition-colors hover:border-border hover:text-fg-primary disabled:opacity-50"
        >
          {pending ? "Writing…" : "Write draft"}
        </button>
      </form>
      {problems.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {problems.map((problem) => (
            <li key={`${problem.field}-${problem.code}`} className="text-xs text-error">
              {problem.message}
            </li>
          ))}
        </ul>
      ) : null}
      {message ? <p className="mt-2 text-xs text-fg-secondary">{message}</p> : null}

      <PrepareDraftWithHebun agents={agents} />
        </div>
      </details>
    </section>
  );
}
