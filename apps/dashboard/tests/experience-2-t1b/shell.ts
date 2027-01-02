/*
 * EXPERIENCE-2-T1B — the "hebun-2" shell: off unless asked for, real routes only, two complete
 * languages, and text that can be read in both themes.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { HebunShell } from "../../src/components/layout/hebun-shell";
import { Badge } from "../../src/components/ui/badge";
import { Button } from "../../src/components/ui/button";
import { Card } from "../../src/components/ui/card";
import { EmptyState } from "../../src/components/ui/empty-state";
import { Input } from "../../src/components/ui/input";
import { Modal } from "../../src/components/ui/modal";
import { Select } from "../../src/components/ui/select";
import { StateBlock } from "../../src/components/ui/state-block";
import { StatusBadge } from "../../src/components/ui/status-badge";
import { Switch } from "../../src/components/ui/switch";
import { Tabs } from "../../src/components/ui/tabs";
import { HEBUN_2_FIXED, HEBUN_2_NAV, resolveShellExperience, type ShellExperience } from "../../src/config/customer-nav";
import { landingRouteFor } from "../../src/features/auth-runtime/landing-route";
import { SHELL_MESSAGES, resolveShellLanguage, type ShellLanguage } from "../../src/features/shell-language/language";

const ROOT = path.resolve(import.meta.dirname, "../..");
const read = (file: string) => readFileSync(path.join(ROOT, file), "utf8");
let passed = 0;
function test(name: string, body: () => void) {
  body();
  passed += 1;
  console.log(`ok - ${name}`);
}

function render(experience: ShellExperience, options: { count?: number | null; language?: ShellLanguage; at?: string; signedIn?: boolean; organization?: string | null } = {}) {
  const { count = null, language, at = "/home", signedIn = true, organization = "Acme Halı" } = options;
  const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} };
  const shell = createElement(
    HebunShell,
    { experience, language, account: signedIn ? { name: "Ada Yıldız", role: "Owner", organization } : null, pendingDecisions: { count } } as Parameters<typeof HebunShell>[0],
    createElement("p", null, "page"),
  );
  return renderToStaticMarkup(
    createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: at }, shell)),
  );
}

/** What is on screen: the phone's menu is in the markup inside a closed <dialog>. */
const visible = (markup: string) => markup.replace(/<dialog[\s\S]*?<\/dialog>/g, "");

/* ── The switch ─────────────────────────────────────────────────────────── */

test("only the exact word opens the new shell, and it lands on the dashboard", () => {
  assert.equal(resolveShellExperience("hebun-2"), "hebun-2");
  for (const value of [undefined, "", "hebun2", "Hebun-2", " hebun-2", "hebun-2 ", "2", "customer"]) {
    assert.equal(resolveShellExperience(value), "customer", String(value));
  }
  assert.equal(resolveShellExperience("director"), "director");
  assert.equal(landingRouteFor("hebun-2"), "/home");
});

test("with the switch off, the language changes nothing in the older shells", () => {
  for (const experience of ["customer", "director"] as const) {
    const markup = render(experience, { count: 3, language: "tr" });
    assert.equal(markup, render(experience, { count: 3, language: "en" }), experience);
    for (const trace of ["hebun-2", "data-shell-sheet", "Genel Bakış"]) {
      assert.ok(!markup.includes(trace), `${experience} carries ${trace}`);
    }
  }
});

