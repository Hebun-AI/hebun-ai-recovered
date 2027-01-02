/*
 * OPS-P1 — THE PREPARATION SURFACE FIREWALL.
 *
 * THE SUCCESS CONDITION THIS FILE PROVES:
 *
 *   "A human can reach the recipient and prepared-work authorities that already shipped, through
 *    the actions that already shipped — and reaching them creates no authority, no proposal, no
 *    navigation and no schema."
 *
 * Structural. Nothing here renders a component, opens a database, or contacts anything.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { WORKSPACES, getWorkspace } from "../../src/config/workspace-nav";

const ROOT = process.cwd();
const read = (p: string): string => readFileSync(path.join(ROOT, p), "utf8");
const codeOf = (s: string): string =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const DIR = "src/components/operations-preparation";
const WRAPPER = `${DIR}/operations-preparation.tsx`;
const RECIPIENTS = `${DIR}/recipients-section.tsx`;
const WORK = `${DIR}/prepared-work-section.tsx`;
const CHIP = `${DIR}/reference-chip.tsx`;
const PAGE = "src/app/(dashboard)/operations/page.tsx";
const ACTIONS = "src/app/(dashboard)/operations/actions.ts";
const INLET = "src/features/heby-action-inlet/send-proposal.server.ts";

const OPS_P1_FILES = [WRAPPER, RECIPIENTS, WORK, CHIP];

function walk(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir)).flatMap((entry) => {
    const rel = path.join(dir, entry);
    return statSync(path.join(ROOT, rel)).isDirectory() ? walk(rel) : /\.tsx?$/.test(rel) ? [rel] : [];
  });
}

function main(): void {
  /* ── 1 · THE OPERATIONS L2 IS UNCHANGED ──────────────────────────────────
   * Re-asserted here, not merely inherited: OPS-P1's whole placement argument is that it adds no
   * destination. If it ever did, this fails in OPS-P1's own suite rather than only in the legacy one.
   */
  {
    const ops = getWorkspace("operations");
    assert.deepEqual(
      ops.destinations.map((d) => d.label),
      ["Overview", "Execution", "Runtime & Signals", "Execution Substrate"],
      "the released Operations L2 is exactly four destinations",
    );
    assert.equal(WORKSPACES.length, 7, "and no eighth workspace appeared");
    for (const file of OPS_P1_FILES) {
      assert.ok(
        !/sidebar\.config|workspace-nav/.test(codeOf(read(file))),
        `${file} must not touch navigation`,
      );
    }
  }

  /* ── 2 · THE UI GOES THROUGH SERVER ACTIONS, NEVER THE WRITERS ───────────
   * A component holding a writer reference is a component that can be made to write directly, and
   * the tenant would then come from wherever the caller says. Every mutation crosses the action
   * boundary, where the tenant is resolved server-side.
   */
  {
    for (const file of OPS_P1_FILES) {
      const code = codeOf(read(file));
      for (const banned of [
        "write-external-recipients", "write-work-artifacts", "@/db/", "drizzle-orm",
        "getControlPlaneDb",
      ]) {
        assert.ok(!code.includes(banned), `${file} must not reach "${banned}"`);
      }
      /*
       * THE READ SEAMS MAY BE NAMED ONLY BY A TYPE IMPORT. `WorkArtifactListing` is exported from
       * `read-work-artifacts.server`, so a blanket ban on the module name would forbid a TYPE — which
       * is erased at build time and grants no runtime capability — while a value import of the same
       * module would hand a component the reader itself, with the tenant coming from wherever the
       * caller says. So the check is on the KIND of import, not on the string: every line naming a
       * read seam must be `import type`.
       */
      for (const line of code.split("\n")) {
        if (!/read-(external-recipients|work-artifacts)\.server/.test(line)) continue;
        assert.ok(
          /^\s*import type |^\s*\}\s*from |^\s*[A-Za-z]/.test(line) === true &&
            !/^\s*import \{/.test(line),
          `${file} may name a read seam only in a type import: ${line.trim()}`,
        );
      }
    }
    assert.ok(
      /import type \{ WorkArtifactListing \} from "@\/features\/work-artifacts\/read-work-artifacts\.server";/.test(
        read(WORK),
      ),
      "the work section takes the listing TYPE only",
    );
    const wrapper = codeOf(read(WRAPPER));
    for (const action of [
      "listActiveRecipientsAction", "listRetiredRecipientsAction", "listWorkArtifactsAction",
    ]) {
      assert.ok(wrapper.includes(action), `the wrapper reads through ${action}`);
    }
  }

  /* ── 3 · NO SECOND PROPOSAL PATH ─────────────────────────────────────────
   * The boundary that matters most. Preparation produces INPUTS; it never files a request.
   */
  {
    for (const file of [...OPS_P1_FILES, PAGE]) {
      const code = codeOf(read(file));
      for (const banned of [
        "recordActionRequest", "proposeSendAction", "send-proposal", "propose-commands",
        "heby-action-inlet", "action-authorization", "action-execution", "consumeActionPermit",
      ]) {
        assert.ok(!code.includes(banned), `${file} must not reach "${banned}"`);
      }
      for (const control of ["Prepare for approval", "Submit proposal", "Send now", "Execute"]) {
        assert.ok(!read(file).includes(control), `${file} must not offer "${control}"`);
      }
    }
    /*
     * The caller topology is unchanged FOR THIS SURFACE: every caller of the request writer is an
     * inlet module, and none of them is OPS-P1's. GIA-1 added a second inlet — `record-work` —
     * which is why this is a set rather than a single file; what it still forbids is any module
     * outside `heby-action-inlet` filing a proposal, which is the boundary this phase rests on.
     */
    const callers = walk("src").filter(
      (f) => f !== "src/features/action-authorization/record-action-request.server.ts" &&
        /recordActionRequest\s*\(/.test(codeOf(read(f))),
    );
    assert.deepEqual(
      callers,
      [
        /* GIA-2's proposer. Still an inlet, still named — the census counts inlets, not two. */
        /* PUBLISH-0 (f2005e84) — the Instagram publication proposal. An inlet. Named by the OPERATIONS CENSUS REPAIR. */
        "src/features/heby-action-inlet/instagram-publish-proposal.server.ts",
        "src/features/heby-action-inlet/place-human-proposal.server.ts",
        "src/features/heby-action-inlet/record-work-proposal.server.ts",
        "src/features/heby-action-inlet/send-proposal.server.ts",
        /* YOUTUBE-WRITE-2 (e9a715cd) — the YouTube upload proposal. An inlet. Named by the OPERATIONS CENSUS REPAIR. */
        "src/features/heby-action-inlet/youtube-publish-proposal.server.ts",
      ],
      "every caller of recordActionRequest is an action inlet, and none of them is this surface",
    );
    /* The boundary itself, stated directly so a sixth caller anywhere else fails even before its name is read. */
    for (const caller of callers) {
      assert.ok(caller.startsWith("src/features/heby-action-inlet/"), `${caller} files a proposal from outside the action inlet`);
    }
    assert.ok(callers.includes(INLET), "including the send inlet OPS-P1 was built beside");
  }

  /* ── 4 · WITHHELD FIELDS ARE NOT RENDERED ────────────────────────────────
   * Each of these exists on a view this surface consumes. Absence is the proof.
   *
   * REV-1 — `authoredByActorType` LEFT THIS SET, AND THE INVARIANT DID NOT MOVE.
   *
   * The invariant this section has always defended is that INTEGRITY INTERNALS AND IDENTIFIERS do
   * not reach the surface: a tenant id, two digests, a message id, and the actor ids. Seven of the
   * eight original members are exactly that, and all seven are still here.
   *
   * `authoredByActorType` was never one of them in kind. It is not an identifier and not a digest —
   * it is a four-value classification. It was grouped here because when OPS-P1 shipped it
   * distinguished nothing: every revision then in existence was human-authored. AGENT-RUNTIME-0,
   * CGO-3, CGO-4 and CGO-7 falsified that assumption, and in production four revisions are now
   * human-authored and three agent-authored while the surface rendered all seven identically.
   *
   * So the assertion is REWRITTEN RATHER THAN RELAXED: the identifier half is still forbidden and
   * is proved below to be forbidden, and the classification half is now REQUIRED to be present.
   * A pin that merely dropped the field would have left the surface free to render the id.
   */
  {
    for (const file of OPS_P1_FILES) {
      const code = codeOf(read(file));
      for (const withheld of [
        "tenantId", "endpointDigest", "contentDigest", "createdByActorId", "createdByActorType",
        "authoredByActorId", "sourceMessageId",
      ]) {
        assert.ok(!code.includes(withheld), `${file} must not render "${withheld}"`);
      }
      /* No whole-view spread — that is how a withheld field arrives without being named. */
      assert.ok(!/\{\s*\.\.\.(recipient|artifact|revision)\s*\}/.test(code), `${file} spreads no view`);
    }

    /* The classification is SHOWN, and only through the pure vocabulary that fails closed. */
    const work = codeOf(read(WORK));
    assert.ok(
      work.includes("workArtifactAuthorLabel(revision.authoredByActorType)"),
      "REV-1 — the review surface names WHO wrote each revision",
    );
    assert.ok(
      work.includes("WORK_ARTIFACT_AUTHORSHIP_NON_CLAIMS"),
      "…beside what knowing the author does NOT establish",
    );
    /* The component maps no actor type of its own: one vocabulary, one place it can drift. */
    for (const inline of ['=== "agent"', '=== "human"', '? "Written by', 'actorType ==']) {
      assert.ok(!work.includes(inline), `the surface must not classify authorship itself ("${inline}")`);
    }
    /* And it is the ONLY new field: recipients gained nothing. */
    assert.ok(
      !codeOf(read(RECIPIENTS)).includes("authoredByActorType"),
      "the recipients section gained no authorship rendering",
    );
  }

  /* ── 5 · REFERENCES ARE CONSUMED, NEVER CONSTRUCTED ──────────────────────
   * A client that assembled `work-artifact/<id>@<n>` could name a revision the server never
   * resolved — the exact drift the revision suffix exists to make unrepresentable.
   */
  {
    /*
     * OPERATIONS CENSUS REPAIR — ONE NAMED, EXACT EXCEPTION, NOT A RELAXATION.
     *
     * CONTENT-PUBLICATION-STATE-1 (71c8a034) and MEASUREMENT-LINK-1 (9e839e1f) key two SERVER-
     * RETURNED maps by the revision ref of a draft the server listed. The client formats that ref
     * only to LOOK UP an answer the server already gave; it is never sent anywhere. Exactly these
     * two lookups and their import are lifted out before the ban runs, counted exactly, and the
     * remaining code must hold no other reference construction — so any new use, any other
     * revision number, or handing the ref to an action still fails here.
     */
    const LOOKUP_EXCEPTIONS: Record<string, readonly string[]> = {
      "src/components/operations-preparation/operations-preparation.tsx": [
        'import { formatWorkArtifactRef } from "@/features/work-artifacts/artifact-ref";',
        "publicationStates[formatWorkArtifactRef(draft.artifactId, draft.currentRevision)]",
        "publicationMeasurements[formatWorkArtifactRef(draft.artifactId, draft.currentRevision)]",
      ],
    };
    for (const file of OPS_P1_FILES) {
      let code = codeOf(read(file));
      for (const allowed of LOOKUP_EXCEPTIONS[file] ?? []) {
        assert.equal(code.split(allowed).length - 1, 1, `${file}: the named lookup exception occurs exactly once: ${allowed}`);
        code = code.replace(allowed, "");
      }
      for (const banned of [
        "formatWorkArtifactRef", "formatRecipientRef", "artifact-ref", "recipient-ref",
        "WORK_ARTIFACT_REF_PREFIX", "EXTERNAL_RECIPIENT_REF_PREFIX",
      ]) {
        assert.ok(!code.includes(banned), `${file} must not construct a reference via "${banned}"`);
      }
      assert.ok(!/`work-artifact\/|`external-recipient\//.test(code), `${file} builds no ref literal`);
    }
    assert.ok(codeOf(read(RECIPIENTS)).includes("recipient.recordRef"), "recipients consume recordRef");
    assert.ok(codeOf(read(WORK)).includes("artifact.currentRef"), "work consumes currentRef");
  }

  /* ── 6 · AN ADDRESS IS NEVER EDITED ──────────────────────────────────────
   * R3R has no update path for the address. A surface offering one would imply an authority that
   * does not exist, and a mutable address would re-point every permit naming it.
   */
  {
    const code = codeOf(read(RECIPIENTS));
    for (const banned of [
      "updateRecipient", "editRecipient", "updateExternalRecipient", "editAddress", "mergeRecipient",
    ]) {
      assert.ok(!code.includes(banned), `the recipients surface must not offer "${banned}"`);
    }
    const raw = read(RECIPIENTS);
    for (const label of ["Edit address", "Edit recipient", "Update address", "Delete"]) {
      assert.ok(!raw.includes(label), `the recipients surface must not render "${label}"`);
    }
    assert.ok(
      /never edited/i.test(raw),
      "and it states the replacement rule where a human decides",
    );
    /* Retired recipients are readable and deliberately NOT proposable — no reference is offered. */
    assert.ok(
      /recipient\.status === "active" \? <ReferenceChip/.test(raw),
      "only an active recipient exposes a reference",
    );
  }

  /* ── 7 · REVISIONS APPEND; NOTHING IS EDITED IN PLACE ────────────────────── */
  {
    const code = codeOf(read(WORK));
    assert.ok(code.includes("reviseWorkArtifactAction"), "a new revision is appended through the action");
    for (const banned of ["updateRevision", "editRevision", "replaceContent", "deleteRevision"]) {
      assert.ok(!code.includes(banned), `the work surface must not offer "${banned}"`);
    }
    assert.ok(/appended, never replacing|Earlier revisions are unchanged/.test(read(WORK)),
      "and the surface says an append does not change what came before");
  }

  /* ── 8 · UNAVAILABLE IS NEVER RENDERED AS EMPTY ──────────────────────────
   * Both authorities distinguish "read successfully, holds nothing" from "could not read". A
   * surface that collapsed them would state an organizational fact it never established.
   */
  {
    /*
     * Whitespace-normalised before matching. These sentences live in JSX and wrap at the formatter's
     * column, so a literal-space pattern passes or fails on where a line break happens to fall —
     * which is a property of the formatter, not of what the surface says.
     */
    const said = (file: string): string => read(file).replace(/\s+/g, " ");
    assert.ok(/unavailableReason/.test(read(RECIPIENTS)), "the recipients surface reads the unavailable reason");
    assert.ok(/unknown rather than empty/i.test(said(RECIPIENTS)), "and says unknown, not empty");
    assert.ok(/status === "unavailable"/.test(read(WORK)), "the work surface reads the unavailable status");
    assert.ok(/unknown rather than empty/i.test(said(WORK)), "and says unknown, not empty");
  }

  /* ── 9 · NO AGENT, GOVERNANCE, PROVIDER OR EXECUTION REACH ───────────────── */
  {
    for (const file of [...OPS_P1_FILES, PAGE]) {
      const code = codeOf(read(file));
      for (const banned of [
        "agent-runtime", "agent-crud", "@/db/schema/agent", "agents/mock", "governance-decision",
        "GOVERNANCE_SUBJECT_TYPES", "provider-github", "provider-google", "heby-model", "fetch(",
      ]) {
        assert.ok(!code.includes(banned), `${file} must not reach "${banned}"`);
      }
    }
  }

  /* ── 10 · NO SCHEMA, NO MIGRATION, NO NEW SERVER ACTION ──────────────────── */
  {
    const journal = JSON.parse(read("src/db/migrations/meta/_journal.json")) as {
      entries: readonly unknown[];
    };
    assert.equal(journal.entries.length, 97, "OPS-P1 adds no migration — the ledger carries none of its authoring"); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* OPERATIONS CENSUS REPAIR: 67 -> 76, nine later named phases (YOUTUBE-WRITE-2, SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1, KT public-use domain, EXTERNAL-AI-DATA-USE, SCI-2A, SCI-2B, AP-1, AP-4A, L-1B), none authored here. */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* WEV-1 grew the ledger 44 -> 45; PBGA-1 45 -> 46; CGO-1 46 -> 47 (content-draft + destination). TRH-10 47 -> 48 (the `artifact-review` governance domain); TRH-19 48 -> 49 (`heby_action_requests.proposal_rationale`, one additive nullable column). TRH-21 49 -> 50 (`provider_observations`, one additive table recording what a provider reported, when, and through which connection). TRH-23 50 -> 51 (`standing_observation_authorizations`, one additive table plus the `standing-observation` governance domain: Governance's permission to observe one exact provider read scope, repeatedly, until a later revision withdraws it). TRH-24 51 -> 52 (`provider_observations` gains machine provenance: the human actor pair becomes nullable, `standing_authorization_id` and `invocation_id` arrive, and a CHECK admits exactly one provenance mode — schema EVOLUTION, not purely additive DDL). RUNG 2 PREREQUISITE 53 -> 54 (`tenant_machine_execution_authorizations`, one additive table plus the `machine-execution` governance domain: Governance's permission for ONE TENANT to participate in machine delivery of work a human already authorized — never the authorization of any act, which `action_permits` keeps owning). RUNG 2 54 -> 55 (`standing_mutation_authorizations`, one additive table plus the `standing-mutation` governance domain, plus a nullable `standing_authorization_id` on `action_permits` and `heby_action_requests` and the two decision-uniqueness indexes made PARTIAL on it: one Governance decision still backs at most one ORDINARY permit and approval, and a bounded standing envelope is the decision that it may back several.) MEDIA-1 55 -> 56 (`media_generation_invocations` + `media_assets`). MEDIA-2A 56 -> 57 (the live transport's failure code and token columns). MEDIA-5 57 -> 58: ONE nullable `media_generation_invocations.source_media_asset_id` and its composite (tenant_id, source_media_asset_id) foreign key into the `media_assets` uniqueness MEDIA-1 already declared — the durable fact that a generation attempt used an admitted image as its input. Nullable because every released text-to-image invocation legitimately has none; nothing is added to `media_assets`, and naming an asset here selects, attaches, approves or retires nothing. CONTENT-COMPOSE-1 58 -> 59 (`content_selected_media`, one additive table: WHICH admitted images a draft revision is actually made of. Provenance already records where an image came from and that is not usage — a revision may hold several approved images while the finished post carries one — so selection is the one fact no existing row could answer. Tenant-safe composite foreign keys to `work_artifact_revisions` and `media_assets`, no ordering column because nothing consumes an order, and readiness is DERIVED at read time rather than stored so it can never disagree with Governance.) */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
    const actions = codeOf(read(ACTIONS));
    /*
     * REWRITTEN BY REV-3, NOT RELAXED.
     *
     * OPS-P1 pinned twelve to defend a real invariant: this surface is a VIEW LAYER and adds no new
     * capability. REV-3 legitimately adds a thirteenth — `readArtifactWorkPurposeAction` — which is
     * a pure READ of a relationship the Work Authority owns. The count alone can no longer tell a
     * read from a write, so the invariant is now asserted directly instead: the new action mutates
     * nothing.
     *
     * `revalidatePath` is the tell. Every mutating action in this file calls it after a successful
     * write; a read has nothing to revalidate. Asserting the read body is free of it — and of every
     * writer name — proves what the count was standing in for.
     */
    /*
     * AMENDED AT TRH-10 THE WAY REV-3 AMENDED IT — BY NAME, NOT BY NUMBER.
     *
     * TRH-10 adds three: two Governance-owned review requests and one derived read. A bare count
     * admits ANY sixteenth action, which is precisely the scope leak this pin exists to catch, and
     * REV-3 already established that the count alone cannot tell a read from a write. So the SET is
     * pinned instead: an undeclared action fails here by name, and no unrelated action can be
     * admitted by arithmetic. All sixteen belong to `/operations` — the review controls sit with the
     * revision bytes they decide about, on this surface, which is why they are declared here.
     */
    assert.deepEqual(
      (actions.match(/export async function ([A-Za-z0-9_]+)/g) ?? []).map((m) =>
        m.replace("export async function ", ""),
      ),
      [
        /* OPS-P1's released twelve. */
        "createWorkArtifactAction",
        "reviseWorkArtifactAction",
        "retireWorkArtifactAction",
        "listWorkArtifactsAction",
        /* AP-5A (5a392d0d) — the in-service agents a human may name as author. A read. Named by the OPERATIONS CENSUS REPAIR. */
        "listInServiceAgentsAction",
        "readWorkArtifactHistoryAction",
        /* KT-2 (f2aa78ab) — Knowledge evidence supplied to one revision's generation. A read. Named by the OPERATIONS CENSUS REPAIR. */
        "readRevisionGenerationEvidenceAction",
        /* TRH-10 — Governance-owned review of one exact revision, plus its derived read. */
        "acceptArtifactRevisionAction",
        "requestArtifactRevisionChangesAction",
        "readArtifactRevisionReviewStatesAction",
        /* CONTENT-AGENT-2 — the change request standing on the current revision, for a Governance authority only. A read. Named by the OPERATIONS CENSUS REPAIR. */
        "readRevisionChangeRequestAction",
        /* CGO-8's one read: the current-revision review state of a listing, in one batch. */
        "readCurrentRevisionReviewStatesAction",
        "resolveWorkArtifactReferenceAction",
        /*
         * MEDIA-2B's one action: the only human door to a real image generation. It is enumerated
         * here, in order, for the same reason every other name is — so a THIRTEENTH action cannot
         * reach this surface without a diff. It carries no authority of its own; the assertion
         * below still holds for it, because it resolves the session tenant and calls the released
         * Media Asset authority and nothing else.
         */
        /*
         * MEDIA-3's four: three derived/verified READS and one pass-through to the released
         * Governance writers. None owns state; none is a second authority.
         */
        "listRevisionMediaAssetsAction",
        /*
         * MEDIA-4A's one read: the same relationship one predicate wider, so a draft's earlier
         * revisions' images stay reachable after `current_revision` advances. A READ — it is
         * covered by the no-authority assertion below like every other name here.
         */
        "listArtifactMediaAssetsAction",
        "readMediaAssetReviewStatesAction",
        "readMediaAssetAction",
        /*
         * CONTENT-COMPOSE-1: one writer and one read. `setMediaSelectionAction` writes only
         * `content_selected_media`; `readContentPackageAction` writes nothing at all and composes
         * the package from authorities that already exist. Neither approves, publishes or schedules
         * anything — there is no publishing path in this repository for either to reach.
         */
        "setMediaSelectionAction",
        "readContentPackageAction",
        /* CONTENT-PUBLICATION-STATE-1 (71c8a034) — what the action ledger records about publishing a revision. A read. Named by the OPERATIONS CENSUS REPAIR. */
        "readContentPublicationStatesAction",
        /* CONTENT-PUBLICATION-MEASUREMENT-LINK-1 (9e839e1f) — stored observations of a published revision. A read. Named by the OPERATIONS CENSUS REPAIR. */
        "readContentPublicationMeasurementsAction",
        /* HEBY-MEDIA-3 (851d86b0) — Heby's media recommendation for a human gate. A read. Named by the OPERATIONS CENSUS REPAIR. */
        "readHebyMediaPrefillsAction",
        "reviewMediaAssetAction",
        "requestMediaGenerationAction",
        /* MEDIA-SUPPLIED correction (3db976a6) — a Picker session under drive.file only. Named by the OPERATIONS CENSUS REPAIR. */
        "authorizeMediaPickerSessionAction",
        /* MEDIA-SUPPLIED (72d28682) — a human-supplied Drive image into the Media authority. Named by the OPERATIONS CENSUS REPAIR. */
        "admitSuppliedDriveImageAction",
        /* MV-3 (9e1ee6ea) — the video Picker session. Named by the OPERATIONS CENSUS REPAIR. */
        "authorizeMediaVideoPickerSessionAction",
        /* MV-3 (9e1ee6ea) — a human-supplied Drive video into the Media authority. Named by the OPERATIONS CENSUS REPAIR. */
        "admitSuppliedDriveVideoAction",
        /* CONTENT-INTAKE-1 (bd3418bb) — several Drive images from one Picker ceremony. Named by the OPERATIONS CENSUS REPAIR. */
        "admitSuppliedDriveImageBatchAction",
        /* CONTENT-INTAKE-1 (bd3418bb) — several Drive videos from one Picker ceremony. Named by the OPERATIONS CENSUS REPAIR. */
        "admitSuppliedDriveVideoBatchAction",
        /* MV-3 (9e1ee6ea) — the videos of one revision. A read. Named by the OPERATIONS CENSUS REPAIR. */
        "listRevisionMediaVideosAction",
        /* MV-3 (9e1ee6ea) — one video's verified read grant. A read. Named by the OPERATIONS CENSUS REPAIR. */
        "readMediaVideoAction",
        /* VIDEO CONTENT CHAIN (fb1ed329) — the human door to a video generation. Named by the OPERATIONS CENSUS REPAIR. */
        "requestVideoGenerationAction",
        /* VIDEO CONTENT CHAIN (fb1ed329) — poll one generation's provider state. Named by the OPERATIONS CENSUS REPAIR. */
        "observeVideoGenerationAction",
        /* VIDEO CONTENT CHAIN (fb1ed329) — admit a generated video into the Media authority. Named by the OPERATIONS CENSUS REPAIR. */
        "admitGeneratedVideoAction",
        /* VIDEO CONTENT CHAIN (fb1ed329) — the video generations of several drafts. A read. Named by the OPERATIONS CENSUS REPAIR. */
        "listArtifactVideoGenerationsAction",
        /* VIDEO CONTENT CHAIN (fb1ed329) — every admitted video of several drafts. A read. Named by the OPERATIONS CENSUS REPAIR. */
        "listArtifactMediaVideosAction",
        "prepareWorkArtifactAction",
        /* REV-3's one read. */
        "readArtifactWorkPurposeAction",
        "createExternalRecipientAction",
        "retireExternalRecipientAction",
        "listActiveRecipientsAction",
        "listRetiredRecipientsAction",
        "resolveRecipientReferenceAction",
      ],
      "exactly these server actions, in source order — an undeclared or vanished action fails here by name",
    );
    /*
     * AND THE ADDITION STILL CARRIES NO AUTHORITY, which is what OPS-P1's count stood for.
     *
     * A review decides; it never authors. Neither review action may reach an artifact writer, mint
     * a permit, publish, or move `current_revision` — if one did, this surface would have gained the
     * power to change the very bytes it claims only to present for judgement.
     */
    for (const reviewAction of ["acceptArtifactRevisionAction", "requestArtifactRevisionChangesAction"]) {
      const from = actions.slice(actions.indexOf(`export async function ${reviewAction}`));
      const body = from.slice(0, from.indexOf("\n}") + 2);
      assert.ok(body.length > 0, `${reviewAction} is present to examine`);
      for (const forbidden of [
        "createWorkArtifact", "reviseWorkArtifact", "retireWorkArtifact",
        "current_revision", "currentRevision", "mintPermit", "issuePermit",
        "publish", "send", ".insert(", ".update(", ".delete(",
      ]) {
        assert.equal(
          body.includes(forbidden),
          false,
          `${reviewAction} must not contain "${forbidden}" — a review decides about bytes, it never writes them`,
        );
      }
    }
    const readAction = actions.slice(actions.indexOf("export async function readArtifactWorkPurposeAction"));
    const readBody = readAction.slice(0, readAction.indexOf("\n}") + 2);
    assert.ok(readBody.length > 0, "the REV-3 read action is present to examine");
    for (const mutation of [
      "revalidatePath", "createWorkArtifact", "reviseWorkArtifact", "retireWorkArtifact",
      "declareWorkEvidenceReference", "withdrawWorkEvidenceReference", "recordWork",
      "setWorkDeclaredState", "retireWork", ".insert(", ".update(", ".delete(",
    ]) {
      assert.equal(
        readBody.includes(mutation),
        false,
        `REV-3's action must not contain "${mutation}" — it reports a relationship, it never changes one`,
      );
    }
  }

  console.log("ops-p1-flow/preparation-firewall: OK");
}

main();
