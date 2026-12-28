/*
 * EXPERIENCE-2-F2A — the Heby chat layout: history on the left, conversation in the middle, waiting
 * decisions on the right; both side panels are native <dialog> layers on narrow screens.
 *
 * The repository has no DOM runtime, so Escape, focus return and touch sizes are measured in the
 * browser (closure record). What markup and source can prove is proven here.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HebyWorkspace, type HebyWorkspaceProps } from "../../src/components/layout/heby/heby-workspace";
import { HebyVisualizer } from "../../src/components/layout/heby/heby-visualizer";
import { toStreamItems } from "../../src/features/heby-stream/activity-stream";

const read = (path: string) => readFileSync(path, "utf8");
const codeOf = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
const NOOP = () => {};

function render(overrides: Partial<HebyWorkspaceProps> = {}): string {
  return renderToStaticMarkup(
    createElement(HebyWorkspace, {
      contextLabel: "Operations", authorityLabel: "Advisory only", turns: [], pending: null, asking: false,
      busy: false, presence: "idle", notice: null, commandOutput: null, facts: {}, composerValue: "",
      suggestions: [], paletteItems: [], paletteIndex: 0, returnLabel: "Command", onClose: NOOP,
      onComposerChange: NOOP, onSubmit: NOOP, onNewConversation: NOOP, onSuggestion: NOOP, onPaletteMove: NOOP,
      onPaletteSelect: NOOP, onPaletteClose: NOOP, onDismissCommandOutput: NOOP,
      ...overrides,
    }),
  );
}
const tagWith = (html: string, marker: string) => new RegExp(`<button[^>]*${marker}[^>]*>`).exec(html)?.[0] ?? "";
const ROW = {
  requestId: "r1", actionKind: "record-work", targetLabel: "Acme", targetRef: null,
  expectedEffect: "Would record one item.", proposedAt: "2026-08-19T17:05:41.000Z",
};

let failures = 0;
function test(name: string, fn: () => void): void {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    failures++;
    console.error(`FAIL ${name}\n  ${(error as Error).message}`);
  }
}

test("each side panel has a desktop toggle that announces its state and a narrow-screen dialog opener", () => {
  const html = render({ history: () => "HISTORY", stream: { status: "empty" }, pendingCount: 0 });
  for (const panel of ["history", "decisions"]) {
    const toggle = tagWith(html, `data-heby-toggle="${panel}"`);
    assert.match(toggle, /aria-expanded="true"/, `${panel}: open by default and says so`);
    assert.match(toggle, new RegExp(`aria-controls="heby-${panel}"`));
    assert.ok(html.includes(`id="heby-${panel}"`), `${panel}: the controlled region exists`);
    const opener = tagWith(html, `data-heby-open="${panel}"`);
    assert.match(opener, /aria-haspopup="dialog"/, `${panel}: narrow screens open a dialog`);
    assert.match(opener, /size-11|min-h-11/, `${panel}: a 44px touch target`);
  }
  assert.ok(html.includes("HISTORY"));
});

test("both layers are the shared native dialog, so Escape and focus return are the browser's", () => {
  const src = codeOf(read("src/components/layout/heby/heby-workspace.tsx"));
  assert.match(src, /import \{ Drawer \} from "@\/components\/ui\/modal"/);
  assert.equal((src.match(/<Drawer\b/g) ?? []).length, 2);
  assert.ok(!/keydown/i.test(src), "no second Escape handler");
});

test("a surface given no history or no stream shows no control for it", () => {
  const html = render();
  assert.ok(!/data-heby-toggle|data-heby-open/.test(html));
});

test("the message area is fully legible and usable at rest", () => {
  const html = render();
  assert.ok(html.includes('aria-label="Message Heby"'));
  assert.ok(!/(?<!disabled:)\bopacity-\d+/.test(html.slice(html.indexOf("data-heby-dock-zone"))), "nothing on the dock is faded");
  assert.ok(!html.includes('data-heby-dock="resting"'));
  assert.ok(!existsSync("src/features/heby-surface/canvas-mode.ts"), "the hover-to-reveal rule is gone");
  assert.match(/<textarea[^>]*>/.exec(html)?.[0] ?? "", /text-base/, "16px on phones, so the browser does not zoom in");
});

test("the moving orb, horizon and particle layers are gone; the state is words and one small mark", () => {
  const css = read("src/app/globals.css");
  for (const gone of ["heby-floor", "heby-horizon", "heby-aurora", "heby-origin", "heby-ascent", "heby-node", "heby-orbit", "heby-ripple", "heby-breathe", "heby-canvas", "heby-hero-room"]) {
    assert.ok(!new RegExp(`(?<!cmd-)${gone}`).test(css), `${gone} left the stylesheet`);
    assert.ok(!render().includes(gone), `${gone} left the markup`);
  }
  for (const [state, words] of [["idle", "Ready"], ["responding", "Working on your question"], ["listening", "Listening"], ["unavailable", "Not available right now"]] as const) {
    const html = render({ presence: state });
    assert.ok(html.includes(words), `${state} is written out`);
    assert.ok(html.includes(`data-heby-presence="${state}"`));
  }
  assert.ok((renderToStaticMarkup(createElement(HebyVisualizer, { state: "idle" })).match(/<circle|<path/g) ?? []).length < 5);
});

test("the decisions panel uses the word the menu uses, and one exact count", () => {
  const items = toStreamItems([ROW]);
  const html = render({ stream: { status: "items", items }, pendingCount: 63 });
  assert.ok(!html.includes("Hebun Akışı"));
  /* On a small laptop the header may drop these words, so the name must not depend on them. */
  assert.match(html, /<button[^>]*aria-label="Back to [^"]+"[^>]*>(?:(?!<\/button>)[\s\S])*data-heby-words/);
  assert.ok(html.includes(">Decisions<"));
  assert.match(tagWith(html, 'data-heby-toggle="decisions"'), /aria-label="Decisions, 63 waiting"/);
  assert.ok(html.includes("data-heby-stream-more"), "a list shorter than the count says so");
  assert.ok(!render({ stream: { status: "items", items }, pendingCount: 1 }).includes("data-heby-stream-more"));
  assert.ok(!render({ stream: { status: "items", items }, pendingCount: null }).includes("data-heby-stream-more"), "a short list is whole");
  /* Unknown is never drawn as zero, and a failed read says so in words even with the panel closed. */
  assert.match(tagWith(render({ stream: { status: "items", items }, pendingCount: null }), 'data-heby-toggle="decisions"'), /aria-label="Decisions"/);
  const failed = render({ stream: { status: "unavailable", reason: "read-failed" }, pendingCount: null });
  assert.match(tagWith(failed, 'data-heby-toggle="decisions"'), /aria-label="Decisions, could not be read"/);
  assert.ok(failed.includes("Not read"));
});

