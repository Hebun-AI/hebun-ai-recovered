/*
 * HW3 — what the two surfaces actually render: the strengthened presence, the Context/Authority
 * composition, the conversation-growth transition, the long-thread working surface, and the Quick
 * Panel's shared-but-distinct visual language.
 *
 * The HW2 visual reference contained a full telemetry dashboard (Memory 98%, Reasoning 96%,
 * Organization 94%, Research 92%, System Health Excellent, Online, Listening, event/approval
 * counts). None of it has an authoritative Hebun source, so none of it may appear on EITHER
 * surface. Those bans are re-proven here against the new surface as well.
 *
 * renderToStaticMarkup only. No browser, no network, no database.
 */
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { HebyWorkspace, type HebyWorkspaceProps } from "../../src/components/layout/heby/heby-workspace";
import { HebyQuickPanel, type HebyQuickPanelProps } from "../../src/components/layout/heby/heby-quick-panel";
import { HebyVisualizer, type HebyPresenceState } from "../../src/components/layout/heby/heby-visualizer";
import type { HebyTurnView } from "../../src/components/layout/heby/heby-turns";
import { resolveHebyComposition, HEBY_EMERGING_TURN_LIMIT } from "../../src/features/heby-surface";

const NOOP = () => {};

const RICH_TURN: HebyTurnView = {
  key: "h",
  role: "heby",
  content: "HEBY_ANSWER_TEXT",
  durable: true,
  provenance: { label: "Provider disabled by Director — answered deterministically", tone: "muted" },
  evidence: [{ sourceClass: "operations", recordRef: "op-1" }],
  limitations: ["It executes nothing."],
};
const USER_TURN: HebyTurnView = { key: "u", role: "user", content: "USER_QUESTION_TEXT", durable: true };

/** A realistic long conversation: 10 exchanges. */
function longThread(): HebyTurnView[] {
  const turns: HebyTurnView[] = [];
  for (let i = 0; i < 10; i++) {
    turns.push({ key: `u${i}`, role: "user", content: `QUESTION_${i}`, durable: true });
    turns.push({ key: `h${i}`, role: "heby", content: `ANSWER_${i}`, durable: true, provenance: { label: "Deterministic", tone: "muted" } });
  }
  return turns;
}

