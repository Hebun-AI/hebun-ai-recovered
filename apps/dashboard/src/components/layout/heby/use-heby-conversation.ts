"use client";

/*
 * use-heby-conversation.ts — THE Heby conversation seam shared by BOTH presentation surfaces (HW3).
 *
 * Heby has two surfaces (Quick Panel and Full Workspace) and exactly ONE conversation. This hook is
 * that one conversation, extracted so the two surfaces cannot drift apart:
 *
 *   ONE dispatch site        `askHebyAction` is called in exactly one place, in this file.
 *   ONE submission gate      every submission from either surface is parsed here first.
 *   ONE detach primitive     `/new`, `/clear` and the New Conversation control share it.
 *   ONE transcript authority the durable server conversation. Optimistic state is ephemeral only.
 *   ONE persistence pointer  a single localStorage key, derived from the SERVER-resolved route.
 *
 * There is no `quick_panel_conversations`, no workspace-only message store, and no second
 * synchronization mechanism. Continuity between the surfaces is not a feature that was built — it
 * falls out of the architecture: both surfaces resolve the same workspace to the same canonical
 * route through the same closed registry, so they key the same durable conversation. Nothing is
 * copied between them and nothing is duplicated.
 *
 * The client sends only { prompt, route, conversationId } — never a tenant, identity, role,
 * credential, or authority. The route was resolved through the workspace allow-list, and the server
 * re-resolves it again, so nothing the client says can widen what Heby may read.
 *
 * SLASH COMMANDS ARE APPLICATION CONTROLS, NOT PROMPTS. Every submission passes through the single
 * parser before anything else. Anything beginning with "/" is handled locally and returns before the
 * server action is reached, so `/help`, `/new`, `/clear`, `/context`, `/sources` and any unknown
 * command make ZERO model requests.
 *
 * THIS SEAM EXECUTES NOTHING: no tool, no approval, no device, no browser, no shell. Its ONLY
 * crossings are the Heby server action modules.
 *
 * R3A.1 REPAIRED THE WORD "MUTATION" IN THIS SENTENCE, which used to be in that list. A `/send`
 * proposal really does write one row — a pending action request — so claiming "no mutation" became
 * false the moment it shipped. What stays true, and is the distinction that matters, is that the
 * write goes into the PENDING-REVIEW QUEUE and never into the world: no approval, no permit, no
 * execution, and no external effect. A human decides in /approvals.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { createConversationSelectionGuard } from "./heby-conversation-selection";
import {
  askHebyAction,
  loadHebyConversationAction,
  proposeHebyActionCommandAction,
  runHebyReadCommandAction,
  runHebyProviderReadCommandAction,
  runHebyCrossSourceCommandAction,
  runHebyProviderObservationCommandAction,
} from "@/app/(dashboard)/heby/actions";
import {
  findHebyCommandById,
  matchHebyCommands,
  parseHebyInput,
  planHebyCommand,
  unknownCommandLines,
  type CommandCapabilityView,
  type HebyCommandDescriptor,
  type HebyCommandResult,
  type HebySurfaceKind,
} from "@/features/heby-commands";
import { PLAN_INTENT_TITLE, PLAN_INTENT_WORK_DOMAIN_LINES, planRouteOf, recognizePlanIntent } from "@/features/heby-commands/plan-intent";
import { resolveHebyWorkspace, resolveHebyWorkspaceContext } from "@/features/heby-integration";
import { SELECTED_REPORT_REFUSAL, type SelectedReportRefusal } from "@/features/work-artifacts/selected-report";
import { planWithAiAction } from "@/app/(dashboard)/heby/ai-plan-actions";
import { buildConversationSuggestions, deriveLatestProvenance, type ProvenanceBadge } from "./heby-provenance";
import { useRefreshDecisions } from "@/components/layout/pending-decisions";
import { buildTurns, type LatestTurn } from "./heby-thread";
import type { HebyTurnView } from "./heby-turns";
import type { HebyPresenceState } from "./heby-visualizer";

type LoadResult = Awaited<ReturnType<typeof loadHebyConversationAction>>;
type DurableMessage = Extract<LoadResult, { status: "loaded" }>["view"]["messages"][number];

/**
 * Local, ephemeral output of a slash command. NEVER a Heby message and never durable. It carries
 * its own provenance, so a deterministic local or read result is never presented as something the
 * model generated.
 */
export type HebyCommandOutput = HebyCommandResult;

/** TD-10 — shown when a message mentions planning: Heby asks instead of guessing. */
const PLAN_OR_CHAT: HebyCommandOutput = {
  command: "Your message",
  title: "Answer in chat, or prepare a plan?",
  lines: ["Your message mentions a plan, so Hebun asks instead of guessing. To plan without this question, type /plan."],
  tone: "info",
  provenance: "Local — nothing was read and no model was called. Your message is still in the box below.",
};

/**
 * The sparse peripheral facts. Every field is optional BY DESIGN: a value is present only when an
 * authoritative source produced one, and the surfaces render nothing for the rest.
 */
export interface HebyConversationFacts {
  /** Number of evidence references behind the latest answer. Undefined until an answer exists. */
  readonly evidenceCount?: number;
  /** Truthful provenance of the latest answer. Undefined until an answer exists. */
  readonly latestProvenance?: ProvenanceBadge;
  /** OPERATIONS-EXCERPT-GUARD-1 — messages here also carry excerpts of prepared work nobody selected. */
  readonly sendsPreparedWork?: boolean;
}

