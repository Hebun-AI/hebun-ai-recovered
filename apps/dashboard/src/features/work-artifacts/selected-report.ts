/*
 * work-artifacts/selected-report.ts — HEBY-REPORT-CONTEXT-1.
 *
 * The client-safe half: what a surface may show about the one report a person brought to Heby, and
 * the sentence for each refusal. No report text is in this view.
 */

/** The most one message carries of the selected report, in Unicode code points. */
export const SELECTED_REPORT_CHARACTER_LIMIT = 12_000;

export type SelectedReportRefusal = "report-not-found" | "report-retired" | "report-sensitive";

export interface SelectedReportView {
  /** The exact revision, `work-artifact/<uuid>@<n>`. */
  readonly ref: string;
  readonly title: string;
  readonly revisionNo: number;
  readonly currentRevision: number;
  readonly characters: number;
}

/** What the page hands to the surface: a report that can be sent, or why none is selected. */
export type ReportSelection =
  | { readonly status: "selected"; readonly view: SelectedReportView }
  | { readonly status: "refused"; readonly reason: SelectedReportRefusal };

export const SELECTED_REPORT_REFUSAL: Readonly<Record<SelectedReportRefusal, string>> = Object.freeze({
  "report-not-found": "That report could not be read for your organization, so it was not sent.",
  "report-retired": "That report is retired, so it was not sent.",
  "report-sensitive":
    "That report seems to hold an e-mail address, a phone, card or ID number, an IBAN or a credential, so it was not sent.",
});
