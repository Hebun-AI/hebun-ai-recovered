/*
 * FOCUSED HEBY MODE — PRESENTATION ARCHITECTURE, AND NOTHING ELSE.
 *
 * The change under proof gives Heby's own surface the room the approved reference depicts, by
 * standing the shell's workspace navigation down while the operator is on it. That is a claim about
 * LAYOUT. It must therefore be provable that it is ONLY a claim about layout:
 *
 *   - the mode is derived from the route, through the released surface model, and from nothing else,
 *   - it is never persisted, and it never overwrites the operator's own navigation preference,
 *   - it mounts and unmounts no navigation, and it keeps the top bar,
 *   - it does not exist below `lg`, where the shell navigates by drawer and sheet,
 *   - the way back to the navigation is always on screen,
 *   - the presence field is bounded by the room it actually has, on BOTH axes,
 *   - and the contextual rail's new adaptive default still tells the truth about the read — an
 *     unavailable read is never collapsed into the same silence an empty one gets.
 *
 * No new authority, no new read, no new writer, no schema. Those are swept here too.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { resolveHebyFocusMode } from "../../src/components/layout/heby/heby-focus-mode";
import {
  toStreamItems,
  type PendingRequestRow,
} from "../../src/features/heby-stream/activity-stream";
import { HebyWorkspace, type HebyWorkspaceProps } from "../../src/components/layout/heby/heby-workspace";

const read = (path: string) => readFileSync(path, "utf8");
const codeOf = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
const textOf = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const FOCUS = "src/components/layout/heby/heby-focus-mode.tsx";
const SHELL = "src/components/layout/hebun-shell.tsx";
const TOPBAR = "src/components/layout/topbar.tsx";
const RAIL_NAV = "src/components/layout/workspace-rail.tsx";
const SECONDARY = "src/components/layout/secondary-nav.tsx";
const CSS = "src/app/globals.css";

const NOOP = () => {};

function renderCanvas(overrides: Partial<HebyWorkspaceProps>): string {
  const props: HebyWorkspaceProps = {
    contextLabel: "Operations",
    authorityLabel: "Advisory only",
    turns: [],
    pending: null,
    asking: false,
    busy: false,
    presence: "idle",
    notice: null,
    commandOutput: null,
    facts: {},
    composerValue: "",
    suggestions: [],
    paletteItems: [],
    paletteIndex: 0,
    returnLabel: "Command",
    onClose: NOOP,
    onComposerChange: NOOP,
    onSubmit: NOOP,
    onNewConversation: NOOP,
    onSuggestion: NOOP,
    onPaletteMove: NOOP,
    onPaletteSelect: NOOP,
    onPaletteClose: NOOP,
    onDismissCommandOutput: NOOP,
    ...overrides,
  };
  return renderToStaticMarkup(createElement(HebyWorkspace, props));
}

const ROW: PendingRequestRow = {
  requestId: "req-1",
  actionKind: "send-external-communication",
  targetLabel: "Acme Ltd — accounts",
  targetRef: "recipient-9",
  expectedEffect: "Would send one message to the recorded address.",
  proposedAt: "2026-08-19T17:05:41.000Z",
};

/** The `@media (min-width: 1024px)` blocks of the stylesheet, and everything outside them. */
function splitByDesktopMedia(css: string): { inside: string; outside: string } {
  let inside = "";
  let outside = "";
  let cursor = 0;
  const marker = "@media (min-width: 1024px) {";
  for (;;) {
    const start = css.indexOf(marker, cursor);
    if (start < 0) {
      outside += css.slice(cursor);
      return { inside, outside };
    }
    outside += css.slice(cursor, start);
    /* Walk the braces so a nested rule cannot end the block early. */
    let depth = 0;
    let index = start + marker.length - 1;
    for (; index < css.length; index += 1) {
      if (css[index] === "{") depth += 1;
      else if (css[index] === "}") {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    inside += css.slice(start, index + 1);
    cursor = index + 1;
  }
}

function main(): void {
  /* ═══════════════════════════════════════════════════════════════════════════
   * 1. THE MODE IS ROUTE-DERIVED, THROUGH THE RELEASED SURFACE MODEL.
   *
   * Focused mode invents no notion of "where the operator is". It reads the one surface value the
   * shipped model already derives from the route, so a surface that is not Heby's full workspace
   * cannot produce it — including the Quick Panel, which is Heby on someone else's workspace and
   * must leave that workspace's navigation exactly where it was.
   * ═════════════════════════════════════════════════════════════════════════ */
  {
    assert.equal(resolveHebyFocusMode({ surface: "full-workspace", restored: false }), "focused");
    assert.equal(resolveHebyFocusMode({ surface: "full-workspace", restored: true }), "restored");
    for (const surface of ["closed", "quick-panel"] as const) {
      assert.equal(
        resolveHebyFocusMode({ surface, restored: false }),
        "unavailable",
        `${surface} is not Heby's own surface, so focused mode is not even available`,
      );
      assert.equal(
        resolveHebyFocusMode({ surface, restored: true }),
        "unavailable",
        `${surface}: a restore request cannot conjure the mode either`,
      );
    }

    /* The rule takes no other input, and can reach for none. */
    const focus = codeOf(read(FOCUS));
    for (const banned of [
      "usePathname",
      "useRouter",
      '"/heby"',
      "Date",
      "Math.random",
      "matchMedia",
      "innerWidth",
      "fetch(",
    ]) {
      assert.ok(!focus.includes(banned), `focused mode must not reach for "${banned}"`);
    }
    assert.ok(focus.includes("useHebySurface"), "it derives the mode from the released surface model");
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * 2. IT IS NEVER PERSISTED, AND IT NEVER TOUCHES THE OPERATOR'S OWN PREFERENCE.
   *
   * Two different facts. The first: focused mode is a property of WHERE THE OPERATOR IS, so a
   * stored copy could contradict the route it is derived from. The second: the shell already has a
   * persisted secondary-navigation preference, and focused mode overrides its WIDTH while Heby is
   * on screen without ever writing to it — which is the whole reason leaving Heby restores it.
   * ═════════════════════════════════════════════════════════════════════════ */
  {
    const focus = codeOf(read(FOCUS));
    for (const store of [
      "localStorage",
      "sessionStorage",
      "document.cookie",
      "indexedDB",
      "hebun.secondary.collapsed",
      "dataset.secondary",
      'data-secondary',
    ]) {
      assert.ok(!focus.includes(store), `focused mode must have no representation for "${store}"`);
    }

    /* The inline rail is route-derived and has no independent persisted expansion state. */
    const rail = read(RAIL_NAV);
    assert.ok(!rail.includes("localStorage"), "the inline navigation does not persist expansion state");
    assert.ok(rail.includes("resolveShellSurface(pathname).workspace"), "the URL remains its one expansion authority");
    assert.ok(
      (read(FOCUS) + read(SHELL) + read(TOPBAR) + read(CSS)).split("hebun.secondary.collapsed").length - 1 === 0,
      "nothing this change touched writes or reads that key",
    );

    /* Two attributes, two owners: the mode's own attribute is not the preference's. */
    assert.ok(focus.includes('FOCUS_ATTRIBUTE = "hebyFocus"'), "the mode owns one root attribute");
    const css = read(CSS);
    const focusRules = css.slice(css.indexOf('[data-heby-focus="on"]'));
    assert.ok(!/data-heby-focus="on"[^{]*\{[^}]*data-secondary/.test(focusRules),
      "no focused-mode rule writes or depends on the persisted preference's attribute");
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * 3. DESKTOP ONLY. BELOW `lg` THE MODE DOES NOT EXIST.
   *
   * Not "is hidden": every declaration is inside the one desktop media block, so at a phone or
   * tablet width there is no rule to apply. The mobile sheet and the tablet drawer are untouched.
   * ═════════════════════════════════════════════════════════════════════════ */
  {
    const { inside, outside } = splitByDesktopMedia(read(CSS));
    assert.ok(inside.includes('[data-heby-focus="on"]'), "the mode's rules live in the desktop block");
    assert.ok(!outside.includes("data-heby-focus"), "and NOWHERE else in the stylesheet");

    /* Both controls that operate it are desktop-only too. */
    assert.ok(read(FOCUS).includes("lg:flex"), "the control is desktop-only, like the mode");
    assert.ok(codeOf(read(FOCUS)).includes("hidden size-10"), "and is not merely small on mobile — it is absent");
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * 4. THE TOP BAR REMAINS, AND SO DOES EVERY NAVIGATION COMPONENT.
   *
   * There is no second shell. The shell renders the integrated rail and the top bar
   * UNCONDITIONALLY — neither is behind a mode test — and focused mode is expressed only
   * as width and visibility. A mode that unmounted navigation would make the shell's structure a
   * function of the route, and would take the way back with it.
   * ═════════════════════════════════════════════════════════════════════════ */
  {
    const shell = codeOf(read(SHELL));
    /* The top bar now carries the layout-resolved account (profile menu); still rendered unconditionally. */
    for (const component of ["<WorkspaceRail />", "<TopBar account={account} />"]) {
      assert.ok(shell.includes(component), `${component} is rendered`);
      /* Unconditionally: no ternary, no `&&`, no mode test on the line that renders it. */
      const line = shell.split("\n").find((candidate) => candidate.includes(component)) ?? "";
      assert.ok(!/[?&]{1,2}/.test(line.replace(component, "")), `${component} is rendered unconditionally`);
    }
    /*
     * And focused mode cannot reach any of them. Asserted against the CODE, not the file: the file's
     * own prose names both components while explaining that it never touches them, and a guard that
     * a truthful comment can trip is a guard that punishes documentation.
     */
    const focus = codeOf(read(FOCUS));
    for (const name of ["WorkspaceRail", "SecondaryNav", "TopBar", "SecondaryNavContent", "MobileNav"]) {
      assert.ok(!focus.includes(name), `focused mode must not reach "${name}"`);
    }

    /*
     * The stylesheet's focused block may only move things. It may not remove the top bar, and it
     * may not remove the rail — the rail is the minimal identity and navigation strip the mode
     * keeps, and every workspace stays one click away inside it.
     */
    const { inside } = splitByDesktopMedia(read(CSS));
    const focusBlock = inside.slice(inside.indexOf('[data-heby-focus="on"]'));

    /*
     * THE CHROME RECEDES; IT IS NEVER TAKEN AWAY.
     *
     * Focused mode is allowed to restyle the top bar and the rail — that is how the reference's
     * single continuous field is reached with one shell instead of two. It is not allowed to remove
     * them, shrink them out of existence, or make them unreachable. So every rule that targets
     * either element is read, and the properties that would amount to a removal are forbidden
     * outright. A future edit that hides the top bar has to defeat this, not merely avoid a word.
     */
    /*
     * Each entry is [selector, body]. The body alone is not enough: the exception below is written
     * against the SELECTOR, and matching it against a body would silently never fire — the mistake
     * this repository has now made twice with window-scoped assertions.
     */
    const rulesFor = (handle: string): readonly (readonly [string, string])[] =>
      focusBlock
        .split("}")
        .filter((chunk) => chunk.includes(`[data-shell="${handle}"]`) && chunk.includes("{"))
        .map((chunk) => [chunk.slice(0, chunk.indexOf("{")), chunk.slice(chunk.indexOf("{") + 1)] as const);

    const topbarRules = rulesFor("topbar");
    assert.ok(topbarRules.length > 0, "focused mode does restyle the top bar");
    for (const [, body] of topbarRules) {
      for (const removal of ["display:", "visibility:", "height:", "position:", "transform:"]) {
        assert.ok(!body.includes(removal), `focused mode may not "${removal}" the top bar`);
      }
      assert.ok(!/opacity:\s*0/.test(body), "and may not fade it out of existence");
    }

    /* The rail is narrowed by a width variable; only its LABELS may be display:none. */
    const railRules = rulesFor("rail");
    assert.ok(railRules.length > 0, "focused mode does restyle the rail");
    for (const [selector, body] of railRules) {
      if (selector.includes("data-rail-label")) continue;
      assert.ok(!body.includes("display:"), "the rail itself is narrowed, never removed");
      assert.ok(!/opacity:\s*0/.test(body), "and never faded out of existence");
    }
    assert.ok(
      /\[data-shell="rail"\] \[data-rail-label\]\s*\{\s*display:\s*none/.test(focusBlock),
      "only the rail's labels are dropped",
    );

    /* And the chrome that recedes stays NEUTRAL — the amber belongs to the Heby surface alone. */
    for (const amber of ["#d4af37", "#dfbf55", "212, 175, 55"]) {
      assert.ok(!focusBlock.includes(amber), `${amber} must not reach the shell's chrome`);
    }
    assert.ok(focusBlock.includes("--rail-w: 56px"), "the rail becomes a minimal strip");
    assert.ok(focusBlock.includes("--secondary-offset: 0px"), "and no detached navigation width is introduced");
    assert.ok(
      !/\[data-shell="secondary"\]/.test(focusBlock),
      "focused mode carries no dead detached-column selector",
    );

    /*
     * AND THE MODE IS CONSUMED BY THE STYLESHEET ALONE.
     *
     * This is the assertion that makes "no navigation is unmounted" structural rather than a
     * reading of today's shell. A navigation component that could see the mode could return null
     * for it — the layout is then a function of the route, the way back can vanish with it, and no
     * amount of care in the shell would prevent the next edit from doing exactly that. So no
     * navigation component may read the attribute, the hook, or the mode in any form.
     */
    for (const navigation of [
      RAIL_NAV,
      SECONDARY,
      "src/components/layout/mobile-nav.tsx",
      "src/components/layout/sidebar-nav.tsx",
    ]) {
      const code = codeOf(read(navigation));
      for (const handle of ["hebyFocus", "data-heby-focus", "useHebyFocus", "HebyFocusControl"]) {
        assert.ok(
          !code.includes(handle),
          `${navigation} must not read the mode ("${handle}") — a navigation that can see it can unmount for it`,
        );
      }
    }

    /* The handles the stylesheet needs are on the components, and the labels are what is dropped. */
    assert.ok(read(RAIL_NAV).includes('data-shell="rail"'), "the rail carries the stylesheet's handle");
    assert.ok(read(RAIL_NAV).includes("data-rail-label"), "and its labels are addressable");
    assert.ok(!read(SECONDARY).includes('data-shell="secondary"'), "the rejected detached secondary column is absent");
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * 5. THE WAY BACK IS ALWAYS ON SCREEN, AND THERE IS EXACTLY ONE OF IT.
   *
   * A mode that hides navigation must never also hide the control that brings it back. The control
   * lives in the top bar — which focused mode keeps — announces its state rather than relying on
   * an icon, and REPLACES the generic secondary toggle while the operator is on Heby, so two
   * controls can never disagree about whether the navigation is showing.
   * ═════════════════════════════════════════════════════════════════════════ */
  {
    const focus = read(FOCUS);
    assert.ok(focus.includes("export function HebyFocusControl"), "the restore control exists");
    assert.ok(focus.includes("data-heby-focus-control"), "and is addressable");
    assert.ok(focus.includes('aria-label={focused ? "Show workspace navigation"'), "it names what it does");
    assert.ok(focus.includes("aria-pressed={focused}"), "and announces its state, not colour-only");
    assert.ok(focus.includes("onClick={toggle}"), "it toggles the mode");
    /* It restores presentation and nothing else: it navigates nowhere and writes nothing. */
    const control = focus.slice(focus.indexOf("export function HebyFocusControl"));
    for (const banned of ["router", "href", "push(", "localStorage", "onClose"]) {
      assert.ok(!control.includes(banned), `the restore control must not "${banned}"`);
    }
    /* It is rendered whenever the mode is available — including after the navigation is restored. */
    assert.ok(control.includes("if (!eligible) return null"), "absent only where the mode itself is unavailable");

    /* The inline destination list belongs only to an active workspace item. Heby is ambient, so no
     * workspace is active there and its focus control has no competing generic top-bar action. */
    const topbar = codeOf(read(TOPBAR));
    const rail = codeOf(read(RAIL_NAV));
    assert.ok(!topbar.includes("SecondaryToggle"), "no generic Level-2 action remains in the top bar");
    assert.ok(topbar.includes("<HebyFocusControl />"), "the focus control remains presented there");
    assert.ok(/\{isActive \? \([\s\S]*<SecondaryNavContent/.test(rail), "only the active workspace owns the inline destination list");
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * 7. THE DECISIONS PANEL KEEPS THE READ'S TRUTH.
   *
   * The panel opens by default on every read. What differs between reads is what it SAYS:
   *
   *   items        the records, each with its own words and its own instant.
   *   empty        the sentence that the queue is clear — never a placeholder row, never a filled
   *                in example, and never one of the five entry types the reference depicts.
   *   unavailable  the sentence that the read failed, naming its reason.
   *   absent       no rail at all — the surface was never given a stream.
   *
   * And the distinction survives being put away: the header control still refuses to present a
   * failed read as an empty one.
   * ═════════════════════════════════════════════════════════════════════════ */
  {
    /* ITEMS — open, with the record showing. */
    const items = renderCanvas({ stream: { status: "items", items: toStreamItems([ROW]) } });
    assert.ok(items.includes('data-heby-toggle="decisions"'), "a queue with records opens");
    assert.ok(items.includes("Acme Ltd — accounts"), "and shows them");
    assert.ok(items.includes("Would send one message to the recorded address."), "with the row's own detail");
    assert.ok(items.includes("2026-08-19 17:05 UTC"), "and the row's own instant, copied not computed");

    /* EMPTY — the same frame, the read's own answer inside it. */
    const empty = renderCanvas({ stream: { status: "empty" } });
    assert.ok(empty.includes('data-heby-toggle="decisions"'), "an empty read keeps the column");
    assert.ok(empty.includes('aria-label="Decisions"'), "and the rail's identity");
    assert.ok(empty.includes("data-heby-stream-empty"), "and says the queue is clear");
    /* It may never acquire a row, a marker or a type it did not read. */
    for (const fabricated of ["awaiting a decision", "data-heby-stream-item"]) {
      assert.ok(!empty.includes(fabricated), `an empty read renders no row shape ("${fabricated}")`);
    }

    /* UNAVAILABLE — the same frame again, and a different sentence. */
    const unavailable = renderCanvas({
      stream: { status: "unavailable", reason: "persistence-not-configured" },
    });
    assert.ok(unavailable.includes("data-heby-stream-unavailable"), "a failed read says so");
    assert.ok(unavailable.includes("persistence-not-configured"), "and names its reason");
    assert.notEqual(
      textOf(empty).trim(),
      textOf(unavailable).trim(),
      "an empty read and a failed one may never share a sentence",
    );

    /* AND THE DISTINCTION SURVIVES CLOSING: the header control is there whether the panel is or not. */
    const control = (html: string) => html.slice(html.indexOf('data-heby-toggle="decisions"'), html.indexOf("</button>", html.indexOf('data-heby-toggle="decisions"')));
    assert.ok(!/Not read|could not be read/.test(control(empty)), "an empty read is not marked as a failure");
    assert.ok(control(unavailable).includes(">Not read<"), "a failed read is marked in WORDS");
    assert.ok(control(unavailable).includes('aria-label="Decisions, could not be read"'), "and for assistive technology");

    /* ABSENT stays absent: a surface never given a stream renders no panel and no control. */
    assert.ok(!renderCanvas({}).includes("Decisions"), "no stream, no panel");
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * 8. NO NEW TRUTH. The mode reads nothing, writes nothing, and reaches no provider.
   * ═════════════════════════════════════════════════════════════════════════ */
  {
    for (const file of [FOCUS, SHELL, TOPBAR, RAIL_NAV]) {
      const code = codeOf(read(file));
      for (const banned of [
        ".insert(",
        ".update(",
        ".delete(",
        "transaction(",
        "drizzle-orm",
        "@/db/",
        ".server",
        "resolveTenant",
        "askHebyAction",
        "generateHebyModelAnswer",
        "anthropic",
        "ANTHROPIC",
        "computer-use",
        "live-map",
      ]) {
        assert.ok(!code.includes(banned), `${file} must have no representation for "${banned}"`);
      }
    }

    /* ZERO SCHEMA. This is a layout change; it may not appear in the migration ledger at all. */
    const journal = read("src/db/migrations/meta/_journal.json");
    assert.ok(!/focus/i.test(journal), "focused mode added no migration");
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * 9. EXPERIENCE-2-F2A — NOTHING DECORATES THE CANVAS, AND IT CLAIMS NO AWARENESS.
   * ═════════════════════════════════════════════════════════════════════════ */
  {
    const html = renderCanvas({});
    const css = read(CSS);
    for (const gone of ["heby-origin", "heby-ascent", "heby-arcs", "heby-floor", "heby-horizon", "heby-aurora"]) {
      assert.ok(!html.includes(gone) && !css.includes(gone), `"${gone}" must not return`);
    }
    for (const claim of ["senses", "sensing", "notices", "noticed", "aware", "needs you", "when you need", "detected", "watching", "listening for"]) {
      assert.ok(!new RegExp(claim, "i").test(textOf(html)), `the canvas must not claim "${claim}" — no read seam supports it`);
    }
  }

  console.log("focused heby mode checks passed");
}

main();