test("menu, home, chat and decisions take the count from the one uncapped reader", () => {
  for (const page of ["home", "heby", "approvals"]) {
    const src = codeOf(read(`src/app/(dashboard)/${page}/page.tsx`));
    assert.ok(src.includes("readAwaitingDecisionAggregate(tenant)"), `${page} reads the aggregate`);
    assert.ok(src.includes("<PublishPendingDecisions"), `${page} hands its number to the menu`);
  }
  const layout = codeOf(read("src/app/(dashboard)/layout.tsx"));
  assert.ok(layout.includes("readAwaitingDecisionAggregate(result.tenantContext)"), "the menu's first number is the same read");
  assert.ok(codeOf(read("src/components/layout/shell-nav.tsx")).includes("usePendingDecisions()"));
  /* A new server read replaces the held number, so a switch of organization never keeps the old one. */
  assert.match(codeOf(read("src/components/layout/pending-decisions.tsx")), /if \(seen !== initial\) \{\s*setSeen\(initial\);\s*setCount\(initial\.count\);/);
  assert.ok(codeOf(read("src/app/(dashboard)/layout.tsx")).includes("pendingDecisions={{ count: pendingDecisions }}"));
  /* That read must not bring an earlier conversation back: the link is read once, the router knows the address. */
  const hook = codeOf(read("src/components/layout/heby/use-heby-conversation.ts"));
  assert.ok(hook.includes("({ id: requestedConversationId, context: contextRoute })") && hook.includes("if (link && link.context !== contextRoute) setLink(null);") && hook.includes("[contextRoute, openedWith, workspace, selection]"));
  assert.ok(!hook.includes("window.history.state"));
  /* Filing from the chat reads the number again. */
  for (const file of ["heby-origination-affordance.tsx", "heby-work-state-affordance.tsx", "use-heby-conversation.ts"]) {
    assert.ok(codeOf(read(`src/components/layout/heby/${file}`)).includes("refreshDecisions();"), file);
  }
});

test("the empty chat offers its real prompts as controls", () => {
  const html = render({ suggestions: ["What changed?"] });
  assert.match(html, /<button[^>]*>What changed\?/);
  assert.ok(!render({ suggestions: ["What changed?"], pending: "q", asking: true }).includes("What changed?"));
});

/*
 * TEST-2, 2026-12-28 — a proposed plan taller than the screen could not be scrolled, so its last task and its buttons were
 * out of reach. The workspace has a fixed height and clips, so what the person brought must shrink and scroll by itself.
 */
test("what the person brought scrolls inside the fixed-height workspace, and never takes the whole chat", () => {
  const box = (html: string) => /<div data-heby-selection="" class="([^"]*)"/.exec(html)?.[1].split(" ") ?? [];
  const empty = box(render({ selection: "PLAN" }));
  assert.ok(empty.includes("overflow-y-auto") && empty.includes("min-h-0"), "it scrolls");
  assert.ok(!empty.includes("shrink-0") && !empty.includes("overflow-hidden"), "it may shrink and is not clipped");
  assert.ok(!empty.includes("max-h-1/2"));
  assert.ok(box(render({ selection: "PLAN", pending: "q", asking: true })).includes("max-h-1/2"), "an answer keeps half of the room");
  assert.ok(!render().includes("data-heby-selection"));
});

if (failures) process.exit(1);
