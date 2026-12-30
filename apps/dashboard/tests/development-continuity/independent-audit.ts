/*
 * Director, 2026-12-31: independent audit without Codex (CLAUDE.md, "Bağımsız Denetim").
 * Checks only what a file can show: each auditor exists and can read but not write or run, the rule is in force, and
 * the project refuses a direct Codex command. It cannot see whether an audit took place or was independent.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../../../..");
const read = (file: string) => readFileSync(path.join(ROOT, file), "utf8");

function readOnly(text: string): boolean {
  const head = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "";
  const tools = head.split("\n").filter((line) => /^\s*tools\s*:/i.test(line));
  const other = head.split("\n").some((line) => !/^(name|description|tools): \S/.test(line));
  return !other && tools.length === 1 && tools[0] === "tools: Read, Grep, Glob";
}

const agents = readdirSync(path.join(ROOT, ".claude/agents")).filter((f) => f.startsWith("denetci-")).sort();
assert.deepEqual(agents, ["denetci-guvenlik.md", "denetci-kod.md", "denetci-tasarim.md"]);
for (const file of agents) assert.ok(readOnly(read(`.claude/agents/${file}`)), `${file} must hold Read, Grep, Glob only`);

/* A second definition under another file name could carry the name of an auditor and more tools. */
for (const file of readdirSync(path.join(ROOT, ".claude/agents"))) {
  const names = read(`.claude/agents/${file}`).match(/^\s*name\s*:.*$/gm) ?? [];
  assert.deepEqual(names, [`name: ${file.replace(/\.md$/, "")}`], `${file} must name itself once, as its file`);
}

const sample = read(".claude/agents/denetci-kod.md");
for (const [from, to] of [
  ["tools: Read, Grep, Glob", "tools: Read, Grep, Glob, Bash"],
  ["tools: Read, Grep, Glob\n", ""],
  ["tools: Read, Grep, Glob", "tools: Read, Grep, Glob\npermissionMode: bypassPermissions"],
  ["tools: Read, Grep, Glob", "tools: Read, Grep, Glob\n  - Write"],
]) {
  assert.ok(sample.includes(from));
  assert.ok(!readOnly(sample.replace(from, to)), `accepted a defect: ${to || "no tools line"}`);
}

const rule = (/^## Bağımsız Denetim[\s\S]*?(?=^## )/m.exec(read("CLAUDE.md"))?.[0] ?? "").replace(/\s+/g, " ");
for (const part of [
  "Codex çağrılmaz, Codex incelemesi planlanmaz ve hiçbir iş Codex'i beklemez.",
  "`fork` denetçi olamaz",
  "Kontroller yeşil + denetimde açık P0/P1 yok + Director onayı.",
  "Geliştiren kendi işini hiçbir zaman kabul etmez.",
]) assert.ok(rule.includes(part), `CLAUDE.md lost: ${part}`);
const deny = JSON.parse(read(".claude/settings.json")).permissions.deny as string[];
assert.ok(deny.includes("Bash(codex:*)") && deny.includes("Skill(codex)"));

console.log("PASS independent audit: 3 read-only auditors, 4 defects rejected, rule and Codex refusal in place");
