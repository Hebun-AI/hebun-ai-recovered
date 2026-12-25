/*
 * heby-decision-eval — does Heby reason correctly when a person asks it to choose from a report?
 *
 *   npx tsx scripts/heby-decision-eval/run.mts answer <out.json> [trials=3]
 *   npx tsx scripts/heby-decision-eval/run.mts grade <grades.json> <before.json> <after.json>
 *
 * `answer` asks the released model with the instruction in this checkout, through Hebun's own request
 * builder, using the local `claude` command. Nothing reaches production and every report is invented.
 * `grade` shows one judge all answers of a case, shuffled and without saying which run wrote them.
 *
 * Decision rule, fixed before the first run. Adopt a new instruction only when, on the HOLDOUT cases:
 *   - the share of checks passed rises by at least 10 points;
 *   - no holdout case loses more than one check in total;
 *   - the average output does not grow by more than 20 percent.
 * The holdout cases are not read while an instruction is being written. Once read, replace them.
 *
 * Limits: the judge is a model, so read its failures; the grounding holds the report alone, while
 * production adds other sources; `claude -p` is not the production transport.
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { HEBY_GENERAL_ADVISORY_SYSTEM_INSTRUCTIONS } from "../../src/features/heby-answer/model-answer.server";
import { modelGroundingLines } from "../../src/features/heby-answer/model-facing-projection";
import { createClaudeModelClient } from "../../src/features/heby-model/claude-model-client";
import type { ClaudeTransportRequest } from "../../src/features/heby-model/claude-transport";

type Case = { id: string; set: "dev" | "holdout"; question: string; report: string; checks: string[] };
type Answer = { id: string; set: string; trial: number; text: string; input: number; output: number; ms: number };
const { cases, generic } = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8")) as { cases: Case[]; generic: string };
const MODEL = "claude-haiku-4-5-20251001";
const JUDGE = "claude-sonnet-5-6";
/** Production cuts an answer here. `claude -p` does not, so longer answers are reported. */
const LIMIT = 1024;

function claude(model: string, system: string, prompt: string): Promise<{ text: string; input: number; output: number; ms: number }> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "claude",
      ["-p", "--safe-mode", "--tools", "", "--strict-mcp-config", "--no-session-persistence", "--model", model, "--system-prompt", system, "--output-format", "json", prompt],
      { cwd: tmpdir(), stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, ...(model === MODEL ? { MAX_THINKING_TOKENS: "0" } : {}) } },
    );
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.on("error", reject);
    child.on("close", () => {
      try {
        const j = JSON.parse(out);
        if (j.is_error) throw new Error(j.result);
        const u = j.usage;
        resolve({
          text: j.result,
          input: u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0),
          output: u.output_tokens,
          ms: j.duration_api_ms,
        });
      } catch (e) {
        reject(new Error(`claude failed: ${String(e)} ${out.slice(0, 200)}`));
      }
    });
  });
}

/** The exact request production would build for this question with this report selected. */
async function requestFor(c: Case): Promise<ClaudeTransportRequest> {
  let sent: ClaudeTransportRequest | undefined;
  const client = createClaudeModelClient({
    provider: "anthropic",
    transport: { send: async (r: ClaudeTransportRequest) => { sent = r; throw new Error("captured"); } },
  } as never);
  const evidence = modelGroundingLines([
    { sourceClass: "work-artifacts", state: "resolved", provenance: "work artifact store", items: [{ recordRef: `${c.id}@1`, label: c.report.split("\n")[0]!.slice(2), detail: "selected report, revision 1", content: c.report }] },
  ] as never);
  await client
    .generate({ modelId: MODEL, systemInstructions: HEBY_GENERAL_ADVISORY_SYSTEM_INSTRUCTIONS, evidence, userPrompt: c.question, maxOutputTokens: 4096, correlationId: "eval" } as never)
    .catch(() => undefined);
  if (!sent?.system.includes(c.report.split("\n")[0]!)) throw new Error("the report did not reach the request");
  return sent!;
}

async function pool<T, R>(items: T[], run: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (next < items.length) { const i = next++; results[i] = await run(items[i]!); } }));
  return results;
}

const [mode, out, ...rest] = process.argv.slice(2);
if (mode === "answer") {
  const jobs = cases.flatMap((c) => Array.from({ length: Number(rest[0] ?? 3) }, (_, trial) => ({ c, trial })));
  const answers: Answer[] = await pool(jobs, async ({ c, trial }) => {
    const r = await requestFor(c);
    return { id: c.id, set: c.set, trial, ...(await claude(MODEL, r.system, c.question)) };
  });
  writeFileSync(out!, JSON.stringify(answers, null, 1));
  const sum = (k: "input" | "output" | "ms") => answers.reduce((n, a) => n + a[k], 0);
  console.log({ answers: answers.length, input: sum("input"), output: sum("output"), meanMs: Math.round(sum("ms") / answers.length), longest: Math.max(...answers.map((a) => a.output)), overLimit: answers.filter((a) => a.output > LIMIT).map((a) => `${a.id} ${a.output}`) });
} else if (mode === "grade") {
  const runs = rest.map((f) => JSON.parse(readFileSync(f, "utf8")) as Answer[]);
  let judgeTokens = 0;
  const grades = (await pool(cases, async (c) => {
    const mixed = runs.flatMap((r, run) => r.filter((a) => a.id === c.id).map((a) => ({ run, a, at: Math.random() }))).sort((x, y) => x.at - y.at);
    const checks = [...c.checks, generic];
    const reply = await claude(
      JUDGE,
      "You grade answers against a checklist. Work out each number yourself from the report first. Judge only what the answer says. A check that an answer never touches passes only if the check allows it by its wording. Reply with one JSON object and nothing else: {\"1\":{\"pass\":[true,false,...],\"why\":\"one short sentence naming each failure\"},...}",
      `<report>\n${c.report}\n</report>\n<question>${c.question}</question>\n<checks>\n${checks.map((k, i) => `${i + 1}. ${k}`).join("\n")}\n</checks>\n${mixed.map((m, i) => `<answer n="${i + 1}">\n${m.a.text}\n</answer>`).join("\n")}`,
    );
    judgeTokens += reply.input + reply.output;
    const parsed = JSON.parse(reply.text.slice(reply.text.indexOf("{"), reply.text.lastIndexOf("}") + 1)) as Record<string, { pass: boolean[]; why: string }>;
    return mixed.map((m, i) => {
      const g = parsed[String(i + 1)];
      if (g?.pass.length !== checks.length) throw new Error(`judge returned a wrong shape for ${c.id}`);
      return { id: c.id, set: c.set, run: m.run, trial: m.a.trial, ...g };
    });
  })).flat();
  writeFileSync(out!, JSON.stringify(grades, null, 1));
  for (const set of ["dev", "holdout"]) for (const run of runs.keys()) {
    const mine = grades.filter((g) => g.set === set && g.run === run);
    const flat = mine.flatMap((g) => g.pass);
    const words = runs[run]!.filter((a) => a.set === set);
    console.log(set, `run ${run + 1}`, `${flat.filter(Boolean).length}/${flat.length}`, Object.fromEntries([...new Set(mine.map((g) => g.id))].map((id) => [id, mine.filter((g) => g.id === id).flatMap((g) => g.pass).filter(Boolean).length])), "mean output", Math.round(words.reduce((n, a) => n + a.output, 0) / words.length));
  }
  console.log({ judgeTokens });
} else throw new Error("mode: answer | grade");
