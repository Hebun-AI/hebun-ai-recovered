"use client";

/*
 * pending-decisions.tsx — the one "decisions waiting" number the shell's menu shows.
 *
 * It holds a number the server already read (`readAwaitingDecisionAggregate`) and reads nothing. The
 * layout supplies a value; a page that shows the number itself hands over its own, so the menu and
 * the page can never disagree. `null` means unknown, and unknown is not drawn as zero.
 *
 * The layout's value is an OBJECT because its identity is the signal: each server render makes a new
 * one, and it replaces what is held. Comparing numbers would keep one organization's count on screen
 * after a switch to another.
 */
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";

export interface PendingDecisions {
  readonly count: number | null;
}

const CountContext = createContext<number | null>(null);
const PublishContext = createContext<(count: number | null) => void>(() => {});
/* Which server read the menu holds, so a page hands its number over again after each one. */
const ReadContext = createContext<PendingDecisions | null>(null);
const RefreshContext = createContext<() => void>(() => {});

export function PendingDecisionsProvider({
  initial,
  children,
}: {
  readonly initial: PendingDecisions;
  readonly children: React.ReactNode;
}) {
  const router = useRouter();
  const [seen, setSeen] = useState(initial);
  const [count, setCount] = useState(initial.count);
  if (seen !== initial) {
    setSeen(initial);
    setCount(initial.count);
  }
  return (
    <RefreshContext.Provider value={router.refresh}>
      <PublishContext.Provider value={setCount}>
        <ReadContext.Provider value={initial}>
          <CountContext.Provider value={count}>{children}</CountContext.Provider>
        </ReadContext.Provider>
      </PublishContext.Provider>
    </RefreshContext.Provider>
  );
}

export const usePendingDecisions = () => useContext(CountContext);

/** Reads the page and the count again, after something may have been filed for a decision. */
export const useRefreshDecisions = () => useContext(RefreshContext);

/** Rendered by a page beside its own number. Draws nothing. */
export function PublishPendingDecisions({ count }: { readonly count: number | null }) {
  const publish = useContext(PublishContext);
  const read = useContext(ReadContext);
  useEffect(() => publish(count), [publish, count, read]);
  return null;
}
