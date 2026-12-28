"use client";

/*
 * heby-workspace.tsx — the Heby chat screen (/heby). PURE PRESENTATION: every value it shows is a
 * prop. It performs no I/O, reads no provider and never claims a state it was not given. All model
 * output is rendered as text. There is no execution control anywhere on this surface.
 *
 * EXPERIENCE-2-F2A — three regions:
 *   left    conversation history and links (`history`), a column from `lg`
 *   middle  the conversation and the message box, always
 *   right   what is waiting for a human decision (`stream`), a column from `xl`
 * Below those widths each side opens as the shared native <dialog>, so Escape, the focus trap and
 * the return of focus to the button that opened it are the browser's own.
 *
 * HONESTY RULES
 *  - A label is backed by a value the server resolved. With nothing true to show, it is ABSENT.
 *  - There is no health, memory, agent or activity readout: no read seam exists for any of them.
 *  - What Heby is doing is written in words (heby-visualizer.tsx) and comes from real state only.
 *  - The message box is always fully visible and usable, with the notice that explains why Heby
 *    cannot answer when it cannot.
 */

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ListTodo, PanelLeft, Plus } from "lucide-react";
import { Drawer } from "@/components/ui/modal";
import type { HebyCommandDescriptor } from "@/features/heby-commands";
import { resolveHebyComposition, shouldFollowLatest } from "@/features/heby-surface";
import { HEBY_STREAM_LIMIT, type HebyStreamState } from "@/features/heby-stream";
import { HebyTurnList, type HebyTurnView } from "./heby-turns";
import { HebyVisualizer, type HebyPresenceState } from "./heby-visualizer";
import { HebyComposer } from "./heby-composer";
import { HebyStreamRail } from "./heby-stream-rail";
import type { HebyVoiceView } from "./heby-voice-control";
import type { HebyCommandOutput, HebyConversationFacts, HebyOutputChoice } from "./use-heby-conversation";

/** Re-exported so existing callers keep one import site for the surface's shared view types. */
export type { HebyCommandOutput } from "./use-heby-conversation";
export type HebyWorkspaceFacts = HebyConversationFacts;

export interface HebyWorkspaceProps {
  /** What Heby is actually looking at, resolved SERVER-SIDE. */
  readonly contextLabel: string;
  /** The authority boundary Heby operates under on this context. */
  readonly authorityLabel: string;
  readonly turns: readonly HebyTurnView[];
  /** WF-1 — optional control under each settled human turn; supplied by the client container. */
  readonly userTurnAction?: (content: string) => React.ReactNode;
  /**
   * The left panel's content. Called once for the desktop column and once for the narrow-screen
   * layer; `close` dismisses the layer and does nothing in the column. Absent means no left panel.
   */
  readonly history?: (close: () => void) => React.ReactNode;
  /** HEBY-MY-REQUESTS — optional top-bar control; supplied by the client container. */
  readonly headerAction?: React.ReactNode;
  /** WORK-UPDATE V1 — a work item the person brought from the Work register, already resolved server-side. */
  readonly selection?: React.ReactNode;
  /** In-flight user text (optimistic presentation only; never authoritative). */
  readonly pending: string | null;
  /** A MODEL request is in flight. Drives the presence field and the responding turn. */
  readonly asking: boolean;
  /** The seam is busy with a model request OR a server read. Disables the composer only. */
  readonly busy: boolean;
  readonly presence: HebyPresenceState;
  /**
   * Normalized 0–1 microphone amplitude, MEASURED. The presence field reads it only while it is
   * genuinely `listening`; supplying it in any other state changes nothing.
   */
  readonly audioLevel?: number;
  /** The one voice runtime's view model, or undefined where voice is not attached. */
  readonly voice?: HebyVoiceView;
  /** A truthful non-answer notice (sign-in required / prompt rejected). */
  readonly notice: { readonly tone: "warn"; readonly text: string } | null;
  /** The result of the most recent slash command, if any. */
  readonly commandOutput: HebyCommandOutput | null;
  readonly outputChoices?: readonly HebyOutputChoice[];
  /** Peripheral facts — only ever what an authoritative source produced. */
  readonly facts: HebyConversationFacts;
  readonly composerValue: string;
  readonly suggestions: readonly string[];
  /** Command palette (open only while the composer holds a "/…" token). */
  readonly paletteItems: readonly HebyCommandDescriptor[];
  readonly paletteIndex: number;
  /**
   * G7 — the contextual rail's content, projected SERVER-SIDE from a real read.
   *
   * Optional, and absent means the rail is not rendered at all. That is not the same as an empty
   * rail: `{ status: "empty" }` is a read that returned no rows and says so, whereas an omitted
   * stream is a surface that was never given one. Nothing here can synthesize either.
   */
  readonly stream?: HebyStreamState;
  /**
   * Every pending decision in this organization, from the uncapped aggregate the menu, home and
   * Decisions also show. `null` or absent when it could not be read: never drawn as zero.
   */
  readonly pendingCount?: number | null;
  /**
   * The workspace the operator returns to when they leave Heby. Server-validated through the
   * closed workspace allow-list — never a client-supplied URL.
   */
  readonly returnLabel: string;
  /** Leave the Full Workspace. Presentation only: it ends no conversation and deletes nothing. */
  readonly onClose: () => void;
  readonly onComposerChange: (value: string) => void;
  readonly onSubmit: () => void;
  readonly onNewConversation: () => void;
  readonly onSuggestion: (value: string) => void;
  readonly onPaletteMove: (delta: number) => void;
  readonly onPaletteSelect: (commandId: string) => void;
  readonly onPaletteClose: () => void;
  readonly onDismissCommandOutput: () => void;
}

