/* EXPERIENCE-2 F1 — Heby's palette in both themes, measured from the stylesheet that ships. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const css = readFileSync("src/app/globals.css", "utf8");
const scope = (selector: string): Map<string, string> => {
  const start = css.indexOf(`\n${selector} {`);
  assert.ok(start >= 0, `${selector} is declared`);
  return new Map([...css.slice(start, css.indexOf("\n}", start)).matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1]!, m[2]!]));
};
const dark = scope(".heby-surface");
const light = scope(':root:has([data-hebun-theme="light"]) .heby-surface');

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const GROUNDS = ["--color-bg", "--color-surface", "--color-surface-raised", "--color-surface-sunken"];
const INKS = ["text-primary", "text-secondary", "text-muted", "highlight", "info", "success", "warning", "error"].map((n) => `--color-${n}`);
const FILLS = ["--color-primary", "--color-primary-hover", "--color-primary-press"];
for (const [name, theme] of [["dark", dark], ["light", light]] as const) {
  for (const ground of GROUNDS) {
    for (const ink of INKS) {
      const ratio = contrast(theme.get(ink)!, theme.get(ground)!);
      assert.ok(ratio >= 4.5, `${name}: ${ink} on ${ground} is ${ratio.toFixed(2)}`);
    }
  }
  for (const fill of FILLS) {
    assert.ok(contrast(theme.get("--color-on-primary")!, theme.get(fill)!) >= 4.5, `${name}: ink on ${fill}`);
  }
}

/* The Director's palette, 2026-12-25. */
const approved = { "--color-bg": "#0b0d12", "--color-surface": "#151922", "--color-highlight": "#d4af37", "--color-text-primary": "#f2f4f8", "--color-text-muted": "#9ca3af" };
for (const [token, value] of Object.entries(approved)) assert.equal(dark.get(token), value, token);

/* A faded ink is not the ink measured above. */
for (const file of readdirSync("src/components/layout/heby")) {
  assert.doesNotMatch(readFileSync(`src/components/layout/heby/${file}`, "utf8"), /(?<!placeholder:)\btext-(?:fg|fg-muted|fg-secondary|highlight)\/\d/, file);
}

/* The shell goes dark around Heby only while Heby itself is dark. The excluded rules set widths only. */
for (const line of css.split("\n").filter((l) => /^\s*:root\[data-heby-focus="on"\]/.test(l) && !l.includes("data-rail-label") && !l.includes("data-shell-experience") && !l.includes('[data-shell="shell-nav"] a') && l.includes("data-shell"))) {
  assert.ok(line.includes(':has([data-hebun-theme="dark"])'), line.trim());
}
for (const [, body] of css.matchAll(/:root\[data-heby-focus="on"\][^{}]*(?:data-rail-label|data-shell-experience|\[data-shell="shell-nav"\] a)[^{}]*\{([^}]*)\}/g)) {
  assert.doesNotMatch(body!, /color|background|border|shadow/, "a width-only focus rule sets no colour");
}
console.log("experience-2-heby/palette: OK");
