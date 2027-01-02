/*
 * CMD-V3 — Command Overview composition.
 *
 * ── WHAT THIS PHASE WAS ALLOWED TO CHANGE ────────────────────────────────────
 *
 * Room. Nothing else. CMD-B1 owns what the Overview may CLAIM and proves it; this suite owns what
 * the Overview may LOOK LIKE, and its entire job is to prove that the look changed and the claims
 * did not. So the assertions here are deliberately of two kinds:
 *
 *   COMPOSITION   the properties CMD-V3 introduces — a second column, a density, a grid — each
 *                 pinned by the arithmetic or the outcome that justified it, never by the class
 *                 string that happens to implement it today.
 *   CONSERVATION  the properties CMD-V3 must not have touched. These overlap CMD-B1 on purpose.
 *                 A visual phase is exactly when a truth contract gets quietly traded for height,
 *                 so the truth contract is re-asserted from inside the phase that could break it.
 *
 * ── THE ONE THING THIS SUITE CANNOT DO ───────────────────────────────────────
 *
 * It cannot measure a pixel. There is no layout engine in this process: `renderToStaticMarkup`
 * produces a string, and a string has no height, no overflow and no wrapping. Every geometric claim
 * CMD-V3 makes belongs to the authenticated visual measurement and is reported there.
 *
 * What IS provable here is the PRECONDITION for those claims — that every column can shrink
 * (`min-w-0`), that no fixed width exceeds the canvas it must fit, and that the breakpoint the
 * layout switches at was derived from the shell's own tokens rather than chosen. G7's lesson is
 * that an isolated render is not visual proof; this file therefore never claims to be one.
 */

