/*
 * HEBY-REPORT-CONTEXT-1 — the sensitive-text rules agree with PUBLIC-CONTENT-GUARD-1, and the surface
 * sends exactly what it shows. Pure: source text and functions, no database.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import Module from "node:module";
import * as React from "react";
import { HebyComposer, type HebyComposerProps } from "../../src/components/layout/heby/heby-composer";
import { renderToStaticMarkup } from "react-dom/server";
import { HebySelectedReport } from "../../src/components/layout/heby/heby-selected-report";
import { holdsSensitiveText } from "../../src/features/work-artifacts/sensitive-text";
import { selectedReportOf } from "../../src/features/work-artifacts/selected-report.server";

const root = path.resolve(__dirname, "../..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const count = (text: string, part: string) => text.split(part).length - 1;

/*
 * The REAL client container under a minimal dispatcher: what it shows is what it hands to the one
 * dispatch hook, and removing the report ends both and leaves an address that selects nothing.
 */
async function surfaceBehaviour(): Promise<void> {
  const handed: (string | undefined)[] = [];
  const stubs: Record<string, unknown> = {
    "next/navigation": { useRouter: () => ({ push() {} }) },
    "./heby-surface-context": { useHebySurface: () => ({ operate() {}, registerWorkspaceReturn() {} }) },
    "./use-heby-conversation": { useHebyConversation: (input: { reportRef?: string }) => (handed.push(input.reportRef), {}) },
    "./use-heby-voice-surface": { useHebyVoiceSurface: () => ({}) },
    "./heby-workspace": { HebyWorkspace: () => null },
    "./heby-origination-affordance": { HebyOriginationAffordance: () => null },
    "./heby-my-requests": { HebyMyRequests: () => null },
    "./heby-conversations": { HebyConversations: () => null, useHebyConversationList: () => null },
  };
  const loader = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown };
  const load = loader._load;
  loader._load = (request, ...rest) => stubs[request] ?? load(request, ...rest);
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- must load after the stubs are in place
  const { HebyWorkspaceClient } = require("../../src/components/layout/heby/heby-workspace-client") as { HebyWorkspaceClient: (props: unknown) => { props: { selection?: { props: { onRemove(): void } } | string } } };
  loader._load = load;

  let address = "https://x.test/heby?from=operations&report=r%402&conversation=c1";
  (globalThis as { window?: unknown }).window = {
    location: { get href() { return address; } },
    /* Next keeps rendering from the old address when it is handed its own state back. */
    history: { state: { __NA: true }, replaceState: (state: unknown, _: string, url: URL) => { assert.equal(state, null); address = url.href; } },
  };
  (globalThis as { document?: unknown }).document = { querySelector: () => null };
  const internals = (React as unknown as Record<string, { H: unknown }>).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE!;
  let removed: unknown;
  const draw = (props: object) => {
    const previous = internals.H;
    internals.H = { useState: () => [removed, (next: unknown) => { removed = next; }], useEffect() {} };
    try { return HebyWorkspaceClient(props).props.selection; } finally { internals.H = previous; }
  };
  const report = { status: "selected", view: { ref: "r@2", title: "t", revisionNo: 2, currentRevision: 2, characters: 1 } };
  const first = draw({ report, selection: "work item" });
  assert.equal(handed.at(-1), "r@2", "the shown report is the sent one");
  assert.ok(first && typeof first !== "string");
  first.props.onRemove();
  assert.equal(draw({ report, selection: "work item" }), "work item", "the report is gone from the screen");
  assert.equal(handed.at(-1), undefined, "and from what is sent");
  assert.equal(draw({ report: structuredClone(report), selection: "work item" }), "work item", "a fresh render of the same page does not bring it back");
  assert.equal(handed.at(-1), undefined);
  assert.equal(address, "https://x.test/heby?conversation=c1", "a reload selects no report and no Operations context");
  const another = { status: "selected", view: { ...report.view, ref: "q@1" } };
  draw({ report: another });
  assert.equal(handed.at(-1), "q@1", "another report is a new selection");
  draw({ report: { status: "refused", reason: "report-retired" } });
  assert.equal(handed.at(-1), undefined, "a refused report is never sent");
  delete (globalThis as { window?: unknown }).window;
  delete (globalThis as { document?: unknown }).document;
}

/** What the REAL hook tells the composer for a route. */
function sendsExcerpts(contextRoute: string): boolean | undefined {
  const loader = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown };
  const load = loader._load;
  loader._load = (request, ...rest) => (/actions$/.test(request) ? {} : load(request, ...rest));
  const internals = (React as unknown as Record<string, { H: unknown }>).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE!;
  const previous = internals.H;
  internals.H = {
    useState: (first: unknown) => [typeof first === "function" ? (first as () => unknown)() : first, () => {}],
    useRef: (current: unknown) => ({ current }), useEffect() {}, useCallback: (fn: unknown) => fn, useMemo: (fn: () => unknown) => fn(),
 useContext: (context: { _currentValue: unknown }) => context._currentValue,
  };
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- must load after the action stubs are in place
    const { useHebyConversation: runHook } = require("../../src/components/layout/heby/use-heby-conversation") as { useHebyConversation: (input: unknown) => { facts: { sendsPreparedWork?: boolean } } };
    return runHook({ contextRoute, contextLabel: "c", surface: "full-workspace", capabilityView: {} }).facts.sendsPreparedWork;
  } finally {
    internals.H = previous;
    loader._load = load;
  }
}