/**
 * localStorage key for the durable conversation in a given Heby context. Keyed by the SERVER-
 * resolved canonical route, which is why the Quick Panel on Operations and the Full Workspace
 * opened from Operations continue the SAME durable conversation without any transfer mechanism.
 */
function conversationKey(route: string): string {
  return `heby:conversation:${route}`;
}

/** HEBY-CONVERSATION-CONTINUITY-1 — the deep-link query parameter on `/heby`. */
const CONVERSATION_PARAM = "conversation";

/**
 * The same sentence for a foreign, unknown, malformed or unreadable conversation id: a caller must
 * not learn from Heby whether someone else's conversation exists.
 */
const CONVERSATION_UNAVAILABLE = "That conversation is not available. It may not exist, or it is not yours.";

/**
 * Mirror the selected conversation into the Full Workspace URL so a reload or a copied link
 * re-opens it. `replaceState` only — no navigation, no server round trip, other parameters kept.
 * The state argument is null on purpose: with Next's own state the router keeps the old address, and
 * the next refresh writes the previous conversation back.
 */
function syncConversationParam(id: string | null): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  // Rebuilt rather than edited in place: no delete call of any kind in the view (H1C pin).
  const params = new URLSearchParams([...url.searchParams].filter(([key]) => key !== CONVERSATION_PARAM));
  if (id) params.set(CONVERSATION_PARAM, id);
  url.search = params.toString();
  window.history.replaceState(null, "", url);
}

/**
 * TD-10 — the message behind the command result on screen, kept so that no route can lose it.
 *
 *   ask   the message mentions a plan: nothing ran, the person chooses
 *   plan  the person chose a plan: they can still have it answered in chat instead
 */
interface RoutedMessage {
  readonly text: string;
  readonly state: "ask" | "plan";
}

/** One button under a command result. */
export interface HebyOutputChoice {
  readonly label: string;
  readonly onSelect: () => void;
}

interface ConversationSession {
  /** The context route this session belongs to. A different context starts empty. */
  readonly key: string;
  readonly conversationId: string | null;
  readonly messages: readonly DurableMessage[];
  readonly latest: LatestTurn | null;
  readonly pending: string | null;
  readonly notice: { readonly tone: "warn"; readonly text: string } | null;
  readonly commandOutput: HebyCommandOutput | null;
  readonly routed: RoutedMessage | null;
  readonly composer: string;
  /** False once the surface has proven it cannot take a question (not signed in). */
  readonly available: boolean;
}

function emptySession(key: string): ConversationSession {
  return {
    key,
    conversationId: null,
    messages: [],
    latest: null,
    pending: null,
    notice: null,
    commandOutput: null,
    routed: null,
    composer: "",
    available: true,
  };
}

function rejectionNotice(reason: string): string {
  return reason in SELECTED_REPORT_REFUSAL
    ? SELECTED_REPORT_REFUSAL[reason as SelectedReportRefusal]
    : `That question can’t be sent (${reason}).`;
}

export interface UseHebyConversationInput {
  /** Context route, resolved through the workspace allow-list. The client never invents one. */
  readonly contextRoute: string;
  readonly contextLabel: string;
  /** The honest `/context` body for this context. */
  readonly contextDetail: readonly string[];
  /**
   * HEBY-CAP1 — server-composed command capability for this tenant. OPTIONAL: a surface that
   * resolves no tenant server-side supplies nothing, and `/help` then renders UNKNOWN rather than
   * falling back to the registry's release-time claim.
   */
  readonly capabilityView?: CommandCapabilityView;
  /** Which surface this seam is driving. Affects command PRESENTATION only. */
  readonly surface: HebySurfaceKind;
  /** Where the Full Workspace returns to, for `/close` copy. */
  readonly returnLabel?: string;
  /**
   * HEBY-CONVERSATION-CONTINUITY-1 — the `?conversation=` deep link, Full Workspace only. A lookup
   * key and nothing more: the server re-checks tenant and owner before a single message is shown.
   */
  readonly requestedConversationId?: string;
  /** HEBY-REPORT-CONTEXT-1 — the report on screen as selected. Absent means no report is sent. */
  readonly reportRef?: string;
  /** Close the active Heby surface (`/close`). Presentation only — it ends no conversation. */
  readonly onCloseSurface?: () => void;
  /**
   * Move to a route the PURE planner resolved from the closed workspace registry (`/go`). The
   * planner never emits a caller-supplied string here, so this cannot become an open redirect.
   */
  readonly onNavigate?: (route: string) => void;
}