/* 44px on touch widths, 40px where a pointer is likely. */
const CONTROL =
  "shrink-0 items-center justify-center gap-2 rounded-lg border border-border text-xs font-medium text-fg-secondary transition-colors duration-(--dur-fast) hover:border-highlight/50 hover:bg-highlight/5 hover:text-highlight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-highlight";

/** The number whenever it is known; otherwise the words for a read that failed. */
function DecisionsBadge({ count, unread }: { readonly count: number | null; readonly unread: boolean }) {
  if (count === null) return unread ? <span className="text-warning">Not read</span> : null;
  return (
    <span
      className={`min-w-5.5 rounded-full px-1.5 text-center leading-5.5 tabular-nums ${
        count > 0 ? "bg-primary text-on-primary" : "bg-surface-raised text-fg-secondary"
      }`}
    >
      {count}
    </span>
  );
}

export function HebyWorkspace(props: HebyWorkspaceProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  /* Column visibility and the narrow-screen layer are separate: one never opens the other. */
  const [historyOpen, setHistoryOpen] = useState(true);
  const [decisionsOpen, setDecisionsOpen] = useState(true);
  const [layer, setLayer] = useState<"history" | "decisions" | null>(null);
  const closeLayer = () => setLayer(null);

  const composition = resolveHebyComposition({
    turnCount: props.turns.length,
    pending: props.pending,
    asking: props.asking,
  });
  const hero = composition === "hero";
  const follow = shouldFollowLatest(composition);

  // Auto-scroll toward the newest message — never on the empty screen. No-op during SSR.
  useEffect(() => {
    if (!follow) return;
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [follow, composition, props.turns.length, props.pending, props.asking]);

  const { stream, history } = props;
  const count = props.pendingCount ?? null;
  const unread = stream?.status === "unavailable";
  const decisionsLabel =
    count !== null ? `Decisions, ${count} waiting` : unread ? "Decisions, could not be read" : "Decisions";
  /* The list reader is capped; the count is not. Without a count, a full list may be a cut one. */
  const truncated = stream?.status === "items" && (count === null ? stream.items.length >= HEBY_STREAM_LIMIT : count > stream.items.length);

  return (
    <section
      aria-label="Heby workspace"
      data-heby-surface="full-workspace"
      data-heby-mode={composition}
      /*
       * The workspace fills the shell's content region: the negative margins cancel the shell's
       * padding, and a FIXED height makes the children share the space, so only the conversation and
       * the panels scroll and the message box stays reachable on short viewports.
       */
      className="heby-surface heby-workspace -mx-4 -my-5 flex h-[calc(100dvh-var(--topbar-h))] overflow-hidden bg-background text-fg sm:-mx-6 sm:-my-6 lg:-mx-8 lg:-my-7"
    >
      {history ? (
        <div
          id="heby-history"
          className={`hidden w-60 shrink-0 2xl:w-68 flex-col overflow-y-auto border-r border-border bg-surface ${historyOpen ? "lg:flex" : ""}`}
        >
          {history(() => {})}
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Room on a small laptop: narrower panels, and no button words while the menu is open (globals.css). Wrapping is the last resort. */}
        <header className="flex shrink-0 flex-wrap items-center gap-x-2.5 gap-y-2 border-b border-border px-3 py-2.5 sm:px-5">
          {history ? (
            <>
              <button
                type="button"
                data-heby-open="history"
                aria-haspopup="dialog"
                aria-label="Open conversations"
                onClick={() => setLayer("history")}
                className={`${CONTROL} inline-flex size-11 lg:hidden`}
              >
                <PanelLeft className="size-4.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-heby-toggle="history"
                aria-label="Conversations panel"
                aria-expanded={historyOpen}
                aria-controls="heby-history"
                onClick={() => setHistoryOpen((open) => !open)}
                className={`${CONTROL} hidden size-10 lg:inline-flex`}
              >
                <PanelLeft className="size-4.5" aria-hidden="true" />
              </button>
            </>
          ) : null}
          {/* A line of its own on a phone, so the state is never cut to a letter. */}
          <div className="order-last flex w-full min-w-0 items-center gap-3 px-1 sm:order-none sm:w-auto sm:min-w-28 sm:flex-1 sm:flex-col sm:items-start sm:gap-0 sm:px-0">
            <div className="flex min-w-0 shrink-0 items-center gap-2 sm:max-w-full sm:shrink">
              <h1 className="text-[0.95rem] font-semibold tracking-tight text-fg max-sm:sr-only">Heby</h1>
              <HebyVisualizer state={props.presence} audioLevel={props.audioLevel} />
            </div>
            <p className="min-w-0 truncate text-xs text-fg-muted sm:max-w-full">
              {props.contextLabel} · {props.authorityLabel}
            </p>
          </div>

          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {props.headerAction}
            {/* An explicit way out; on phones the same control is in the conversations panel. */}
            <button
              type="button"
              onClick={props.onClose}
              aria-label={`Back to ${props.returnLabel}`}
              title={`Back to ${props.returnLabel}`}
              className={`${CONTROL} h-10 min-w-10 px-3 ${history ? "hidden md:inline-flex" : "inline-flex"}`}
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span data-heby-words="back" className="max-w-36 truncate">Back to {props.returnLabel}</span>
            </button>
            <button
              type="button"
              aria-label="New conversation"
              title="New conversation"
              onClick={props.onNewConversation}
              className={`${CONTROL} inline-flex size-11 md:size-10 ${history && historyOpen ? "lg:hidden" : ""}`}
            >
              <Plus className="size-4.5" aria-hidden="true" />
            </button>
            {stream ? (
              <>
                <button
                  type="button"
                  data-heby-open="decisions"
                  aria-haspopup="dialog"
                  aria-label={decisionsLabel}
                  onClick={() => setLayer("decisions")}
                  className={`${CONTROL} inline-flex min-h-11 min-w-11 px-2.5 xl:hidden`}
                >
                  <ListTodo className="size-4.5 sm:hidden" aria-hidden="true" />
                  <span className="hidden sm:inline">Decisions</span>
                  <DecisionsBadge count={count} unread={unread} />
                </button>
                <button
                  type="button"
                  data-heby-toggle="decisions"
                  aria-label={decisionsLabel}
                  aria-expanded={decisionsOpen}
                  aria-controls="heby-decisions"
                  onClick={() => setDecisionsOpen((open) => !open)}
                  className={`${CONTROL} hidden h-10 px-3.5 xl:inline-flex`}
                >
                  <span>Decisions</span>
                  <DecisionsBadge count={count} unread={unread} />
                </button>
              </>
            ) : null}
          </div>
        </header>

        {/* What the person brought scrolls by itself: a plan is taller than the screen, and its last task and buttons were cut off. */}
        {props.selection ? (
          <div data-heby-selection="" className={`min-h-0 overflow-y-auto overscroll-contain px-4 pt-3 sm:px-6 ${hero ? "" : "max-h-1/2"}`}>
            {props.selection}
          </div>
        ) : null}

        <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {hero ? (
            <div className="mx-auto flex w-full max-w-[48rem] flex-col gap-4 px-4 pb-6 pt-[6vh] sm:pt-[12vh] sm:px-6">
              <h2 className="text-balance text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
                What should we work on today?
              </h2>
              <p className="text-sm leading-6 text-fg-secondary">
                Answers about {props.contextLabel} come from the current read models, with their evidence — or a
                plain statement that there is none.
              </p>
              {props.suggestions.length > 0 ? (
                <ul data-heby-suggestions="" className="mt-2 flex flex-col border-t border-border">
                  {props.suggestions.map((suggestion) => (
                    <li key={suggestion} className="border-b border-border">
                      <button
                        type="button"
                        onClick={() => props.onSuggestion(suggestion)}
                        className="min-h-13 w-full px-2 py-3 text-left text-sm leading-6 text-fg transition-colors duration-(--dur-fast) hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-highlight"
                      >
                        {suggestion}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : (
            <div className="mx-auto flex w-full max-w-[48rem] flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
              <HebyTurnList turns={props.turns} pending={props.pending} asking={props.asking} userTurnAction={props.userTurnAction} />
            </div>
          )}
        </div>

        <div data-heby-dock-zone="" className="mx-auto w-full max-w-[48rem] shrink-0 px-4 pb-3 pt-2 sm:px-6 sm:pb-4">
          <HebyComposer
            density="workspace"
            /* Focus follows a person who is working; the empty screen does not take it. */
            autoFocus={!hero}
            voice={props.voice}
            composerValue={props.composerValue}
            asking={props.busy}
            notice={props.notice}
            commandOutput={props.commandOutput}
            outputChoices={props.outputChoices}
            facts={props.facts}
            paletteItems={props.paletteItems}
            paletteIndex={props.paletteIndex}
            onComposerChange={props.onComposerChange}
            onSubmit={props.onSubmit}
            onPaletteMove={props.onPaletteMove}
            onPaletteSelect={props.onPaletteSelect}
            onPaletteClose={props.onPaletteClose}
            onDismissCommandOutput={props.onDismissCommandOutput}
          />
        </div>
      </div>

      {/*
       * What is waiting for a decision. Rendered only when a stream was read. Closing the panel is a
       * width: it reads nothing, marks nothing, and the records are still pending at /approvals.
       */}
      {stream ? (
        <div
          id="heby-decisions"
          className={`hidden w-72 shrink-0 2xl:w-80 flex-col border-l border-border bg-surface ${decisionsOpen ? "xl:flex" : ""}`}
        >
          <HebyStreamRail stream={stream} truncated={truncated} />
        </div>
      ) : null}

      {history ? (
        <Drawer
          open={layer === "history"}
          onClose={closeLayer}
          title="Conversations"
          className="mr-auto ml-0 max-w-[min(20rem,86vw)] border-r border-l-0"
        >
          {layer === "history" ? <div className="-mx-5 -my-4">{history(closeLayer)}</div> : null}
        </Drawer>
      ) : null}
      {stream ? (
        <Drawer open={layer === "decisions"} onClose={closeLayer} title="Decisions">
          {layer === "decisions" ? (
            <div className="-mx-5 -my-4">
              <HebyStreamRail stream={stream} truncated={truncated} headingHidden />
            </div>
          ) : null}
        </Drawer>
      ) : null}
    </section>
  );
}