function workspace(overrides: Partial<HebyWorkspaceProps>): string {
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
    returnLabel: "Operations",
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

function panel(overrides: Partial<HebyQuickPanelProps>): string {
  const props: HebyQuickPanelProps = {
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
  return renderToStaticMarkup(createElement(HebyQuickPanel, props));
}

function visualizer(state: HebyPresenceState): string {
  return renderToStaticMarkup(createElement(HebyVisualizer, { state }));
}

/** Visible copy only — attributes and utility classes are not what the operator reads. */
const textOf = (html: string) => html.replace(/<[^>]*>/g, " ");

/** Every fabricated readout from the visual reference. Matched on VISIBLE TEXT. */
const BANNED_TELEMETRY: readonly RegExp[] = [
  /\bMemory\b/i, /\bReasoning\b/i, /\bOrganization\b/i, /\bResearch\b/i, /System Health/i,
  /\bExcellent\b/i, /\bOnline\b/i, /\bSynced\b/i, /\bScanning\b/i, /\bHEBY ACTIVE\b/i,
  /\bLive\b/i, /\bUpdated \d/i, /\b\d+\s*new\b/i, /\b\d+\s*pending\b/i, /\b\d{1,3}\s?%/,
];
/*
 * VOICE V1 NARROWED THIS BAN — deliberately, and only this far.
 *
 * Written when Heby had no voice capability, this banned the WORDS outright. Voice V1 implements a
 * real microphone, a real measured amplitude and a real recognizer, so an absolute ban would now
 * prove the product does not do something it does. The surviving invariant is asserted instead:
 *
 *   a surface rendered WITHOUT a voice runtime makes NO audio claim, and no presence state other
 *   than a genuinely-live one may say "listening" or "speaking".
 *
 * Matched on visible copy and on the accessible name, not on every byte of markup:
 * `data-heby-audio="0"` is a measured value of zero, not a claim. Full proofs: tests/voice-v1/.
 */
const AUDIO_CLAIM = /listening|speaking|microphone|voice|wake ?word|hey heby|audio|speech|transcri/i;
const AUDIO_LABEL = /aria-label="[^"]*(listening|speaking|microphone|voice|audio|speech)/i;
const claimsAudio = (html: string) => AUDIO_CLAIM.test(textOf(html)) || AUDIO_LABEL.test(html);

function main(): void {
  /* ── 18 + 19. Truthful presence states survive the strengthening ─────────── */
  {
    const idle = visualizer("idle");
    const composing = visualizer("composing");
    const responding = visualizer("responding");
    const unavailable = visualizer("unavailable");

    assert.ok(idle.includes("Ready"));
    assert.ok(composing.includes("Waiting for your message"));
    assert.ok(responding.includes("Working on your question"));
    assert.ok(unavailable.includes("Not available right now"));
    for (const [name, html] of Object.entries({ idle, composing, responding, unavailable })) {
      assert.ok(html.includes(`data-heby-presence="${name}"`), `${name} is addressable`);
      assert.ok(!claimsAudio(html), `${name} makes no audio/voice claim`);
    }

    // Motion exists ONLY while a request is genuinely in flight.
    assert.ok(responding.includes("motion-safe:animate-pulse"));
    for (const html of [idle, composing, unavailable]) assert.ok(!/animate-|\[animation:/.test(html));

    // 19. `unavailable` is visually INACTIVE.
    assert.ok(!unavailable.includes("text-(--heby-presence)"), "unavailable drops the live accent");
    assert.ok(unavailable.includes("text-fg-muted"), "and is muted, at a readable contrast");
  }

  /* ── EXPERIENCE-2-F2A: one small mark, deterministic, with no visual tricks ─ */
  {
    const mark = visualizer("idle");
    const source = readFileSync("src/components/layout/heby/heby-visualizer.tsx", "utf8");
    assert.ok(!/<circle|<ellipse|<filter|Gradient/.test(mark), "no particle field, orbit or glow");
    assert.ok(!/blur-|backdrop-blur|drop-shadow-|mix-blend/.test(mark), "no blur or blend tricks");
    assert.ok(!source.includes("Math.random("), "no randomness masquerading as activity");
    assert.ok(!/Date\.now|new Date\(/.test(source), "no time-derived geometry");
    assert.equal(visualizer("idle"), visualizer("idle"), "the markup is stable");
  }

  /* ── 20. Reduced motion is preserved, in every state ─────────────────────── */
  {
    for (const state of ["idle", "composing", "responding", "unavailable"] as const) {
      assert.ok(!/(?<!motion-safe:)animate-|\[animation:/.test(visualizer(state)), `unguarded animation in ${state}`);
    }
    for (const html of [workspace({ turns: [RICH_TURN] }), panel({ turns: [RICH_TURN] })]) {
      for (const match of html.matchAll(/[\s"']([a-z-]*:)*\[animation:/g)) {
        assert.ok(match[0].includes("motion-safe:"), `unguarded animation on a Heby surface: ${match[0]}`);
      }
    }
  }

  /* ── The REAL context and authority labels stay on screen, with nothing fabricated beside them ─ */
  {
    const hero = workspace({ contextLabel: "Operations", authorityLabel: "Advisory only" });
    assert.ok(textOf(hero).includes("Operations · Advisory only"), "both REAL labels are present");
    for (const banned of BANNED_TELEMETRY) {
      assert.ok(!banned.test(textOf(hero)), `fabricated readout near the state: ${banned}`);
    }
  }

  /* ── 26. The conversation-growth transition, driven by REAL state ────────── */
  {
    // The pure decision first.
    assert.equal(resolveHebyComposition({ turnCount: 0, pending: null, asking: false }), "hero");
    assert.equal(resolveHebyComposition({ turnCount: 0, pending: "a question", asking: true }), "emerging");
    assert.equal(resolveHebyComposition({ turnCount: HEBY_EMERGING_TURN_LIMIT, pending: null, asking: false }), "emerging");
    assert.equal(resolveHebyComposition({ turnCount: HEBY_EMERGING_TURN_LIMIT + 1, pending: null, asking: false }), "conversation");
    assert.equal(resolveHebyComposition({ turnCount: 20, pending: null, asking: false }), "conversation");

    // Then the rendered consequence: invitation first, then the conversation.
    const hero = workspace({});
    assert.ok(hero.includes('data-heby-mode="hero"'));
    assert.ok(hero.includes("What should we work on today?"), "the hero states the invitation");

    const emerging = workspace({ turns: [USER_TURN, RICH_TURN] });
    assert.ok(emerging.includes('data-heby-mode="emerging"'), "one exchange leaves hero mode");
    assert.ok(!emerging.includes("What should we work on today?"), "and the invitation goes with it");

    assert.ok(workspace({ turns: longThread() }).includes('data-heby-mode="conversation"'), "a grown thread is conversation-first");
  }

  /* ── 15/25/27/28 on a LONG conversation: the working surface stays usable ── */
  {
    const html = workspace({
      turns: longThread(),
      facts: { evidenceCount: 3, latestProvenance: { label: "Deterministic — model not used", tone: "muted" } },
      composerValue: "still typing",
      presence: "composing",
    });
    // 25. Every turn renders, in order, with roles distinguished structurally.
    assert.ok(html.indexOf("QUESTION_0") < html.indexOf("ANSWER_0"), "chronological order preserved");
    assert.ok(html.indexOf("ANSWER_0") < html.indexOf("QUESTION_9"), "the whole thread is present");
    assert.ok(html.includes('data-heby-role="user"') && html.includes('data-heby-role="heby"'), "roles stay distinct");
    assert.ok(html.includes('aria-label="Conversation"'), "the conversation owns the space");
    // 27. The composer is still there, still labelled, still describes its keyboard semantics.
    assert.ok(html.includes('aria-label="Message Heby"') && html.includes('aria-label="Send"'), "composer available");
    assert.ok(html.includes("Enter to send, Shift+Enter for a new line"), "keyboard semantics discoverable");
    // The scroll region is the transcript only: header and composer never scroll away.
    assert.ok(html.includes("overflow-y-auto"), "the transcript scrolls");
    assert.ok(html.includes("h-[calc(100dvh-var(--topbar-h))]"), "the surface itself does not grow the page");
    // 28. Peripheral truth stays visible during a long thread.
    assert.ok(textOf(html).includes("3 evidence references"), "the real evidence count is still shown");
    assert.ok(textOf(html).includes("Deterministic — model not used"), "the real provenance is still shown");
    /*
     * NARROWED, NOT DROPPED. "it never executes" was falsified by RUNG 1 for `record-work`; the
     * advisory boundary this surface must still state is the permanent half — Heby never authorizes.
     */
    assert.ok(html.includes("never authorizes"), "the advisory boundary is still stated");
    // And nothing fabricated crept in with the length.
    for (const banned of BANNED_TELEMETRY) assert.ok(!banned.test(textOf(html)), `banned readout: ${banned}`);
  }

  /* ── The way out of the Full Workspace is explicit ───────────────────────── */
  {
    const html = workspace({ returnLabel: "Operations" });
    assert.ok(html.includes("Back to Operations"), "an explicit return control names its destination");
    assert.ok(html.includes("New conversation"), "New Conversation is still there");
    // The Full Workspace is a surface, not a modal.
    assert.ok(!html.includes('role="dialog"'), "the workspace is not a dialog");
  }

  /* ── 17/25/28. THE QUICK PANEL: same Heby, different job ─────────────────── */
  {
    const empty = panel({ suggestions: ["What should I pay attention to in operations right now?"] });
    // It is a genuine overlay surface, closable, and labelled for assistive technology.
    assert.ok(empty.includes('role="dialog"') && empty.includes('aria-label="Heby"'), "the panel is an addressable dialog");
    assert.ok(empty.includes('aria-label="Close Heby panel"'), "an obvious close control exists");
    assert.ok(empty.includes('data-heby-surface="quick-panel"'), "the surface names itself");
    // SHARED language: the same token scope, the same composer, the same identity mark.
    assert.ok(empty.includes("heby-surface"), "it inherits the Heby token scope");
    assert.ok(empty.includes('aria-label="Message Heby"'), "the same composer");
    assert.ok(empty.includes("Enter to send, Shift+Enter for a new line"), "the same keyboard semantics");
    assert.ok(empty.includes("never authorizes"), "the same advisory boundary");
    assert.ok(empty.includes('data-heby-presence="idle"'), "a compact presence identity");
    // DIFFERENT job: it does NOT squeeze the immersive hero composition into a panel.
    assert.ok(!empty.includes("heby-workspace"), "it is not the Full Workspace");
    assert.ok(!empty.includes("What should we work on today?"), "no hero invitation");
    assert.ok(!empty.includes("Context</span>") && !empty.includes("Authority</span>"), "no hero peripheral rail");
    // It keeps the current workspace visible: it is a side overlay, not a full takeover.
    assert.ok(empty.includes("sm:w-[27rem]"), "a right-hand overlay on desktop");
    assert.ok(empty.includes("top-(--topbar-h)"), "it sits below the control that opened it");
    assert.ok(empty.includes("left-0"), "and becomes a full-width sheet on mobile");

    // 25 + 28. The SAME conversation rendering, provenance, evidence and limitations.
    const withThread = panel({
      turns: [USER_TURN, RICH_TURN],
      facts: { evidenceCount: 1, latestProvenance: { label: "Deterministic — model not used", tone: "muted" } },
    });
    assert.ok(withThread.indexOf("USER_QUESTION_TEXT") < withThread.indexOf("HEBY_ANSWER_TEXT"), "chronological");
    assert.ok(withThread.includes('data-heby-role="user"') && withThread.includes('data-heby-role="heby"'), "roles distinct");
    assert.ok(withThread.includes("Provider disabled by Director"), "provenance preserved");
    assert.ok(withThread.includes("Evidence (1)") && withThread.includes("operations · op-1"), "evidence preserved");
    assert.ok(withThread.includes("What this answer is"), "limitations preserved");
    assert.ok(textOf(withThread).includes("1 evidence reference"), "peripheral truth preserved");

    // 24. No fabricated telemetry, no audio claim, no second navigation — on this surface either.
    for (const html of [empty, withThread, panel({ presence: "unavailable", notice: { tone: "warn", text: "Sign in to ask Heby a question." } })]) {
      const text = textOf(html);
      for (const banned of BANNED_TELEMETRY) assert.ok(!banned.test(text), `panel leaked a fabricated readout: ${banned}`);
      // Rendered with NO voice runtime attached, which is the case this proof is about.
      assert.ok(!claimsAudio(html), "without a voice runtime the panel has no audio affordance");
      assert.ok(!html.includes("data-heby-voice-mic"), "no microphone control appears without a runtime");
      assert.ok(!/<nav/i.test(html), "the panel ships no navigation of its own");
      assert.ok(!/sk-[a-z0-9-]{6,}/i.test(html) && !html.includes("tenantId"), "no secret or tenant id in markup");
    }
  }

  console.log("hw3 dual-surface render + visual truth passed");
}

main();
