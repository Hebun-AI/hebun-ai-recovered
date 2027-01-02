/*
 * Director, 2026-12-31: independent audit without Codex (CLAUDE.md, "Bağımsız Denetim").
 * Checks what files and the gate itself can show: each auditor exists and can read but not write or run, the rule is in
 * force, and `.claude/hooks/kapi.mjs` refuses a Codex call and any other tool of an auditor, from both folders a session
 * starts in. It cannot see whether an audit took place or was independent, nor whether Claude Code ran the gate.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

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
  const names = read(`.claude/agents/${file}`).match(/^\s*["']?name["']?\s*:.*$/gm) ?? [];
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

/* Director, 2026-12-31: an audit criterion must not turn valid standing authority into a click for each step. */
const autonomy = (/^## Agent Otonomisi ve Bilgi Erişimi[\s\S]*?(?=^## )/m.exec(read("CLAUDE.md"))?.[0] ?? "").replace(/\s+/g, " ");
for (const part of [
  "önceden verilmiş geçerli yetki kapsamında kendiliğinden ilerler.",
  "Her adım için yeniden \"Başlat\" istenmez.",
  "güvenlik sınırları, bütçe sınırları ve Director gate'leri aynen kalır.",
  "agent durur ve kullanıcı onayı ister.",
  "Agent kendi yetkisini veremez, genişletemez, uzatamaz.",
  "erişim kapsamını her genişletme, açık ve kayıtlı kullanıcı onayı ister",
  "**Bilgi erişimi varsayılan olarak kısıtlıdır.**",
]) assert.ok(autonomy.includes(part), `CLAUDE.md lost: ${part}`);
for (const file of ["denetci-guvenlik.md", "denetci-tasarim.md"])
  assert.ok(read(`.claude/agents/${file}`).includes('"Agent Otonomisi ve Bilgi Erişimi"'), `${file} must audit against the autonomy rule`);

/* Claude Code reads only the settings.json of the folder it starts in, so apps/dashboard needs its own (measured 2026-12-31). */
for (const [folder, up] of [[".", ""], ["apps/dashboard", "/../.."]]) {
  const settings = JSON.parse(read(`${folder}/.claude/settings.json`));
  const gate = `node "$CLAUDE_PROJECT_DIR"${up}/.claude/hooks/kapi.mjs`;
  assert.deepEqual(settings, {
    permissions: { deny: ["Bash(codex:*)", "Skill(codex)"] },
    hooks: {
      PreToolUse: [{ matcher: "*", hooks: [{ type: "command", command: `${gate} || exit 2`, timeout: 10 }] }],
      SessionStart: [{ hooks: [{ type: "command", command: `${gate} --session`, timeout: 10 }] }],
    },
  }, `${folder}/.claude/settings.json`);
  const call = (input: object) => spawnSync("sh", ["-c", settings.hooks.PreToolUse[0].hooks[0].command], {
    input: JSON.stringify(input), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: path.join(ROOT, folder) },
  });
  /* `|| exit 2` also turns a crash into a refusal, so the reason is checked as well. */
  for (const [input, reason] of [
    [{ tool_name: "Bash", tool_input: { command: "codex exec x" } }, /^Codex bu projede kullanılmaz/],
    [{ tool_name: "Write", tool_input: {}, agent_type: "denetci-kod" }, /^Denetçi salt okunurdur: Write/],
  ] as const) {
    const { status, stderr } = call(input);
    assert.equal(status, 2);
    assert.match(stderr, reason);
  }
  assert.equal(call({ tool_name: "Bash", tool_input: { command: "git status" } }).status, 0);

  /* What the session start hook writes must put the refusing `codex` first in PATH. */
  const scratch = mkdtempSync(path.join(tmpdir(), "kapi-"));
  const env = { ...process.env, CLAUDE_PROJECT_DIR: path.join(ROOT, folder), CLAUDE_ENV_FILE: path.join(scratch, "env") };
  assert.equal(spawnSync("sh", ["-c", settings.hooks.SessionStart[0].hooks[0].command], { env }).status, 0);
  const found = spawnSync("sh", ["-c", '. "$CLAUDE_ENV_FILE" && command -v codex'], { env, encoding: "utf8" }).stdout.trim();
  rmSync(scratch, { recursive: true });
  assert.equal(found, path.join(ROOT, ".claude/hooks/yol/codex"));
}
assert.equal(spawnSync(path.join(ROOT, ".claude/hooks/yol/codex")).status, 126, "a script that finds `codex` in PATH meets a refusal");

type Call = { tool_name: string; tool_input?: Record<string, string | undefined>; agent_type?: string };
async function gate(): Promise<void> {
  const { refusal } = await import(pathToFileURL(path.join(ROOT, ".claude/hooks/kapi.mjs")).href) as { refusal: (call: Call) => string };
  const bash = (command: string) => refusal({ tool_name: "Bash", tool_input: { command } });
  for (const command of [
    "codex", "cd a && codex exec", "/opt/x/bin/codex -h", "env A=1 codex", "A=1 codex x", "npx -y @openai/codex@latest", "npm exec -- codex",
    "bash -c 'codex x'", 'bash -lc "cd a; codex x"', "echo $(codex x)", "timeout 60 codex exec", "echo x | codex exec -", "\\codex x",
    "node /a/bin/codex.js", "open -a Codex", "if true; then codex x; fi", "codex \\\n exec", "xargs -n 1 codex",
  ]) assert.ok(bash(command), `not refused: ${command}`);
  for (const command of [
    'git commit -m "docs: replace Codex with auditors"', "grep -rn codex docs", "git switch chore/codexsiz-denetim", "which codex", "rg codex | head",
  ]) assert.equal(bash(command), "", `refused without a reason: ${command}`);
  for (const call of [
    { tool_name: "Skill", tool_input: { skill: "codex" } }, { tool_name: "Agent", tool_input: { subagent_type: "codex:codex-rescue" } }, { tool_name: "mcp__codex__run" },
  ]) assert.ok(refusal(call), `not refused: ${call.tool_name}`);
  for (const tool_name of ["Bash", "Write", "Edit", "Agent", "Skill", "mcp__x__y"]) assert.ok(refusal({ tool_name, agent_type: "denetci-guvenlik" }), tool_name);
  for (const tool_name of ["Read", "Grep", "Glob"]) assert.equal(refusal({ tool_name, agent_type: "denetci-guvenlik" }), "");
  assert.equal(refusal({ tool_name: "Write", agent_type: "Explore" }), "");
  const auditor = (tool_name: string, tool_input: Call["tool_input"]) => refusal({ tool_name, tool_input, agent_type: "denetci-kod" });
  assert.ok(auditor("Read", { file_path: "/a/.env.local" }) && auditor("Grep", { pattern: "x", glob: "**/.env*" }) && auditor("Glob", { pattern: "**/.env" }));
  assert.equal(auditor("Read", { file_path: "/a/.env.example" }) + auditor("Grep", { pattern: "process\\.env" }), "");
  console.log("PASS independent audit: 3 read-only auditors, 4 defects rejected, rule in place, gate refuses Codex and auditor writes from both folders");
}
gate().catch((error) => { console.error(error); process.exitCode = 1; });