/** Everything a Heby presentation surface needs. Values only — no authority is handed out. */
export interface HebyConversationModel {
  readonly turns: readonly HebyTurnView[];
  readonly pending: string | null;
  /** A MODEL request is in flight. Drives the presence field and the "responding" turn. */
  readonly asking: boolean;
  /**
   * The seam is busy with anything — a model request or a server read. Only the composer's disabled
   * state uses this; presence never does, because a read is not a model call.
   */
  readonly busy: boolean;
  readonly presence: HebyPresenceState;
  readonly notice: { readonly tone: "warn"; readonly text: string } | null;
  readonly commandOutput: HebyCommandOutput | null;
  /** TD-10 — what the person may do with the message behind `commandOutput`. Empty for slash commands. */
  readonly outputChoices: readonly HebyOutputChoice[];
  readonly facts: HebyConversationFacts;
  readonly composerValue: string;
  readonly suggestions: readonly string[];
  readonly paletteItems: readonly HebyCommandDescriptor[];
  readonly paletteIndex: number;
  readonly onComposerChange: (value: string) => void;
  readonly onSubmit: () => void;
  readonly onNewConversation: () => void;
  /** HEBY-CONVERSATION-CONTINUITY-1 — the durable conversation on screen, or null for a new one. */
  readonly conversationId: string | null;
  /** Open one of the operator's own conversations. Ignored while the seam is busy. */
  readonly onSelectConversation: (conversationId: string) => void;
  readonly onSuggestion: (value: string) => void;
  readonly onPaletteMove: (delta: number) => void;
  /** Select a palette entry by command id. Commands needing arguments are typed in, not run. */
  readonly onPaletteSelect: (commandId: string) => void;
  readonly onPaletteClose: () => void;
  readonly onDismissCommandOutput: () => void;
}

