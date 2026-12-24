/*
 * HEBY-REPORT-CONTEXT-1 — the report a person brought to Heby from Operations.
 *
 * It names the exact revision that travels with each chat message, says what is cut or old, and
 * removes it in one click. The report was read on the server; no report text is here.
 */
import {
  SELECTED_REPORT_CHARACTER_LIMIT,
  SELECTED_REPORT_REFUSAL,
  type ReportSelection,
} from "@/features/work-artifacts/selected-report";

export function HebySelectedReport({ report, onRemove }: { readonly report: ReportSelection; readonly onRemove: () => void }) {
  return (
    <section
      aria-label="Selected report"
      data-heby-report={report.status}
      className="flex items-start justify-between gap-3 rounded-md border border-border bg-surface p-3 text-xs leading-5"
    >
      {report.status === "selected" ? (
        <div role="status" className="min-w-0">
          <p className="break-words text-fg">
            Report: <span className="font-medium">{report.view.title}</span> · revision {report.view.revisionNo}
          </p>
          {report.view.revisionNo !== report.view.currentRevision ? (
            <p className="text-warning">Old revision. Revision {report.view.currentRevision} is the current one.</p>
          ) : null}
          {report.view.characters > SELECTED_REPORT_CHARACTER_LIMIT ? (
            <p className="text-warning">
              Only the first {SELECTED_REPORT_CHARACTER_LIMIT.toLocaleString("en-US")} of{" "}
              {report.view.characters.toLocaleString("en-US")} characters are sent.
            </p>
          ) : null}
          <p className="text-fg-secondary">
            Its text goes to the external model with every chat message until you remove it. Hebun blocks reports with
            common formats of e-mail addresses, phone, card and ID numbers, IBANs and credentials. It can miss some, and it
            does not recognize names or other personal details.
          </p>
        </div>
      ) : (
        <p role="status" className="min-w-0 text-fg-secondary">
          {SELECTED_REPORT_REFUSAL[report.reason]} Messages you write here go without it.
        </p>
      )}
      <button
        type="button"
        onClick={onRemove}
        className="shrink-0 rounded border border-border-subtle px-2 py-1 text-fg-secondary transition-colors hover:border-border hover:text-fg-primary"
      >
        {report.status === "selected" ? "Remove report" : "Dismiss"}
      </button>
    </section>
  );
}
