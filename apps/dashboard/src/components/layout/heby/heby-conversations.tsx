"use client";

/*
 * heby-conversations.tsx — HEBY-CONVERSATION-CONTINUITY-1: "where was I?", in the chat's left panel.
 *
 * ONE owner-scoped read of this person's own conversations, newest activity first; "Show older"
 * follows the server's keyset cursor. Selecting one hands its id to the shared conversation seam,
 * which re-checks ownership before a single message is shown.
 *
 * It shows only the owner's own subject (their first question) and a time — no message text, no
 * summary, and nothing Heby inferred. It deletes, renames and shares nothing.
 */
import { useCallback, useEffect, useState, useTransition } from "react";
import { listHebyConversationsAction, type ListConversationsResult } from "@/app/(dashboard)/heby/actions";
import { utcInstant } from "@/lib/format";

type Listed = Extract<ListConversationsResult, { status: "listed" }>;
type Item = Listed["items"][number];

const UNREADABLE = "Hebun could not read your conversations right now. Nothing was changed.";

type ListState =
  | { readonly status: "checking" }
  | { readonly status: "unavailable" }
  | { readonly status: "listed"; readonly items: readonly Item[]; readonly nextCursor: string | null; readonly loadingMore: boolean; readonly moreFailed: boolean };

export interface HebyConversationsProps {
  readonly conversations: HebyConversationList;
  /** The conversation on screen, marked in the list. */
  readonly currentId: string | null;
  /** The seam is busy; switching would race the in-flight request, so it is refused. */
  readonly disabled: boolean;
  readonly onSelect: (conversationId: string) => void;
}

function when(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : utcInstant(iso);
}

export interface HebyConversationList {
  readonly list: ListState;
  readonly load: () => void;
  readonly loadMore: () => void;
}

/** The one owner of the list, shared by the column and the narrow-screen layer. */
export function useHebyConversationList(currentId: string | null): HebyConversationList {
  const [list, setList] = useState<ListState>({ status: "checking" });
  const [, startTransition] = useTransition();

  /* `keep` adds what is new and leaves the pages the person already opened; without it, start over. */
  const read = useCallback((keep: boolean) => {
    startTransition(async () => {
      let next: ListState = { status: "unavailable" };
      try {
        const result = await listHebyConversationsAction();
        if (result.status === "listed") next = { ...result, loadingMore: false, moreFailed: false };
      } catch {
        /* Stays unavailable. */
      }
      setList((prev) => {
        if (prev.status !== "listed") return next;
        /* A failed read says so and leaves the list that is on screen. */
        if (next.status !== "listed") return { ...prev, moreFailed: true };
        if (!keep) return next;
        const fresh = new Set(next.items.map((item) => item.id));
        return { ...prev, items: [...next.items, ...prev.items.filter((item) => !fresh.has(item.id))] };
      });
    });
  }, []);

  /* Read once, and again only when the conversation on screen is one the list does not hold. */
  const known = list.status === "listed" && (currentId === null || list.items.some((item) => item.id === currentId));
  const wanted = list.status === "checking" ? null : currentId;
  useEffect(() => {
    if (!known) read(true);
  }, [read, known, wanted]);

  const loadMore = () => {
    if (list.status !== "listed" || !list.nextCursor || list.loadingMore) return;
    const cursor = list.nextCursor;
    setList({ ...list, loadingMore: true, moreFailed: false });
    startTransition(async () => {
      let result: ListConversationsResult | null = null;
      try {
        result = await listHebyConversationsAction({ cursor });
      } catch {
        result = null;
      }
      setList((prev) => {
        /* The list was read again meanwhile: this page follows a list that is gone. */
        if (prev.status !== "listed" || prev.nextCursor !== cursor) return prev;
        if (!result || result.status !== "listed") return { ...prev, loadingMore: false, moreFailed: true };
        const seen = new Set(prev.items.map((item) => item.id));
        return {
          ...prev,
          items: [...prev.items, ...result.items.filter((item) => !seen.has(item.id))],
          nextCursor: result.nextCursor,
          loadingMore: false,
        };
      });
    });
  };

  return { list, load: () => read(false), loadMore };
}

export function HebyConversations(props: HebyConversationsProps) {
  const { list, load, loadMore } = props.conversations;

  return (
    <div role="region" aria-label="Your conversations" data-heby-conversations="" className="text-sm text-fg-secondary">
          {list.status === "checking" ? (
            <p aria-live="polite" className="px-2.5 py-2">Reading your conversations…</p>
          ) : list.status === "unavailable" ? (
            <p className="px-2.5 py-2">{UNREADABLE}</p>
          ) : list.items.length === 0 ? (
            <p className="px-2.5 py-2">You have no Heby conversations in this organization yet.</p>
          ) : (
            <ol className="flex flex-col gap-1">
              {list.items.map((item) => {
                const current = item.id === props.currentId;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={current ? "true" : undefined}
                      disabled={props.disabled || current}
                      onClick={() => {
                        props.onSelect(item.id);
                      }}
                      className="flex min-h-11 w-full flex-col items-start justify-center rounded-lg px-2.5 py-2 text-left transition-colors duration-(--dur-fast) hover:bg-surface-raised focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-highlight disabled:cursor-default aria-[current=true]:bg-highlight/10"
                    >
                      <span className="line-clamp-2 font-medium text-fg">{item.subject ?? "Untitled conversation"}</span>
                      <span className="text-xs text-fg-muted">{when(item.lastActivityAt)}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
          {list.status === "listed" && list.moreFailed ? <p className="mt-2 px-2.5">{UNREADABLE}</p> : null}
          {props.disabled && list.status === "listed" && list.items.length > 0 ? (
            <p className="mt-2 px-2.5 text-xs text-fg-muted">Heby is busy. You can switch when it finishes.</p>
          ) : null}
          <div className="mt-1 flex items-center gap-1">
            {list.status === "listed" && list.nextCursor ? (
              <button
                type="button"
                className="min-h-11 rounded px-2.5 text-xs text-fg-muted hover:text-fg disabled:opacity-50 lg:min-h-8"
                disabled={list.loadingMore}
                onClick={loadMore}
              >
                {list.loadingMore ? "Reading…" : "Show older"}
              </button>
            ) : null}
            <button
              type="button"
              className="min-h-11 rounded px-2.5 text-xs text-fg-muted hover:text-fg disabled:opacity-50 lg:min-h-8"
              disabled={list.status === "checking"}
              onClick={load}
            >
              Refresh
            </button>
          </div>
    </div>
  );
}