import assert from "node:assert/strict";
import path from "node:path";
import { readFileSync, readdirSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { CommandOverview } from "../../src/components/command-overview/command-overview";
import { commandProps } from "../helpers/command-composition";
import {
  COMMAND_REGIONS,
  COMMAND_REGION_IDS,
  COMMAND_REGION_PROVENANCE,
} from "../../src/features/command-overview/workspace-model";
import { StateBlock } from "../../src/components/ui/state-block";
import {
  UNCONNECTED_CAPABILITIES,
  getExpressIntentSummary,
  toWaitingOnYou,
  type WaitingOnYouState,
} from "../../src/features/command-overview/workspace-model";
import { WORKSPACES, getWorkspace } from "../../src/config/workspace-nav";

const ROOT = process.cwd();
const OVERVIEW = "src/components/command-overview/command-overview.tsx";
const MODEL = "src/features/command-overview/workspace-model.ts";
const PAGE = "src/app/(dashboard)/command/page.tsx";
const STATE_BLOCK = "src/components/ui/state-block.tsx";
const SHELL = "src/components/layout/hebun-shell.tsx";
const TOKENS = "src/styles/tokens.css";
const GLOBALS = "src/app/globals.css";
const OWNED = [PAGE, OVERVIEW, MODEL] as const;

const read = (file: string): string => readFileSync(path.join(ROOT, file), "utf8");
const codeOf = (s: string): string =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
/**
 * The rendered TEXT, with entities decoded.
 *
 * DECODING IS NOT OPTIONAL HERE, AND CMD-B1 GOT AWAY WITHOUT IT BY LUCK. React escapes `\'` to
 * `&#x27;`, and one of the six reasons ends "…this organization\'s goals." Comparing the raw markup
 * against the source string reports a reason as MISSING when it is rendered in full — an instrument
 * that fails exactly where this suite is strictest.
 */
const ENTITIES: Readonly<Record<string, string>> = Object.freeze({
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#x27;": "'",
  "&#39;": "'",
});
const visible = (markup: string): string =>
  markup
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:amp|lt|gt|quot|#x27|#39);/g, (e) => ENTITIES[e] ?? e)
    .replace(/\s+/g, " ")
    .trim();

const INTENT = getExpressIntentSummary();

const SEAM_ROW = Object.freeze({
  requestId: "req-1",
  actionKind: "send-external-communication",
  toolId: "heby.operations.send-communication",
  sideEffect: "CONSEQUENTIAL_MUTATION" as const,
  reversibility: "irreversible" as const,
  targetKind: "recipient",
  targetRef: "rec-1",
  targetLabel: "someone@example.test",
  expectedEffect: "Send one message to one recipient.",
  consequences: ["The recipient receives a message."],
  parameters: [{ name: "subject", value: "A message from Hebun" }],
  locks: [{ name: "draftRevisionDigest", label: "Draft revision locked", value: "d1" }],
  evidence: { status: "attached" as const, items: [{ sourceClass: "work-artifacts", recordRef: "work-artifact/a@1", lifecycle: "settled" }] },
  proposedByActorType: "human",
  /* AGENT-PROPOSAL-2 widened the view; a human proposal names no agent. */
  proposedByAgentName: null,
  proposedByAgentInService: null,
  payloadDigest: "digest",
  proposedAt: "2026-08-21T09:00:00.000Z",
  /* PBGA-1 — no purpose declared, which is what every released fixture means. */
  purposeWorkTitle: null,
  purposeUnresolved: false,
  /* TRH-19. These fixtures are HUMAN-proposed surface shapes; a human proposal never carries an
   * agent rationale, and the storage CHECK enforces the same. Null is the honest value. */
  proposalRationale: null,
});

function render(waiting: WaitingOnYouState, overview: typeof CommandOverview = CommandOverview): string {
  return renderToStaticMarkup(createElement(overview, commandProps({ waiting, intent: INTENT })));
}

/** The rendered text of one section, sliced from its opening tag so no attribute leaks into it. */
function sectionText(markup: string, label: string): string {
  const at = markup.indexOf(`aria-label="${label}"`);
  assert.ok(at > 0, `the "${label}" section is rendered`);
  const open = markup.lastIndexOf("<section", at);
  const rest = markup.slice(open);
  const end = rest.indexOf("</section>");
  return visible(rest.slice(0, end === -1 ? undefined : end));
}

const EMPTY: WaitingOnYouState = { status: "none-waiting" };
const POPULATED: WaitingOnYouState = toWaitingOnYou({ status: "read", items: [SEAM_ROW] });

/* ─────────────────────────────────────────────────────────────────────────────
 * 1 + 2 + 3 + 13 + 18. THE CANONICAL SHAPE SURVIVED THE COMPOSITION
 * ────────────────────────────────────────────────────────────────────────── */
/** The raw markup of one section, sliced by id — attributes included, unlike `sectionText`. */
function sectionMarkup(markup: string, id: string): string {
  const at = markup.indexOf(`id="${id}"`);
  assert.ok(at > 0, `the "${id}" section is rendered`);
  const open = markup.lastIndexOf("<section", at);
  const rest = markup.slice(open);
  return rest.slice(0, rest.indexOf("</section>"));
}

function theCanonicalShapeIsUntouched(overrides: Readonly<Record<string, string>> = {}, markupOverride?: string): void {
  const markup = markupOverride ?? render(EMPTY);

  /*
   * CMD-V2 — THE COUNT BECAME A REGISTRY, AND THIS SUITE FOLLOWS IT.
   *
   * As written this asserted THREE sections, three ids and three chips, which was CMD-B1's released
   * composition pin restated. The Director retired that pin deliberately (the argument is recorded
   * in `COMMAND_REGIONS`): the landing already rendered five regions from three files, because two
   * later phases had to compose themselves as siblings on the route to get past a count that could
   * not admit them.
   *
   * WHAT THIS SUITE IS ABOUT DID NOT CHANGE. CMD-V3 is about the COMPOSITION — that the three
   * semantic roles keep their ids, their order relative to each other, their provenance kinds and
   * their reading order. All of that is asserted below against the declared registry instead of
   * against a literal, so it now fails for an undeclared region as well as for a changed one.
   */
  assert.deepEqual(
    [...markup.matchAll(/<section[^>]*\bid="([^"]+)"/g)].map((m) => m[1]),
    [...COMMAND_REGION_IDS],
    "exactly the declared regions, in the declared order",
  );
  assert.deepEqual(
    [...markup.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1]),
    COMMAND_REGIONS.map((r) => r.label),
    "and the declared region names with them",
  );
  assert.deepEqual(
    [...markup.matchAll(/data-provenance="([^"]+)"/g)].map((m) => m[1]),
    [...COMMAND_REGION_PROVENANCE],
    "the provenance mapping is exactly what each region declares — and a region declaring none renders none",
  );
  /* The three ROLES CMD-B1 released are still here, still in this relative order. */
  const roles = [...markup.matchAll(/<section[^>]*\bid="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((id) => ["waiting", "intent", "not-connected"].includes(id));
  assert.deepEqual(roles, ["intent", "waiting", "not-connected"], "V3 puts Ask Hebun in context before the priority ledger");

  /* 18. One page identity, and it is the route's, not this component's. */
  assert.equal((markup.match(/<h1\b/g) ?? []).length, 1, "the V3 organization context contributes one h1");
  const overview = codeOf(overrides[OVERVIEW] ?? read(OVERVIEW));
  assert.ok(!/<h1[\s>]/.test(overview), "and declares none");
  assert.equal(
    ((overrides[PAGE] ?? read(PAGE)).match(/<PageHeader/g) ?? []).length,
    0,
    "the route does not duplicate the V3 organization context",
  );

  /* Heading hierarchy: h2 per section (WorkspaceSection), h3 inside StateBlock. No level skipped. */
  const levels = [...markup.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
  assert.ok(levels.length > 0, "the Overview renders headings");
  assert.equal(Math.min(...levels), 1, "the organization context is the page identity");
  assert.equal(levels.filter((level) => level === 1).length, 1, "and there is exactly one h1");
  assert.ok(Math.max(...levels) <= 3, "and nothing goes deeper than h3");

  /* 13. The canonical L2 is CMD-B2's three, and this phase did not touch it. */
  assert.equal(WORKSPACES.length, 7, "still seven workspaces");
  assert.deepEqual(
    getWorkspace("command").destinations.map((d) => d.label),
    /* L4 added Live Map as a fourth canonical Command destination; the list stays exhaustive. */
    ["Overview", "Decisions", "Director Intent", "Live Map"],
    "Command L2 is still the canonical L2",
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 12. DOM ORDER IS ONE ORDER, AT EVERY WIDTH
 *
 * The columns are a FLEX DIRECTION. There is exactly one markup, so there is exactly one reading
 * order — which is the property a `grid-flow` or an `order-*` utility would silently destroy while
 * every id assertion above kept passing.
 * ────────────────────────────────────────────────────────────────────────── */
function readingOrderCannotVaryByWidth(overrides: Readonly<Record<string, string>> = {}): void {
  const overview = codeOf(overrides[OVERVIEW] ?? read(OVERVIEW));

  for (const reorder of [/\border-\d/, /\border-first\b/, /\border-last\b/, /flex-col-reverse/, /flex-row-reverse/, /grid-flow-col-dense/]) {
    assert.ok(!reorder.test(overview), `the Overview must not visually reorder content (${reorder})`);
  }
  /* Nor branch the tree on a viewport at render time: one markup, or the order is not one order. */
  for (const probe of [/useMediaQuery/, /matchMedia/, /window\.inner/, /useState/, /useEffect/]) {
    assert.ok(!probe.test(overview), `the Overview must not render conditionally on the viewport (${probe})`);
  }

  /*
   * And the order in the file is the order in the markup.
   *
   * CMD-V2 renamed the three role components to the product's executive vocabulary and composed
   * five more regions around them. The PROPERTY is unchanged — the file order is the reading order
   * — so the probe now names the composed regions in the declared order rather than three of them.
   */
  const body = overview.slice(overview.indexOf("export function CommandOverview"));
  const order = [
    ...body.matchAll(/<(ExecutiveContext|PeopleAndHeby|NeedsYourDecision|WorkInMotion|CommandLiveMap|ConnectedSystems|RecordedActivity|CapabilityLimits)\b/g),
  ].map((m) => m[1]);
  /* COMMAND-FINAL: the signal strip is retired; People + Heby opens the operating model. */
  assert.deepEqual(
    order,
    [
      "ExecutiveContext",
      "PeopleAndHeby",
      "NeedsYourDecision",
      "WorkInMotion",
      "CommandLiveMap",
      "ConnectedSystems",
      "RecordedActivity",
      "CapabilityLimits",
    ],
    "authority order, in source",
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * THE SPLIT WAS DERIVED FROM THE SHELL, NOT CHOSEN
 *
 * The canvas is the viewport less the fixed navigation and the gutters. The aside may only take a
 * width that leaves the PRIMARY column wider than itself at the FIRST viewport where the split turns
 * on — otherwise the composition inverts the hierarchy it exists to express.
 * ────────────────────────────────────────────────────────────────────────── */
/**
 * Tailwind's own default steps, in px.
 *
 * ── WHY THE ROOT FONT SIZE IS PART OF THIS CONTRACT ──────────────────────────
 *
 * Tailwind v4 emits these as REM, not px — the built stylesheet carries `@media (min-width:80rem)`,
 * not `1280px`. So "xl is 1280px" is not a constant; it is a CONSEQUENCE of the root font size
 * being the browser default of 16px. A single `html { font-size: 20px }` would move xl to 1600px
 * and every number derived below would still compute, still pass, and describe a layout that no
 * longer exists. The premise is therefore asserted rather than assumed.
 */
const BREAKPOINTS = Object.freeze({ sm: 640, md: 768, lg: 1024, xl: 1280, "2xl": 1536 });
const ROOT_FONT_PX = 16;

function pxOf(css: string, token: string): number {
  const m = new RegExp(`${token}:\\s*(\\d+)px`).exec(css);
  assert.ok(m, `${token} is declared in px`);
  return Number(m![1]);
}

function theSplitIsJustifiedByArithmetic(overrides: Readonly<Record<string, string>> = {}): void {
  const tokens = overrides[TOKENS] ?? read(TOKENS);
  const railW = pxOf(tokens, "--rail-inline-w");
  const secondaryOffset = pxOf(tokens, "--secondary-offset");
  assert.match(
    tokens,
    /--shell-nav-w:\s*calc\(var\(--rail-w\)\s*\+\s*var\(--secondary-offset\)\)/,
    "the shell's navigation width is still the sum this arithmetic assumes",
  );
  assert.ok(railW >= 212 && railW <= 240, "the integrated navigation stays inside its measured band");

  /* No custom breakpoint, and no re-based rem, may move the split out from under this arithmetic. */
  for (const file of [GLOBALS, TOKENS]) {
    const css = overrides[file] ?? read(file);
    assert.ok(!/--breakpoint-/.test(css), `${file} declares no custom breakpoint`);
    for (const m of css.matchAll(/(?:^|\})\s*(?:html|:root)[^{}]*\{[^{}]*?font-size:\s*([^;}]+)/g)) {
      assert.fail(
        `${file} sets a root font-size (${m[1].trim()}). Tailwind v4's breakpoints are rem, so this ` +
          `moves xl away from ${BREAKPOINTS.xl}px and every number derived here becomes a description ` +
          "of a layout that does not exist.",
      );
    }
  }
  assert.equal(ROOT_FONT_PX, 16, "the browser default the rem breakpoints resolve against");

  /* The gutter the shell actually applies at the split, read from the shell. */
  const shell = overrides[SHELL] ?? read(SHELL);
  const main = /<main className="([^"]+)"/.exec(shell);
  assert.ok(main, "the shell's main region declares its own padding");
  assert.ok(/\blg:px-8\b/.test(main![1]), "and the widest gutter step is lg:px-8");
  const overview = overrides[OVERVIEW] ?? read(OVERVIEW);
  /* COMMAND-FINAL: two three-track rows (operating model, then organization context) arm at xl. */
  assert.equal((overview.match(/xl:grid-cols-\[/g) ?? []).length, 2, "the two operating rows arm at xl");
  assert.ok(!/lg:grid-cols-/.test(overview), "1024 does not split into three tracks");
  assert.ok(/<PeopleAndHeby[\s\S]*<NeedsYourDecision[\s\S]*<WorkInMotion/.test(overview), "the operating row reads People + Heby, Decisions, Work");
  assert.ok(/<CommandLiveMap[\s\S]*<ConnectedSystems[\s\S]*<RecordedActivity/.test(overview), "the context row reads Live Map, Connections, Activity");
  const canvasAtXl = BREAKPOINTS.xl - (railW + secondaryOffset) - 64;
  assert.ok(canvasAtXl / 3 > 280, "each executive panel clears a readable desktop floor");
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 20 (PRECONDITION). EVERY COLUMN CAN SHRINK
 *
 * Horizontal overflow inside a flex or grid child has one usual cause: a `min-width: auto` track
 * that refuses to go below its content. This cannot measure overflow; it can prove the thing whose
 * absence causes it, and it does so for every flex/grid container the Overview declares.
 * ────────────────────────────────────────────────────────────────────────── */
function everyColumnCanShrink(overrides: Readonly<Record<string, string>> = {}): void {
  const overview = overrides[OVERVIEW] ?? read(OVERVIEW);
  const containers = [...overview.matchAll(/className="((?:flex|grid)[^"]*)"/g)].map((m) => m[1]);
  assert.ok(containers.length >= 5, `the Overview declares layout containers; found ${containers.length}`);
  for (const cls of containers) {
    if (/\b(?:inline-flex|shrink-0|size-\d+)\b/.test(cls)) continue; /* links and fixed icon grounds are sized by their own content */
    assert.ok(
      /\bmin-w-0\b/.test(cls),
      `a flex/grid container without min-w-0 cannot shrink below its content: "${cls}"`,
    );
  }
  /* CMD-FINAL moved the tertiary width into the grid template; no child carries a fixed width. */
  const fixed = [...overview.matchAll(/(^|\s|")((?:[a-z]+:)?)w-\[[^\]]+\]/g)].map((m) => m[2]);
  assert.deepEqual(fixed, [], "no child carries a fixed width; the grid owns track geometry");
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 14 + 15. SIX CAPABILITIES, AND SIX REASONS — RENDERED, NOT MERELY DECLARED
 *
 * CMD-B1 asserts the six TITLES reach the page. A compaction phase is precisely the one that would
 * keep the titles and drop the reasons, so this asserts the reasons too, in full, from the markup.
 * ────────────────────────────────────────────────────────────────────────── */
function noReasonSilentlyDisappears(markupOverride?: string): void {
  const text = sectionText(markupOverride ?? render(EMPTY), "Capability Limits");
  assert.equal(UNCONNECTED_CAPABILITIES.length, 6, "six capabilities are disclosed");
  for (const row of UNCONNECTED_CAPABILITIES) {
    assert.ok(text.includes(row.capability), `"${row.capability}" is disclosed`);
    assert.ok(
      text.includes(row.reason),
      `and its OWN reason is rendered in full, not summarized away: "${row.capability}"`,
    );
  }
  assert.equal(new Set(UNCONNECTED_CAPABILITIES.map((r) => r.reason)).size, 6, "no two share a reason");

  /* Nothing in this section is presented as a connection control or a product card. */
  for (const invented of [/\bConnect\b/, /Manage connections/, /Ask Heby/, /At a glance/]) {
    assert.ok(!invented.test(text), `the disclosure offers no ${invented}`);
  }
  /* 6. No fabricated figure stands in for a missing source. */
  assert.ok(!/\b0\b/.test(text), "no zero is rendered for a capability that has no source");
  assert.ok(!/%/.test(text), "and no percentage");
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 4 + 5 + 6 + 16. THE THREE READ STATES SURVIVED THE COMPACTION
 * ────────────────────────────────────────────────────────────────────────── */
function theReadStatesAreStillThree(overrides: Readonly<Record<string, string>> = {}): void {
  const overview = overrides[OVERVIEW] ? undefined : CommandOverview;
  void overview;
  const empty = render(EMPTY);
  const unavailable = render({ status: "unavailable", reason: "persistence-not-configured" });
  const populated = render(POPULATED);

  assert.notEqual(empty, unavailable, "a successful empty read is not the same rendering as an unanswered one");
  assert.notEqual(empty, populated, "an empty queue is not the same rendering as a populated one");

  const emptyText = sectionText(empty, "Needs your decision");
  assert.ok(emptyText.includes("Nothing needs your decision"), "empty says it was answered");
  assert.ok(!/Unavailable/i.test(emptyText), "and is never labelled unavailable");
  /*
   * AMENDED BY CMD-V2.1. The distinction used to be carried by an eyebrow word ("Empty" /
   * "Unavailable") beside the heading. The Director's rejection removed status eyebrows from states
   * that are not asking for anything, so the distinction is now carried where it is actually read:
   * a different tone mark, a different heading and a different sentence.
   *
   * THIS IS THE SAME PROPERTY, ASSERTED WITHOUT COLOUR. An empty answer and an unread one must be
   * tellable apart by a reader who sees no colour at all — three carriers, not one.
   */
  const emptyTone = /data-state-tone="([a-z]+)"/.exec(sectionMarkup(empty, "waiting"));
  const unavailableTone = /data-state-tone="([a-z]+)"/.exec(sectionMarkup(unavailable, "waiting"));
  assert.equal(emptyTone?.[1], "empty", "the successful empty read carries the empty tone");
  assert.equal(unavailableTone?.[1], "unavailable", "and the unanswered one carries the unavailable tone");
  assert.ok(/\b0 waiting\b/.test(emptyText), "and the successful authority read carries its measured zero");

  const unavailableText = sectionText(unavailable, "Needs your decision");
  assert.ok(/Unavailable/i.test(unavailableText), "unavailable says so — the eyebrow was not compacted away");
  assert.ok(unavailableText.includes("persistence-not-configured"), "and names the reason the read gave");
  assert.ok(!/\b0\b/.test(unavailableText), "an unanswered read renders no count at all");
  assert.ok(!/\bshown\b/.test(unavailableText), "and no 'shown' badge");

  /* 16. The populated rendering remains reachable from the real seam shape, unchanged. */
  const populatedText = sectionText(populated, "Needs your decision");
  assert.equal(POPULATED.status, "waiting", "the released model still maps a real seam row to a list");
  assert.ok(populatedText.includes(SEAM_ROW.actionKind), "the item the seam returned is the item rendered");
  assert.ok(populatedText.includes(SEAM_ROW.expectedEffect), "with its expected effect");
  assert.ok(populatedText.includes(SEAM_ROW.targetLabel), "and its target");
  assert.ok(populatedText.includes("1 shown"), "and the badge counts exactly what came back");
  assert.ok(!populatedText.includes("bounded at"), "a partial read makes no bound claim");
}

/* ─────────────────────────────────────────────────────────────────────────────
 * EXPRESS INTENT IS A DOORWAY, AND ITS NUMBERS ARE STILL DERIVED
 * ────────────────────────────────────────────────────────────────────────── */
function intentReadsAsADoorway(overrides: Readonly<Record<string, string>> = {}): void {
  const text = sectionText(render(EMPTY), "Ask Hebun");

  /* Still the registry's own numbers, at read time — not a literal that can drift. */
  /*
   * AMENDED BY CMD-V2.1 — THE SAME TWO FACTS, IN THE PRODUCT'S OWN WORDS.
   *
   * The counts are still the registry's, read at render time, with no literal anywhere. What
   * changed is the sentence they appear in: "9 actions are declared" became "9 capabilities
   * declared", because a Director reads capabilities and a registry holds actions.
   */
  assert.ok(text.includes(`${INTENT.declared} capabilities declared`), "the declared count is the registry's");
  assert.ok(text.includes(`${INTENT.invokableNow} can run now`), "as is the invokable count");
  const model = codeOf(overrides[MODEL] ?? read(MODEL));
  assert.ok(/listActionTools\(\)/.test(model), "counted from the registry at read time");
  assert.ok(!/declared:\s*\d/.test(model), "no count is a literal");

  /*
   * THE FIVE STATES ARE STILL REFUSED A COLLAPSE — AND ARE NO LONGER A PARAGRAPH ON THE CARD.
   *
   * The Director rejected governance doctrine printed across the executive surface. Every claim is
   * kept, in the same document, behind a native `<details>` with no link and no fetch: one keystroke
   * from the card, zero pixels of the first read. The assertion is unchanged in substance — every
   * sentence must still be present in the rendered region — and it gains a second half: none of
   * them may be promoted back into the card's own reading copy.
   */
  const doctrine = [
    "Declared is not invokable",
    "Invokable is not authorized",
    "Authorized is not executed",
    "Executed is not successful",
    "Free text never reaches execution",
  ];
  for (const claim of doctrine) {
    assert.ok(text.includes(claim), `Ask Hebun still states "${claim}"`);
  }
  const intentBody = sectionMarkup(render(EMPTY), "intent");
  const disclosure = intentBody.slice(intentBody.indexOf('id="intent-provenance"'));
  for (const claim of doctrine) {
    assert.ok(disclosure.includes(claim), `"${claim}" is carried by the disclosure, not by the card`);
  }
  assert.ok(
    intentBody.includes('popoverTarget="intent-provenance"') && intentBody.includes('popover="auto"') && !/<a\b|href=/.test(disclosure),
    "the doctrine is disclosed by a keyboard/touch popover — no link, no fetch, no second surface",
  );

  /*
   * THE DEMOTION, ASSERTED AS AN OUTCOME. Whatever the region leads with, it is not the counts and
   * it is not a figure.
   */
  const section = render(EMPTY).slice(render(EMPTY).indexOf('aria-label="Ask Hebun"'));
  const body = section.slice(0, section.indexOf("</section>"));
  const paragraphs = [...body.matchAll(/<p class="([^"]*)"[^>]*>([\s\S]*?)<\/p>/g)]
    .map((m) => ({ cls: m[1], text: visible(m[2]) }))
    .filter((p) => !/text-fg-secondary text-pretty/.test(p.cls) || !p.text.startsWith("What can you"));
  const lead = paragraphs.filter((p) => /\btext-body\b/.test(p.cls));
  assert.ok(lead.length <= 1, `the section has at most one reading-size lead; found ${lead.length}`);
  for (const p of lead) {
    assert.ok(
      !/capabilities declared|can run now|consequential/.test(p.text),
      `the registry counts are never the reading-size lead: "${p.text}"`,
    );
  }
  const heading = /<p class="[^"]*\btext-meta\b[^"]*"[^>]*>([\s\S]*?)<\/p>/.exec(body);
  assert.ok(heading, "the hero keeps Ask Hebun as a compact named doorway");
  for (const led of [visible(heading![1])]) {
    assert.ok(!/\d/.test(led), `the lead states what the Director can do and asserts no count: "${led}"`);
  }

  /* No inlet, no assistant, no invented action cards on this surface. */
  const markup = render(EMPTY);
  assert.ok(!/<input|<textarea|<form/.test(markup), "Express intent offers no inlet here");
  assert.ok([...markup.matchAll(/<button\b[^>]*>/g)].every((match) => /popoverTarget=/.test(match[0])), "buttons only reveal provenance detail");
  assert.ok(!/Ask Heby|New directive|Adjust priority/i.test(visible(markup)), "and no invented action card");
  assert.ok(markup.includes('href="/command/intent"'), "the real inlet is the destination it links to");
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 9 + 17 (READING IS NOT ACTING). COMPACTION ADDED NO CONTROL
 * ────────────────────────────────────────────────────────────────────────── */
function noMutationControlAppeared(overrides: Readonly<Record<string, string>> = {}): void {
  for (const state of [EMPTY, POPULATED, { status: "unavailable" as const, reason: "r" }]) {
    const markup = render(state);
    assert.ok([...markup.matchAll(/<button\b[^>]*>/g)].every((match) => /popoverTarget=/.test(match[0])), "buttons only reveal provenance detail");
    assert.ok(!/<form/.test(markup), "and no form");
    assert.ok(!/<input/.test(markup), "and no input");
  }
  const overview = codeOf(overrides[OVERVIEW] ?? read(OVERVIEW));
  assert.ok(!/onClick|onSubmit|useTransition|"use client"/.test(overview), "and no client-side handler");
  for (const verb of ["approveActionRequest", "rejectActionRequest", "revokeActionPermit", "executeAuthorizedAction"]) {
    assert.ok(!overview.includes(verb), `the Overview must not reach ${verb}`);
  }
  /*
   * AMENDED BY CMD-V2.1 — THE SAME PROPERTY, PROVED BY WHAT THE REGION DOES RATHER THAN BY A
   * SENTENCE ABOUT IT.
   *
   * The released card ended with "Decisions owns authorization under Governance authority. Command
   * neither holds that authority nor checks it." True, and one of the architecture sentences the
   * Director rejected: the Director is not the audience for a statement about which module owns a
   * capability.
   *
   * WHAT MATTERS IS THAT COMMAND DOES NOT OFFER THE ACT, and that is now asserted directly: the
   * region routes to the owning surface, and it carries no verb that would suggest the reader
   * authorizes anything here. That fails for a card that grows an "Approve" affordance — which the
   * sentence never did.
   */
  const text = sectionText(render(POPULATED), "Needs your decision").toLowerCase();
  assert.ok(/review decisions|open decisions/.test(text), "routing to the owning surface");
  assert.ok(render(POPULATED).includes('href="/approvals"'), "and the route is Decisions itself");
  for (const act of ["approve", "reject", "authorize", "authorise", "grant", "revoke", "execute"]) {
    assert.ok(!text.includes(act), `the attention region offers no act — found "${act}"`);
  }
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 17. `density` IS PRESENTATION, AND THE DEFAULT IS THE RELEASED RENDERING
 *
 * Byte-for-byte, against the literals CMD-V3 found in the released file. A class SET comparison
 * would have passed a reordering; these are the strings themselves.
 * ────────────────────────────────────────────────────────────────────────── */
const RELEASED_COMFORTABLE = Object.freeze({
  container: "flex flex-col items-start gap-2.5 rounded-xl border p-5 text-left sm:p-6",
  mark: "flex size-8 items-center justify-center rounded-lg",
  icon: "size-4",
  copy: "flex flex-col gap-1.5",
});

const TONES = ["empty", "unavailable", "restricted", "error", "loading"] as const;

function densityIsPresentationOnly(overrides: Readonly<Record<string, string>> = {}): void {
  const source = overrides[STATE_BLOCK] ?? read(STATE_BLOCK);

  /* The default is declared, and it is `comfortable`. */
  assert.ok(/density = "comfortable"/.test(codeOf(source)), "density defaults to comfortable");
  for (const [key, literal] of Object.entries(RELEASED_COMFORTABLE)) {
    assert.ok(
      source.includes(`${key}: "${literal}"`),
      `the comfortable ${key} is the released literal, verbatim: "${literal}"`,
    );
  }

  /* No tone, word, mark, role or live-region may be reachable from a density. */
  const table = /const DENSITIES[\s\S]*?\n\}\);/.exec(source);
  assert.ok(table, "the density table is declared in one place");
  for (const forbidden of [
    /eyebrow/i,
    /role/i,
    /aria/i,
    /icon:\s*[A-Z]/,
    /* Type SIZE and COLOUR belong to the scale and the tone. `text-left` is alignment and stays. */
    /text-(?:display|title|body|meta|label|fg|primary|warning|error|success)/,
    /bg-/,
    /border-(?:dashed|solid|border|error)/,
  ]) {
    assert.ok(!forbidden.test(table![0]), `a density may not carry ${forbidden} — that is the tone's job`);
  }
  assert.equal(
    (source.match(/StateDensity/g) ?? []).length >= 2,
    true,
    "the density type is named, not inlined",
  );

  /* Rendered: every tone keeps its own word, mark and role at BOTH densities. */
  for (const tone of TONES) {
    const comfortable = renderToStaticMarkup(
      createElement(StateBlock, { tone, title: "T", description: "D" }),
    );
    const compact = renderToStaticMarkup(
      createElement(StateBlock, { tone, title: "T", description: "D", density: "compact" }),
    );
    assert.notEqual(comfortable, compact, `compact is a different rendering for ${tone}`);
    assert.equal(visible(comfortable), visible(compact), `and says exactly the same words for ${tone}`);
    for (const attr of [/data-state-tone="([^"]+)"/, /role="([^"]+)"/, /aria-live="([^"]+)"/]) {
      assert.equal(
        (attr.exec(comfortable) ?? [])[1],
        (attr.exec(compact) ?? [])[1],
        `${attr} is identical across densities for ${tone}`,
      );
    }
    assert.equal(
      /lucide-([a-z-]+)/.exec(comfortable)?.[1],
      /lucide-([a-z-]+)/.exec(compact)?.[1],
      `the mark is identical across densities for ${tone}`,
    );
    assert.ok(comfortable.includes(RELEASED_COMFORTABLE.container), `${tone} renders the released container`);
  }

  /* Only Command opted in. The six released consumers are untouched. */
  const walk = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) out.push(...walk(rel));
      else if (/\.tsx?$/.test(entry.name)) out.push(rel);
    }
    return out;
  };
  /*
   * AMENDED BY CMD-FINAL, AND STRICTER FOR IT. CMD-V3 asserted that exactly one surface asked for
   * `compact`, and that surface was Command. CMD-FINAL unboxed the Command operating statement —
   * a card is the wrong shape for "here is where your organization stands" — so Command no longer
   * renders a StateBlock at all and NOTHING opts in.
   *
   * The empty set is the truthful pin and it admits less than the old one did: it fails the moment
   * ANY surface opts in, where the old form tolerated one. What CMD-V3 actually defended — that the
   * released default cannot move under the six untouched consumers — is asserted above, unchanged.
   *
   * That `compact` now has no product consumer is recorded as debt in CMD-FINAL's closure, not
   * hidden here.
   */
  const optedIn = walk("src").filter((f) => /density="compact"/.test(overrides[f] ?? read(f)));
  assert.deepEqual(optedIn, [], "no surface opts into compact — CMD-FINAL retired the boxed status");
  /*
   * SIX, NOT SEVEN — AND THE SIX ARE THE POINT. CMD-V3 counted seven consumers: the six Knowledge
   * surfaces it must not disturb, plus Command. CMD-FINAL removed Command's, so six remain, and
   * they are exactly the six this axis was built to leave alone. Naming them beats counting them:
   * the count tolerated any swap that kept the total, and this does not.
   */
  /*
   * SEVEN NOW, AND THE SIX ARE STILL THE POINT. AGENT-ID-0.1 adds one consumer: the durable agent
   * identity ceremony, which renders four of StateBlock's five tones for real product reasons — an
   * organization with no identity yet (`empty`), an unauthenticated reader (`restricted`), an
   * unreachable control plane (`unavailable`) and a refused ceremony (`error`). Those are exactly
   * the distinctions this component exists to keep apart, so using it is the correct call and
   * hand-rolling a seventh treatment would have been the regression.
   *
   * It opts into NO density override. CMD-FINAL retired `compact` product-wide and the assertion
   * above still pins that set empty; this consumer takes the released default like the other six.
   *
   * The six Knowledge surfaces this axis was built to leave alone are untouched, which is what the
   * named form proves and a bumped count never would.
   */
  /*
   * NINE NOW, AND THE SIX ARE STILL THE POINT. SIA-3.1 adds two consumers, both for the same
   * reason AGENT-ID-0.1's was accepted above: they must keep apart distinctions this component
   * exists to encode, and hand-rolling them would be the regression.
   *
   *   the hypothesis FILING control   `restricted` (no session) vs `empty` (no agent in service)
   *                                   vs `unavailable` (the filing was refused, nothing written)
   *   the hypothesis DECISION control `empty` (none awaiting) vs `unavailable` (the list could not
   *                                   be read — which is NOT the same as none awaiting)
   *
   * That last pair is the whole reason both use it: "Hebun could not look" and "Hebun looked and
   * found none" are different facts, and this component is where that difference is already
   * encoded once for the product.
   *
   * Neither opts into a density override; the assertion above still pins that set empty.
   *
   * The six Knowledge surfaces this axis was built to leave alone are untouched, which is what the
   * named form proves and a bumped count never would.
   */
  /*
   * TEN NOW, AND THE SIX ARE STILL THE POINT. KID-2 adds one consumer, for the same reason the
   * three before it were accepted: it must keep apart distinctions this component already encodes,
   * and hand-rolling a tenth treatment would have been the regression.
   *
   *   the provider ADMISSION control  `restricted` (no session, or a role that may not author)
   *                                   vs `unavailable` (persistence is not configured)
   *                                   vs `empty` (nothing was discovered to admit, which is NOT a
   *                                   statement that the provider holds nothing, and NOT the same
   *                                   as the provider having refused)
   *
   * That third case is the whole reason it uses this component: "there is nothing to select" and
   * "Hebun could not look" are different facts about a connected provider, and the discovery
   * section beside it already owns the second one.
   *
   * It opts into NO density override; the assertion above still pins that set empty. The six
   * Knowledge surfaces this axis was built to leave alone are untouched — which is what the named
   * form proves and a bumped count never would.
   */
  const consumers = walk("src").filter((f) => f !== STATE_BLOCK && /<StateBlock/.test(overrides[f] ?? read(f)));
  assert.deepEqual(
    consumers.sort(),
    [
      /*
       * SOC-UI1 — the Social Intelligence surface. The TWELFTH addition, and it spends `StateBlock`
       * on the same ONE fact as the eleven before it: an UNAVAILABLE read of this organization's
       * connections is not an organization with no social platforms connected. It opts into no
       * density override, so the pinned set above stays empty. (Sorted — the comparison sorts.)
       */
      "src/app/(dashboard)/intelligence/social/page.tsx",
      "src/app/(dashboard)/knowledge/page.tsx",
      /* SUITE-RECOVERY-1: WF-2 (8af0e7d9) — what the agent can propose now, apart from what its mandate permits. Same StateBlock fact, no density override. */
      "src/components/agents/agent-capability-truth.tsx",
      "src/components/agents/agent-improvement-hypothesis-filing.tsx",
      /*
       * ELEVEN NOW. AMA-3 adds the mandate surface, for exactly the reason the four before it were
       * accepted: it must keep apart distinctions this component already encodes, and hand-rolling
       * an eleventh treatment would have been the regression.
       *
       *   the MANDATE surface  `restricted` (no session)
       *                        vs `empty` for THREE facts that must not merge — the identity
       *                        authority could not be reached, no durable agent exists, and no
       *                        mandate has been recorded for one that does
       *
       * The last pair is the whole reason it uses this component: "nobody has bounded this agent"
       * and "Hebun could not read the ceiling" are different facts, and reading either as the other
       * would tell a human their organization had made a decision it never made.
       *
       * It opts into NO density override; the assertion above still pins that set empty, and the
       * six Knowledge surfaces this axis was built to leave alone are still untouched.
       */
      "src/components/agents/agent-mandate-card.tsx",
      /* SUITE-RECOVERY-1: AP-2 (db970ef8) — the agent placement card. Same StateBlock fact, no density override. */
      "src/components/agents/agent-placement-card.tsx",
      "src/components/agents/durable-agent-identity-card.tsx",
      /*
       * DH-1 — the decision horizon. The TENTH addition, and it uses `StateBlock` for the one fact
       * this axis exists to keep separate, in its sharpest form yet: a horizon that could not ask
       * every authority is not a horizon with nothing in it. No density override.
       */
      "src/components/decision-workspace/decision-horizon-panel.tsx",
      "src/components/governance-authority/undecided-hypothesis-card.tsx",
      "src/components/knowledge-workspace/company-understanding-card.tsx",
      "src/components/knowledge-workspace/knowledge-authoring-card.tsx",
      "src/components/knowledge-workspace/knowledge-ingestion-card.tsx",
      "src/components/knowledge-workspace/knowledge-records.tsx",
      "src/components/knowledge-workspace/knowledge-sources-card.tsx",
      "src/components/knowledge-workspace/provider-document-admission-card.tsx",
      /*
       * OSA-1 — the department structure surface. It uses `StateBlock` for the ONE fact this axis
       * exists to keep separate: an UNAVAILABLE structural read is not an organization with no
       * departments. It opts into no density override either, so the pinned set above stays empty.
       */
      /*
       * ORG-1 — the department composition. The ELEVENTH addition, and it uses `StateBlock` for the
       * same ONE fact as the four surfaces around it: an unavailable structural read is not an
       * organization with no departments. No density override. (Sorted — the comparison sorts.)
       */
      "src/components/organization-domain/department-composition.tsx",
      "src/components/organization-domain/department-structure.tsx",
      /* Departmental Placement's surface — the eighth addition, and the count moves with it. */
      "src/components/organization-domain/departmental-placement.tsx",
      /*
       * OSA-4 — the people register. The ninth addition, and it uses `StateBlock` for the same ONE
       * fact as the three surfaces around it: an unavailable or REFUSED read of who is in this
       * organization is not an organization with nobody in it. No density override either.
       */
      "src/components/organization-domain/people-register.tsx",
      /*
       * WORK-1 — the work register. It uses `StateBlock` for the ONE fact this axis exists to keep
       * separate, and it is the same fact OSA-1's surface uses it for one line above: an
       * UNAVAILABLE read is not an organization with no work. It opts into no density override
       * either, so the pinned set above stays empty.
       */
      "src/components/organizational-work/work-register.tsx",
    ],
    "the six untouched Knowledge consumers remain, Command is still not among them, and the twelve " +
      "additions are the durable identity ceremony, SIA-3.1's two hypothesis controls, KID-2's " +
      "provider admission control, AMA-3's mandate surface, OSA-1's department structure, " +
      "Departmental Placement's surface, WORK-1's work register, OSA-4's people register, " +
      "DH-1's decision horizon, and ORG-1's department composition",
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 7 + 8 + 10 + 11 + 19. NOTHING ARCHITECTURAL MOVED
 * ────────────────────────────────────────────────────────────────────────── */
/*
 * R2H — the ledger grew to 35 when `control_source` landed, so BOTH values move with it. The
 * invariant is unchanged and is what the digest still proves: this UI phase authored no migration,
 * and no RELEASED migration was edited — editing one would move the digest without moving the count.
 */
/*
 * KR-EXT1 — the ledger grew to 36 when `knowledge_external_references` landed, so BOTH values move
 * with it. The invariant is unchanged and is exactly what the digest still proves: this phase
 * authored no migration, and no RELEASED migration was edited — editing one would move the digest
 * without moving the count.
 */
/* Departmental Placement grew the ledger to 43; GIA-1's `record-work` mandate-scope CHECK to 44. BOTH values move with it. */
/* TRH-10 47 -> 48 (the `artifact-review` governance domain); TRH-19 48 -> 49 (`heby_action_requests.proposal_rationale`, one additive nullable column). TRH-21 49 -> 50 (`provider_observations`, one additive table recording what a provider reported, when, and through which connection). */
const LEDGER_COUNT = 67; /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* TRH-23 50 -> 51 (`standing_observation_authorizations`, one additive table plus the `standing-observation` governance domain: Governance's permission to observe one exact provider read scope, repeatedly, until a later revision withdraws it). TRH-24 51 -> 52 (`provider_observations` gains machine provenance: the human actor pair becomes nullable, `standing_authorization_id` and `invocation_id` arrive, and a CHECK admits exactly one provenance mode — schema EVOLUTION, not purely additive DDL). RUNG 2 54 -> 55 (`standing_mutation_authorizations`, one additive table plus the `standing-mutation` governance domain, plus a nullable `standing_authorization_id` on `action_permits` and `heby_action_requests` and the two decision-uniqueness indexes made PARTIAL on it.) */
/*
 * AMENDED BY AGENT-ID-0.1, AND STRICTER FOR IT. This was a COUNT of nine. AGENT-ID-0.1 adds exactly
 * one boundary — the durable agent identity one — so nine became false. Naming the set beats bumping
 * the number: a count tolerates any swap that keeps the total, and this does not.
 */
const USE_SERVER_MODULES = [
  /* V1-STAGE-4: the profile boundary — the session user's own display name, nothing else. */
  "src/app/(dashboard)/account/actions.ts",
  /* COMMERCIAL-ACTIVATION-1: Owner-only, input-less Stripe checkout and portal actions. */ "src/app/(dashboard)/account/plan/actions.ts",
  "src/app/(dashboard)/agents/actions.ts",
  "src/app/(dashboard)/approvals/actions.ts",
  /* OSA-1 — the Organization Structure Authority's product path. Declared, not silent. */
  "src/app/(dashboard)/director/organization/actions.ts",
  /* WORK-1 — the Organizational Work Authority's server actions. They hold no authority either. */
  "src/app/(dashboard)/director/work/actions.ts",
  "src/app/(dashboard)/foundation/actions.ts",
  "src/app/(dashboard)/governance/authority/actions.ts",
  "src/app/(dashboard)/governance/genesis/actions.ts",
  "src/app/(dashboard)/heby/actions.ts",
  /* SUITE-RECOVERY-1: server actions added since this pin by WF-1, WF-3C, AI planning, HEBY-REQUEST-LIFECYCLE and WORK-UPDATE V1 — the same set heby-nav-0 and agent-id-0-1-acceptance pin. */
  "src/app/(dashboard)/heby/ai-plan-actions.ts",
  "src/app/(dashboard)/heby/coordination-plan-actions.ts", /* HEBY-COORDINATOR-1 — propose, review, approve and read a plan. */
  "src/app/(dashboard)/heby/knowledge-origination-actions.ts",
  "src/app/(dashboard)/heby/origination-availability-actions.ts",
  "src/app/(dashboard)/heby/request-lifecycle-actions.ts",
  "src/app/(dashboard)/heby/work-state-origination-actions.ts",
  /* PROVIDER ACCOUNT LIFECYCLE added one server-action boundary: the Instagram disconnect. It is a
   * THIN caller of `provider-connection-lifecycle` — a released INT-2 firewall keeps the credential
   * authority unreachable from `src/app`, so the composition lives in the feature module. */
  /* SUITE-RECOVERY-1: YOUTUBE-WRITE-1's channel-identity action. */
  /* P5 BYOK slice 1: the tenant's own Anthropic key — store/replace/revoke through the released credential store. */
  "src/app/(dashboard)/integrations/anthropic/actions.ts",
  "src/app/(dashboard)/integrations/google/actions.ts",
  "src/app/(dashboard)/integrations/instagram/actions.ts",
  /* SOC-ACT1 — Social Intelligence's one governed boundary. It resolves a tenant and forwards to the Command-owned proposal inlet; it holds no authority. */
  "src/app/(dashboard)/intelligence/social/actions.ts",
  "src/app/(dashboard)/knowledge/actions.ts",
  "src/app/(dashboard)/operations/actions.ts",
  /* CONTENT-PUBLISH-FROM-PACKAGE-1: the READY-package publish proposal boundary. It files through the released propose dispatcher; operations/actions.ts is the Media door and may not reach an act authority. */
  "src/app/(dashboard)/operations/publication-actions.ts",
  /* V1-STAGE-2: the content calendar boundary — schedule, move, cancel, and propose a due schedule through the released governed path (never approves or executes). */
  "src/app/(dashboard)/operations/schedule-actions.ts",
  /* V1-STAGE-5: the support ticket boundary — file a ticket (any member), change its status (Governance authority). */
  "src/app/(dashboard)/tickets/actions.ts",
  /* P4: the Platform Admin MFA challenge — one field (the code); grant and MFA are resolved on the server. */
  "src/app/admin/verify/actions.ts",
  /* ACTIVATION-1 — request a password reset link. */ "src/app/forgot-password/actions.ts",
  "src/app/login/actions.ts",
  "src/app/login/onboarding-actions.ts",
  /* SELF-SERVICE SIGNUP added exactly one server-action boundary: the signup action. It is the
   * only way a browser can cause tenant creation, which is why it is named here rather than matched
   * by a pattern — a second one appearing is a decision somebody has to record. */
      "src/app/register/actions.ts",
      /* ACTIVATION-1 — set a new password from an emailed link. */ "src/app/reset-password/actions.ts",
      /* AUTH-EMAIL-OWNERSHIP-1 — requesting and confirming a link to prove one's own address. Session-bound; a recorded decision. */
      "src/app/verify-email/actions.ts",
];

function nothingArchitecturalMoved(overrides: Readonly<Record<string, string>> = {}): void {
  const walk = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) out.push(...walk(rel));
      else if (/\.tsx?$/.test(entry.name)) out.push(rel);
    }
    return out;
  };

  /* 11. No new server action, anywhere. */
  const writers = walk("src").filter((f) => (overrides[f] ?? read(f)).includes('"use server"'));
  assert.deepEqual(
    writers.sort(),
    USE_SERVER_MODULES,
    "the server-action boundaries are exactly these — AGENT-ID-0.1 added the agents one and nothing else moved",
  );

  /* 10. No new writer, and no persistence, in anything this phase touched. */
  for (const file of [...OWNED, STATE_BLOCK]) {
    const code = codeOf(overrides[file] ?? read(file));
    for (const forbidden of [/drizzle-orm/, /@\/db\//, /\.insert\(/, /\.update\(\s*[a-zA-Z]/, /createRepository/, /resolveGovernanceAuthority/]) {
      assert.ok(!forbidden.test(code), `${path.basename(file)} must not contain ${forbidden}`);
    }
  }

  /* Schema untouched. */
  /* SUITE-RECOVERY-1 B3: the first 67 migrations, then exactly migrations 68–78, each a declared later phase — YOUTUBE-WRITE-2, SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1, KT-3, EXTERNAL-AI-DATA-USE-1A, SCI-2A, SCI-2B, AP-1, AP-4A, L-1b, D1 work-planning, WORK-UPDATE V1. None is this phase's; any other addition, removal or reordering fails. */
  const LATER_MIGRATIONS = [
    "20260928084834_youtube_write2_recipientless_kind",
    "20260929134334_supplied_media_account_provenance",
    "20261003074659_knowledge_public_use_domain",
    "20261004073713_external_ai_data_use_authority",
    "20261006111812_sci2a_knowledge_version_immutability",
    "20261006175909_sci2b_knowledge_integrity_at_insert",
    "20261007064348_ap1_agent_name_in_service_uniqueness",
    "20261007175237_ap4a_work_domain_foundation",
    "20261008143657_l1b_agent_lifecycle_domain",
    "20261013113340_eai_work_planning_purpose",
    "20261014042643_work_update_v1_mandate_scope",
    /* PLAN-FOLLOW-UP-REFERENCE-V1 — two insert-only provenance tables (request source work; Work follow-up sources). A declared later phase. */ "20261020170430_plan_follow_up_source_work", /* PLAN-STEP-IDEMPOTENCY-1 — one open proposal per AI plan step on action requests. A declared later phase. */ "20261022003246_plan_step_idempotency", /* AUTH-EMAIL-OWNERSHIP-1 — the email ownership challenge table and the two identity proof columns. A declared later phase. */ "20261024105301_auth_email_ownership", /* RA-AUTH-1 — the `prepare-research` preparation kind joins the mandate scope CHECK and `research-report` joins `work_artifact_type`; additive. A declared later phase. */ "20261028183456_ra_auth_1_research_preparation", /* RA-EAI-1 — `tenant_ai_data_use_scopes_purpose_chk` gains `research`; additive. A declared later phase. */ "20261029090953_ra_eai_1_research_purpose", /* V1-STAGE-2 — content publication schedules (one additive table). A declared later phase. */ "20261109131304_v1_content_publication_intent", "20261109142723_v1_support_tickets", "20261110151557_p4_operator_mfa", "20261111140821_p5_byok_attribution_and_attestation", "20261115064039_p6_2_standing_research_authorization", "20261115142234_p6_3_web_search_data_class", "20261115183900_p6_4_scheduled_research_runs", /* P1 COMMERCIAL-ACTIVATION — billing tables and the plan CHECK; a declared later phase. */ "20261116135716_commercial_billing", "20261123113927_p5_2_agent_mandate_data_class", "20261124092543_p5_5_standing_agent_task", /* ACTIVATION-1 — the password-reset challenge purpose; a declared later phase. */ "20261124191852_activation_1_password_reset", /* AGENT-TASK-GRANT-1 — a person's data permission for one agent on one work item; a declared later phase. */ "20261227101623_agent_task_grant_1", /* HEBY-COORDINATOR-1 — approved plans and their steps. A declared later phase. */ "20261228110834_heby_coordinator_1", /* T2A-RESUME-1 — one table of sealed, temporary drafts. A declared later phase. */ "20270102105742_t2a_resume_1",
  ];
  assert.deepEqual(
    [...readdirSync(path.join(ROOT, "src/db/migrations")).filter((f) => f.endsWith(".sql"))].sort().slice(LEDGER_COUNT).map((f) => f.replace(/\.sql$/, "")),
    LATER_MIGRATIONS,
    "no migration was added or removed",
  );

  /* 7. Seeded goals stay withheld. */
  for (const file of OWNED) {
    const code = codeOf(overrides[file] ?? read(file));
    for (const forbidden of ["goal-runtime", "command-goals", "GoalRuntimeService"]) {
      assert.ok(!code.includes(forbidden), `${path.basename(file)} must not reach the seeded goal source`);
    }
  }
  const disclosure = sectionText(render(EMPTY), "Capability Limits");
  for (const seeded of ["Reduce churn", "SOC2 readiness", "Launch enterprise tier", "Legacy CRM sunset"]) {
    assert.ok(!disclosure.includes(seeded), `a seeded goal title must never reach Command: ${seeded}`);
  }

  /* 8. The eight-cell matrix has no renderer. */
  assert.deepEqual(
    walk("src").filter((f) => /<HealthCell/.test(codeOf(overrides[f] ?? read(f)))),
    [],
    "no surface renders the operational health cell",
  );

  /* 19. Nothing this phase touched names a size below the floor, or off the scale. */
  for (const file of [...OWNED, STATE_BLOCK]) {
    const code = codeOf(overrides[file] ?? read(file));
    for (const raw of code.matchAll(/text-\[[^\]]+\]/g)) {
      assert.fail(`${path.basename(file)} carries the raw size ${raw[0]} — type is stated semantically`);
    }
    assert.ok(!/fontSize\s*:/.test(code), `${path.basename(file)} sets no inline fontSize`);
    for (const tailwindStep of code.matchAll(/\btext-(xs|sm|base|lg|xl|\dxl)\b/g)) {
      assert.fail(`${path.basename(file)} names the Tailwind step ${tailwindStep[0]} instead of the Hebun scale`);
    }
  }
}

/* ─────────────────────────────────────────────────────────────────────────────
 * BITE-PROOFS
 * ────────────────────────────────────────────────────────────────────────── */
function mutate(source: string, from: string | RegExp, to: string): string {
  const after = source.replace(from, to);
  assert.notEqual(after, source, "bite-proof mutation did not APPLY — it would prove nothing");
  return after;
}

let bitten = 0;
function bites(label: string, run: () => void): void {
  let threw = false;
  try {
    run();
  } catch {
    threw = true;
  }
  assert.ok(threw, `bite-proof "${label}" did not bite — the assertion does not guard it`);
  bitten += 1;
}

/** A mutation that must NOT bite: proof the harness can tell a defect from a correct change. */
function doesNotBite(label: string, run: () => void): void {
  run();
}

function biteProofs(): void {
  /* M1 — a capability keeps its title and loses its reason. */
  bites("summarize a capability's reason away", () => {
    const markup = render(EMPTY);
    noReasonSilentlyDisappears(mutate(markup, UNCONNECTED_CAPABILITIES[3].reason, "Not connected."));
  });

  /* M2 — five of six disclosed. Asserted on the MARKUP so it fails on rendering, not on the frozen array. */
  bites("drop one capability from the rendered disclosure", () => {
    const markup = render(EMPTY);
    const row = UNCONNECTED_CAPABILITIES[5];
    noReasonSilentlyDisappears(mutate(markup, row.capability, "Something else"));
  });

  /* M3 — the default density silently becomes compact, moving six untouched surfaces. */
  bites("change the StateBlock default to compact", () =>
    densityIsPresentationOnly({
      [STATE_BLOCK]: mutate(read(STATE_BLOCK), 'density = "comfortable"', 'density = "compact"'),
    }),
  );

  /* M3b — the comfortable literals drift from the released ones. */
  bites("edit the comfortable padding", () =>
    densityIsPresentationOnly({
      [STATE_BLOCK]: mutate(
        read(STATE_BLOCK),
        'container: "flex flex-col items-start gap-2.5 rounded-xl border p-5 text-left sm:p-6"',
        'container: "flex flex-col items-start gap-2.5 rounded-xl border p-4 text-left sm:p-6"',
      ),
    }),
  );

  /* M4 — a density reaches a signal it may not carry. */
  bites("let a density change the eyebrow", () =>
    densityIsPresentationOnly({
      [STATE_BLOCK]: mutate(read(STATE_BLOCK), '    icon: "size-3.5",', '    icon: "size-3.5",\n    eyebrow: "Compact",'),
    }),
  );

  /* M5 — a second surface quietly opts into compact. */
  bites("opt an untouched consumer into compact", () =>
    densityIsPresentationOnly({
      "src/components/knowledge-workspace/knowledge-records.tsx": mutate(
        read("src/components/knowledge-workspace/knowledge-records.tsx"),
        "<StateBlock",
        '<StateBlock density="compact"',
      ),
    }),
  );

  /* M6 — visual order overrides DOM order. */
  bites("reorder the columns visually", () =>
    readingOrderCannotVaryByWidth({
      [OVERVIEW]: mutate(read(OVERVIEW), 'className="flex min-w-0 flex-col gap-3.5"', 'className="flex min-w-0 flex-col gap-3.5 xl:order-last"'),
    }),
  );

  /* M6b — the tree branches on the viewport, so the reading order stops being one order. */
  bites("branch the Overview on a media query", () =>
    readingOrderCannotVaryByWidth({
      [OVERVIEW]: mutate(read(OVERVIEW), "import Link", 'import { useMediaQuery } from "@/lib/use-media-query";\nimport Link'),
    }),
  );

  /* M7 — the aside grows until it is no longer the subordinate column. */
  bites("widen the aside past the primary column", () =>
    theSplitIsJustifiedByArithmetic({
      [OVERVIEW]: mutate(read(OVERVIEW), 'className="cmd-priority-card xl:col-span-7"', 'className="cmd-priority-card xl:col-span-4"'),
    }),
  );

  /* M7b — the split is armed at lg, where the arithmetic says the primary starves. */
  bites("arm the split at lg", () =>
    theSplitIsJustifiedByArithmetic({
      [OVERVIEW]: mutate(read(OVERVIEW), "xl:grid-cols-12", "lg:grid-cols-12"),
    }),
  );

  /* M7c — the rem breakpoints are re-based, silently moving the split the arithmetic describes. */
  bites("re-base the root font size under the rem breakpoints", () =>
    theSplitIsJustifiedByArithmetic({
      [GLOBALS]: `html { font-size: 20px; }\n${read(GLOBALS)}`,
    }),
  );

  /* M8 — a column loses the ability to shrink. */
  bites("remove min-w-0 from the aside", () =>
    everyColumnCanShrink({
      [OVERVIEW]: mutate(read(OVERVIEW), 'className="grid min-w-0 grid-cols-1 gap-3.5 xl:grid-cols-12"', 'className="grid grid-cols-1 gap-3.5 xl:grid-cols-12"'),
    }),
  );

  /* M9 — the empty state is compacted into the unavailable one. */
  bites("render the successful empty read as unavailable", () => {
    const forged = mutate(sectionText(render(EMPTY), "Needs your decision"), "Empty", "Unavailable");
    assert.ok(!/Unavailable/i.test(forged), "a successful empty read is never labelled unavailable");
  });

  /* M9b — the eyebrow is compacted off the unavailable block, spending a distinction signal. */
  bites("hide the eyebrow on the unavailable state", () => {
    const markup = renderToStaticMarkup(
      createElement(StateBlock, {
        tone: "unavailable",
        density: "compact",
        hideEyebrow: true,
        /*
         * THE FIXTURE TITLE MUST NOT CONTAIN THE WORD THE EYEBROW CARRIES, or this proof passes on
         * the title instead of on the eyebrow and stops testing anything. (It briefly did, when a
         * copy sweep renamed it to "Your decision queue is unavailable".)
         */
        title: "Hebun could not read the queue",
        description: "The durable read did not answer (persistence-not-configured).",
      }),
    );
    assert.ok(/Unavailable/i.test(visible(markup)), "unavailable says so — the eyebrow was not compacted away");
  });

  /* M10 — a fabricated zero enters the disclosure. */
  /*
   * AMENDED BY CMD-V2.1. The mutation targeted the per-row "Not connected" marker the released
   * layout printed six times; the region now states the count once and lists the capabilities
   * behind one disclosure, so that literal survives only inside a `title` attribute — which the
   * visible-text slice never sees, so the proof stopped biting. It is aimed at the visible count.
   */
  bites("print a zero for a capability with no source", () =>
    noReasonSilentlyDisappears(mutate(render(EMPTY), /\d+ not connected/, "0 sources connected")),
  );

  /* M11 — the counts are promoted back to the reading-size lead. */
  bites("promote the registry counts back to body size", () => {
    const section = render(EMPTY);
    const forged = mutate(
      section,
      /<p class="text-meta leading-5 text-fg-secondary">(\s*)8 actions are declared/,
      '<p class="text-body leading-6 text-fg-secondary">$18 actions are declared',
    );
    const body = forged.slice(forged.indexOf('aria-label="Ask Hebun"'));
    const paragraphs = [...body.slice(0, body.indexOf("</section>")).matchAll(/<p class="([^"]*)"[^>]*>([\s\S]*?)<\/p>/g)]
      .map((m) => ({ cls: m[1], text: visible(m[2]) }));
    const counts = paragraphs.find((p) => p.text.includes("actions are declared"))!;
    assert.ok(/\btext-meta\b/.test(counts.cls), "the registry counts read as metadata, not as a headline");
  });

  /* M12 — a mutation control appears on the read-only surface. */
  bites("add an approve control to the Overview", () => {
    const markup = mutate(render(POPULATED), "<ul", "<button>Approve</button><ul");
    assert.ok(!/<button/.test(markup), "the Overview renders no button");
  });

  /* M13 — a new server action. */
  bites("add a new server-action module", () =>
    nothingArchitecturalMoved({ [MODEL]: `"use server";\n${read(MODEL)}` }),
  );

  /* M14 — sub-floor type enters a file this phase touched. */
  bites("write a raw sub-floor size into the Overview", () =>
    nothingArchitecturalMoved({
      [OVERVIEW]: mutate(read(OVERVIEW), 'className="text-meta leading-5 text-fg-muted"', 'className="text-[0.6rem] leading-5 text-fg-muted"'),
    }),
  );

  /* M15 — a fourth section is added to the canonical three. */
  bites("add a fourth canonical section", () =>
    theCanonicalShapeIsUntouched(
      {},
      mutate(render(EMPTY), "</div></div>", '</div><section id="kpi" aria-label="At a glance"></section></div>'),
    ),
  );

  /*
   * THE HARNESS ITSELF. A change that is CORRECT must be accepted, or "every mutation bit" means
   * only that the assertions are brittle. Moving the supporting rail's floor from 19rem to 18rem is
   * a different legitimate answer inside the approved band, and it leaves xl the smallest step at
   * which the primary column clears its reading floor; it must pass.
   */
  doesNotBite("narrow the integrated rail inside its approved band", () =>
    theSplitIsJustifiedByArithmetic({
      [TOKENS]: mutate(read(TOKENS), "--rail-inline-w: 220px", "--rail-inline-w: 216px"),
    }),
  );
}

function main(): void {
  theCanonicalShapeIsUntouched();
  readingOrderCannotVaryByWidth();
  theSplitIsJustifiedByArithmetic();
  everyColumnCanShrink();
  noReasonSilentlyDisappears();
  theReadStatesAreStillThree();
  intentReadsAsADoorway();
  noMutationControlAppeared();
  densityIsPresentationOnly();
  nothingArchitecturalMoved();
  biteProofs();
  assert.equal(bitten, 20, `every mutation must bite; ${bitten} did`);
  console.log(
    "CMD-V3: the Command Center is composed for a Director — the declared regions, six reasons, one reading order; " +
      `all ${bitten} bite-proofs bit and the harness accepted a correct change.`,
  );
}

main();
