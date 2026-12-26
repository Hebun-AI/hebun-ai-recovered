"use client";

/*
 * heby-history-panel.tsx — the left side of the Heby chat: a new conversation, the person's own
 * conversations, and links to pages that already exist. It has no "Projects" section because no
 * project record exists. Navigation is convenience only; every page checks its own authority.
 */
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { CUSTOMER_NAV } from "@/config/customer-nav";
import { HebyConversations, type HebyConversationList } from "./heby-conversations";

/* The menu's own rows, so a page never has two names. */
const LINKED = ["/agents", "/operations", "/live-map"];
const LINKS = CUSTOMER_NAV.flatMap((group) => group.items).filter((item) => LINKED.includes(item.href));

const ROW =
  "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium text-fg-secondary transition-colors duration-(--dur-fast) hover:bg-surface-raised hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-highlight";

export function HebyHistoryPanel(props: {
  readonly conversations: HebyConversationList;
  readonly currentId: string | null;
  readonly busy: boolean;
  readonly returnLabel: string;
  readonly onSelect: (conversationId: string) => void;
  readonly onNew: () => void;
  readonly onBack: () => void;
  /** Dismisses the narrow-screen layer after a choice. */
  readonly onDone: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 p-3">
      <button
        type="button"
        onClick={() => {
          props.onNew();
          props.onDone();
        }}
        className={`${ROW} border border-border text-fg`}
      >
        <Plus className="size-4" aria-hidden="true" />
        New conversation
      </button>
      <section>
        <h2 className="px-2.5 pb-1 text-xs font-medium text-fg-muted">Conversations</h2>
        <HebyConversations
          conversations={props.conversations}
          currentId={props.currentId}
          disabled={props.busy}
          onSelect={(id) => {
            props.onSelect(id);
            props.onDone();
          }}
        />
      </section>
      <nav aria-label="Pages">
        <h2 className="px-2.5 pb-1 text-xs font-medium text-fg-muted">Pages</h2>
        <ul>
          {LINKS.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link href={href} className={ROW}>
                <Icon className="size-4 text-fg-muted" aria-hidden="true" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <button type="button" onClick={props.onBack} className={`${ROW} md:hidden`}>
          <ArrowLeft className="size-4 text-fg-muted" aria-hidden="true" />
          Back to {props.returnLabel}
        </button>
      </nav>
    </div>
  );
}
