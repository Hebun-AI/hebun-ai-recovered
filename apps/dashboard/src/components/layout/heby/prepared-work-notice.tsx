import {
  PREPARED_WORK_EXCERPT_CHARACTERS,
  PREPARED_WORK_EXCERPT_COUNT,
  PREPARED_WORK_TITLE_COUNT,
} from "@/features/work-artifacts/selected-report";

/** OPERATIONS-EXCERPT-GUARD-1 — said wherever a request carries prepared work that nobody selected. */
export function PreparedWorkNotice() {
  return (
    <p className="mt-1.5 px-1 text-xs leading-5 text-fg-secondary" data-heby-prepared-work-notice="">
      What you send here also carries the titles of your organization&rsquo;s newest {PREPARED_WORK_TITLE_COUNT} prepared
      items to the external model, with the first {PREPARED_WORK_EXCERPT_CHARACTERS} characters of the newest{" "}
      {PREPARED_WORK_EXCERPT_COUNT}. Hebun withholds text with common formats of contact details or credentials. It can
      miss some.
    </p>
  );
}