export function useHebyConversation(input: UseHebyConversationInput): HebyConversationModel {
  const { contextRoute, contextLabel, contextDetail, capabilityView, surface, onCloseSurface, onNavigate, requestedConversationId, reportRef } =
    input;
  const workspace = surface === "full-workspace";
  // One guard for the life of this seam: the last selection wins, whatever resolves first.
  const [selection] = useState(createConversationSelectionGuard);
  const returnLabel = input.returnLabel ?? "your workspace";

  const [raw, setRaw] = useState<ConversationSession>(() => emptySession(contextRoute));
  const [asking, setAsking] = useState(false);
  /**
   * A server READ is in flight. Deliberately SEPARATE from `asking`: a read is not a model request,
   * so it must not drive the presence field into "responding", which is a claim about the model.
   */
  const [reading, setReading] = useState(false);
  const refreshDecisions = useRefreshDecisions();
  const [paletteIndex, setPaletteIndex] = useState(0);
  // Escape closes the palette without destroying what the operator typed.
  const [paletteDismissed, setPaletteDismissed] = useState(false);
  // Context-scoped derivation: a different context resets the session WITHOUT an effect.
  const session = raw.key === contextRoute ? raw : emptySession(contextRoute);

  const patch = useCallback(
    (next: Partial<ConversationSession>) =>
      setRaw((prev) => {
        const base = prev.key === contextRoute ? prev : emptySession(contextRoute);
        return { ...base, key: contextRoute, ...next };
      }),
    [contextRoute],
  );

  /*
   * The link the page was opened with. A later server render repeats the address; it asks for nothing new. It belongs to
   * the context it was opened in: once that context is left it is dropped, and the saved conversation is restored.
   */
  const [link, setLink] = useState<{ id?: string; context: string } | null>({ id: requestedConversationId, context: contextRoute });
  if (link && link.context !== contextRoute) setLink(null);
  const openedWith = link?.context === contextRoute ? link.id : undefined;

  // Restore the durable conversation for this context. Only ASYNC setState — the derived `session`
  // already handles the reset, so the effect body writes no state synchronously.
  useEffect(() => {
    // A deep link outranks the remembered pointer; it is a request, not a grant.
    const requested = workspace ? openedWith : undefined;
    const stored =
      typeof window !== "undefined" ? window.localStorage.getItem(conversationKey(contextRoute)) : null;
    const target = requested ?? stored;
    if (!target) return;
    const token = selection.claim();
    loadHebyConversationAction({ conversationId: target }).then(
      (result) => {
        if (!selection.isCurrent(token)) return;
        if (result.status === "loaded") {
          setRaw({
            ...emptySession(contextRoute),
            conversationId: result.view.conversationId,
            messages: result.view.messages,
          });
          if (requested) rememberConversation(result.view.conversationId);
        } else if (requested) {
          // The operator's own remembered pointer is left alone: a bad link does not erase it.
          setRaw({ ...emptySession(contextRoute), notice: { tone: "warn", text: CONVERSATION_UNAVAILABLE } });
        } else {
          if (typeof window !== "undefined") window.localStorage.removeItem(conversationKey(contextRoute));
          setRaw(emptySession(contextRoute));
        }
      },
      () => {
        if (selection.isCurrent(token) && requested) {
          setRaw({ ...emptySession(contextRoute), notice: { tone: "warn", text: CONVERSATION_UNAVAILABLE } });
        }
      },
    );
    return () => {
      // Leaving this context makes its in-flight restore stale.
      selection.claim();
    };
    // `rememberConversation` is derived from the same two inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextRoute, openedWith, workspace, selection]);

  /*
   * THE single detach primitive. Both the "New conversation" control and the `/new` and `/clear`
   * commands call THIS — there is no second code path and no second meaning. It drops the local
   * conversation pointer and clears the view; the durable conversation is NOT deleted, so the next
   * message simply starts a fresh server-owned conversation. No delete authority exists here.
   */
  const detachConversation = useCallback(() => {
    // A detach is a selection too: anything still in flight for the old conversation is now stale.
    selection.claim();
    if (typeof window !== "undefined") window.localStorage.removeItem(conversationKey(contextRoute));
    if (workspace) syncConversationParam(null);
    setRaw(emptySession(contextRoute));
  }, [contextRoute, selection, workspace]);

  /** THE one place the conversation pointer is written (and the workspace URL mirrored). */
  function rememberConversation(id: string): void {
    if (typeof window !== "undefined") window.localStorage.setItem(conversationKey(contextRoute), id);
    if (workspace) syncConversationParam(id);
  }

  /*
   * HEBY-CONVERSATION-CONTINUITY-1 — open one of the operator's own conversations. Refused while a
   * request or read is in flight, so a pending answer can never be shown under another thread.
   */
  function selectConversation(id: string): void {
    if (asking || reading || id === session.conversationId) return;
    const token = selection.claim();
    setReading(true);
    loadHebyConversationAction({ conversationId: id })
      .then(
        (result) => {
          if (!selection.isCurrent(token)) return;
          if (result.status === "loaded") {
            setRaw({ ...emptySession(contextRoute), conversationId: result.view.conversationId, messages: result.view.messages });
            rememberConversation(result.view.conversationId);
          } else {
            patch({ notice: { tone: "warn", text: CONVERSATION_UNAVAILABLE } });
          }
        },
        () => {
          if (selection.isCurrent(token)) patch({ notice: { tone: "warn", text: CONVERSATION_UNAVAILABLE } });
        },
      )
      .finally(() => setReading(false));
  }

  /** Evidence for `/sources`: the SERVER-returned evidence of the latest response, or nothing. */
  const evidenceLines = useMemo(
    () => (session.latest?.response.evidence ?? []).map((item) => `${item.sourceClass} · ${item.recordRef}`),
    [session.latest],
  );

  /** A local refusal block. Used for input that is not a command and must never become a prompt. */
  const refusal = (command: string, title: string, lines: readonly string[]): HebyCommandResult => ({
    command,
    title,
    lines,
    tone: "unavailable",
    provenance: "Local — nothing was sent, run, or interpreted.",
  });

  /*
   * AI-PLAN-UI-THROW-1, closed at its root. A server action that THROWS (rather than returning a
   * refusal) used to leave its "in progress" placeholder on screen forever, because every call
   * site below was `try/finally` with no `catch`. The request did not return, so nothing is known
   * about what the server did; this block claims nothing beyond that and names a next step.
   */
  const interrupted = (command: string, lines: readonly string[]): HebyCommandResult => ({
    command,
    title: "Unavailable",
    lines,
    tone: "unavailable",
    provenance: "Local — the request did not return, so its outcome is unknown.",
  });
  const READ_INTERRUPTED = ["Hebun could not complete this read, so nothing is shown. Nothing was changed by it; try again."];

  /*
   * THE single submission gate, shared by both surfaces.
   *
   * Parse first, PLAN second, dispatch last. Every "/"-prefixed input is classified by the one
   * parser and then resolved by the one pure planner, and only a `prompt` — either ordinary typed
   * text or the prompt an ADVISORY command's plan produced — can reach `askHebyAction`. Local,
   * read, navigation, reserved, unknown, malformed and shell-shaped input all return before it,
   * so none of them has any path to a provider.
   */
  async function submitInput(override?: string, chosen?: "chat" | "plan" | "ai-plan"): Promise<void> {
    if (asking || reading) return;
    let parsed = parseHebyInput(override ?? session.composer);
    const typed = override ?? session.composer;

    if (parsed.kind === "empty") return;
    patch({ routed: null });
    /* A choice acts on the message it was offered for; anything typed since stays in the composer. */
    /* What the composer holds beside the text being sent: a draft typed since. A half-typed command is not one. */
    const beside = session.composer.startsWith(typed) ? session.composer.slice(typed.length).trim() : session.composer;
    const composerAfter = override === undefined || beside.trimStart().startsWith("/") ? "" : beside;
    /* A message that got no result returns to the composer, above anything typed since. Neither is dropped. */
    const unsent = composerAfter ? `${typed}\n\n${composerAfter}` : typed;

    if (parsed.kind === "unknown-command") {
      patch({
        composer: "",
        commandOutput: refusal(parsed.typed, "Unknown command", unknownCommandLines(parsed.typed)),
      });
      return;
    }
    if (parsed.kind === "invalid-arguments") {
      patch({
        composer: "",
        commandOutput: refusal(parsed.command.slash, "Wrong arguments", [parsed.message, "Nothing was sent."]),
      });
      return;
    }
    if (parsed.kind === "unsafe-input") {
      patch({
        composer: "",
        commandOutput: refusal(parsed.typed, "Refused", [parsed.message]),
      });
      return;
    }

    /** The ONE prompt variable. It is set on exactly two paths, and nothing else can fill it. */
    let prompt: string;

    /*
     * NATURAL-LANGUAGE ACTION PLANNING · TD-10. An ordinary message that mentions planning is never
     * guessed at: the person is asked, and until they choose nothing is read and no model is called.
     * The choice is followed as made. A plan runs the released `/plan` read with the message as its one
     * argument (the server resolves the department against Organization Authority) and is never handed
     * back to the model; a plan about a work domain is refused locally.
     */
    let phrasing: "natural-language" | undefined;
    if (parsed.kind === "prompt") {
      const intent =
        chosen === "chat" ? "none"
        : chosen === undefined ? recognizePlanIntent(parsed.prompt)
        : planRouteOf(parsed.prompt) === "work-domain" ? "work-domain"
        : chosen;
      if (intent === "ask") {
        patch({ composer: typed, routed: { text: typed, state: "ask" }, commandOutput: PLAN_OR_CHAT });
        return;
      }
      if (intent !== "none") patch({ routed: { text: typed, state: "plan" } });
      if (intent === "work-domain") {
        patch({ composer: unsent, commandOutput: refusal("/plan", PLAN_INTENT_TITLE, PLAN_INTENT_WORK_DOMAIN_LINES) });
        return;
      }
      if (intent === "ai-plan") {
        /*
         * CONTROLLED AGENT REASONING · PHASE 4. The person's "Prepare a plan with AI" goes to its own
         * action — never to the `/plan` read and never to the conversation. The server decides
         * whether anything may reach a model; every line shown is the server's.
         */
        patch({
          composer: composerAfter,
          commandOutput: {
            command: "AI plan",
            title: "Preparing an AI plan…",
            lines: ["Checking whether this organization allows its work states to reach a model. Titles, names and dates are never sent."],
            tone: "info",
            provenance: "In progress.",
          },
        });
        setReading(true);
        try {
          const planned = await planWithAiAction({ message: parsed.prompt });
          patch(
            planned.status === "ok"
              ? { commandOutput: planned.result, ...(planned.result.tone === "unavailable" ? { composer: unsent } : {}) }
              : { commandOutput: refusal("AI plan", "Sign in required", ["Sign in to plan with AI."]), available: false, composer: unsent },
          );
        } catch {
          patch({
            composer: unsent,
            commandOutput: interrupted("AI plan", [
              "Hebun could not prepare an AI plan right now, so no plan is shown.",
              "Try again, or use /plan for the rule-based plan, which makes no model request.",
            ]),
          });
        } finally {
          setReading(false);
        }
        return;
      }
      const planCommand = intent === "plan" ? findHebyCommandById("plan") : undefined;
      if (planCommand) {
        phrasing = "natural-language";
        parsed = { kind: "command", command: planCommand, args: [parsed.prompt] };
      }
    }

    if (parsed.kind === "command") {
      const plan = planHebyCommand(parsed.command, parsed.args, {
        surface,
        contextLabel,
        contextDetail,
        capabilityView,
        evidenceLines,
        returnLabel,
      });

      switch (plan.kind) {
        case "local":
        case "unavailable":
          patch({ composer: "", commandOutput: plan.result });
          return;
        case "detach":
          detachConversation();
          setRaw((prev) => ({
            ...emptySession(contextRoute),
            key: contextRoute,
            available: prev.available,
            commandOutput: plan.result,
          }));
          return;
        case "close":
          patch({ composer: "" });
          onCloseSurface?.();
          return;
        case "navigate":
          patch({ composer: "", commandOutput: plan.result });
          onNavigate?.(plan.route);
          return;
        case "read": {
          // A server READ. It reaches no provider: the read action imports no model client and
          // never selects a transport.
          patch({
            composer: composerAfter,
            commandOutput: {
              command: parsed.command.slash,
              title: "Reading…",
              lines: ["Reading Hebun's current read models. No model request is made."],
              tone: "info",
              provenance: "Read in progress.",
            },
          });
          setReading(true);
          try {
            const read = await runHebyReadCommandAction({
              commandId: plan.commandId,
              args: plan.args,
              route: contextRoute,
              conversationId: session.conversationId ?? undefined,
              phrasing,
            });
            if (read.status === "ok") {
              patch({ commandOutput: read.result, ...(phrasing && read.result.tone === "unavailable" ? { composer: unsent } : {}) });
            } else if (read.status === "unauthorized") {
              patch({
                commandOutput: refusal(parsed.command.slash, "Sign in required", [
                  "Sign in to read this.",
                ]),
                available: false,
                ...(phrasing ? { composer: unsent } : {}),
              });
            } else {
              patch({
                commandOutput: refusal(parsed.command.slash, "Not available", [
                  `That command could not be run (${read.reason}). Nothing was read.`,
                ]),
                ...(phrasing ? { composer: unsent } : {}),
              });
            }
          } catch {
            patch({ commandOutput: interrupted(parsed.command.slash, READ_INTERRUPTED), ...(phrasing ? { composer: unsent } : {}) });
          } finally {
            setReading(false);
          }
          return;
        }
        case "provider-read": {
          /*
           * INT-5B1. The ONE branch in this hook that can result in Hebun contacting a third party.
           *
           * It is a SEPARATE action from the read one, so a read has no way to acquire external
           * reach by an edit here, and the placeholder says plainly what is about to happen —
           * a reader must never discover after the fact that a command left the building.
           *
           * Every line rendered below is server data. The client composes no sentence about what
           * GitHub holds, and it never turns a refusal or a fault into an empty list.
           */
          /*
           * INT-5B2. The placeholder is PER COMMAND, because two provider-read commands ask GitHub
           * for different things and a reader must be told which one is happening. A single
           * sentence covering both would describe neither, and telling somebody Hebun is listing
           * repositories while it reads their pull requests is a small lie with no upside.
           */
          patch({
            composer: "",
            commandOutput: {
              command: parsed.command.slash,
              title: "Reading from GitHub…",
              lines:
                plan.commandId === "pull-requests"
                  ? [
                      "Asking GitHub which repositories your installation covers, then what is open in them.",
                      "Metadata only — titles, numbers, authors and timestamps. No diff, no file, no comment.",
                      "Reads only. Nothing is changed, sent or stored.",
                    ]
                  : [
                      "Asking GitHub for one bounded page of the repositories your installation covers.",
                      "Reads only. Nothing is changed, sent or stored.",
                    ],
              tone: "info",
              provenance: "Provider read in progress.",
            },
          });
          setReading(true);
          try {
            const outcome = await runHebyProviderReadCommandAction({
              commandId: plan.commandId,
              args: plan.args,
            });
            if (outcome.status === "ok") {
              patch({ commandOutput: outcome.result });
            } else if (outcome.status === "unauthorized") {
              patch({
                commandOutput: refusal(parsed.command.slash, "Sign in required", [
                  "Sign in to read this.",
                ]),
                available: false,
              });
            } else {
              patch({
                commandOutput: refusal(parsed.command.slash, "Not available", [
                  `That command could not be run (${outcome.reason}). No provider was contacted.`,
                ]),
              });
            }
          } catch {
            patch({ commandOutput: interrupted(parsed.command.slash, READ_INTERRUPTED) });
          } finally {
            setReading(false);
          }
          return;
        }
        case "cross-source-read": {
          /*
           * INT-5C. The second branch that can result in Hebun contacting a third party, and the
           * only one that also reads the organization's own declarations.
           *
           * It is a SEPARATE action from the provider-read one, so `/repositories` cannot acquire a
           * Knowledge read by an edit here and this command cannot lose its Knowledge half by one
           * either. The placeholder says BOTH halves out loud before either happens — a reader must
           * never discover after the fact what a command consulted.
           *
           * Every line rendered below is server data. The client composes no sentence about what
           * GitHub holds or about what the organization declared, it never turns a refusal or a
           * fault into an empty list, and it never turns an unavailable Knowledge lookup into
           * "no declaration recorded".
           */
          patch({
            composer: "",
            commandOutput: {
              command: parsed.command.slash,
              title: "Reading GitHub and your declarations…",
              lines: [
                "Asking GitHub for one bounded page of the repositories your installation covers.",
                "Then asking your organization's own records which of those repositories it has " +
                  "recorded a Knowledge relationship for.",
                "Reads only. Nothing is changed, sent or stored, and no Knowledge is written.",
              ],
              tone: "info",
              provenance: "Cross-source read in progress.",
            },
          });
          setReading(true);
          try {
            const outcome = await runHebyCrossSourceCommandAction({
              commandId: plan.commandId,
              args: plan.args,
            });
            if (outcome.status === "ok") {
              patch({ commandOutput: outcome.result });
            } else if (outcome.status === "unauthorized") {
              patch({
                commandOutput: refusal(parsed.command.slash, "Sign in required", [
                  "Sign in to read this.",
                ]),
                available: false,
              });
            } else {
              patch({
                commandOutput: refusal(parsed.command.slash, "Not available", [
                  `That command could not be run (${outcome.reason}). No provider was contacted and ` +
                    "nothing was read.",
                ]),
              });
            }
          } catch {
            patch({ commandOutput: interrupted(parsed.command.slash, READ_INTERRUPTED) });
          } finally {
            setReading(false);
          }
          return;
        }
        case "provider-observation": {
          /*
           * CGO-5. The third branch that can result in Hebun contacting a third party, and the
           * only one that spends a stored key to do so. A SEPARATE action, for the reason the other
           * two are separate. The placeholder says out loud what is about to be asked and of whom;
           * every rendered line afterwards is server data. The client never composes a sentence
           * about a channel, never turns a refusal into an empty channel, and never says a count
           * means anything.
           */
          patch({
            composer: "",
            commandOutput: {
              command: parsed.command.slash,
              title: "Observing YouTube…",
              lines: [
                `Asking YouTube what it makes public about ${plan.args[0] ?? "that channel"}: identity, public counts, and one page of recent uploads.`,
                "Reads only, through the API key your organization holds. Nothing is changed, sent or stored, and no channel is owned or connected by this.",
              ],
              tone: "info",
              provenance: "Provider observation in progress.",
            },
          });
          setReading(true);
          try {
            const outcome = await runHebyProviderObservationCommandAction({
              commandId: plan.commandId,
              args: plan.args,
            });
            if (outcome.status === "ok") {
              patch({ commandOutput: outcome.result });
            } else if (outcome.status === "unauthorized") {
              patch({
                commandOutput: refusal(parsed.command.slash, "Sign in required", [
                  "Sign in to observe this.",
                ]),
                available: false,
              });
            } else {
              patch({
                commandOutput: refusal(parsed.command.slash, "Not available", [
                  `That command could not be run (${outcome.reason}). No provider was contacted and ` +
                    "nothing was observed.",
                ]),
              });
            }
          } catch {
            patch({ commandOutput: interrupted(parsed.command.slash, READ_INTERRUPTED) });
          } finally {
            setReading(false);
          }
          return;
        }
        case "propose": {
          /*
           * R3A.1. A durable action proposal. Like `read`, it reaches no provider — the propose
           * action imports no model client. Unlike `read`, it writes: one pending request that a
           * human decides on in /approvals.
           *
           * Every line below is runtime data or a fixed sentence. Heby never says approved,
           * authorized, sent, scheduled or successful about a proposal, because filing one moves no
           * authority whatsoever.
           */
          patch({
            composer: "",
            commandOutput: {
              command: parsed.command.slash,
              title: "Preparing…",
              lines: ["Resolving the recipient and the draft. Nothing is sent."],
              tone: "info",
              provenance: "Preparation in progress.",
            },
          });
          setReading(true);
          try {
            const outcome = await proposeHebyActionCommandAction({
              commandId: plan.commandId,
              args: plan.args,
            });
            if ("result" in outcome && outcome.result.status === "proposed") refreshDecisions();
            if (outcome.status === "unauthorized") {
              patch({
                commandOutput: refusal(parsed.command.slash, "Sign in required", [
                  "Sign in to prepare an action.",
                ]),
                available: false,
              });
            } else if (outcome.status === "refused") {
              patch({
                commandOutput: refusal(parsed.command.slash, "Not available", [
                  `That command could not be prepared (${outcome.reason}). Nothing was filed.`,
                ]),
              });
            } else if (outcome.kind === "publish-instagram") {
              /* PUBLISH-0 — a filed publish proposal. Heby never says posted or approved here. */
              patch({
                commandOutput:
                  outcome.result.status === "proposed"
                    ? {
                        command: parsed.command.slash,
                        title: "Prepared for Director approval",
                        lines: [
                          `Request ${outcome.result.requestId}`,
                          "Action: publish-instagram-media",
                          "Status: pending review",
                          "Nothing was posted. A human decides in /approvals.",
                        ],
                        tone: "info",
                        provenance: "Durable action request — pending Director review.",
                      }
                    : refusal(parsed.command.slash, "Not prepared", [
                        `The post could not be prepared (${outcome.result.reason}). Nothing was filed.`,
                      ]),
              });
            } else if (outcome.kind === "publish-youtube") {
              /* YOUTUBE-WRITE-2 — a filed upload proposal. Heby never says uploaded or approved here. */
              patch({
                commandOutput:
                  outcome.result.status === "proposed"
                    ? {
                        command: parsed.command.slash,
                        title: "Prepared for Director approval",
                        lines: [
                          `Request ${outcome.result.requestId}`,
                          "Action: publish-youtube-video",
                          `Channel: ${outcome.result.channelTitle} (${outcome.result.channelId})`,
                          "Status: pending review",
                          "Nothing was uploaded. A human decides in /approvals.",
                        ],
                        tone: "info",
                        provenance: "Durable action request — pending Director review.",
                      }
                    : refusal(parsed.command.slash, "Not prepared", [
                        `The upload could not be prepared (${outcome.result.reason}${
                          outcome.result.detail ? `: ${outcome.result.detail}` : ""
                        }). Nothing was filed.`,
                      ]),
              });
            } else if (outcome.result.status === "proposed") {
              const { receipt } = outcome.result;
              patch({
                commandOutput: {
                  command: parsed.command.slash,
                  title: "Prepared for Director approval",
                  lines: [
                    `Request ${receipt.requestId}`,
                    `Action: ${receipt.actionKind}`,
                    `Recipient: ${receipt.recipientLabel} (${receipt.recipientRef})`,
                    `Draft: ${receipt.draftTitle} (${receipt.draftRef})`,
                    "Status: pending review",
                    "Nothing was sent. A human decides in /approvals.",
                  ],
                  tone: "info",
                  provenance: "Durable action request — pending Director review.",
                },
              });
            } else {
              patch({
                commandOutput: refusal(parsed.command.slash, "Not prepared", [
                  outcome.result.detail,
                ]),
              });
            }
          } catch {
            // This branch WRITES a pending request, so an interruption may have filed one.
            refreshDecisions();
            patch({
              commandOutput: interrupted(parsed.command.slash, [
                "Hebun could not confirm whether this request was filed.",
                "Check Approvals before trying again, so the same request is not filed twice.",
              ]),
            });
          } finally {
            setReading(false);
          }
          return;
        }
        case "advisory":
          // The ONLY branch that produces a prompt from a command.
          prompt = plan.prompt;
          break;
      }
    } else {
      // Ordinary conversational text.
      prompt = parsed.prompt;
    }

    patch({ pending: prompt, composer: composerAfter, notice: null, commandOutput: null, routed: null });
    setAsking(true);
    // The answer belongs to the conversation selected NOW; a later selection makes it stale.
    const token = selection.claim();
    try {
      const prior =
        session.conversationId ??
        (typeof window !== "undefined"
          ? window.localStorage.getItem(conversationKey(contextRoute)) ?? undefined
          : undefined);
      // The ONLY client-crossing payload: prompt + allow-listed route + two opaque lookup keys.
      const result = await askHebyAction({ prompt, route: contextRoute, conversationId: prior, reportRef });
      // Durably recorded either way; it is simply no longer this view's to show.
      if (!selection.isCurrent(token)) return;
      if (result.status === "answered") {
        const durable = result.persistence.durable;
        if (durable) {
          const id = result.persistence.conversationId;
          rememberConversation(id);
          const reload = await loadHebyConversationAction({ conversationId: id });
          if (!selection.isCurrent(token)) return;
          const messages = reload.status === "loaded" ? reload.view.messages : session.messages;
          patch({
            conversationId: id,
            messages,
            latest: { userText: prompt, response: result.outcome.response, durable: true },
            pending: null,
          });
        } else {
          patch({
            latest: { userText: prompt, response: result.outcome.response, durable: false },
            pending: null,
          });
        }
      } else if (result.status === "rejected") {
        patch({ notice: { tone: "warn", text: rejectionNotice(result.reason) }, pending: null, composer: unsent });
      } else {
        patch({
          notice: { tone: "warn", text: "Sign in to ask Heby a question." },
          pending: null,
          composer: unsent,
          available: false,
        });
      }
    } catch {
      if (selection.isCurrent(token)) {
        patch({
          notice: { tone: "warn", text: "Heby could not answer right now. Whether your question was recorded is not known; reload to see the conversation." },
          pending: null,
          composer: unsent,
        });
      }
    } finally {
      setAsking(false);
    }
  }

  const turns = useMemo(() => buildTurns(session.messages, session.latest), [session.messages, session.latest]);
  const suggestions = useMemo(() => buildConversationSuggestions(contextLabel), [contextLabel]);
  const paletteItems = useMemo(
    () => (paletteDismissed ? [] : matchHebyCommands(session.composer)),
    [paletteDismissed, session.composer],
  );

  // Presence is derived from REAL state only: an in-flight request, actual composer content, or a
  // proven unavailable surface. Nothing here runs on a timer or simulates activity.
  const presence: HebyPresenceState = !session.available
    ? "unavailable"
    : asking
      ? "responding"
      : session.composer.trim().length > 0
        ? "composing"
        : "idle";

  const boundedIndex = paletteItems.length === 0 ? 0 : Math.min(paletteIndex, paletteItems.length - 1);

  /*
   * The sparse peripheral facts. BOTH fields come from the server's own latest response and are
   * simply ABSENT until one exists — no placeholder, no dash, no zero. There is deliberately no
   * health, memory, reasoning, agent, event or approval figure here: no authoritative read seam
   * exists for any of them, so the surfaces say nothing rather than something plausible.
   */
  const facts: HebyConversationFacts = useMemo(() => {
    const latest = session.latest;
    const sendsPreparedWork =
      !reportRef &&
      resolveHebyWorkspaceContext({ workspace: resolveHebyWorkspace(contextRoute) }).sources.some((source) => source.sourceClass === "work-artifacts");
    if (!latest) return { sendsPreparedWork };
    return {
      sendsPreparedWork,
      evidenceCount: latest.response.evidence.length,
      latestProvenance: deriveLatestProvenance(latest.response),
    };
  }, [session.latest, contextRoute, reportRef]);

  /* TD-10 — every choice re-submits the person's own message; only their click starts a request. */
  const routed = session.commandOutput ? session.routed : null;
  const outputChoices: readonly HebyOutputChoice[] = routed
    ? [
        { label: routed.state === "ask" ? "Answer in chat" : "Answer in chat instead", onSelect: () => void submitInput(routed.text, "chat") },
        ...(routed.state === "ask"
          ? [
              { label: "Prepare a plan", onSelect: () => void submitInput(routed.text, "plan") },
              { label: "Prepare a plan with AI", onSelect: () => void submitInput(routed.text, "ai-plan") },
            ]
          : []),
      ]
    : [];

  return {
    turns,
    pending: session.pending,
    asking,
    busy: asking || reading,
    presence,
    notice: session.notice,
    commandOutput: session.commandOutput,
    outputChoices,
    facts,
    composerValue: session.composer,
    suggestions,
    paletteItems,
    paletteIndex: boundedIndex,
    onComposerChange: (value: string) => {
      setPaletteIndex(0);
      setPaletteDismissed(false);
      /* Editing the message withdraws the choices about its earlier text: a click must never send the old one. */
      const returned = session.routed !== null && session.composer.startsWith(session.routed.text);
      patch({
        composer: value,
        ...(session.routed?.state === "ask" ? { routed: null, commandOutput: null } : returned ? { routed: null } : {}),
      });
    },
    onSubmit: () => void submitInput(),
    onNewConversation: detachConversation,
    conversationId: session.conversationId,
    onSelectConversation: selectConversation,
    onSuggestion: (suggestion: string) => void submitInput(suggestion),
    onPaletteMove: (delta: number) =>
      setPaletteIndex((index) => {
        const count = paletteItems.length;
        if (count === 0) return 0;
        return (Math.min(index, count - 1) + delta + count) % count;
      }),
    /*
     * Selecting a command that NEEDS arguments types it into the composer instead of running it —
     * running it would only produce a "wrong arguments" refusal. Everything else runs immediately.
     */
    onPaletteSelect: (commandId: string) => {
      const command = findHebyCommandById(commandId);
      if (command && command.args.some((argument) => argument.required)) {
        setPaletteDismissed(true);
        patch({ composer: `${command.slash} ` });
        return;
      }
      void submitInput(`/${commandId}`);
    },
    onPaletteClose: () => setPaletteDismissed(true),
    onDismissCommandOutput: () => patch({ commandOutput: null, routed: null }),
  };
}
