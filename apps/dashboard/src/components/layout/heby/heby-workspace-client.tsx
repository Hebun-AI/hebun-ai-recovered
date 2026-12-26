"use client";

/*
 * heby-workspace-client.tsx — the Heby Full Workspace container (HW1 origin, HW3 dual surface).
 *
 * It is deliberately thin. All conversation behaviour — the single `askHebyAction` dispatch site,
 * the single slash-command gate, the single detach primitive, the single durable-conversation
 * pointer, the presence derivation — lives in the SHARED hook that the Quick Panel also uses, so
 * the two surfaces cannot drift into two Hebys. This file adds only what is specific to the Full
 * Workspace: the way out.
 *
 * The return target was resolved SERVER-SIDE from the closed workspace allow-list and handed down
 * as a prop. It is registered with the surface controller so the rail toggle and the in-header
 * Back control agree, and so the return survives a direct load or a reload of /heby.
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { HebyStreamState } from "@/features/heby-stream";
import { useHebySurface } from "./heby-surface-context";
import { useHebyConversation } from "./use-heby-conversation";
import { useHebyVoiceSurface } from "./use-heby-voice-surface";
import { HebyWorkspace } from "./heby-workspace";
import { HebyOriginationAffordance } from "./heby-origination-affordance";
import { HebyMyRequests } from "./heby-my-requests";
import { useHebyConversationList } from "./heby-conversations";
import { HebyHistoryPanel } from "./heby-history-panel";
import { HebySelectedReport } from "./heby-selected-report";
import type { CommandCapabilityView } from "@/features/heby-commands/contracts";
import type { ReportSelection } from "@/features/work-artifacts/selected-report";

export interface HebyWorkspaceClientProps {
  /** Server-resolved context route. The client never invents or widens it. */
  readonly contextRoute: string;
  readonly contextLabel: string;
  /** The honest `/context` body, composed server-side. */
  readonly contextDetail: readonly string[];
  readonly authorityLabel: string;
  /** Server-validated return route (allow-list or the canonical fallback). Never a client URL. */
  readonly returnRoute: string;
  readonly returnLabel: string;
  /**
   * G7 — the contextual rail's content, already read and projected SERVER-SIDE.
   *
   * It arrives as a finished value for the same reason the context and the return target do: this
   * container performs no read, and giving it one would hand a presentation surface a second way
   * into the database beside the one conversation seam. It carries no id, no payload and no
   * authority — only what a reader may see, plus a route the projection fixed.
   */
  readonly stream: HebyStreamState;
  /** Every pending decision, from the uncapped aggregate; `null` when it could not be read. */
  readonly pendingCount: number | null;
  /**
   * HEBY-CAP1 — tenant-resolved command capability, composed SERVER-SIDE.
   *
   * A finished value, for the same reason the context and the stream are: this container performs
   * no read. It carries no credential, no provider payload and no capability state of its own —
   * only each command's resolved state and the governing authority's own sentence.
   */
  readonly capabilityView: CommandCapabilityView;
  /** HEBY-CONVERSATION-CONTINUITY-1 — the `?conversation=` deep link, unverified until loaded. */
  readonly requestedConversationId?: string;
  /** WORK-UPDATE V1 — the server-rendered work item selection, when the person came from Work. */
  readonly selection?: React.ReactNode;
  /** HEBY-REPORT-CONTEXT-1 — the report the person brought from Operations, resolved server-side. */
  readonly report?: ReportSelection;
}

/** What a removal names. By value: the server hands over a new object on every render. */
const reportKey = (report: ReportSelection) => (report.status === "selected" ? report.view.ref : report.reason);

export function HebyWorkspaceClient(props: HebyWorkspaceClientProps) {
  const {
    contextRoute, contextLabel, contextDetail, authorityLabel, returnRoute, returnLabel, stream, pendingCount,
    capabilityView, selection, requestedConversationId,
  } = props;
  /* What is shown as selected is what is sent: one value drives both, and removing it ends both. */
  const [removedReport, setRemovedReport] = useState<string>();
  const report = props.report && reportKey(props.report) === removedReport ? undefined : props.report;
  const { operate, registerWorkspaceReturn } = useHebySurface();
  const router = useRouter();

  // Publish the server-validated return target to the surface controller.
  useEffect(() => {
    registerWorkspaceReturn(returnRoute, returnLabel);
  }, [registerWorkspaceReturn, returnRoute, returnLabel]);

  const conversation = useHebyConversation({
    contextRoute,
    contextLabel,
    contextDetail,
    capabilityView,
    surface: "full-workspace",
    returnLabel,
    requestedConversationId,
    reportRef: report?.status === "selected" ? report.view.ref : undefined,
    /* `/close` in the workspace is the same safe return the rail control performs. */
    onCloseSurface: () => operate("rail"),
    /*
     * `/go` navigation. The route was resolved by the PURE planner from the closed workspace
     * registry, so this can never receive a caller-supplied URL.
     */
    onNavigate: (route) => router.push(route),
  });

  const conversations = useHebyConversationList(conversation.conversationId);

  /*
   * Voice attaches through the one shared binding, to the one runtime the shell mounts. The
   * workspace does not own a microphone and cannot open one — it renders whatever the binding
   * truthfully reports, and its `onSubmit` remains the operator's own act.
   */
  const voice = useHebyVoiceSurface(conversation);

  return (
    <HebyWorkspace
      contextLabel={contextLabel}
      authorityLabel={authorityLabel}
      returnLabel={returnLabel}
      stream={stream}
      pendingCount={pendingCount}
      /*
       * Leaving is a PRESENTATION transition, routed through the same planner the rail control
       * uses, so both exits behave identically. It ends no conversation, deletes nothing, and
       * touches no provider state.
       */
      onClose={() => operate("rail")}
      userTurnAction={(content) => <HebyOriginationAffordance goal={content} />}
      history={(close) => (
        <HebyHistoryPanel
          conversations={conversations}
          currentId={conversation.conversationId}
          busy={conversation.busy}
          returnLabel={returnLabel}
          onSelect={conversation.onSelectConversation}
          onNew={conversation.onNewConversation}
          onBack={() => operate("rail")}
          onDone={close}
        />
      )}
      headerAction={<HebyMyRequests />}
      selection={
        report ? (
          <HebySelectedReport
            report={report}
            onRemove={() => {
              setRemovedReport(reportKey(report));
              /*
               * The address stops naming it, so a reload does not select it again. `from` goes too: a
               * reload in the Operations context would send excerpts of all prepared work, this one
               * included. The state argument is null on purpose: with Next's own state the router keeps the
               * old address and renders this page from it again.
               */
              const url = new URL(window.location.href);
              url.search = new URLSearchParams(
                [...url.searchParams].filter(([key]) => key !== "report" && key !== "from"),
              ).toString();
              window.history.replaceState(null, "", url);
              document.querySelector<HTMLElement>('textarea[aria-label="Message Heby"]')?.focus();
            }}
          />
        ) : (
          selection
        )
      }
      {...conversation}
      /* Spread AFTER the conversation: the arbitrated presence and the operator's wrapped submit. */
      {...voice}
    />
  );
}