test("every rule of the new stylesheet needs the new shell on the page", () => {
  const css = read("src/styles/theme-hebun-2.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors = [...css.matchAll(/([^{};]+)\{/g)].map((m) => m[1]!.trim()).filter((s) => !s.startsWith("@"));
  assert.ok(selectors.length >= 8, `found ${selectors.length}`);
  for (const selector of selectors) assert.match(selector, /^(:root:has\()?\[data-shell-experience="hebun-2"\]/, selector);
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(css), "no raw hex");
});

test("the font is loaded without touching the older shells", () => {
  const root = read("src/app/layout.tsx");
  assert.match(root, /const geist = Geist\(\{[^}]*preload: false/);
  assert.ok(!root.includes("geist.variable") && !root.includes("geist.className"), "no class on <html>");
  assert.match(read("src/styles/theme-hebun-2.css"), /--font-jakarta: "Geist", "Geist Fallback"/);
  assert.ok(read("scripts/ci/google-fonts-mocked-responses.cjs").includes("css2?family=Geist:wght@100..900&display=swap"));
});

/* ── The menu ───────────────────────────────────────────────────────────── */

const items = [...HEBUN_2_NAV.flatMap((group) => group.items), ...Object.values(HEBUN_2_FIXED)];

test("every row leads to a page that exists and is not a redirect", () => {
  for (const href of [...items.map((item) => item.href), "/account/plan"]) {
    const page = `src/app/(dashboard)${href}/page.tsx`;
    assert.ok(existsSync(path.join(ROOT, page)), `${href} has no page`);
    assert.ok(!/^\s*(permanentRedirect|redirect)\(/m.test(read(page)), `${href} only redirects`);
  }
  assert.equal(new Set(items.map((item) => item.href)).size, items.length, "a route is listed twice");
});

test("one row is current, on the sidebar and on the bottom bar", () => {
  const current = (at: string) => [...visible(render("hebun-2", { at })).matchAll(/<a [^>]*aria-current="page"[^>]*>/g)].map((m) => /href="([^"]+)"/.exec(m[0])![1]);
  assert.deepEqual(current("/approvals"), ["/approvals", "/approvals"]);
  assert.deepEqual(current("/heby"), ["/heby", "/heby"]);
  assert.deepEqual(current("/agents/some-agent"), ["/agents"]);
  assert.deepEqual(current("/live-map"), []);
});

test("the decision count is the recorded one, in words for a screen reader; unknown shows no number", () => {
  const known = visible(render("hebun-2", { count: 7 }));
  assert.equal(known.match(/data-pending-decisions="7"/g)?.length, 2);
  assert.equal(known.match(/aria-label="Onaylar, 7 karar bekliyor"/g)?.length, 2);
  assert.match(render("hebun-2", { count: 1, language: "en" }), /aria-label="Approvals, 1 decision waiting"/);
  for (const count of [null, 0]) assert.ok(!/data-pending-decisions|karar bekliyor/.test(render("hebun-2", { count })), String(count));
});

test("nothing is shown that is not true: no sign-out and no name without an account", () => {
  const anonymous = render("hebun-2", { signedIn: false });
  assert.ok(!anonymous.includes(SHELL_MESSAGES.tr.signOut));
  assert.ok(anonymous.includes("Türkçe") && anonymous.includes("English"), "language stays reachable");
  assert.ok(render("hebun-2").includes(SHELL_MESSAGES.tr.signOut));
});

test("every control has a name", () => {
  for (const at of ["/home", "/heby"]) {
    for (const [, attributes, inner] of render("hebun-2", { at }).matchAll(/<(?:a|button)\b([^>]*)>([\s\S]*?)<\/(?:a|button)>/g)) {
      const text = inner!.replace(/<[^>]+>/g, "").trim();
      assert.ok(/aria-label="[^"]+"/.test(attributes!) || text, `unnamed control at ${at}: ${attributes}`);
    }
  }
});

test("the account button names the person and the organization, and leaves the line out when it is unknown", () => {
  const markup = render("hebun-2");
  assert.match(markup, /<button type="button" popoverTarget="[^"]+" aria-label="Ada Yıldız, Acme Halı"/i);
  assert.equal(markup.match(/>Acme Halı<\/span>/g)?.length, 2, "the sidebar and the phone's menu");
  const unknown = render("hebun-2", { organization: null });
  assert.match(unknown, /aria-label="Ada Yıldız"/);
  assert.ok(!unknown.includes("Acme Halı") && !unknown.includes(">null<"));
  for (const experience of ["customer", "director"] as const) {
    assert.equal(render(experience), render(experience, { organization: null }), `${experience} shows the organization`);
  }
  assert.match(read("src/app/(dashboard)/layout.tsx"), /organization: current\?\.tenantName \?\? null/, "the session's own membership");
});

/* ── Shared components ──────────────────────────────────────────────────── */

/*
 * The new look finds each part by classes its released markup already carries. Renaming one of them
 * would drop the look without an error, so every hook is checked against the rendered part.
 */
test("every shared component is still found by the stylesheet's hooks", () => {
  const css = read("src/styles/theme-hebun-2.css");
  const tags = (node: Parameters<typeof renderToStaticMarkup>[0]) => [...renderToStaticMarkup(node).matchAll(/<\w+[^>]*>/g)].map((m) => m[0]);
  const noop = () => {};
  const button = (variant: "primary" | "outline" | "ghost" | "danger") => createElement(Button, { variant }, "x");
  const BUTTON = ".disabled\\:pointer-events-none", BADGE = ".tracking-\\[0\\.12em\\].rounded-full", EMPTY = ".justify-center.rounded-xl.border-dashed", STATE = ".rounded-xl.border[data-state-tone]";
  const hooks: [string, string, Parameters<typeof renderToStaticMarkup>[0]][] = [
    ["Button primary", `${BUTTON}.bg-primary`, button("primary")],
    ["Button outline", `${BUTTON}.border-border-strong`, button("outline")],
    ["Button ghost", `${BUTTON}.text-fg-secondary`, button("ghost")],
    ["Button danger", `${BUTTON}.bg-error-subtle`, button("danger")],
    ["Input", ".border-border-control", createElement(Input)],
    ["Select", ".border-border-control", createElement(Select)],
    ["Tabs list", '[role="tablist"]', createElement(Tabs, { "aria-label": "x", items: [{ id: "a", label: "a", content: "a" }] })],
    ["Tabs tab", '[role="tab"]', createElement(Tabs, { "aria-label": "x", items: [{ id: "a", label: "a", content: "a" }] })],
    ["Badge", BADGE, createElement(Badge, null, "x")],
    ["StatusBadge", ".inline-flex.text-xs", createElement(StatusBadge, { status: "running" })],
    ["StatusBadge dot", ".relative.size-2", createElement(StatusBadge, { status: "running" })],
    ["EmptyState", EMPTY, createElement(EmptyState, { title: "x", description: "x" })],
    ["EmptyState, resized by its caller", EMPTY, createElement(EmptyState, { title: "x", description: "x", className: "min-h-32 p-4" })],
    ["EmptyState icon", ".size-11", createElement(EmptyState, { title: "x", description: "x", icon: "i" })],
    ...(["empty", "unavailable", "restricted", "error", "loading"] as const).flatMap((tone) =>
      (["comfortable", "compact"] as const).map((density): (typeof hooks)[number] => [`StateBlock ${tone} ${density}`, STATE, createElement(StateBlock, { tone, density, title: "x", description: "x" })]),
    ),
  ];
  for (const [name, hook, node] of hooks) {
    assert.ok(css.includes(hook), `${name}: ${hook} is not in the stylesheet`);
    const attribute = /\[(role="\w+"|data-state-tone)\]/.exec(hook);
    const classes = [...hook.replace(attribute?.[0] ?? "", "").matchAll(/\.((?:\\.|[\w-])+)/g)].map((m) => m[1]!.replace(/\\/g, ""));
    const found = tags(node).some((tag) => {
      const own = (/class="([^"]*)"/.exec(tag)?.[1] ?? "").split(" ");
      return classes.every((c) => own.includes(c)) && (!attribute || tag.includes(attribute[1]!));
    });
    assert.ok(found, `${name}: nothing it renders matches ${hook}`);
  }
  assert.ok(tags(createElement(Modal, { open: false, onClose: noop, title: "x" })).slice(0, 4).join("").match(/<dialog[\s\S]*<header/), "a dialog keeps its header");
  assert.ok(tags(createElement(Switch, { checked: true, onCheckedChange: noop }))[0]!.includes('role="switch"'));
  assert.ok(tags(createElement(Card))[0]!.includes("shadow-sm"));
  assert.match(css, /--shadow-sm:\s+0 0 transparent/);
});

test("the reason a region shows nothing is still a word, whatever the box looks like", () => {
  const css = read("src/styles/theme-hebun-2.css");
  for (const [tone, word] of [["empty", "Empty"], ["unavailable", "Unavailable"], ["restricted", "Restricted"], ["error", "Error"]] as const) {
    assert.ok(renderToStaticMarkup(createElement(StateBlock, { tone, title: "x", description: "y" })).includes(`>${word}</p>`), tone);
  }
  const hidden = [...css.matchAll(/([^{}]+)\{\s*display: none;/g)].map((m) => m[1]!);
  assert.equal(hidden.length, 2, "only the decorative dot, icon and mark are hidden");
  assert.ok(hidden.every((selector) => !/>\s*p\b/.test(selector)));
});

/* ── Words ──────────────────────────────────────────────────────────────── */

test("both languages have the same keys, and every key is used", () => {
  const { tr, en } = SHELL_MESSAGES;
  assert.deepEqual(Object.keys(en).sort(), Object.keys(tr).sort());
  const used = read("src/components/layout/hebun-2-shell.tsx") + read("src/config/customer-nav.ts");
  for (const [key, text] of [...Object.entries(tr), ...Object.entries(en)]) {
    assert.ok(text.trim(), `${key} is empty`);
    assert.ok(new RegExp(`\\bt\\.${key}\\b|label: "${key}"`).test(used) || key === "light" || key === "dark", `${key} is not used`);
  }
});

test("Turkish is the default and the shell says which language it speaks", () => {
  for (const value of [undefined, "", "tr", "EN", "de"]) assert.equal(resolveShellLanguage(value), "tr", String(value));
  assert.equal(resolveShellLanguage("en"), "en");
  assert.match(render("hebun-2"), /<aside lang="tr"/);
  assert.match(render("hebun-2", { language: "en" }), /<aside lang="en"[\s\S]*Overview/);
});

/* ── Contrast, from the token values themselves ─────────────────────────── */

type Rgb = readonly [number, number, number];
function oklchToLinear(value: string): Rgb {
  const [l, c, h] = /oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/.exec(value)!.slice(1).map(Number) as [number, number, number];
  const a = c * Math.cos((h * Math.PI) / 180), b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  return [
    clamp(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S),
    clamp(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S),
    clamp(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S),
  ];
}
const hexToLinear = (hex: string): Rgb =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as unknown as Rgb;
const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
function ratio(a: Rgb, b: Rgb) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const sheet = read("src/styles/theme-hebun-2.css");
function tokensOf(opening: string) {
  const start = sheet.indexOf(opening);
  assert.ok(start >= 0, opening);
  const block = sheet.slice(start, sheet.indexOf("\n}", start));
  return new Map([...block.matchAll(/--(x2-[\w-]+):\s*(oklch\([^)/]+\));/g)].map((m) => [m[1]!, oklchToLinear(m[2]!)]));
}
const themes = {
  light: { tokens: tokensOf(':root:has([data-shell-experience="hebun-2"]) {'), file: "src/styles/tokens.css" },
  dark: { tokens: tokensOf(':root:has([data-shell-experience="hebun-2"]):has([data-hebun-theme="dark"]) {'), file: "src/styles/theme-dark.css" },
};

test("the contrast arithmetic agrees with known values", () => {
  assert.ok(Math.abs(ratio(hexToLinear("#ffffff"), hexToLinear("#000000")) - 21) < 0.01);
  assert.ok(Math.abs(ratio(oklchToLinear("oklch(1 0 0)"), oklchToLinear("oklch(0 0 0)")) - 21) < 0.01);
});

for (const [theme, { tokens, file }] of Object.entries(themes)) {
  test(`${theme}: every text and ground pair is at least 4.5:1`, () => {
    const grounds = ["x2-ground", "x2-sheet", "x2-raised", "x2-hover", "x2-fill", "x2-wash"];
    let lowest: [number, string] = [99, ""];
    const check = (name: string, ink: Rgb, on: readonly string[]) => {
      for (const ground of on) {
        const value = ratio(ink, tokens.get(ground)!);
        if (value < lowest[0]) lowest = [value, `${name} on ${ground}`];
        assert.ok(value >= 4.5, `${theme} ${name} on ${ground} is ${value.toFixed(2)}`);
      }
    };
    for (const ink of ["x2-text", "x2-quiet", "x2-accent", "x2-danger"]) check(ink, tokens.get(ink)!, grounds);
    check("x2-on-accent", tokens.get("x2-on-accent")!, ["x2-accent", "x2-danger"]);
    check("background (avatar initials)", tokens.get("x2-ground")!, ["x2-text"]);
    /* Success and warning keep the released values, so they are measured on the new grounds too. */
    for (const name of ["success", "warning"]) {
      const hex = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(read(file))![1]!;
      check(name, hexToLinear(hex), ["x2-ground", "x2-sheet", "x2-raised", "x2-fill"]);
    }
    console.log(`     lowest ${lowest[0].toFixed(2)} (${lowest[1]})`);
  });
}

/* ── Touch ──────────────────────────────────────────────────────────────── */

test("at or below 820px rows are 44px and the bar clears the safe area", () => {
  const phone = sheet.slice(sheet.indexOf("@media (width <= 820px)"));
  assert.match(phone, /--shell-row-h: 44px/);
  for (const [what, size] of [["main :is\\(button:not", "min-height: 44px"], ["dialog header button", "height: 44px"], ["main label:has", "min-height: 44px"], ['\\[role="switch"\\]::after', "inset: -12px"]] as const) {
    assert.match(phone, new RegExp(`${what}[^{]*\\{[^}]*${size}`), what);
  }
  assert.match(phone, /--shell-bar-h: calc\(59px \+ env\(safe-area-inset-bottom\)\)/);
  const markup = render("hebun-2");
  const bar = /<nav [^>]*class="fixed inset-x-0 bottom-0[\s\S]*?<\/nav>/.exec(markup)![0];
  assert.match(bar, /env\(safe-area-inset-bottom\)/);
  assert.equal(bar.match(/h-12\.5/g)?.length, 5, "five places, 50px each");
  assert.deepEqual([...bar.matchAll(/href="([^"?]+)/g)].map((m) => m[1]), ["/home", "/approvals", "/heby", "/director/work"]);
});

console.log(`\n${passed} passed`);
