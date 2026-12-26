/*
 * TD-10 — when a message mentions a plan, the PERSON chooses. The composer
 * shows the choice; the hook starts nothing until it is made and never loses the message.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Module from "node:module";
import path from "node:path";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HebyComposer, type HebyComposerProps } from "../../src/components/layout/heby/heby-composer";

const ROOT = path.resolve(__dirname, "../..");
const code = (f: string) => readFileSync(path.join(ROOT, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const noop = () => {};

/* ═══ 1. THE COMPOSER RENDERS THE CHOICES AS REAL BUTTONS ═══ */
const base = {
  density: "workspace", autoFocus: false, composerValue: "my message", asking: false, notice: null, facts: {},
  paletteItems: [], paletteIndex: 0,
  commandOutput: { command: "Your message", title: "Answer in chat, or prepare a plan?", lines: ["x"], tone: "info", provenance: "p" },
  onComposerChange: noop, onSubmit: noop, onPaletteMove: noop, onPaletteSelect: noop, onPaletteClose: noop, onDismissCommandOutput: noop,
} as unknown as HebyComposerProps;
const render = (over: Partial<HebyComposerProps>) => renderToStaticMarkup(React.createElement(HebyComposer, { ...base, ...over }));
const buttons = (html: string) => [...(html.match(/data-heby-output-choices[\s\S]*?<\/div>/)?.[0] ?? "").matchAll(/<button[^>]*>([^<]*)<\/button>/g)];
const choices = [{ label: "Answer in chat", onSelect: noop }, { label: "Prepare a plan", onSelect: noop }];
assert.deepEqual(buttons(render({ outputChoices: choices })).map((m) => m[1]), ["Answer in chat", "Prepare a plan"]);
assert.ok(buttons(render({ outputChoices: choices })).every((m) => m[0].includes('type="button"')), "none of them submits the form");
assert.ok(buttons(render({ outputChoices: choices, asking: true })).every((m) => /\sdisabled=""/.test(m[0])), "no second request while one runs");
assert.ok(!render({}).includes("data-heby-output-choices"), "a slash command's result offers none");
for (const f of ["heby-workspace.tsx", "heby-quick-panel.tsx"]) {
  assert.match(code(`src/components/layout/heby/${f}`), /outputChoices=\{props\.outputChoices\}/, `${f} passes the choices on`);
}
console.log("ok 1 composer: the choices are buttons, disabled while a request runs");

/* ═══ 2. UNCERTAIN MEANS NOTHING RAN ═══ */
const HOOK = code("src/components/layout/heby/use-heby-conversation.ts");
const submit = HOOK.slice(HOOK.indexOf("async function submitInput("), HOOK.indexOf("const outputChoices"));
const askAt = submit.indexOf('if (intent === "ask")');
assert.ok(askAt > 0, "the uncertain case has its own branch");
/* The whole branch is one local state update and a return: without the return the message would go on to the model. */
const askBranch = submit.slice(askAt).match(/^if \(intent === "ask"\) \{\s*patch\(\{[^;]*\}\);\s*return;\s*\}/)?.[0];
assert.ok(askBranch, "the uncertain case only updates the screen and returns");
assert.match(askBranch, /composer: typed/, "the message stays in the composer");
for (const started of ["await askHebyAction(", "await planWithAiAction(", "await runHebyReadCommandAction("]) {
  const at = submit.indexOf(started);
  assert.ok(at > askAt, `${started} is only reachable after the uncertain case returned`);
}
console.log("ok 2 uncertain: no read, no model call, the message is kept");