async function main(): Promise<void> {
  const guard = (await import(pathToFileURL(path.join(root, "scripts/ci/public-content-guard.mjs")).href)) as {
    rulesBroken(line: string, where: string): string[];
  };
  const RULES = new Set(["secret-key", "database-password", "e-mail", "phone", "iban"]);
  const long = (n: number) => "Ab1".repeat(n);
  /* Joined at run time: this file is public and the guard judges it too. */
  const refused = [
    ["buyer", "customer-firm.com"].join("@"), ["müşteri", "şirket.com.tr"].join("@"), ["mail a.b+c", "x-y.co now"].join("@"),
    ["0532", "123 45 67"].join(" "), ["+90 (532)", "123 45 67"].join(" "), ["0532", "1234567"].join(""), ["TR12", "3456 7890 1234 5678 9012 34"].join(" "),
    `sk-ant-${long(10)}`, `ghp_${long(12)}`, `AKIA${"A".repeat(16)}`, `AIza${long(12).slice(0, 35)}`, `sk_live_${long(8)}`,
    `eyJ${long(6)}.eyJ${long(6)}.${long(6)}`, ["-----BEGIN RSA", "PRIVATE KEY-----"].join(" "), `xoxb-${long(8)}`, `whsec_${long(9)}`,
    ["postgresql://app:pw", "db.customer-firm.com/x"].join("@"),
  ];
  const allowed = [
    "Sales rose 12.5% to 1.234.567 TL in 2026.", "Follow @hebun on Instagram.", "Order 5321234567 shipped.",
    "a @ b", "Meet at 10:30, room 532.", "Growth was +12.5% and +1.234.567 TL.", "Budget 250 000 000 TL, 2024-2026.", "Password: change it often.", "| password | policy | 2026 |", "API key: https://docs.x.com/v2", "| API key | 12.500 TL |", "The bearer of this letter arrived in 2026.", "Token cost: 12345 units \u2013 see 2024\u20132026.", "Order 12345678901.", "FY26 1200 1350 1420 1500", "Invoice TR2026000123456", "SKU AB12 345678901", "Q4 250 300 45 60",
    "10:00 2026-12-24 10:30", "Total:+1.234.567.890 TL", "a,250,300,450,600", "Up +1.234.567.890 TL", "Secret: 12-knot weave", "Rugs 120 340 560 780 900 1100 1250 1400", "https://customer-firm.com/report?id=4", "",
  ];
  /* What a repository guard may let pass and a report may not. */
  const stricter = [
    ["Tel:0532", "5550199"].join(""), ["Tel:0532 555", "01 99"].join(" "), ["Ali,0532", "5550199"].join(""), ["Tel:+49 151", "23456789"].join(" "),
    ["+49 151", "23456789"].join(" "), ["+1 212", "555 0199"].join(" "), ["0212 555", "01 99"].join(" "), ["0090 532", "555 01 99"].join(" "),
    ["Tel: 532 555", "01 99"].join(" "), ["0532/555", "01 99"].join(" "), ["DE89 3704 0044", "0532 0130 00"].join(" "), ["GB82 WEST 1234", "5698 7654 32"].join(" "),
    ["de89-3704-0044", "0532-0130-00"].join("-"), ["Pay NL91 ABNA 0417", "1643 00 by Friday"].join(" "), ["4111 1111", "1111 1111"].join(" "), ["10000", "000146"].join(""), "password: hunter22", "şifre = kedi2026",
    ["name [at] firm", "com"].join("."), "ali[at]firma[dot]com", ["3782 822463", "10005"].join(" "), ["4111.1111", "1111.1111"].join("."),
    ["0532\u2013555", "01\u201399"].join("\u2013"), ["0850 222", "33 44"].join(" "), ["100 000", "001 46"].join(" "), "**Password:** hunter22", "| password | hunter22 |",
    "ŞİFRE: Abc12345", "Password: 48151623", ["aws_secret_access_key", "abcd1234efgh"].join("="), ["Bearer", "abcdef1234567890abcd"].join(" "),
    "access_token: abc123def", ["sk_test", "abcdefgh12345678"].join("_"),
  ];
  for (const text of refused) assert.ok(guard.rulesBroken(text, "report.ts").some((rule) => RULES.has(rule)), `the guard's own: ${text.slice(0, 12)}`);
  for (const text of [...refused, ...stricter]) {
    assert.ok(holdsSensitiveText(text), text);
    assert.ok(holdsSensitiveText(`Line one.\n${text}\nLine three.`), text);
  }
  for (const text of allowed) assert.ok(!holdsSensitiveText(text), text);
  /* No text of the largest allowed size may hold the server up. */
  for (const seed of ["-eyJ", "eyJa", "a@", "@a.", "0 ", "+1 ", "tr12 ", "tr12", "a1", "tel ", "+1.2", "sk-", "re_a", "postgres://", "password:", "4111 ", "[at", "password|", "password: * ", "bearer ", "-----BEGIN ", "a.b-"]) {
    const started = performance.now();
    holdsSensitiveText(seed.repeat(Math.floor(100_000 / seed.length)));
    assert.ok(performance.now() - started < 1_500, `fast on repeated ${seed}`);
  }
  /* Dressed-up values are the same values. */
  assert.ok(holdsSensitiveText(["buyer\u200b", "customer\u00ad-firm.com"].join("@")));
  assert.ok(holdsSensitiveText("buyer＠customer-firm．com"));

  /* Only a citation this feature wrote names a selected report. */
  const row = { sourceClass: "work-artifacts", recordRef: "r@1", detail: "selected report · type: x" };
  assert.equal(selectedReportOf(row), "r@1");
  assert.equal(selectedReportOf({ ...row, detail: "type: x · selected report ·" }), null);
  assert.equal(selectedReportOf({ ...row, sourceClass: "work" }), null);

  /* The person sees the version, an old revision, a cut and why a report was refused. */
  const shown = (report: Parameters<typeof HebySelectedReport>[0]["report"]) =>
    renderToStaticMarkup(React.createElement(HebySelectedReport, { report, onRemove: () => {} })).replace(/<!-- -->/g, "");
  const view = { ref: "r@2", title: "Quarter <b>", revisionNo: 2, currentRevision: 2, characters: 12_000 };
  const plain = shown({ status: "selected", view });
  assert.ok(plain.includes("Quarter &lt;b&gt;") && plain.includes("revision 2") && plain.includes("Remove report"));
  assert.ok(!plain.includes("Old revision") && !plain.includes("Only the first"));
  const limited = shown({ status: "selected", view: { ...view, currentRevision: 3, characters: 12_001 } });
  assert.ok(limited.includes("Old revision. Revision 3 is the current one.") && limited.includes("Only the first 12,000 of 12,001 characters"));
  assert.ok(shown({ status: "refused", reason: "report-retired" }).includes("retired, so it was not sent."));

  await surfaceBehaviour();
  /* A chat that sends unselected excerpts says so before anything is sent, in both surfaces. */
  const composer = (sendsPreparedWork: boolean) =>
    renderToStaticMarkup(
      React.createElement(HebyComposer, { density: "panel", composerValue: "", notice: null, facts: { sendsPreparedWork }, paletteItems: [], paletteIndex: 0 } as unknown as HebyComposerProps),
    ).replace(/<!-- -->/g, "");
  assert.ok(composer(true).includes("first 400 characters of the newest 20"));
  assert.ok(!composer(false).includes("data-heby-prepared-work-notice"));
  assert.deepEqual(["/operations", "/heby"].map(sendsExcerpts), [true, false]);
  assert.equal(count(read("src/components/operations-preparation/prepare-with-hebun.tsx"), "<PreparedWorkNotice />"), 2, "both preparation forms say it too");
  const hook = read("src/components/layout/heby/use-heby-conversation.ts");
  assert.equal(count(hook, "askHebyAction({"), 1);
  assert.ok(hook.includes("conversationId: prior, reportRef })"));
  assert.ok(!/localStorage\.setItem\([^)]*[rR]eport/.test(hook), "a selection is never remembered");
  /* The quick panel offers no report, so it can send none. */
  assert.ok(!read("src/components/layout/heby/heby-quick-panel-client.tsx").includes("reportRef"));

  /* The page resolves for the session, gives the client no report text, and leaves the Operations context. */
  const page = read("src/app/(dashboard)/heby/page.tsx");
  assert.ok(page.includes("resolveSelectedReport(await resolveTenantContext(), ref)"));
  assert.ok(page.includes('{ status: "selected", view: report.view }'));
  assert.ok(page.includes("resolveHebyWorkspaceEntry(report ? undefined : rawFrom)"));
  assert.ok(!/content/.test(read("src/features/work-artifacts/selected-report.ts").replace(/\/\*[\s\S]*?\*\//g, "")));

  /* Operations offers it only for a report still in service. */
  const row1 = read("src/components/operations-preparation/prepared-work-section.tsx");
  assert.ok(!row1.includes("/heby?from="), "and never opens the Operations context, which sends all prepared work");
  assert.match(row1, /\{retired \? null : \(\s*<Link\s+href=\{`\/heby\?report=\$\{encodeURIComponent\(artifact\.currentRef\)\}`\}/);

  console.log("PASS heby-report-context-1 rules-and-wiring");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
