/*
 * heby-stream-rail.tsx — "Decisions": what Hebun is holding for a human, beside the Heby chat.
 *
 * A surface, not a source of truth. It renders what `@/features/heby-stream` projected from a read
 * the server already performed; it holds no state, fetches nothing, computes nothing, and cannot
 * produce an entry that has no row behind it.
 *
 * It is not navigation, not a status board and not a timeline: no health, no progress, no "live"
 * dot, and no tally (the caller owns the count). "Nothing is waiting" and "this could not be read"
 * are different facts and never share a sentence.
 */
import Link from "next/link";
import { formatStreamInstant, type HebyStreamItem, type HebyStreamState } from "@/features/heby-stream";

function Item({ item }: { readonly item: HebyStreamItem }) {
  return (
    <li data-heby-stream-item={item.kind} className="border-t border-border">
      {/*
        Every row looks the same on purpose: no authority published a classification of these
        records. The label WRAPS rather than truncating, because it is the record's own name.
      */}
      <Link
        href={item.href}
        className="block rounded-lg py-3 transition-colors duration-(--dur-fast) hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-highlight"
      >
        <p className="break-words text-sm font-semibold leading-5 text-fg">{item.label}</p>
        <p className="mt-0.5 break-words text-xs leading-5 text-fg-secondary">{item.detail}</p>
        <p className="mt-1 text-xs leading-5 text-fg-muted">
          {/* The queue the record is in, and the stored instant. Neither is computed. */}
          awaiting a decision ·{" "}
          <time dateTime={item.at} className="tabular-nums">
            {formatStreamInstant(item.at)}
          </time>
        </p>
      </Link>
    </li>
  );
}

export function HebyStreamRail({
  stream,
  truncated = false,
  headingHidden = false,
}: {
  readonly stream: HebyStreamState;
  /** More is pending than the capped list carries. Decided by the caller, which has the count. */
  readonly truncated?: boolean;
  /** The narrow-screen layer already carries the title. */
  readonly headingHidden?: boolean;
}) {
  return (
    <aside
      aria-label="Decisions"
      data-heby-stream-rail={stream.status}
      className="flex h-full min-h-0 w-full flex-col gap-4 overflow-y-auto p-5"
    >
      <div className="shrink-0">
        {headingHidden ? null : <h2 className="text-base font-semibold text-fg">Decisions</h2>}
        {/* The panel's SCOPE, so a sparse list reads as a narrow one, not as an idle organization. */}
        <p className="text-xs leading-5 text-fg-muted">What Hebun is holding for a human decision.</p>
      </div>

      {stream.status === "items" ? (
        <ul className="flex flex-col">
          {stream.items.map((item) => (
            <Item key={item.key} item={item} />
          ))}
        </ul>
      ) : stream.status === "empty" ? (
        <p className="text-sm leading-6 text-fg-secondary" data-heby-stream-empty="">
          Nothing is waiting on a decision. This is what Hebun has recorded — it is not a statement
          about what your organization has been doing.
        </p>
      ) : (
        <p className="text-sm leading-6 text-fg-secondary" data-heby-stream-unavailable="">
          This could not be read right now ({stream.reason}). Nothing is being hidden and nothing is
          being guessed.
        </p>
      )}
      {truncated ? (
        <p className="text-xs leading-5 text-fg-muted" data-heby-stream-more="">
          Only the newest are listed here.
          <Link href="/approvals" className="flex min-h-11 items-center font-medium text-fg underline underline-offset-4">
            Open Decisions
          </Link>
        </p>
      ) : null}
    </aside>
  );
}
