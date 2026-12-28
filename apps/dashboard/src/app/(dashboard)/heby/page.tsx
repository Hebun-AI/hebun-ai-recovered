import { readAwaitingDecisionAggregate } from "@/features/action-authorization/awaiting-decision-aggregate.server";
import { PublishPendingDecisions } from "@/components/layout/pending-decisions";
import {
  HEBY_AUTHORITY_DESCRIPTORS,
  resolveHebyWorkspace,
  resolveHebyWorkspaceContext,
} from "@/features/heby-integration";
import { resolveHebyWorkspaceEntry } from "@/features/heby-workspace/context";
import { resolveHebyReturnLabel, resolveHebyReturnRoute } from "@/features/heby-surface";
import { HEBY_STREAM_LIMIT, toStreamItems, type HebyStreamState } from "@/features/heby-stream";
import { readPendingActionRequests } from "@/features/action-authorization/read-action-authorizations.server";
import { resolveTenantContext } from "@/features/auth-runtime/request-session.server";
import { readCommandCapabilityView } from "@/features/heby-commands/command-capability-projection.server";
import { HebyWorkspaceClient } from "@/components/layout/heby/heby-workspace-client";
import { readWorkStateSelection } from "@/features/heby-action-inlet/work-state-proposal.server";
import { resolveSelectedReport } from "@/features/work-artifacts/selected-report.server";
import type { ReportSelection } from "@/features/work-artifacts/selected-report";
import { CoordinationEntry, CoordinationPlanSection } from "@/components/agents/coordination-plan-section";
import { HebyWorkStateSelection } from "@/components/layout/heby/heby-work-state-selection";

export const metadata = { title: "Heby — Hebun AI" };

/*
 * /heby — THE Heby product surface (HW1).
 *
 * This route is the primary Heby experience: a full main-content workspace inside the Hebun shell,
 * not a side drawer. It creates no second Heby: the conversation runs on the existing H1 authority
 * (askHebyAction / loadHebyConversationAction → tenant-resolved server flow → bounded history →
 * Claude boundary → R2E Director kill-switch → durable conversation). No new table, no migration,
 * no alternate backend, no second transcript.
 *
 * CONTEXT IS RESOLVED HERE, ON THE SERVER. A caller may hint where they came from
 * (`/heby?from=operations`), but the hint is checked against the closed set of known workspace
 * identities before anything is rendered; an unknown value silently becomes the general Hebun
 * context. The hint therefore selects the scope of already-visible read models — it can never
 * establish identity, tenancy, or access. The conversation flow re-resolves the route again on its
 * own side, so this page is a convenience, not an authority.
 *
 * HW3 — THE WAY BACK OUT IS RESOLVED HERE TOO, THROUGH THE SAME ALLOW-LIST. The `from` hint also
 * decides where closing the Full Workspace returns to. That resolution is a closed allow-list, not
 * a sanitizer: the hint must be exactly one of the known workspace identities, and the route then
 * comes from that identity's own registry profile. An absolute URL, a protocol-relative URL, a
 * `javascript:` URI, traversal, markup or any arbitrary path is simply not an identity and lands on
 * the canonical `/command` fallback, so no caller-supplied string can ever become a redirect target.
 */

/**
 * G7 — the contextual rail's content, read SERVER-SIDE.
 *
 * ONE READ, AND IT IS SOMEBODY ELSE'S. `readPendingActionRequests` is R3A's own tenant-scoped
 * reader, taken unchanged: the tenant comes from the R1 session, the predicate is `tenant_id = <that
 * tenant> AND status = 'pending'`, and there is no parameter through which this page could ask
 * about another tenant or widen the query. This page adds no read of its own and no authority.
 *
 * IT IS ALLOWED TO FAIL, AND IT SAYS SO. An unavailable read becomes an `unavailable` state that
 * the rail renders as a sentence, never an empty list. "You have nothing to decide" and "Hebun
 * could not read your queue" are different facts and must never share a rendering.
 *
 * NOTHING ELSE FEEDS THE RAIL. The reference design shows uploads, approvals, completed analyses,
 * finished tasks and detected signals; four of those have no read seam in this repository, and the
 * fifth exists only as a tally, which is not an event. They are absent rather than approximated.
 */
async function readStream(): Promise<HebyStreamState> {
  const tenant = await resolveTenantContext();
  const pending = await readPendingActionRequests(tenant, { limit: HEBY_STREAM_LIMIT });
  if (pending.status !== "read") return { status: "unavailable", reason: pending.reason };
  const items = toStreamItems(pending.items);
  return items.length === 0 ? { status: "empty" } : { status: "items", items };
}