/* ═══ 3. THE CHOICE IS FOLLOWED AS MADE ═══ */
assert.match(submit, /chosen === "chat" \? "none"\s+: chosen === undefined \? recognizePlanIntent\(parsed\.prompt\)\s+: planRouteOf\(parsed\.prompt\) === "work-domain" \? "work-domain"\s+: chosen;/);
assert.match(HOOK, /onSelect: \(\) => void submitInput\(routed\.text, "chat"\)/, "chat re-submits the person's own message");
assert.match(HOOK, /onSelect: \(\) => void submitInput\(routed\.text, "plan"\)/, "so does the plan");
assert.equal((HOOK.match(/void submitInput\([^)]*"(?:chat|plan|ai-plan)"\)/g) ?? []).length, 3, "nothing else makes the choice");
console.log("ok 3 choice: only a click makes it, and it is followed as made");

/*
 * ═══ 4. THE REAL HOOK, RUN: no route loses the message, and only a click starts a request ═══
 *
 * The hook runs under a minimal dispatcher (state only, no DOM) with its server actions stubbed. The
 * first message is a list under the request, which is the message that was misrouted.
 */
const calls: string[] = [];
const answers: Record<string, (input: { prompt?: string }) => unknown> = {};
const actions = new Proxy({}, {
  get: (_, name: string) => name === "__esModule" ? true : async (input: { prompt?: string }) => {
    calls.push(name);
    if (!answers[name]) throw new Error("down");
    return answers[name](input);
  },
});
const loader = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown };
const load = loader._load;
loader._load = (request, ...rest) => (/actions$/.test(request) ? actions : load(request, ...rest));

