/* EXPERIENCE-2 F1 — a table and a code block in an answer read as a table and a code block, and stay text. */
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HebyMarkdown, parseHebyMarkdown } from "../../src/components/layout/heby/heby-markdown";

const html = (text: string) => renderToStaticMarkup(createElement(HebyMarkdown, { text }));

const table = html("Önce metin\n| Ürün | Tutar |\n|:---|---:|\n| **Halı** | 1.250 ₺ |\n| Kilim | 900 ₺ |\nSon");
assert.equal((table.match(/<tr/g) ?? []).length, 3, "one header row and two body rows");
assert.match(table, /<th scope="col"[^>]*>Ürün<\/th>/);
assert.match(table, /<strong[^>]*>Halı<\/strong>/, "a cell keeps its inline Markdown");
assert.match(table, /whitespace-nowrap text-right tabular-nums">1\.250 ₺/, "a number and its unit stay on one line");
assert.match(table, /<p>Önce metin<\/p>[\s\S]*<p>Son<\/p>/, "the text around the table stays outside it");

assert.match(html("| a | n |\n|---|---|\n| b | 12 |"), /text-right tabular-nums">12</, "an unmarked column of numbers is right-aligned");
assert.match(html("| a | süre |\n|---|---:|\n| x | 14 gün |"), /text-right tabular-nums">14 gün/, "the author's alignment is kept");
assert.doesNotMatch(html("| a | kod |\n|---|:---|\n| x | 12 |"), /text-right/, "also when it says left");
assert.match(table, /<th[^>]*normal-case/, "a header keeps its own letters: CSS upper case turns i into I in Turkish");

assert.match(html("| a | b |\n|---|---|\n| 1 | 2 | fazla |"), /fazla/, "a cell past the header is not lost");
assert.match(html("| a \\| b | c |\n|---|---|\n| 1 | 2 |"), />a \| b<\/th>/, "an escaped pipe is text");
assert.doesNotMatch(html("| a | b |\n| 1 | 2 |"), /<table/, "without the rule line it is text");
assert.doesNotMatch(html("a\n---\nb"), /<table/, "a horizontal rule is not a table");

const hostile = html("| <img src=x onerror=alert(1)> | [x](javascript:alert(1)) |\n|---|---|\n| <script>1</script> | b |");
assert.doesNotMatch(hostile, /<img|<script|href=/, "a cell can carry no markup and no unsafe link");

const code = html('```ts\nconst a = "<b>";\n```');
assert.match(code, /<figcaption[^>]*>ts<\/figcaption>/, "the language is named");
assert.match(code, /&lt;b&gt;/, "code is escaped text");
assert.deepEqual(parseHebyMarkdown("```\nx").map((block) => block.kind), ["pre"], "an unclosed fence is still code");

/* What the review of 2026-12-25 broke. */
assert.match(html("| a | b |\n|:-:|--:|\n| x | 2 |"), /<table/, "a short rule line is a rule line");
assert.deepEqual(parseHebyMarkdown("| a | b |\n|---|---|\n| 1 | 2 |\n```sh a\nx | y\n```\nson").map((b) => b.kind), ["table", "pre", "p"], "a table ends where another block starts");
const wide = html(`| a | b |\n|---|---|\n${"| x ".repeat(500)}| son |`);
assert.equal((wide.match(/<td/g) ?? []).length, 20, "columns are capped");
assert.match(wide, /son/, "and nothing is lost");
assert.match(html("| a | b |\n|---|---|\n| x | ₺1.200 |\n| y | −3 |"), /text-right tabular-nums">−3/);
assert.match(html("```npm run build```\nson"), /npm run build[\s\S]*son/, "a one-line fence loses nothing");
assert.doesNotMatch(html("```npm run build```\nson"), /<pre/);
assert.doesNotMatch(html("[x](/\\evil.example)"), /href=/, "a backslash after the slash leaves the site");
assert.match(html("## C# ##"), /<h3[^>]*>C#<\/h3>/);
assert.deepEqual(parseHebyMarkdown("```\nx\n````\nson").map((b) => b.kind), ["pre", "p"], "a longer closing fence closes");

const started = performance.now();
parseHebyMarkdown(`# a${" ".repeat(50_000)}b\n# ${"#".repeat(50_000)}a`);
parseHebyMarkdown(`${"|".repeat(20_000)}\n${"|---".repeat(5_000)}\n| ${"1 ".repeat(20_000)}x |`);
assert.ok(performance.now() - started < 1_000, "a hostile table is read in linear time");
console.log("experience-2-heby/answer-tables-and-code: OK");