async function readReportSelection(ref: string): Promise<ReportSelection> {
  const report = await resolveSelectedReport(await resolveTenantContext(), ref);
  return report.status === "selected" ? { status: "selected", view: report.view } : report;
}

export default async function HebyPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string | string[]; workItem?: string | string[]; conversation?: string | string[]; report?: string | string[]; plan?: string | string[] }>;
}) {
  const params = await searchParams;
  /*
   * WORK-UPDATE V1 (Option A) — the Work register links here with one work item as a lookup key.
   * It is resolved for the SESSION's organization by the inlet's read and never trusted as more than
   * a key: a foreign or malformed value resolves to nothing. It reaches no model from here.
   */
  const rawWorkItem = Array.isArray(params.workItem) ? params.workItem[0] : params.workItem;
  const selection =
    rawWorkItem === undefined ? null : await readWorkStateSelection(await resolveTenantContext(), rawWorkItem);
  /* HEBY-COORDINATOR-1 — `?plan=new` or a plan's id, a lookup key like the others; the reads answer it for the session. */
  const rawPlan = Array.isArray(params.plan) ? params.plan[0] : params.plan;
  const rawFrom = Array.isArray(params.from) ? params.from[0] : params.from;
  /*
   * HEBY-CONVERSATION-CONTINUITY-1 — `?conversation=<id>` is a lookup key, never a grant. Nothing is
   * read here: the conversation seam loads it through the owner-checked read, and a foreign, unknown
   * or malformed id renders the same "not available" sentence.
   */
  const rawConversation = Array.isArray(params.conversation) ? params.conversation[0] : params.conversation;
  /*
   * HEBY-REPORT-CONTEXT-1 — Operations links here with one report as a lookup key, read for the
   * SESSION's organization. Only its name and size go to the client, never its text. The chat then
   * runs in the general context: the Operations context sends excerpts of all prepared work, so
   * there removing the report would not stop it from travelling. The way back is Operations.
   */
  const rawReport = Array.isArray(params.report) ? params.report[0] : params.report;
  const report = rawReport === undefined ? undefined : await readReportSelection(rawReport);
  const entry = resolveHebyWorkspaceEntry(report ? undefined : rawFrom);

  // The authority boundary for the resolved context — the same mapping the runtime uses.
  const workspaceContext = resolveHebyWorkspaceContext({
    workspace: resolveHebyWorkspace(entry.route),
    route: entry.route,
  });
  const authorityLabel = HEBY_AUTHORITY_DESCRIPTORS[workspaceContext.authority].label;

  /*
   * HEBY-CAP1 — command capability, resolved HERE, on the server, for the authenticated tenant.
   *
   * THE TENANT COMES FROM THE SESSION AND FROM NOWHERE ELSE. `resolveTenantContext()` takes no
   * argument, so there is no parameter through which this page — or a caller's query string —
   * could name a different organization. This page adds no read of its own and no authority: it
   * calls one projection, which composes released authorities and owns no capability state.
   *
   * IT REACHES NO PROVIDER. The projection's authorities read the control plane and pure config,
   * so rendering `/help` can never become a request to GitHub or Google.
   */
  const tenant = await resolveTenantContext();
  /* The uncapped count, from the reader the menu, home and Decisions use. Unknown is not zero. */
  const [capabilityView, awaiting, stream] = await Promise.all([
    readCommandCapabilityView(tenant),
    readAwaitingDecisionAggregate(tenant),
    readStream(),
  ]);
  const pendingCount = awaiting.status === "read" ? awaiting.value.awaiting : null;

  return (
    <>
      <PublishPendingDecisions count={pendingCount} />
      <HebyWorkspaceClient
        capabilityView={capabilityView}
        contextRoute={entry.route}
        contextLabel={entry.label}
        contextDetail={entry.detail}
        authorityLabel={authorityLabel}
        returnRoute={resolveHebyReturnRoute(report ? "operations" : rawFrom)}
        returnLabel={resolveHebyReturnLabel(report ? "operations" : rawFrom)}
        requestedConversationId={rawConversation || undefined}
        stream={stream}
        pendingCount={pendingCount}
        report={report}
        selection={selection ? <HebyWorkStateSelection selection={selection} /> : rawPlan === undefined ? <CoordinationEntry /> : <CoordinationPlanSection tenant={tenant} plan={rawPlan} />}
      />
    </>
  );
}