async function behaviour(): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- must load after the action stubs are in place
  const { useHebyConversation } = require("../../src/components/layout/heby/use-heby-conversation") as typeof import("../../src/components/layout/heby/use-heby-conversation");
  const internals = (React as unknown as Record<string, { H: unknown }>).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE!;
  (globalThis as { window?: unknown }).window = { localStorage: { getItem: () => null, setItem: noop }, history: { replaceState: noop }, location: { href: "http://x/" } };
  const surface = () => {
    const cells: unknown[] = [];
    let at = 0;
    const cell = (first: () => unknown) => { const k = at++; if (!(k in cells)) cells[k] = first(); return k; };
    const dispatcher = {
      useState: (first: unknown) => {
        const k = cell(() => (typeof first === "function" ? (first as () => unknown)() : first));
        return [cells[k], (next: unknown) => { cells[k] = typeof next === "function" ? (next as (v: unknown) => unknown)(cells[k]) : next; }];
      },
      useRef: (first: unknown) => cells[cell(() => ({ current: first }))],
      useEffect: noop,
      useCallback: (fn: unknown) => fn,
      useMemo: (fn: () => unknown) => fn(),
      useContext: (context: { _currentValue: unknown }) => context._currentValue,
    };
    return () => {
      at = 0;
      const previous = internals.H;
      internals.H = dispatcher;
      try {
        return useHebyConversation({ contextRoute: "/c", contextLabel: "c", surface: "full-workspace", capabilityView: {} } as never);
      } finally {
        internals.H = previous;
      }
    };
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
  const MIXED = "Prepare an action plan for the Engineering department:\n- the build is red\n- two items are waiting";
  const PLAIN = "Prepare an action plan for the Engineering department.";
  const send = async (view: ReturnType<typeof surface>, text: string) => { view().onComposerChange(text); view().onSubmit(); await settle(); };
  const pick = async (view: ReturnType<typeof surface>, label: string) => {
    const choice = view().outputChoices.find((c) => c.label === label);
    assert.ok(choice, `offered: ${label}`);
    choice.onSelect();
    await settle();
  };

  /* Uncertain: asked, nothing called, the text still in the composer. */
  let view = surface();
  await send(view, MIXED);
  assert.deepEqual(calls, [], "no server action before the person chooses");
  assert.equal(view().composerValue, MIXED);
  assert.deepEqual(view().outputChoices.map((c) => c.label), ["Answer in chat", "Prepare a plan", "Prepare a plan with AI"]);
  view().onComposerChange(`${MIXED}!`);
  assert.deepEqual([view().commandOutput, view().outputChoices], [null, []], "editing the message withdraws the question");

  /* Chat chosen, and it fails: the message is back. */
  view = surface();
  await send(view, MIXED);
  await pick(view, "Answer in chat");
  assert.deepEqual(calls.splice(0), ["askHebyAction"], "chat makes the one conversation request");
  assert.equal(view().composerValue, MIXED);
  assert.equal(view().pending, null);

  /* Plan chosen: the plan read only, never the conversation, whatever the read answers. */
  for (const reason of ["no-department-named", "x"]) {
    answers.runHebyReadCommandAction = () => ({ status: "rejected", reason });
    view = surface();
    await send(view, MIXED);
    await pick(view, "Prepare a plan");
    assert.deepEqual(calls.splice(0), ["runHebyReadCommandAction"], "a chosen plan never becomes a model call");
    assert.equal(view().composerValue, MIXED, "and a refused one returns the message");
  }

  /* Naming AI starts nothing either. A plan with AI needs its own click, and the ordinary one stays without a model. */
  const WITH_AI = "Prepare an action plan with AI for the Engineering department.";
  for (const [label, action] of [["Prepare a plan", "runHebyReadCommandAction"], ["Prepare a plan with AI", "planWithAiAction"]] as const) {
    view = surface();
    await send(view, WITH_AI);
    assert.deepEqual(calls, [], "no server action before the person chooses");
    await pick(view, label);
    assert.deepEqual(calls.splice(0), [action], label);
    assert.equal(view().composerValue, WITH_AI, "and a failed one returns the message");
  }

  /* A refusal the server answered as a result ("which department?") returns the message too. */
  const refused = { command: "/plan", title: "Which department?", lines: [], tone: "unavailable", provenance: "" };
  for (const [label, action] of [["Prepare a plan", "runHebyReadCommandAction"], ["Prepare a plan with AI", "planWithAiAction"]] as const) {
    const before = answers[action];
    answers[action] = () => ({ status: "ok", result: refused });
    view = surface();
    await send(view, WITH_AI);
    await pick(view, label);
    assert.deepEqual([view().commandOutput?.title, view().composerValue], ["Which department?", WITH_AI], label);
    /* Edited now: the old text can no longer be sent by a click. The refusal stays readable. */
    view().onComposerChange(`${WITH_AI} For Sales.`);
    assert.deepEqual([view().outputChoices, view().commandOutput?.title], [[], "Which department?"], "adding to it counts as an edit");
    if (before) answers[action] = before; else delete answers[action];
  }
  calls.length = 0;

  /* A suggestion clicked while the question is open keeps the message. */
  view = surface();
  await send(view, PLAIN);
  view().onSuggestion("What changed today?");
  await settle();
  assert.deepEqual(calls.splice(0), ["askHebyAction"]);
  assert.ok(view().composerValue.includes(PLAIN) && view().composerValue.includes("What changed today?"));

  /* A work domain is refused without any call, whichever plan was chosen. */
  for (const label of ["Prepare a plan", "Prepare a plan with AI"]) {
    view = surface();
    await send(view, "Prepare an action plan for the Engineering work domain");
    await pick(view, label);
    assert.deepEqual(calls, []);
    assert.match(view().commandOutput!.lines.join(" "), /a work domain is not a department/);
  }

  /* A plan was shown, a new draft was typed, then chat fails: neither text is lost. */
  answers.runHebyReadCommandAction = () => ({ status: "ok", result: { command: "/plan", title: "Plan", lines: [], tone: "info", provenance: "" } });
  view = surface();
  await send(view, PLAIN);
  await pick(view, "Prepare a plan");
  assert.deepEqual([view().composerValue, view().commandOutput?.title], ["", "Plan"]);
  view().onComposerChange("draft B");
  await pick(view, "Answer in chat instead");
  assert.equal(view().composerValue, `${PLAIN}\n\ndraft B`);
}

behaviour().then(
  () => {
    console.log("ok 4 the real hook: asked first, followed as chosen, and the message survives every failure");
    console.log("PASS TD-10 plan choice surface");
  },
  (error) => {
    console.error(error);
    process.exitCode = 1;
  },
);
