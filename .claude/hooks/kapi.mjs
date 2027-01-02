/*
 * Director, 2026-12-31 (CLAUDE.md, "Bağımsız Denetim"). Claude Code runs this before every tool call. It refuses:
 *   1. any tool except Read, Grep and Glob inside a `denetci-*` agent, whatever its definition says, and a `.env` file there;
 *   2. a Codex command, skill, agent or MCP tool, also through a path, `env`, `npx` or `bash -c`.
 * With --session it puts .claude/hooks/yol first in PATH, so a script that calls `codex` by name meets a refusal too.
 * A filter on text, not a security boundary: docs/ilerleme/codexsiz-denetim.md lists what it cannot see.
 */
import { appendFileSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AUDITOR_TOOLS = ["Read", "Grep", "Glob"];
const RUNNER = String.raw`(?:(?:\w+=\S*|env|sudo|command|exec|eval|builtin|nohup|time|nice|timeout|xargs|caffeinate|open|npx|bunx|npm|pnpm|yarn|bun|dlx|x|node|sh|bash|zsh|then|do|else|!|-\S+|\d\S*)\s+)*`;
const CODEX = new RegExp(String.raw`(?:^|[\n;&|(){}\x60])\s*${RUNNER}["'\\]*(?:[^\s"'\x60;&|()]*/)?codex(?:\.app|\.m?js)?(?:@[\w.-]+)?(?=[\s"'\x60;&|()]|$)`, "i");

/** The reason to refuse this call, or "" to leave it to the ordinary permission rules. */
export function refusal({ tool_name: tool = "", tool_input: input = {}, agent_type: agent = "" }) {
  if (/(?:^|:)denetci-/i.test(agent) && !AUDITOR_TOOLS.includes(tool)) return `Denetçi salt okunurdur: ${tool} kullanılamaz.`;
  if (/(?:^|:)denetci-/i.test(agent) && [input.file_path, input.path, input.glob, tool === "Glob" ? input.pattern : ""].some((at) => /\.env(?!\.example\b)/i.test(at ?? "")))
    return "Denetçi .env dosyalarını okumaz.";
  const named = [tool.startsWith("mcp__") ? tool.split("__")[1] : "", tool === "Skill" ? input.skill : "", input.subagent_type];
  if (named.some((name) => /(?:^|[:_-])codex(?:$|[:_-])/i.test(name ?? "")) || CODEX.test(String(input.command ?? "").replace(/\\\n/g, " ")))
    return "Codex bu projede kullanılmaz (CLAUDE.md, Bağımsız Denetim). Başka yoldan deneme; Director'a bildir.";
  return "";
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "--session") {
    const shim = path.join(path.dirname(fileURLToPath(import.meta.url)), "yol").replaceAll("'", String.raw`'\''`);
    if (process.env.CLAUDE_ENV_FILE) appendFileSync(process.env.CLAUDE_ENV_FILE, `export PATH='${shim}':"$PATH"\n`);
  } else {
    const why = refusal(JSON.parse(readFileSync(0, "utf8")));
    if (why) {
      console.error(why);
      process.exitCode = 2;
    }
  }
}
